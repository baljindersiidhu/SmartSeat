package com.smartseat.operator;

import com.smartseat.booking.BookingLeg;
import com.smartseat.trip.FareCalculator;
import com.smartseat.trip.Trip;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Business metrics for one trip, computed from its confirmed legs.
 *
 * <p>"Reuse revenue" is the money a traditional booking system would have left on the table: for every seat
 * sold to more than one booking, everything except the single most valuable booking on that seat.</p>
 */
public record TripMetrics(int bookings, int passengers, BigDecimal revenue, double occupancyPercent,
                          int reusedSeats, BigDecimal reuseRevenue) {

    public static TripMetrics of(Trip trip, List<BookingLeg> confirmedLegs, FareCalculator fares) {
        Set<Long> bookingIds = new HashSet<>();
        Set<String> passengers = new HashSet<>();
        BigDecimal revenue = BigDecimal.ZERO;
        long seatKm = 0;
        Map<Long, Map<Long, BigDecimal>> fareBySeatAndBooking = new HashMap<>();

        for (BookingLeg l : confirmedLegs) {
            Long bookingId = l.getBooking().getId();
            bookingIds.add(bookingId);
            passengers.add(bookingId + ":" + l.getPassengerIndex());
            revenue = revenue.add(l.getFare());
            seatKm += fares.distanceKm(trip, l.getFromSeq(), l.getToSeq());
            fareBySeatAndBooking.computeIfAbsent(l.getSeat().getId(), k -> new HashMap<>())
                    .merge(bookingId, l.getFare(), BigDecimal::add);
        }

        int reusedSeats = 0;
        BigDecimal reuseRevenue = BigDecimal.ZERO;
        for (Map<Long, BigDecimal> perBooking : fareBySeatAndBooking.values()) {
            if (perBooking.size() > 1) {
                reusedSeats++;
                BigDecimal sum = perBooking.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal max = Collections.max(perBooking.values());
                reuseRevenue = reuseRevenue.add(sum.subtract(max));
            }
        }

        int seats = trip.getBus().getSeats().size();
        int routeKm = trip.getRoute().stopAt(trip.getRoute().lastSequence()).getDistanceKm();
        double occupancy = seats == 0 || routeKm == 0 ? 0 : Math.round(seatKm * 1000.0 / ((long) seats * routeKm)) / 10.0;
        return new TripMetrics(bookingIds.size(), passengers.size(), revenue, occupancy, reusedSeats, reuseRevenue);
    }

    public static Map<Long, List<BookingLeg>> groupByTrip(List<BookingLeg> legs) {
        return legs.stream().collect(Collectors.groupingBy(l -> l.getBooking().getTrip().getId()));
    }
}
