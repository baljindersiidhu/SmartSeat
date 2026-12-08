package com.smartseat.payment;

/** Abstraction over the payment provider so the booking flow does not care which one is used. */
public interface PaymentGateway {

    /** Short name sent to the frontend so it knows which checkout to open: "MOCK" or "RAZORPAY". */
    String name();

    /** Public key the frontend needs for checkout (Razorpay key id); null for mock. */
    String publicKey();

    /** Creates an order with the provider and returns its id. */
    String createOrder(String receipt, long amountInPaise);

    /** Verifies the signature returned to the browser after payment. */
    boolean verify(String orderId, String paymentId, String signature);
}
