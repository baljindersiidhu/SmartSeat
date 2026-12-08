package com.smartseat.operator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class OperatorDtos {

    private OperatorDtos() {
    }

    public record DailyRevenue(LocalDate date, BigDecimal revenue, int bookings) {
    }

    public record TripOccupancy(Long tripId, String label, LocalDateTime departureTime, double occupancyPercent,
                                int passengers, int totalSeats) {
    }

    public record JourneyDemand(String journey, int passengers) {
    }

    public record OperatorDashboard(String companyName, boolean approved, int buses, int upcomingTrips,
                                    int confirmedBookings, int passengers, BigDecimal totalRevenue,
                                    BigDecimal reuseRevenue, int reusedSeats, double averageOccupancy,
                                    List<DailyRevenue> revenueByDay, List<TripOccupancy> upcomingOccupancy,
                                    List<JourneyDemand> topJourneys) {
    }
}
