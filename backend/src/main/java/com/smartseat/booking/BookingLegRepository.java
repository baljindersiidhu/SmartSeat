package com.smartseat.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface BookingLegRepository extends JpaRepository<BookingLeg, Long> {

    /** Legs that currently block a seat: confirmed, or held and not yet expired. */
    @Query("""
            select l from BookingLeg l
            where l.booking.trip.id = :tripId
              and (l.booking.status = com.smartseat.booking.BookingStatus.CONFIRMED
                   or (l.booking.status = com.smartseat.booking.BookingStatus.HELD and l.booking.holdExpiresAt > :now))
            """)
    List<BookingLeg> findActiveLegs(@Param("tripId") Long tripId, @Param("now") Instant now);

    @Query("""
            select l from BookingLeg l
            where l.booking.trip.id in :tripIds
              and (l.booking.status = com.smartseat.booking.BookingStatus.CONFIRMED
                   or (l.booking.status = com.smartseat.booking.BookingStatus.HELD and l.booking.holdExpiresAt > :now))
            """)
    List<BookingLeg> findActiveLegsForTrips(@Param("tripIds") Collection<Long> tripIds, @Param("now") Instant now);

    @Query("""
            select l from BookingLeg l
            where l.booking.trip.id in :tripIds
              and l.booking.status = com.smartseat.booking.BookingStatus.CONFIRMED
            """)
    List<BookingLeg> findConfirmedLegsForTrips(@Param("tripIds") Collection<Long> tripIds);
}
