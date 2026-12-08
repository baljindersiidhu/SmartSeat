package com.smartseat.route;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "route_stops",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"route_id", "stop_order"}),
                @UniqueConstraint(columnNames = {"route_id", "stop_id"})
        })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteStop extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id")
    private Route route;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "stop_id")
    private Stop stop;

    /** 0-based position of the stop on the route. */
    @Column(name = "stop_order", nullable = false)
    private int sequence;

    /** Distance from the first stop, used for fare calculation. */
    @Column(nullable = false)
    private int distanceKm;

    /** Minutes after departure from the first stop that the bus reaches this stop. */
    @Column(nullable = false)
    private int minutesFromStart;
}
