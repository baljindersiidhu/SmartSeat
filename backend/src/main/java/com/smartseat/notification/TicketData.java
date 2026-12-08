package com.smartseat.notification;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Everything an email needs, loaded inside a transaction so templates never touch lazy entities. */
public record TicketData(Long bookingId, Long tripId, String pnr, String recipientEmail, String recipientName,
                         String fromCity, String fromStop, String toCity, String toStop,
                         LocalDateTime departAt, LocalDateTime arriveAt, int distanceKm,
                         String operatorName, String busName, String busRegistration,
                         BigDecimal totalAmount, boolean hasSeatChange, List<Passenger> passengers,
                         String ticketUrl) {

    /** @param seats e.g. "14" or "17 to Ludhiana, then 3" */
    public record Passenger(String name, int age, String seats) {
    }
}
