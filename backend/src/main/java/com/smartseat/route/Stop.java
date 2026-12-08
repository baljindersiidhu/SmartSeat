package com.smartseat.route;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/** A physical boarding / dropping point, e.g. "Ludhiana – Bus Stand". */
@Entity
@Table(name = "stops")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Stop extends BaseEntity {

    @Column(nullable = false, unique = true)
    private String name;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false, unique = true, length = 8)
    private String code;
}
