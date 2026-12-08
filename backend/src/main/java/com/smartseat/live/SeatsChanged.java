package com.smartseat.live;

import com.smartseat.booking.Booking;

import java.time.Instant;
import java.util.List;

/**
 * Pushed to everyone watching a trip's seat map at /topic/trips/{tripId}.
 * Published as an application event inside the booking transaction and broadcast only after commit.
 *
 * @param action HELD, BOOKED, RELEASED or TRIP_CANCELLED
 * @param legs   which seats changed, and for which stretch of the route
 */
public record SeatsChanged(Long tripId, String action, List<Leg> legs, String fromCity, String toCity, Instant at) {

    public record Leg(String seatNumber, int fromSeq, int toSeq) {
    }

    public static SeatsChanged of(Booking b, String action) {
        List<Leg> legs = b.getLegs().stream()
                .map(l -> new Leg(l.getSeat().getSeatNumber(), l.getFromSeq(), l.getToSeq()))
                .toList();
        return new SeatsChanged(b.getTrip().getId(), action, legs, b.getFromStop().getCity(), b.getToStop().getCity(),
                Instant.now());
    }

    public static SeatsChanged tripCancelled(Long tripId) {
        return new SeatsChanged(tripId, "TRIP_CANCELLED", List.of(), null, null, Instant.now());
    }
}
