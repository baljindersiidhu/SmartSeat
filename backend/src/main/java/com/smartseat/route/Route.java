package com.smartseat.route;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * An ordered list of stops. A journey between stop i and stop j (i < j) occupies
 * the segments [i, j) of the route, which is what the allocation engine works with.
 */
@Entity
@Table(name = "routes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Route extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String name;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    @Builder.Default
    @OneToMany(mappedBy = "route", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sequence ASC")
    private List<RouteStop> stops = new ArrayList<>();

    public RouteStop stopAt(int sequence) {
        return stops.stream().filter(s -> s.getSequence() == sequence).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No stop at sequence " + sequence));
    }

    public RouteStop findStop(Long stopId) {
        return stops.stream().filter(s -> s.getStop().getId().equals(stopId)).findFirst().orElse(null);
    }

    public int lastSequence() {
        return stops.isEmpty() ? -1 : stops.get(stops.size() - 1).getSequence();
    }
}
