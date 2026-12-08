package com.smartseat.user;

import com.smartseat.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    /** Only for operators: the travel company name shown to passengers. */
    private String companyName;

    /** Operator brand colour (hex, e.g. #8B1E3F) used for bus liveries in the UI. */
    @Column(length = 7)
    private String brandColor;

    /** One-line operator description shown to passengers. */
    @Column(length = 160)
    private String tagline;

    /** Operators must be approved by an admin before they can publish trips. */
    @Builder.Default
    @Column(nullable = false)
    private boolean approved = true;
}
