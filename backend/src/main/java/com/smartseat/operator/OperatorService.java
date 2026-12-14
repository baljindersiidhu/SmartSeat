package com.smartseat.operator;

import com.smartseat.booking.*;
import com.smartseat.bus.Bus;
import com.smartseat.bus.BusRepository;
import com.smartseat.common.ApiException;
import com.smartseat.operator.OperatorDtos.*;
import com.smartseat.payment.PaymentService;
import com.smartseat.route.Route;
import com.smartseat.route.RouteRepository;
import com.smartseat.trip.*;
import com.smartseat.trip.TripDtos.*;
import com.smartseat.user.User;
import com.smartseat.user.UserRepository;
import com.smartseat.live.SeatsChanged;
import com.smartseat.notification.BookingEvents.BookingCancelled;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OperatorService {
    private final Clock clock;

    private final UserRepository userRepository;
    private final BusRepository busRepository;
    private final RouteRepository routeRepository;
    private final TripRepository tripRepository;
    private final BookingRepository bookingRepository;
    private final BookingLegRepository legRepository;
    private final FareCalculator fareCalculator;
    private final PaymentService paymentService;
    private final ApplicationEventPublisher events;

    // ------------------------------------------------------------------ trips

    @Transactional
    public OperatorTripResponse createTrip(Long operatorId, TripRequest req) {
        User operator = userRepository.findById(operatorId).orElseThrow(() -> ApiException.notFound("Operator"));
        if (!operator.isApproved()) {
            throw ApiException.forbidden("Your operator account is waiting for admin approval");
        }
        Bus bus = busRepository.findById(req.busId()).orElseThrow(() -> ApiException.notFound("Bus"));
        if (!bus.getOperator().getId().equals(operatorId)) {
            throw ApiException.forbidden("This bus does not belong to you");
        }
        Route route = routeRepository.findById(req.routeId()).orElseThrow(() -> ApiException.notFound("Route"));
        if (!route.isActive()) {
            throw ApiException.badRequest("This route is not active");
        }
        int duration = route.stopAt(route.lastSequence()).getMinutesFromStart();
        // the bus cannot run two trips whose time windows overlap (with a 30-minute turnaround)
        if (tripRepository.existsByBusIdAndStatusAndDepartureTimeBetween(bus.getId(), TripStatus.SCHEDULED, req.departureTime().minusMinutes(duration + 30L),
                req.departureTime().plusMinutes(duration + 30L))) {
            throw ApiException.conflict("This bus already has a trip around that time");
        }
        Trip trip = tripRepository.save(Trip.builder()
                .route(route).bus(bus).departureTime(req.departureTime()).farePerKm(req.farePerKm()).build());
        return toResponse(trip, List.of());
    }

    @Transactional(readOnly = true)
    public List<OperatorTripResponse> myTrips(Long operatorId) {
        List<Trip> trips = tripRepository.findByBusOperatorIdOrderByDepartureTimeDesc(operatorId);
        if (trips.isEmpty()) {
            return List.of();
        }
        Map<Long, List<BookingLeg>> legs = TripMetrics.groupByTrip(
                legRepository.findConfirmedLegsForTrips(trips.stream().map(Trip::getId).toList()));
        return trips.stream().map(t -> toResponse(t, legs.getOrDefault(t.getId(), List.of()))).toList();
    }

    @Transactional
    public OperatorTripResponse cancelTrip(Long operatorId, Long tripId) {
        Trip trip = ownedTrip(operatorId, tripId);
        if (trip.getStatus() != TripStatus.SCHEDULED) {
            throw ApiException.badRequest("Only scheduled trips can be cancelled");
        }
        trip.setStatus(TripStatus.CANCELLED);
        events.publishEvent(SeatsChanged.tripCancelled(tripId));
        for (Booking b : bookingRepository.findByTripIdAndStatusIn(tripId, List.of(BookingStatus.HELD, BookingStatus.CONFIRMED))) {
            boolean wasPaid = b.getStatus() == BookingStatus.CONFIRMED;
            b.setStatus(BookingStatus.CANCELLED);
            b.setCancelledAt(Instant.now());
            paymentService.markRefunded(b.getId());
            if (wasPaid) {
                events.publishEvent(new BookingCancelled(b.getId(), true));
            }
        }
        return toResponse(trip, List.of());
    }

    @Transactional(readOnly = true)
    public List<ManifestEntry> manifest(Long operatorId, Long tripId) {
        Trip trip = ownedTrip(operatorId, tripId);
        List<ManifestEntry> entries = new ArrayList<>();
        for (Booking b : bookingRepository.findByTripIdAndStatusIn(tripId, List.of(BookingStatus.CONFIRMED))) {
            for (BookingLeg l : b.getLegs()) {
                entries.add(new ManifestEntry(b.getPnr(), l.getPassengerName(), l.getPassengerAge(),
                        l.getPassengerGender(), l.getSeat().getSeatNumber(),
                        trip.getRoute().stopAt(l.getFromSeq()).getStop().getName(),
                        trip.getRoute().stopAt(l.getToSeq()).getStop().getName(), b.getStatus().name(),
                        b.getContactPhone()));
            }
        }
        entries.sort(Comparator.comparing((ManifestEntry e) -> Integer.parseInt(e.seatNumber()))
                .thenComparing(ManifestEntry::boardAt));
        return entries;
    }

    // ------------------------------------------------------------------ dashboard

    @Transactional(readOnly = true)
    public OperatorDashboard dashboard(Long operatorId) {
        User operator = userRepository.findById(operatorId).orElseThrow(() -> ApiException.notFound("Operator"));
        List<Trip> trips = tripRepository.findByBusOperatorIdOrderByDepartureTimeDesc(operatorId);
        int buses = busRepository.findByOperatorIdOrderByCreatedAtDesc(operatorId).size();
        LocalDateTime now = LocalDateTime.now(clock);

        List<Long> tripIds = trips.stream().map(Trip::getId).toList();
        List<BookingLeg> allLegs = tripIds.isEmpty() ? List.of() : legRepository.findConfirmedLegsForTrips(tripIds);
        Map<Long, List<BookingLeg>> legsByTrip = TripMetrics.groupByTrip(allLegs);

        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal reuseRevenue = BigDecimal.ZERO;
        int reusedSeats = 0;
        int passengers = 0;
        int bookings = 0;
        double occupancySum = 0;
        int occupancyCount = 0;
        List<TripOccupancy> upcoming = new ArrayList<>();
        for (Trip t : trips) {
            if (t.getStatus() == TripStatus.CANCELLED) {
                continue;
            }
            TripMetrics m = TripMetrics.of(t, legsByTrip.getOrDefault(t.getId(), List.of()), fareCalculator);
            revenue = revenue.add(m.revenue());
            reuseRevenue = reuseRevenue.add(m.reuseRevenue());
            reusedSeats += m.reusedSeats();
            passengers += m.passengers();
            bookings += m.bookings();
            if (m.bookings() > 0) {
                occupancySum += m.occupancyPercent();
                occupancyCount++;
            }
            if (t.getDepartureTime().isAfter(now)) {
                upcoming.add(new TripOccupancy(t.getId(), t.getRoute().getName() + ", " + t.getBus().getName(),
                        t.getDepartureTime(), m.occupancyPercent(), m.passengers(), t.getBus().getSeats().size()));
            }
        }
        upcoming.sort(Comparator.comparing(TripOccupancy::departureTime));
        int upcomingCount = upcoming.size();
        if (upcoming.size() > 8) {
            upcoming = upcoming.subList(0, 8);
        }

        // revenue per day for the last 14 days, by confirmation date
        ZoneId zone = clock.getZone();
        LocalDate today = LocalDate.now(clock);
        Map<LocalDate, BigDecimal> revByDay = new TreeMap<>();
        Map<LocalDate, Set<Long>> bookingsByDay = new HashMap<>();
        for (int i = 13; i >= 0; i--) {
            revByDay.put(today.minusDays(i), BigDecimal.ZERO);
        }
        for (BookingLeg l : allLegs) {
            Instant confirmedAt = l.getBooking().getConfirmedAt();
            if (confirmedAt == null) {
                continue;
            }
            LocalDate d = confirmedAt.atZone(zone).toLocalDate();
            if (revByDay.containsKey(d)) {
                revByDay.merge(d, l.getFare(), BigDecimal::add);
                bookingsByDay.computeIfAbsent(d, k -> new HashSet<>()).add(l.getBooking().getId());
            }
        }
        List<DailyRevenue> daily = revByDay.entrySet().stream()
                .map(e -> new DailyRevenue(e.getKey(), e.getValue(), bookingsByDay.getOrDefault(e.getKey(), Set.of()).size()))
                .toList();

        // most requested journeys (boarding → dropping)
        Map<String, Set<String>> journeyPassengers = new HashMap<>();
        for (BookingLeg l : allLegs) {
            Booking b = l.getBooking();
            String key = b.getFromStop().getCity() + " → " + b.getToStop().getCity();
            journeyPassengers.computeIfAbsent(key, k -> new HashSet<>()).add(b.getId() + ":" + l.getPassengerIndex());
        }
        List<JourneyDemand> topJourneys = journeyPassengers.entrySet().stream()
                .map(e -> new JourneyDemand(e.getKey(), e.getValue().size()))
                .sorted(Comparator.comparingInt(JourneyDemand::passengers).reversed())
                .limit(6).collect(Collectors.toList());

        double avgOccupancy = occupancyCount == 0 ? 0 : Math.round(occupancySum * 10 / occupancyCount) / 10.0;
        return new OperatorDashboard(operator.getCompanyName(), operator.isApproved(), buses, upcomingCount, bookings,
                passengers, revenue, reuseRevenue, reusedSeats, avgOccupancy, daily, upcoming, topJourneys);
    }

    // ------------------------------------------------------------------ helpers

    private Trip ownedTrip(Long operatorId, Long tripId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> ApiException.notFound("Trip"));
        if (!trip.getBus().getOperator().getId().equals(operatorId)) {
            throw ApiException.forbidden("This trip does not belong to you");
        }
        return trip;
    }

    private OperatorTripResponse toResponse(Trip t, List<BookingLeg> confirmedLegs) {
        TripMetrics m = TripMetrics.of(t, confirmedLegs, fareCalculator);
        Route r = t.getRoute();
        return new OperatorTripResponse(t.getId(), r.getName(), r.getId(), t.getBus().getName(), t.getBus().getId(),
                t.getBus().getRegistrationNumber(), t.getDepartureTime(), t.timeAt(r.lastSequence()), t.getFarePerKm(),
                t.getStatus(), t.getBus().getSeats().size(), m.bookings(), m.passengers(), m.revenue(),
                m.occupancyPercent(), m.reusedSeats());
    }
}
