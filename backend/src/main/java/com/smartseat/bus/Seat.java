package com.smartseat.bus;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/**
 * A physical seat. Layout is 2 + 2: columns 0,1 on the left, aisle, columns 2,3 on the right.
 */
@Entity
@Table(name = "seats", uniqueConstraints = @UniqueConstraint(columnNames = {"bus_id", "seat_number"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Seat extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bus_id")
    private Bus bus;

    @Column(name = "seat_number", nullable = false, length = 8)
    private String seatNumber;

    @Column(name = "row_index", nullable = false)
    private int rowIndex;

    @Column(name = "column_index", nullable = false)
    private int columnIndex;

    public boolean isWindow() {
        return columnIndex == 0 || columnIndex == 3;
    }
}
