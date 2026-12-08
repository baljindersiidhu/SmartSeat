package com.smartseat.payment;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Offline payment gateway for development and demos. Orders are created locally and any payment id
 * produced by the SmartSeat mock checkout ("pay_mock_...") is accepted.
 */
@Component
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "mock", matchIfMissing = true)
public class MockPaymentGateway implements PaymentGateway {

    @Override
    public String name() {
        return "MOCK";
    }

    @Override
    public String publicKey() {
        return null;
    }

    @Override
    public String createOrder(String receipt, long amountInPaise) {
        return "order_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }

    @Override
    public boolean verify(String orderId, String paymentId, String signature) {
        return orderId != null && orderId.startsWith("order_mock_") && paymentId != null
                && paymentId.startsWith("pay_mock_");
    }
}
