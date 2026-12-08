package com.smartseat.booking;

import com.smartseat.booking.BookingDtos.*;
import com.smartseat.payment.PaymentService;
import com.smartseat.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final PaymentService paymentService;

    /** Step 1: hold seats (10 minutes) while the passenger pays. */
    @PostMapping("/hold")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PASSENGER')")
    public BookingResponse hold(@Valid @RequestBody HoldRequest req) {
        return bookingService.hold(CurrentUser.id(), req);
    }

    @GetMapping("/me")
    public List<BookingResponse> mine() {
        return bookingService.myBookings(CurrentUser.id());
    }

    @GetMapping("/{id}")
    public BookingResponse get(@PathVariable("id") Long id) {
        return bookingService.get(CurrentUser.id(), id);
    }

    @GetMapping("/pnr/{pnr}")
    public BookingResponse byPnr(@PathVariable("pnr") String pnr) {
        return bookingService.byPnr(pnr);
    }

    @PostMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable("id") Long id) {
        BookingResponse res = bookingService.cancel(CurrentUser.id(), id);
        paymentService.markRefunded(id);
        return res;
    }
}
