package com.smartseat.bus;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

/**
 * A photo of a bus, outside or inside. Uploaded photos are stored on disk (fileName); demo photos can point
 * at an external URL instead. {@link #publicUrl()} gives the browser one URL either way.
 */
@Entity
@Table(name = "bus_photos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusPhoto extends BaseEntity {

    public enum Kind { EXTERIOR, INTERIOR }

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bus_id")
    private Bus bus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Kind kind;

    /** Name of the uploaded file inside the uploads folder (random UUID, never user input). */
    private String fileName;

    /** For seeded demo photos hosted elsewhere. */
    @Column(length = 500)
    private String externalUrl;

    @Column(length = 120)
    private String caption;

    /** Photographer credit for third-party photos. */
    @Column(length = 120)
    private String credit;

    @Column(nullable = false)
    private int sortOrder;

    public String publicUrl() {
        return externalUrl != null ? externalUrl : "/api/media/" + fileName;
    }
}
