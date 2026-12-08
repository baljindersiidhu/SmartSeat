package com.smartseat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The operator and admin APIs, end to end against the seeded demo data.
 *
 * These tests share one in-memory database with the other integration tests, so they only change
 * things they create themselves (their own stops, route, bus and trip) and put back any seeded
 * data they touch (Majha Express's approval). That keeps the passenger tests' searches unaffected.
 */
@SpringBootTest
@AutoConfigureMockMvc
class OperatorAdminIntegrationTest {

    private static final AtomicInteger RUN = new AtomicInteger((int) (System.nanoTime() % 9000) + 1000);
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0, 0, 0, 0, 0};

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    // ------------------------------------------------------------------ admin

    @Test
    void adminManagesNetworkAndApprovesOperators() throws Exception {
        String admin = login("admin@smartseat.in", "admin123");
        int n = RUN.incrementAndGet();

        JsonNode stats = call(get("/api/admin/stats"), admin, null, 200);
        assertTrue(stats.get("routes").asLong() >= 5);
        assertTrue(stats.get("scheduledTrips").asLong() > 0);
        assertTrue(stats.get("pendingOperators").asLong() >= 1, "Majha Express is seeded as pending");
        assertTrue(stats.get("totalRevenue").decimalValue().signum() > 0);

        // stops and a route
        long a = createStop(admin, "Admin Stop A" + n, "AA" + n);
        long b = createStop(admin, "Admin Stop B" + n, "AB" + n);
        call(post("/api/admin/stops"), admin, Map.of("name", "Admin Stop A" + n, "city", "Testpur", "code", "AZ" + n), 409);
        call(post("/api/admin/stops"), admin, Map.of("name", "", "city", "Testpur", "code", "X"), 400);

        JsonNode route = call(post("/api/admin/routes"), admin, Map.of("name", "Admin Route " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0),
                Map.of("stopId", b, "distanceKm", 40, "minutesFromStart", 50))), 201);
        assertEquals(40, route.get("totalDistanceKm").asInt());
        assertTrue(route.get("active").asBoolean());
        long routeId = route.get("id").asLong();

        // the route rules
        call(post("/api/admin/routes"), admin, Map.of("name", "Admin Route " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0),
                Map.of("stopId", b, "distanceKm", 40, "minutesFromStart", 50))), 409); // duplicate name
        call(post("/api/admin/routes"), admin, Map.of("name", "Loop " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0),
                Map.of("stopId", a, "distanceKm", 40, "minutesFromStart", 50))), 400); // same stop twice
        call(post("/api/admin/routes"), admin, Map.of("name", "Late start " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 5, "minutesFromStart", 0),
                Map.of("stopId", b, "distanceKm", 40, "minutesFromStart", 50))), 400); // first stop not at 0
        call(post("/api/admin/routes"), admin, Map.of("name", "Backwards " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0),
                Map.of("stopId", b, "distanceKm", 0, "minutesFromStart", 0))), 400); // distance must increase
        call(post("/api/admin/routes"), admin, Map.of("name", "One stop " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0))), 400); // needs two stops

        assertFalse(call(patch("/api/admin/routes/" + routeId + "/active?value=false"), admin, null, 200).get("active").asBoolean());
        assertTrue(call(patch("/api/admin/routes/" + routeId + "/active?value=true"), admin, null, 200).get("active").asBoolean());

        // operator approval
        JsonNode majha = findByEmail(call(get("/api/admin/operators"), admin, null, 200), "majha@smartseat.in");
        assertFalse(majha.get("approved").asBoolean());
        long majhaId = majha.get("id").asLong();
        try {
            assertTrue(call(patch("/api/admin/operators/" + majhaId + "/approval?approved=true"), admin, null, 200)
                    .get("approved").asBoolean());
        } finally {
            call(patch("/api/admin/operators/" + majhaId + "/approval?approved=false"), admin, null, 200);
        }

        // only operators can be approved, and unknown ids are 404
        long passengerId = call(get("/api/auth/me"), login("passenger@smartseat.in", "passenger123"), null, 200).get("id").asLong();
        call(patch("/api/admin/operators/" + passengerId + "/approval?approved=true"), admin, null, 400);
        call(patch("/api/admin/operators/999999/approval?approved=true"), admin, null, 404);
    }

    @Test
    void adminPagesAreAdminOnly() throws Exception {
        call(get("/api/admin/stats"), null, null, 401);
        call(get("/api/admin/stats"), login("operator@smartseat.in", "operator123"), null, 403);
        call(get("/api/operator/dashboard"), login("passenger@smartseat.in", "passenger123"), null, 403);
        call(get("/api/operator/dashboard"), login("admin@smartseat.in", "admin123"), null, 403);
    }

    // ------------------------------------------------------------------ operator

    @Test
    void operatorRunsATripFromBusToManifestToCancellation() throws Exception {
        String admin = login("admin@smartseat.in", "admin123");
        String doaba = login("operator@smartseat.in", "operator123");
        String sardar = login("sardar@smartseat.in", "operator123");
        String passenger = login("passenger@smartseat.in", "passenger123");
        int n = RUN.incrementAndGet();

        // a private little route, so nothing here shows up in the passenger tests' searches
        long a = createStop(admin, "Op Stop A" + n, "OA" + n);
        long b = createStop(admin, "Op Stop B" + n, "OB" + n);
        long c = createStop(admin, "Op Stop C" + n, "OC" + n);
        long routeId = call(post("/api/admin/routes"), admin, Map.of("name", "Op Route " + n, "stops", List.of(
                Map.of("stopId", a, "distanceKm", 0, "minutesFromStart", 0),
                Map.of("stopId", b, "distanceKm", 30, "minutesFromStart", 40),
                Map.of("stopId", c, "distanceKm", 70, "minutesFromStart", 90))), 201).get("id").asLong();

        // --- fleet
        String reg = "PB99T" + n;
        JsonNode bus = call(post("/api/operator/buses"), doaba, Map.of("name", "Test Coach " + n,
                "registrationNumber", reg, "busType", "AC_SEATER", "totalSeats", 12, "amenities", "Charging Point"), 201);
        long busId = bus.get("id").asLong();
        assertEquals(12, bus.get("totalSeats").asInt());
        call(post("/api/operator/buses"), doaba, Map.of("name", "Copy", "registrationNumber", reg,
                "busType", "AC_SEATER", "totalSeats", 12), 409); // registration already used
        call(post("/api/operator/buses"), doaba, Map.of("name", "Tiny", "registrationNumber", "PB99X" + n,
                "busType", "AC_SEATER", "totalSeats", 2), 400); // too few seats
        assertTrue(contains(call(get("/api/operator/buses"), doaba, null, 200), busId));

        // --- photos: upload, serve, reject a fake, delete
        JsonNode withPhoto = upload(doaba, busId, new MockMultipartFile("file", "front.png", "image/png", PNG), "EXTERIOR", 201);
        JsonNode photo = withPhoto.get("photos").get(0);
        assertEquals("EXTERIOR", photo.get("kind").asText());
        MvcResult served = mvc.perform(get(photo.get("url").asText())).andExpect(status().isOk()).andReturn();
        assertEquals("image/png", served.getResponse().getContentType());
        assertEquals("nosniff", served.getResponse().getHeader("X-Content-Type-Options"));

        upload(doaba, busId, new MockMultipartFile("file", "evil.png", "image/png",
                "<script>alert(1)</script>".getBytes()), "INTERIOR", 400); // not really an image
        upload(sardar, busId, new MockMultipartFile("file", "x.png", "image/png", PNG), "INTERIOR", 403); // not his bus
        call(get("/api/media/not-a-stored-photo.png"), null, null, 404); // only server-made names are served

        JsonNode afterDelete = call(delete("/api/operator/buses/" + busId + "/photos/" + photo.get("id").asLong()), doaba, null, 200);
        assertEquals(0, afterDelete.get("photos").size());
        mvc.perform(get(photo.get("url").asText())).andExpect(status().isNotFound());

        // --- trips
        String departure = LocalDate.now().plusDays(20).atTime(9, 0).toString();
        Map<String, Object> tripReq = Map.of("routeId", routeId, "busId", busId, "departureTime", departure, "farePerKm", 3);
        JsonNode trip = call(post("/api/operator/trips"), doaba, tripReq, 201);
        long tripId = trip.get("id").asLong();
        assertEquals("SCHEDULED", trip.get("status").asText());
        assertEquals(12, trip.get("totalSeats").asInt());

        call(post("/api/operator/trips"), doaba, Map.of("routeId", routeId, "busId", busId,
                "departureTime", LocalDate.now().plusDays(20).atTime(10, 0).toString(), "farePerKm", 3), 409); // bus is busy
        call(post("/api/operator/trips"), sardar, tripReq, 403); // someone else's bus
        call(post("/api/operator/trips"), login("majha@smartseat.in", "operator123"), tripReq, 403); // not approved yet
        call(post("/api/operator/trips"), doaba, Map.of("routeId", routeId, "busId", busId,
                "departureTime", LocalDate.now().minusDays(1).atTime(9, 0).toString(), "farePerKm", 3), 400); // in the past

        call(patch("/api/admin/routes/" + routeId + "/active?value=false"), admin, null, 200);
        call(post("/api/operator/trips"), doaba, Map.of("routeId", routeId, "busId", busId,
                "departureTime", LocalDate.now().plusDays(25).atTime(9, 0).toString(), "farePerKm", 3), 400); // route switched off
        call(patch("/api/admin/routes/" + routeId + "/active?value=true"), admin, null, 200);

        // --- a passenger books A → B and pays; it shows up for the operator
        long seatId = call(get("/api/trips/" + tripId + "/seats?from=" + a + "&to=" + b), null, null, 200)
                .get("seats").get(0).get("seatId").asLong();
        JsonNode held = call(post("/api/bookings/hold"), passenger, Map.of("tripId", tripId, "fromStopId", a, "toStopId", b,
                "passengers", List.of(Map.of("name", "Kiran", "age", 28, "gender", "FEMALE", "seatId", seatId))), 201);
        long bookingId = held.get("id").asLong();
        assertEquals(90, held.get("totalAmount").asInt(), "30 km at ₹3/km");
        JsonNode order = call(post("/api/payments/order"), passenger, Map.of("bookingId", bookingId), 200);
        call(post("/api/payments/verify"), passenger, Map.of("orderId", order.get("orderId").asText(),
                "paymentId", "pay_mock_op" + n), 200);

        JsonNode manifest = call(get("/api/operator/trips/" + tripId + "/manifest"), doaba, null, 200);
        assertEquals(1, manifest.size());
        assertEquals("Kiran", manifest.get(0).get("passengerName").asText());
        assertEquals("Op Stop A" + n, manifest.get(0).get("boardAt").asText());
        call(get("/api/operator/trips/" + tripId + "/manifest"), sardar, null, 403);

        JsonNode listed = findById(call(get("/api/operator/trips"), doaba, null, 200), tripId);
        assertEquals(1, listed.get("bookings").asInt());
        assertEquals(1, listed.get("passengers").asInt());
        assertEquals(90, listed.get("revenue").asInt());

        JsonNode dash = call(get("/api/operator/dashboard"), doaba, null, 200);
        assertEquals("Doaba Coach Lines", dash.get("companyName").asText());
        assertTrue(dash.get("approved").asBoolean());
        assertTrue(dash.get("buses").asInt() >= 4);
        assertTrue(dash.get("confirmedBookings").asInt() >= 1);
        assertEquals(14, dash.get("revenueByDay").size());
        assertTrue(dash.get("upcomingOccupancy").size() <= 8);

        // --- cancelling the trip cancels and refunds the booking
        call(post("/api/operator/trips/" + tripId + "/cancel"), sardar, null, 403);
        assertEquals("CANCELLED", call(post("/api/operator/trips/" + tripId + "/cancel"), doaba, null, 200).get("status").asText());
        assertEquals("CANCELLED", call(get("/api/bookings/" + bookingId), passenger, null, 200).get("status").asText());
        call(post("/api/operator/trips/" + tripId + "/cancel"), doaba, null, 400); // already cancelled
        call(get("/api/operator/trips/999999/manifest"), doaba, null, 404);
    }

    @Test
    void newOperatorStartsWithAnEmptyDashboard() throws Exception {
        String majha = login("majha@smartseat.in", "operator123");
        JsonNode dash = call(get("/api/operator/dashboard"), majha, null, 200);
        assertFalse(dash.get("approved").asBoolean());
        assertEquals(0, dash.get("buses").asInt());
        assertEquals(0, dash.get("confirmedBookings").asInt());
        assertEquals(0, call(get("/api/operator/trips"), majha, null, 200).size());
    }

    // ------------------------------------------------------------------ helpers

    private long createStop(String admin, String name, String code) throws Exception {
        return call(post("/api/admin/stops"), admin, Map.of("name", name, "city", "Testpur", "code", code), 201)
                .get("id").asLong();
    }

    private JsonNode upload(String token, long busId, MockMultipartFile file, String kind, int expected) throws Exception {
        var req = multipart("/api/operator/buses/" + busId + "/photos").file(file).param("kind", kind)
                .header("Authorization", "Bearer " + token);
        MvcResult res = mvc.perform(req).andExpect(status().is(expected)).andReturn();
        return json.readTree(res.getResponse().getContentAsString());
    }

    private String login(String email, String password) throws Exception {
        return call(post("/api/auth/login"), null, Map.of("email", email, "password", password), 200).get("token").asText();
    }

    private JsonNode call(MockHttpServletRequestBuilder req, String token, Object body, int expected) throws Exception {
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        MvcResult res = mvc.perform(req).andExpect(status().is(expected)).andReturn();
        String content = res.getResponse().getContentAsString();
        return content.isEmpty() ? json.nullNode() : json.readTree(content);
    }

    private static JsonNode findByEmail(JsonNode list, String email) {
        for (JsonNode n : list) {
            if (email.equals(n.get("email").asText())) {
                return n;
            }
        }
        throw new AssertionError(email + " not found");
    }

    private static JsonNode findById(JsonNode list, long id) {
        for (JsonNode n : list) {
            if (n.get("id").asLong() == id) {
                return n;
            }
        }
        throw new AssertionError("id " + id + " not found");
    }

    private static boolean contains(JsonNode list, long id) {
        for (JsonNode n : list) {
            if (n.get("id").asLong() == id) {
                return true;
            }
        }
        return false;
    }
}
