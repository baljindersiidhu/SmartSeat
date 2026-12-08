package com.smartseat.booking;

import com.smartseat.common.BaseEntity;
import com.smartseat.route.Stop;
import com.smartseat.trip.Trip;
import com.smartseat.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bookings", indexes = @Index(columnList = "status, hold_expires_at"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking extends BaseEntity {

    @Column(nullable = false, unique = true, length = 12)
    private String pnr;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "from_stop_id")
    private Stop fromStop;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "to_stop_id")
    private Stop toStop;

    @Column(nullable = false)
    private int fromSeq;

    @Column(nullable = false)
    private int toSeq;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    private Instant holdExpiresAt;

    private Instant confirmedAt;

    private Instant cancelledAt;

    private String contactPhone;

    @Builder.Default
    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("passengerIndex ASC, fromSeq ASC")
    private List<BookingLeg> legs = new ArrayList<>();
}
