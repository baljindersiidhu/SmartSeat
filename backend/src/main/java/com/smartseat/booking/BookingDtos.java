package com.smartseat.booking;

import com.smartseat.route.RouteDtos.StopResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public final class BookingDtos {

    private BookingDtos() {
    }

    /** A leg of a smart plan: sit on `seatId` from `fromStopId` to `toStopId`. */
    public record LegRequest(@NotNull Long seatId, @NotNull Long fromStopId, @NotNull Long toStopId) {
    }

    /**
     * A passenger either takes one seat for the whole journey (`seatId`) or follows a smart plan (`legs`).
     */
    public record PassengerRequest(@NotBlank @Size(max = 60) String name,
                                   @Min(1) @Max(120) int age,
                                   @NotBlank @Pattern(regexp = "MALE|FEMALE|OTHER") String gender,
                                   Long seatId,
                                   List<@Valid LegRequest> legs) {
    }

    public record HoldRequest(@NotNull Long tripId,
                              @NotNull Long fromStopId,
                              @NotNull Long toStopId,
                              @Pattern(regexp = "^$|^[0-9+ -]{7,15}$", message = "is not a valid phone number")
                              String contactPhone,
                              @NotEmpty @Size(max = 6, message = "maximum 6 passengers per booking")
                              List<@Valid PassengerRequest> passengers) {
    }

    public record LegResponse(String seatNumber, String fromStop, String toStop, int distanceKm, BigDecimal fare) {
    }

    public record PassengerResponse(String name, int age, String gender, List<LegResponse> legs) {
    }

    public record BookingResponse(Long id, String pnr, BookingStatus status, Long tripId, String routeName,
                                  String busName, String busRegistration, String operatorName,
                                  StopResponse fromStop, StopResponse toStop,
                                  LocalDateTime departAt, LocalDateTime arriveAt, int distanceKm,
                                  BigDecimal totalAmount, Instant holdExpiresAt, Instant createdAt,
                                  Instant confirmedAt, String contactPhone, boolean hasSeatChange,
                                  List<PassengerResponse> passengers) {
    }
}
