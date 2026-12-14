package com.smartseat.trip;

import com.smartseat.booking.BookingLeg;
import com.smartseat.booking.BookingLegRepository;
import com.smartseat.booking.engine.SegmentAllocationEngine;
import com.smartseat.booking.engine.SegmentAllocationEngine.Leg;
import com.smartseat.booking.engine.SegmentAllocationEngine.Occupancy;
import com.smartseat.bus.Bus;
import com.smartseat.bus.BusDtos.PhotoResponse;
import com.smartseat.bus.BusPhoto;
import com.smartseat.bus.Seat;
import com.smartseat.common.ApiException;
import com.smartseat.route.Route;
import com.smartseat.route.RouteDtos.StopResponse;
import com.smartseat.route.RouteRepository;
import com.smartseat.route.RouteStop;
import com.smartseat.trip.TripDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TripService {
    private final Clock clock;

    private final TripRepository tripRepository;
    private final RouteRepository routeRepository;
    private final BookingLegRepository legRepository;
    private final FareCalculator fareCalculator;

    // ------------------------------------------------------------------ search

    @Transactional(readOnly = true)
    public List<TripSearchResult> search(Long fromStopId, Long toStopId, LocalDate date, int passengers) {
        if (fromStopId.equals(toStopId)) {
            throw ApiException.badRequest("Origin and destination must be different");
        }
        int pax = Math.max(1, passengers);
        List<Route> routes = routeRepository.findServing(fromStopId, toStopId);
        if (routes.isEmpty()) {
            return List.of();
        }
        // A trip may leave its origin the day before and reach the boarding stop on `date`.
        List<Trip> trips = tripRepository.findScheduled(routes.stream().map(Route::getId).toList(),
                date.minusDays(1).atStartOfDay(), date.plusDays(1).atStartOfDay());

        LocalDateTime now = LocalDateTime.now(clock);
        List<Trip> matching = new ArrayList<>();
        for (Trip t : trips) {
            RouteStop from = t.getRoute().findStop(fromStopId);
            LocalDateTime boardAt = t.getDepartureTime().plusMinutes(from.getMinutesFromStart());
            if (boardAt.toLocalDate().equals(date) && boardAt.isAfter(now)) {
                matching.add(t);
            }
        }
        if (matching.isEmpty()) {
            return List.of();
        }

        Map<Long, List<BookingLeg>> legsByTrip = legRepository
                .findActiveLegsForTrips(matching.stream().map(Trip::getId).toList(), Instant.now())
                .stream().collect(Collectors.groupingBy(l -> l.getBooking().getTrip().getId()));

        List<TripSearchResult> results = new ArrayList<>();
        for (Trip t : matching) {
            RouteStop from = t.getRoute().findStop(fromStopId);
            RouteStop to = t.getRoute().findStop(toStopId);
            SegmentAllocationEngine engine = buildEngine(t, legsByTrip.getOrDefault(t.getId(), List.of()));
            int available = engine.availableSeats(from.getSequence(), to.getSequence()).size();
            boolean smart = available < pax && !engine.smartPlan(from.getSequence(), to.getSequence(), pax).isEmpty();
            Bus bus = t.getBus();
            LocalDateTime departAt = t.getDepartureTime().plusMinutes(from.getMinutesFromStart());
            LocalDateTime arriveAt = t.getDepartureTime().plusMinutes(to.getMinutesFromStart());
            results.add(new TripSearchResult(t.getId(), t.getRoute().getName(), bus.getName(), bus.getBusType(),
                    bus.getOperator().getCompanyName(), amenities(bus), StopResponse.from(from.getStop()),
                    StopResponse.from(to.getStop()), departAt, arriveAt,
                    to.getMinutesFromStart() - from.getMinutesFromStart(),
                    to.getDistanceKm() - from.getDistanceKm(),
                    fareCalculator.journeyFare(t, from.getSequence(), to.getSequence()),
                    available, bus.getSeats().size(), smart, bus.getOperator().getBrandColor(), coverPhoto(bus),
                    bus.getPhotos().size()));
        }
        results.sort(Comparator.comparing(TripSearchResult::departAt));
        return results;
    }

    // ------------------------------------------------------------------ seat map

    @Transactional(readOnly = true)
    public SeatMapResponse seatMap(Long tripId, Long fromStopId, Long toStopId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> ApiException.notFound("Trip"));
        int[] range = resolveRange(trip, fromStopId, toStopId);
        int fromSeq = range[0];
        int toSeq = range[1];
        SegmentAllocationEngine engine = buildEngine(trip, legRepository.findActiveLegs(tripId, Instant.now()));

        List<SeatView> seats = new ArrayList<>();
        int availableCount = 0;
        for (Seat s : trip.getBus().getSeats()) {
            TripDtos.SeatStatus status;
            if (engine.isFree(s.getId(), fromSeq, toSeq)) {
                status = TripDtos.SeatStatus.AVAILABLE;
                availableCount++;
            } else if (engine.isPartiallyFree(s.getId(), fromSeq, toSeq)) {
                status = TripDtos.SeatStatus.PARTIAL;
            } else {
                status = TripDtos.SeatStatus.BOOKED;
            }
            seats.add(new SeatView(s.getId(), s.getSeatNumber(), s.getRowIndex(), s.getColumnIndex(), s.isWindow(),
                    status, engine.occupiedRanges(s.getId())));
        }

        Route route = trip.getRoute();
        List<SegmentView> segments = new ArrayList<>();
        for (int i = 0; i < route.lastSequence(); i++) {
            segments.add(new SegmentView(i, route.stopAt(i).getStop().getName(), route.stopAt(i + 1).getStop().getName()));
        }
        List<PlanLeg> plan = availableCount == 0 ? toPlanLegs(trip, engine.smartPlan(fromSeq, toSeq)) : List.of();
        Bus bus = trip.getBus();
        return new SeatMapResponse(trip.getId(), route.getName(), bus.getName(), bus.getBusType(),
                bus.getOperator().getCompanyName(), amenities(bus), stopPoint(trip, fromSeq), stopPoint(trip, toSeq),
                route.getStops().stream().map(rs -> stopPoint(trip, rs.getSequence())).toList(),
                segments, seats, fareCalculator.journeyFare(trip, fromSeq, toSeq), availableCount, plan,
                bus.getOperator().getBrandColor(), bus.getOperator().getTagline(),
                bus.getPhotos().stream().map(PhotoResponse::from).toList());
    }

    @Transactional(readOnly = true)
    public SmartPlanResponse smartPlan(Long tripId, Long fromStopId, Long toStopId, int passengers) {
        if (passengers < 1 || passengers > 6) {
            throw ApiException.badRequest("You can book for 1 to 6 passengers at a time");
        }
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> ApiException.notFound("Trip"));
        int[] range = resolveRange(trip, fromStopId, toStopId);
        SegmentAllocationEngine engine = buildEngine(trip, legRepository.findActiveLegs(tripId, Instant.now()));
        List<List<Leg>> plans = engine.smartPlan(range[0], range[1], passengers);
        return new SmartPlanResponse(!plans.isEmpty(), passengers,
                plans.stream().map(p -> toPlanLegs(trip, p)).toList(),
                fareCalculator.journeyFare(trip, range[0], range[1]));
    }

    // ------------------------------------------------------------------ helpers (shared with bookings)

    public SegmentAllocationEngine buildEngine(Trip trip, Collection<BookingLeg> activeLegs) {
        List<Long> seatIds = trip.getBus().getSeats().stream().map(Seat::getId).toList();
        List<Occupancy> occ = activeLegs.stream()
                .map(l -> new Occupancy(l.getSeat().getId(), l.getFromSeq(), l.getToSeq())).toList();
        return new SegmentAllocationEngine(seatIds, trip.getRoute().lastSequence(), occ);
    }

    /** Returns [fromSeq, toSeq] for two stop ids, validating direction. */
    public int[] resolveRange(Trip trip, Long fromStopId, Long toStopId) {
        RouteStop from = trip.getRoute().findStop(fromStopId);
        RouteStop to = trip.getRoute().findStop(toStopId);
        if (from == null || to == null) {
            throw ApiException.badRequest("This bus does not stop at the selected stops");
        }
        if (from.getSequence() >= to.getSequence()) {
            throw ApiException.badRequest("Destination must come after the boarding point on this route");
        }
        return new int[]{from.getSequence(), to.getSequence()};
    }

    public StopPoint stopPoint(Trip trip, int seq) {
        RouteStop rs = trip.getRoute().stopAt(seq);
        return new StopPoint(seq, StopResponse.from(rs.getStop()), trip.timeAt(seq), rs.getDistanceKm());
    }

    private List<PlanLeg> toPlanLegs(Trip trip, List<Leg> legs) {
        Map<Long, Seat> seats = trip.getBus().getSeats().stream().collect(Collectors.toMap(Seat::getId, Function.identity()));
        Route route = trip.getRoute();
        return legs.stream().map(l -> new PlanLeg(l.seatId(), seats.get(l.seatId()).getSeatNumber(), l.fromSeq(),
                l.toSeq(), route.stopAt(l.fromSeq()).getStop().getName(), route.stopAt(l.toSeq()).getStop().getName(),
                fareCalculator.distanceKm(trip, l.fromSeq(), l.toSeq()))).toList();
    }

    /** First exterior photo, or any photo, for result cards. */
    private static String coverPhoto(Bus bus) {
        return bus.getPhotos().stream()
                .sorted(Comparator.comparing((BusPhoto p) -> p.getKind() != BusPhoto.Kind.EXTERIOR).thenComparingInt(BusPhoto::getSortOrder))
                .map(BusPhoto::publicUrl).findFirst().orElse(null);
    }

    public static List<String> amenities(Bus bus) {
        if (bus.getAmenities() == null || bus.getAmenities().isBlank()) {
            return List.of();
        }
        return Arrays.stream(bus.getAmenities().split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
