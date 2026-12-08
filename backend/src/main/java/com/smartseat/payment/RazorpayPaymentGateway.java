package com.smartseat.payment;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

/**
 * Razorpay integration (test mode keys work). Enable with app.payment.provider=razorpay and set
 * RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET.
 */
@Component
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "razorpay")
public class RazorpayPaymentGateway implements PaymentGateway {

    private final String keyId;
    private final String keySecret;
    private final RestClient client;

    public RazorpayPaymentGateway(@Value("${app.payment.razorpay.key-id}") String keyId,
                                  @Value("${app.payment.razorpay.key-secret}") String keySecret) {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new IllegalStateException("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set when provider=razorpay");
        }
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.client = RestClient.builder()
                .baseUrl("https://api.razorpay.com/v1")
                .defaultHeaders(h -> h.setBasicAuth(keyId, keySecret))
                .build();
    }

    @Override
    public String name() {
        return "RAZORPAY";
    }

    @Override
    public String publicKey() {
        return keyId;
    }

    @Override
    public String createOrder(String receipt, long amountInPaise) {
        JsonNode res = client.post().uri("/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("amount", amountInPaise, "currency", "INR", "receipt", receipt))
                .retrieve()
                .body(JsonNode.class);
        if (res == null || !res.hasNonNull("id")) {
            throw new IllegalStateException("Razorpay did not return an order id");
        }
        return res.get("id").asText();
    }

    /** Razorpay signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret), hex encoded. */
    @Override
    public boolean verify(String orderId, String paymentId, String signature) {
        if (signature == null) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8));
            String expectedHex = HexFormat.of().formatHex(expected);
            return MessageDigest.isEqual(expectedHex.getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }
}
