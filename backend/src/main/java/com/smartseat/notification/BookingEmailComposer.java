package com.smartseat.notification;

import com.smartseat.booking.Booking;
import com.smartseat.booking.BookingDtos.BookingResponse;
import com.smartseat.booking.BookingDtos.LegResponse;
import com.smartseat.booking.BookingRepository;
import com.smartseat.booking.BookingService;
import com.smartseat.common.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Loads a booking in its own read-only transaction and flattens it into {@link TicketData}. */
@Component
@RequiredArgsConstructor
public class BookingEmailComposer {

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Transactional(readOnly = true)
    public TicketData load(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
        BookingResponse b = bookingService.toResponse(booking);
        List<TicketData.Passenger> passengers = b.passengers().stream()
                .map(p -> new TicketData.Passenger(p.name(), p.age(), seats(p.legs())))
                .toList();
        String base = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        return new TicketData(b.id(), b.tripId(), b.pnr(), booking.getUser().getEmail(), booking.getUser().getFullName(),
                b.fromStop().city(), b.fromStop().name(), b.toStop().city(), b.toStop().name(),
                b.departAt(), b.arriveAt(), b.distanceKm(), b.operatorName(), b.busName(), b.busRegistration(),
                b.totalAmount(), b.hasSeatChange(), passengers, base + "/bookings/" + b.id());
    }

    /** "14", or "17 to Ludhiana, then 3" for a seat-change plan. */
    private static String seats(List<LegResponse> legs) {
        if (legs.size() == 1) {
            return legs.get(0).seatNumber();
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < legs.size(); i++) {
            LegResponse l = legs.get(i);
            if (i > 0) {
                sb.append(", then ");
            }
            sb.append(l.seatNumber());
            if (i < legs.size() - 1) {
                sb.append(" to ").append(l.toStop().split(" ")[0]);
            }
        }
        return sb.toString();
    }
}
