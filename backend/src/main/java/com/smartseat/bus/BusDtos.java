package com.smartseat.bus;

import jakarta.validation.constraints.*;

import java.util.List;

public final class BusDtos {

    private BusDtos() {
    }

    public record BusRequest(@NotBlank String name,
                             @NotBlank @Pattern(regexp = "^[A-Za-z0-9 -]{4,15}$", message = "is not a valid registration")
                             String registrationNumber,
                             @NotNull BusType busType,
                             @Min(value = 4, message = "must be at least 4") @Max(value = 60, message = "must be at most 60")
                             int totalSeats,
                             String amenities) {
    }

    public record PhotoResponse(Long id, BusPhoto.Kind kind, String url, String caption, String credit) {
        public static PhotoResponse from(BusPhoto p) {
            return new PhotoResponse(p.getId(), p.getKind(), p.publicUrl(), p.getCaption(), p.getCredit());
        }
    }

    public record BusResponse(Long id, String name, String registrationNumber, BusType busType, int totalSeats,
                              String amenities, List<PhotoResponse> photos) {
        public static BusResponse from(Bus b) {
            return new BusResponse(b.getId(), b.getName(), b.getRegistrationNumber(), b.getBusType(),
                    b.getSeats().size(), b.getAmenities(), b.getPhotos().stream().map(PhotoResponse::from).toList());
        }
    }
}
