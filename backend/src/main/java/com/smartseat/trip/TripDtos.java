package com.smartseat.trip;

import com.smartseat.bus.BusDtos.PhotoResponse;
import com.smartseat.bus.BusType;
import com.smartseat.route.RouteDtos.StopResponse;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class TripDtos {

    private TripDtos() {
    }

    public record TripSearchResult(Long tripId, String routeName, String busName, BusType busType, String operatorName,
                                   List<String> amenities, StopResponse fromStop, StopResponse toStop,
                                   LocalDateTime departAt, LocalDateTime arriveAt, int durationMinutes,
                                   int distanceKm, BigDecimal fare, int availableSeats, int totalSeats,
                                   boolean smartPlanAvailable, String operatorColor, String coverPhotoUrl,
                                   int photoCount) {
    }

    public record SegmentView(int index, String fromStop, String toStop) {
    }

    public enum SeatStatus {
        /** Free for the passenger's whole journey. */
        AVAILABLE,
        /** Free for part of the journey only: usable through a smart plan. */
        PARTIAL,
        /** Taken for every segment of the journey. */
        BOOKED
    }

    public record SeatView(Long seatId, String seatNumber, int row, int column, boolean window, SeatStatus status,
                           List<int[]> occupiedSegments) {
    }

    public record PlanLeg(Long seatId, String seatNumber, int fromSeq, int toSeq, String fromStop, String toStop,
                          int distanceKm) {
    }

    public record StopPoint(int sequence, StopResponse stop, LocalDateTime time, int distanceKm) {
    }

    public record SeatMapResponse(Long tripId, String routeName, String busName, BusType busType, String operatorName,
                                  List<String> amenities, StopPoint from, StopPoint to, List<StopPoint> routeStops,
                                  List<SegmentView> segments, List<SeatView> seats, BigDecimal farePerPassenger,
                                  int availableCount, List<PlanLeg> smartPlan, String operatorColor,
                                  String operatorTagline, List<PhotoResponse> photos) {
    }

    public record SmartPlanResponse(boolean possible, int passengers, List<List<PlanLeg>> plans, BigDecimal farePerPassenger) {
    }

    // ---------- operator side ----------

    public record TripRequest(@NotNull Long routeId, @NotNull Long busId,
                              @NotNull @Future(message = "must be in the future") LocalDateTime departureTime,
                              @NotNull @DecimalMin(value = "0.5") @DecimalMax(value = "20") BigDecimal farePerKm) {
    }

    public record OperatorTripResponse(Long id, String routeName, Long routeId, String busName, Long busId,
                                       String busRegistration, LocalDateTime departureTime, LocalDateTime arrivalTime,
                                       BigDecimal farePerKm, TripStatus status, int totalSeats, int bookings,
                                       int passengers, BigDecimal revenue, double occupancyPercent,
                                       int reusedSeats) {
    }

    public record ManifestEntry(String pnr, String passengerName, int age, String gender, String seatNumber,
                                String boardAt, String dropAt, String bookingStatus, String contactPhone) {
    }
}
