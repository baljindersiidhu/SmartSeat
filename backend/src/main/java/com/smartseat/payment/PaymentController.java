package com.smartseat.payment;

import com.smartseat.booking.BookingDtos.BookingResponse;
import com.smartseat.payment.PaymentService.*;
import com.smartseat.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /** Step 2: create a payment order for a held booking. */
    @PostMapping("/order")
    public OrderResponse createOrder(@Valid @RequestBody CreateOrderRequest req) {
        return paymentService.createOrder(CurrentUser.id(), req.bookingId());
    }

    /** Step 3: verify the payment and confirm the booking. */
    @PostMapping("/verify")
    public BookingResponse verify(@Valid @RequestBody VerifyRequest req) {
        return paymentService.verify(CurrentUser.id(), req);
    }
}
