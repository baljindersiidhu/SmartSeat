package com.smartseat.booking;

import com.smartseat.booking.BookingDtos.*;
import com.smartseat.booking.engine.SegmentAllocationEngine;
import com.smartseat.bus.Seat;
import com.smartseat.common.ApiException;
import com.smartseat.route.Route;
import com.smartseat.route.RouteDtos.StopResponse;
import com.smartseat.route.RouteStop;
import com.smartseat.trip.FareCalculator;
import com.smartseat.trip.Trip;
import com.smartseat.trip.TripRepository;
import com.smartseat.trip.TripService;
import com.smartseat.trip.TripStatus;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.smartseat.live.SeatsChanged;
import com.smartseat.notification.BookingEvents.BookingCancelled;
import com.smartseat.notification.BookingEvents.BookingConfirmed;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService {
    private final Clock clock;

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final String PNR_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final TripRepository tripRepository;
    private final BookingRepository bookingRepository;
    private final BookingLegRepository legRepository;
    private final UserRepository userRepository;
    private final TripService tripService;
    private final FareCalculator fareCalculator;
    private final ApplicationEventPublisher events;

    @Value("${app.booking.hold-minutes}")
    private int holdMinutes;

    /**
     * Reserves seats for the duration of the payment window.
     *
     * <p>The trip row is locked with SELECT ... FOR UPDATE, so concurrent requests for the same trip are
     * serialised and the availability check + insert is atomic. Two passengers can never be given
     * overlapping segments of the same seat.</p>
     */
    @Transactional
    public BookingResponse hold(Long userId, HoldRequest req) {
        rejectIfAlreadyTaken(req);
        Trip trip = tripRepository.findByIdForUpdate(req.tripId()).orElseThrow(() -> ApiException.notFound("Trip"));
        if (trip.getStatus() != TripStatus.SCHEDULED) {
            throw ApiException.badRequest("This trip is no longer open for booking");
        }
        int[] range = tripService.resolveRange(trip, req.fromStopId(), req.toStopId());
        int fromSeq = range[0];
        int toSeq = range[1];
        if (!trip.timeAt(fromSeq).isAfter(LocalDateTime.now(clock))) {
            throw ApiException.badRequest("The bus has already left this stop");
        }

        Route route = trip.getRoute();
        Map<Long, Seat> seats = trip.getBus().getSeats().stream()
                .collect(Collectors.toMap(Seat::getId, Function.identity()));
        SegmentAllocationEngine engine = tripService.buildEngine(trip, legRepository.findActiveLegs(trip.getId(), Instant.now()));

        User user = userRepository.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
        Booking booking = Booking.builder()
                .pnr(newPnr())
                .user(user)
                .trip(trip)
                .fromStop(route.stopAt(fromSeq).getStop())
                .toStop(route.stopAt(toSeq).getStop())
                .fromSeq(fromSeq)
                .toSeq(toSeq)
                .status(BookingStatus.HELD)
                .holdExpiresAt(Instant.now().plus(holdMinutes, ChronoUnit.MINUTES))
                .contactPhone(req.contactPhone() == null || req.contactPhone().isBlank() ? user.getPhone() : req.contactPhone())
                .totalAmount(BigDecimal.ZERO)
                .build();

        BigDecimal total = BigDecimal.ZERO;
        for (int p = 0; p < req.passengers().size(); p++) {
            PassengerRequest pr = req.passengers().get(p);
            List<PlannedLeg> planned = new ArrayList<>();
            if (pr.legs() != null && !pr.legs().isEmpty()) {
                for (LegRequest lr : pr.legs()) {
                    int[] r = tripService.resolveRange(trip, lr.fromStopId(), lr.toStopId());
                    planned.add(new PlannedLeg(lr.seatId(), r[0], r[1]));
                }
            } else if (pr.seatId() != null) {
                planned.add(new PlannedLeg(pr.seatId(), fromSeq, toSeq));
            } else {
                throw ApiException.badRequest("Choose a seat for " + pr.name());
            }
            planned = validateCoverage(planned, fromSeq, toSeq, pr.name());

            BigDecimal passengerFare = BigDecimal.ZERO;
            List<BookingLeg> passengerLegs = new ArrayList<>();
            for (PlannedLeg leg : planned) {
                Seat seat = seats.get(leg.seatId());
                if (seat == null) {
                    throw ApiException.badRequest("Seat " + leg.seatId() + " does not belong to this bus");
                }
                if (!engine.isFree(leg.seatId(), leg.fromSeq(), leg.toSeq())) {
                    throw ApiException.conflict("Seat " + seat.getSeatNumber() + " was just booked for part of "
                            + route.stopAt(leg.fromSeq()).getStop().getName() + " → "
                            + route.stopAt(leg.toSeq()).getStop().getName() + ". Please pick another seat.");
                }
                // also blocks this seat for the next passenger in the same request
                engine.occupy(leg.seatId(), leg.fromSeq(), leg.toSeq());
                BigDecimal fare = fareCalculator.legFare(trip, leg.fromSeq(), leg.toSeq());
                passengerFare = passengerFare.add(fare);
                passengerLegs.add(BookingLeg.builder()
                        .booking(booking).seat(seat).passengerIndex(p)
                        .passengerName(pr.name().trim()).passengerAge(pr.age()).passengerGender(pr.gender())
                        .fromSeq(leg.fromSeq()).toSeq(leg.toSeq()).fare(fare).build());
            }
            // minimum fare top-up goes on the first leg
            BigDecimal minFare = fareCalculator.getMinFare();
            if (passengerFare.compareTo(minFare) < 0) {
                BookingLeg first = passengerLegs.get(0);
                first.setFare(first.getFare().add(minFare.subtract(passengerFare)));
                passengerFare = minFare;
            }
            booking.getLegs().addAll(passengerLegs);
            total = total.add(passengerFare);
        }
        booking.setTotalAmount(total);
        bookingRepository.save(booking);
        events.publishEvent(SeatsChanged.of(booking, "HELD"));
        log.info("Held booking {} on trip {} for {} passenger(s), {} → {}", booking.getPnr(), trip.getId(),
                req.passengers().size(), fromSeq, toSeq);
        return toResponse(booking);
    }

    record PlannedLeg(Long seatId, int fromSeq, int toSeq) {
    }

    /** Sorts the legs and checks they are contiguous and cover exactly [fromSeq, toSeq). */
    static List<PlannedLeg> validateCoverage(List<PlannedLeg> legs, int fromSeq, int toSeq, String passenger) {
        List<PlannedLeg> sorted = new ArrayList<>(legs);
        sorted.sort(Comparator.comparingInt(PlannedLeg::fromSeq));
        int pos = fromSeq;
        for (PlannedLeg l : sorted) {
            if (l.fromSeq() != pos) {
                throw ApiException.badRequest("Seat plan for " + passenger + " has a gap or overlap");
            }
            pos = l.toSeq();
        }
        if (pos != toSeq) {
            throw ApiException.badRequest("Seat plan for " + passenger + " does not cover the whole journey");
        }
        return sorted;
    }

    /** Called by the payment module once money is received. */
    @Transactional
    public Booking confirm(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return booking;
        }
        if (booking.getStatus() != BookingStatus.HELD || booking.getHoldExpiresAt().isBefore(Instant.now())) {
            throw ApiException.conflict("Your seat hold has expired. Please select seats again.");
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setConfirmedAt(Instant.now());
        booking.setHoldExpiresAt(null);
        // delivered after the transaction commits, so no email goes out for a booking that rolled back
        events.publishEvent(new BookingConfirmed(booking.getId()));
        events.publishEvent(SeatsChanged.of(booking, "BOOKED"));
        return booking;
    }

    @Transactional
    public BookingResponse cancel(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
        if (!booking.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("This is not your booking");
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.HELD) {
            throw ApiException.badRequest("Only active bookings can be cancelled");
        }
        if (!booking.getTrip().timeAt(booking.getFromSeq()).isAfter(LocalDateTime.now(clock).plusHours(1))) {
            throw ApiException.badRequest("Bookings can be cancelled up to 1 hour before boarding");
        }
        boolean wasPaid = booking.getStatus() == BookingStatus.CONFIRMED;
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(Instant.now());
        if (wasPaid) {
            events.publishEvent(new BookingCancelled(booking.getId(), false));
        }
        events.publishEvent(SeatsChanged.of(booking, "RELEASED"));
        // The seat's segments are free again immediately: only HELD/CONFIRMED legs block a seat.
        return toResponse(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> myBookings(Long userId) {
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse get(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
        if (!booking.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("This is not your booking");
        }
        return toResponse(booking);
    }

    /** Public PNR lookup (like an e-ticket check). */
    @Transactional(readOnly = true)
    public BookingResponse byPnr(String pnr) {
        return toResponse(bookingRepository.findByPnrIgnoreCase(pnr.trim())
                .orElseThrow(() -> ApiException.notFound("Booking")));
    }

    /** Releases seats whose payment window has passed. */
    @Scheduled(fixedDelayString = "PT30S")
    @Transactional
    public void expireHolds() {
        List<Booking> expired = bookingRepository.findByStatusAndHoldExpiresAtBefore(BookingStatus.HELD, Instant.now());
        for (Booking b : expired) {
            b.setStatus(BookingStatus.EXPIRED);
            events.publishEvent(SeatsChanged.of(b, "RELEASED")); // seats reappear on everyone's map
        }
        if (!expired.isEmpty()) {
            log.info("Expired {} unpaid seat hold(s)", expired.size());
        }
    }

    // ------------------------------------------------------------------ mapping

    public BookingResponse toResponse(Booking b) {
        Trip trip = b.getTrip();
        Route route = trip.getRoute();
        Map<Integer, List<BookingLeg>> byPassenger = b.getLegs().stream()
                .collect(Collectors.groupingBy(BookingLeg::getPassengerIndex, TreeMap::new, Collectors.toList()));
        List<PassengerResponse> passengers = new ArrayList<>();
        boolean seatChange = false;
        for (List<BookingLeg> legs : byPassenger.values()) {
            BookingLeg first = legs.get(0);
            if (legs.size() > 1) {
                seatChange = true;
            }
            passengers.add(new PassengerResponse(first.getPassengerName(), first.getPassengerAge(),
                    first.getPassengerGender(), legs.stream().map(l -> new LegResponse(l.getSeat().getSeatNumber(),
                    route.stopAt(l.getFromSeq()).getStop().getName(), route.stopAt(l.getToSeq()).getStop().getName(),
                    fareCalculator.distanceKm(trip, l.getFromSeq(), l.getToSeq()), l.getFare())).toList()));
        }
        RouteStop from = route.stopAt(b.getFromSeq());
        RouteStop to = route.stopAt(b.getToSeq());
        return new BookingResponse(b.getId(), b.getPnr(), b.getStatus(), trip.getId(), route.getName(),
                trip.getBus().getName(), trip.getBus().getRegistrationNumber(),
                trip.getBus().getOperator().getCompanyName(), StopResponse.from(from.getStop()),
                StopResponse.from(to.getStop()), trip.timeAt(b.getFromSeq()), trip.timeAt(b.getToSeq()),
                to.getDistanceKm() - from.getDistanceKm(), b.getTotalAmount(), b.getHoldExpiresAt(),
                b.getCreatedAt(), b.getConfirmedAt(), b.getContactPhone(), seatChange, passengers);
    }

    /**
     * Fast path for seat races. When hundreds of people press "Hold" on the same seat, all but one will
     * lose. Without this, each loser queues for the trip's row lock just to be told the seat is gone,
     * one after another. Here a plain read (no lock) turns most of them away at once.
     *
     * <p>It can only reject, never approve: a request that passes still gets the authoritative check
     * under the lock in {@link #hold}. A stale read just means that check does the work instead.</p>
     */
    private void rejectIfAlreadyTaken(HoldRequest req) {
        Trip trip = tripRepository.findById(req.tripId()).orElse(null);
        if (trip == null || trip.getStatus() != TripStatus.SCHEDULED) {
            return; // the locked path reports these properly
        }
        int[] range;
        try {
            range = tripService.resolveRange(trip, req.fromStopId(), req.toStopId());
        } catch (ApiException e) {
            return;
        }
        Map<Long, Seat> seats = trip.getBus().getSeats().stream()
                .collect(Collectors.toMap(Seat::getId, Function.identity()));
        SegmentAllocationEngine engine = tripService.buildEngine(trip, legRepository.findActiveLegs(trip.getId(), Instant.now()));
        for (PassengerRequest pr : req.passengers()) {
            if (pr.seatId() == null || (pr.legs() != null && !pr.legs().isEmpty())) {
                continue; // seat-change plans go straight to the full check
            }
            Seat seat = seats.get(pr.seatId());
            if (seat != null && !engine.isFree(seat.getId(), range[0], range[1])) {
                Route route = trip.getRoute();
                throw ApiException.conflict("Seat " + seat.getSeatNumber() + " was just booked for part of "
                        + route.stopAt(range[0]).getStop().getName() + " → "
                        + route.stopAt(range[1]).getStop().getName() + ". Please pick another seat.");
            }
        }
    }

    private String newPnr() {
        String pnr;
        do {
            StringBuilder sb = new StringBuilder("SS");
            for (int i = 0; i < 8; i++) {
                sb.append(PNR_CHARS.charAt(RANDOM.nextInt(PNR_CHARS.length())));
            }
            pnr = sb.toString();
        } while (bookingRepository.existsByPnr(pnr));
        return pnr;
    }
}
