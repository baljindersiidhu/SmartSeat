package com.smartseat.payment;

import com.smartseat.booking.Booking;
import com.smartseat.booking.BookingDtos.BookingResponse;
import com.smartseat.booking.BookingRepository;
import com.smartseat.booking.BookingService;
import com.smartseat.booking.BookingStatus;
import com.smartseat.common.ApiException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentGateway gateway;
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final BookingService bookingService;

    public record CreateOrderRequest(@NotNull Long bookingId) {
    }

    public record OrderResponse(String provider, String keyId, String orderId, long amountInPaise, String currency,
                                String pnr, Instant holdExpiresAt) {
    }

    public record VerifyRequest(@NotBlank String orderId, @NotBlank String paymentId, String signature) {
    }

    @Transactional
    public OrderResponse createOrder(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
        if (!booking.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("This is not your booking");
        }
        if (booking.getStatus() != BookingStatus.HELD || booking.getHoldExpiresAt().isBefore(Instant.now())) {
            throw ApiException.conflict("This booking can no longer be paid for. Please select seats again.");
        }
        long paise = booking.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValueExact();
        String orderId = gateway.createOrder(booking.getPnr(), paise);
        paymentRepository.save(Payment.builder()
                .booking(booking)
                .provider(gateway.name())
                .providerOrderId(orderId)
                .amount(booking.getTotalAmount())
                .status(Payment.Status.CREATED)
                .build());
        return new OrderResponse(gateway.name(), gateway.publicKey(), orderId, paise, "INR", booking.getPnr(),
                booking.getHoldExpiresAt());
    }

    @Transactional
    public BookingResponse verify(Long userId, VerifyRequest req) {
        Payment payment = paymentRepository.findByProviderOrderId(req.orderId())
                .orElseThrow(() -> ApiException.notFound("Payment order"));
        Booking booking = payment.getBooking();
        if (!booking.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("This is not your booking");
        }
        if (payment.getStatus() == Payment.Status.SUCCESS) {
            return bookingService.toResponse(booking);
        }
        if (!gateway.verify(req.orderId(), req.paymentId(), req.signature())) {
            throw ApiException.badRequest("Payment could not be verified");
        }
        payment.setProviderPaymentId(req.paymentId());
        payment.setStatus(Payment.Status.SUCCESS);
        return bookingService.toResponse(bookingService.confirm(booking.getId()));
    }

    /** Simulated refund bookkeeping when a paid booking is cancelled. */
    @Transactional
    public void markRefunded(Long bookingId) {
        paymentRepository.findByBookingIdAndStatus(bookingId, Payment.Status.SUCCESS)
                .forEach(p -> p.setStatus(Payment.Status.REFUNDED));
    }
}
