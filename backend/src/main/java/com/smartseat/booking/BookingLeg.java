package com.smartseat.booking;

import com.smartseat.bus.Seat;
import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * One passenger sitting on one seat for the route segments [fromSeq, toSeq).
 * A normal booking has one leg per passenger. A "smart plan" booking can have
 * several consecutive legs for the same passenger on different seats.
 */
@Entity
@Table(name = "booking_legs", indexes = @Index(columnList = "seat_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingLeg extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "seat_id")
    private Seat seat;

    @Column(nullable = false)
    private int passengerIndex;

    @Column(nullable = false)
    private String passengerName;

    @Column(nullable = false)
    private int passengerAge;

    @Column(nullable = false, length = 10)
    private String passengerGender;

    @Column(nullable = false)
    private int fromSeq;

    @Column(nullable = false)
    private int toSeq;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal fare;
}
