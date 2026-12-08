package com.smartseat.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByPnrIgnoreCase(String pnr);

    boolean existsByPnr(String pnr);

    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Booking> findByTripIdAndStatusIn(Long tripId, Collection<BookingStatus> statuses);

    List<Booking> findByTripIdInAndStatus(Collection<Long> tripIds, BookingStatus status);

    List<Booking> findByStatusAndHoldExpiresAtBefore(BookingStatus status, Instant now);

    long countByStatus(BookingStatus status);

    @Query("select sum(b.totalAmount) from Booking b where b.status = com.smartseat.booking.BookingStatus.CONFIRMED")
    BigDecimal totalConfirmedRevenue();
}
