package com.smartseat.trip;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TripRepository extends JpaRepository<Trip, Long> {

    /** Row lock so two passengers can never be allocated overlapping segments on the same seat. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Trip t where t.id = :id")
    Optional<Trip> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            select t from Trip t
            where t.route.id in :routeIds
              and t.status = com.smartseat.trip.TripStatus.SCHEDULED
              and t.departureTime between :from and :to
            order by t.departureTime
            """)
    List<Trip> findScheduled(@Param("routeIds") Collection<Long> routeIds,
                             @Param("from") LocalDateTime from,
                             @Param("to") LocalDateTime to);

    List<Trip> findByBusOperatorIdOrderByDepartureTimeDesc(Long operatorId);

    long countByStatus(TripStatus status);

    List<Trip> findByDepartureTimeGreaterThanEqual(LocalDateTime from);

    boolean existsByBusIdAndStatusAndDepartureTimeBetween(Long busId, TripStatus status,
                                                          LocalDateTime from, LocalDateTime to);
}
