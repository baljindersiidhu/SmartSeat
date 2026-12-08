package com.smartseat.trip;

import com.smartseat.bus.Bus;
import com.smartseat.common.BaseEntity;
import com.smartseat.route.Route;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One scheduled run of a bus over a route, starting at `departureTime` from the first stop. */
@Entity
@Table(name = "trips", indexes = @Index(columnList = "departure_time"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Trip extends BaseEntity {

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "route_id")
    private Route route;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "bus_id")
    private Bus bus;

    @Column(nullable = false)
    private LocalDateTime departureTime;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal farePerKm;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(nullable = false)
    private TripStatus status = TripStatus.SCHEDULED;

    /** Optimistic lock for concurrent edits by the operator (status changes etc.). */
    @Version
    private Long version;

    public LocalDateTime timeAt(int sequence) {
        return departureTime.plusMinutes(route.stopAt(sequence).getMinutesFromStart());
    }
}
