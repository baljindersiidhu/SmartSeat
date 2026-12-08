package com.smartseat.notification;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class EmailTemplatesTest {

    private TicketData sample(String passengerName) {
        LocalDateTime dep = LocalDateTime.of(2026, 12, 9, 7, 0);
        return new TicketData(7L, 9L, "SSK7Q2M9PX", "aman@example.com", "Aman Sharma",
                "Chandigarh", "Chandigarh ISBT Sector 43", "Amritsar", "Amritsar ISBT",
                dep, dep.plusMinutes(315), 240, "Five Rivers Travels", "Volvo 9600", "PB10AB1234",
                new BigDecimal("1008.00"), true,
                List.of(new TicketData.Passenger(passengerName, 24, "31"),
                        new TicketData.Passenger("Simran Kaur", 23, "17 to Ludhiana, then 3")),
                "http://localhost:5173/bookings/7");
    }

    @Test
    void confirmationContainsTheTicketDetails() {
        EmailTemplates.Rendered email = EmailTemplates.confirmation(sample("Aman Sharma"));
        assertTrue(email.subject().contains("SSK7Q2M9PX"));
        assertTrue(email.subject().contains("Chandigarh to Amritsar"));
        assertTrue(email.html().contains("cid:qr"), "QR is embedded inline");
        assertTrue(email.html().contains("07:00") && email.html().contains("12:15"));
        assertTrue(email.html().contains("seat change"));
        assertTrue(email.html().contains("http://localhost:5173/bookings/7"));
        assertTrue(email.text().contains("PNR: SSK7Q2M9PX"), "plain-text fallback");
    }

    @Test
    void userInputIsEscaped() {
        String html = EmailTemplates.confirmation(sample("<script>alert(1)</script>")).html();
        assertFalse(html.contains("<script>"));
        assertTrue(html.contains("&lt;script&gt;"));
    }

    @Test
    void cancellationMentionsRefundAndWhoCancelled() {
        EmailTemplates.Rendered byOperator = EmailTemplates.cancellation(sample("Aman"), true);
        assertTrue(byOperator.subject().startsWith("Your trip was cancelled by the operator"));
        assertTrue(byOperator.html().contains("Five Rivers Travels has cancelled"));
        assertTrue(byOperator.html().contains("1,008"));
        assertTrue(EmailTemplates.cancellation(sample("Aman"), false).html().contains("as you asked"));
    }

    @Test
    void qrCodeIsAPng() {
        byte[] png = QrCodes.png(QrCodes.ticketContent("SSK7Q2M9PX", 9L), 200);
        assertEquals((byte) 0x89, png[0]);
        assertEquals('P', png[1]);
    }
}
