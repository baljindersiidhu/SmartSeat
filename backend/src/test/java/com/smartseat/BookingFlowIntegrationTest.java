package com.smartseat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end flow against the seeded demo data (in-memory H2):
 * search → seat map → hold → pay → the same seat can be resold for a non-overlapping segment only.
 */
@SpringBootTest
@AutoConfigureMockMvc
class BookingFlowIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    long chd, ldh, asr;

    @BeforeEach
    void loadStops() throws Exception {
        JsonNode stops = getJson("/api/stops", null);
        for (JsonNode s : stops) {
            switch (s.get("code").asText()) {
                case "CHD" -> chd = s.get("id").asLong();
                case "LDH" -> ldh = s.get("id").asLong();
                case "ASR" -> asr = s.get("id").asLong();
                default -> { }
            }
        }
    }

    @Test
    void segmentResaleAndOverlapProtection() throws Exception {
        String alice = login("passenger@smartseat.in", "passenger123");
        String bob = login("rider1@smartseat.in", "passenger123");
        String date = LocalDate.now().plusDays(3).toString();

        JsonNode results = getJson("/api/trips/search?from=" + chd + "&to=" + asr + "&date=" + date, null);
        assertTrue(results.size() > 0, "seeded trips should be found");
        long tripId = results.get(0).get("tripId").asLong();

        JsonNode map = getJson("/api/trips/" + tripId + "/seats?from=" + chd + "&to=" + ldh, null);
        long seatId = map.get("seats").get(0).get("seatId").asLong();

        // Alice: Chandigarh → Ludhiana on seat 1, then pays
        JsonNode held = postJson("/api/bookings/hold", alice, Map.of("tripId", tripId, "fromStopId", chd, "toStopId", ldh,
                "passengers", new Object[]{Map.of("name", "Alice", "age", 25, "gender", "FEMALE", "seatId", seatId)}), 201);
        assertEquals("HELD", held.get("status").asText());
        JsonNode order = postJson("/api/payments/order", alice, Map.of("bookingId", held.get("id").asLong()), 200);
        assertEquals("MOCK", order.get("provider").asText());
        JsonNode paid = postJson("/api/payments/verify", alice, Map.of("orderId", order.get("orderId").asText(),
                "paymentId", "pay_mock_test123"), 200);
        assertEquals("CONFIRMED", paid.get("status").asText());

        // Bob cannot take the same seat Chandigarh → Amritsar (overlaps)...
        postJson("/api/bookings/hold", bob, Map.of("tripId", tripId, "fromStopId", chd, "toStopId", asr,
                "passengers", new Object[]{Map.of("name", "Bob", "age", 30, "gender", "MALE", "seatId", seatId)}), 409);

        // ...but can take it Ludhiana → Amritsar.
        JsonNode bobHold = postJson("/api/bookings/hold", bob, Map.of("tripId", tripId, "fromStopId", ldh, "toStopId", asr,
                "passengers", new Object[]{Map.of("name", "Bob", "age", 30, "gender", "MALE", "seatId", seatId)}), 201);
        assertEquals("HELD", bobHold.get("status").asText());

        // Operators cannot book as passengers
        String operator = login("operator@smartseat.in", "operator123");
        postJson("/api/bookings/hold", operator, Map.of("tripId", tripId, "fromStopId", ldh, "toStopId", asr,
                "passengers", new Object[]{Map.of("name", "X", "age", 30, "gender", "MALE", "seatId", seatId)}), 403);
    }

    @Test
    void smartPlanIsOfferedWhenNoSeatIsFreeEndToEnd() throws Exception {
        String date = LocalDate.now().plusDays(2).toString();
        JsonNode results = getJson("/api/trips/search?from=" + chd + "&to=" + asr + "&date=" + date, null);
        JsonNode volvo = null;
        for (JsonNode r : results) {
            if (r.get("availableSeats").asInt() == 0) {
                volvo = r;
            }
        }
        assertNotNull(volvo, "the seeded full trip should have no end-to-end seat");
        assertTrue(volvo.get("smartPlanAvailable").asBoolean());

        long tripId = volvo.get("tripId").asLong();
        JsonNode plan = getJson("/api/trips/" + tripId + "/smart-plan?from=" + chd + "&to=" + asr + "&passengers=1", null);
        assertTrue(plan.get("possible").asBoolean());
        assertEquals(2, plan.get("plans").get(0).size(), "one seat change at Ludhiana");
    }

    @Test
    void protectedEndpointsNeedLogin() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/bookings/me")).andExpect(status().isUnauthorized());
        String passenger = login("passenger@smartseat.in", "passenger123");
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/admin/stats").header("Authorization", "Bearer " + passenger))
                .andExpect(status().isForbidden());
    }

    // ---------------------------------------------------------------- helpers

    private String login(String email, String password) throws Exception {
        return postJson("/api/auth/login", null, Map.of("email", email, "password", password), 200).get("token").asText();
    }

    private JsonNode getJson(String url, String token) throws Exception {
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url);
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        MvcResult res = mvc.perform(req).andExpect(status().isOk()).andReturn();
        return json.readTree(res.getResponse().getContentAsString());
    }

    private JsonNode postJson(String url, String token, Object body, int expectedStatus) throws Exception {
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(url)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        MvcResult res = mvc.perform(req).andExpect(status().is(expectedStatus)).andReturn();
        String content = res.getResponse().getContentAsString();
        return content.isEmpty() ? json.nullNode() : json.readTree(content);
    }
}
