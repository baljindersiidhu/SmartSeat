package com.smartseat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * The double-booking race, over real HTTP on a real port: 20 passengers press "Hold" on the same seat at the
 * same instant. Exactly one must win; everyone else must get 409, and the seat must end up with one booking.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ConcurrentBookingTest {

    private static final int PASSENGERS = 20;

    @Autowired
    TestRestTemplate http;
    @Autowired
    ObjectMapper json;

    @Test
    void onlyOnePassengerGetsTheSeat() throws Exception {
        Map<String, Long> stops = new HashMap<>();
        for (JsonNode s : get("/api/stops", null)) {
            stops.put(s.get("code").asText(), s.get("id").asLong());
        }
        long from = stops.get("CHD");
        long to = stops.get("LDH");
        String date = LocalDate.now().plusDays(5).toString();

        long tripId = get("/api/trips/search?from=" + from + "&to=" + to + "&date=" + date, null).get(0).get("tripId").asLong();
        JsonNode seat = null;
        for (JsonNode s : get("/api/trips/" + tripId + "/seats?from=" + from + "&to=" + to, null).get("seats")) {
            if ("AVAILABLE".equals(s.get("status").asText())) {
                seat = s;
                break;
            }
        }
        assertNotNull(seat, "need a free seat to race for");
        long seatId = seat.get("seatId").asLong();

        // 20 different passengers
        List<String> tokens = new ArrayList<>();
        String run = UUID.randomUUID().toString().substring(0, 8);
        for (int i = 0; i < PASSENGERS; i++) {
            Map<String, Object> body = Map.of("fullName", "Racer " + i, "email", "racer" + i + "-" + run + "@test.local",
                    "password", "secret123");
            tokens.add(json.readTree(http.postForEntity("/api/auth/register", body, String.class).getBody()).get("token").asText());
        }

        // everyone waits at the gate, then all fire together
        CountDownLatch gate = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(PASSENGERS);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < PASSENGERS; i++) {
            String token = tokens.get(i);
            int n = i;
            results.add(pool.submit(() -> {
                gate.await();
                Map<String, Object> hold = Map.of("tripId", tripId, "fromStopId", from, "toStopId", to,
                        "passengers", List.of(Map.of("name", "Racer " + n, "age", 30, "gender", "MALE", "seatId", seatId)));
                return http.exchange("/api/bookings/hold", HttpMethod.POST, new HttpEntity<>(hold, auth(token)), String.class)
                        .getStatusCode().value();
            }));
        }
        gate.countDown();

        Map<Integer, Integer> byStatus = new TreeMap<>();
        for (Future<Integer> f : results) {
            byStatus.merge(f.get(30, TimeUnit.SECONDS), 1, Integer::sum);
        }
        pool.shutdown();

        assertEquals(1, byStatus.getOrDefault(201, 0), "exactly one hold succeeds, got " + byStatus);
        assertEquals(PASSENGERS - 1, byStatus.getOrDefault(409, 0), "everyone else is told the seat is taken, got " + byStatus);

        // and the seat really has only one occupant on that stretch
        for (JsonNode s : get("/api/trips/" + tripId + "/seats?from=" + from + "&to=" + to, null).get("seats")) {
            if (s.get("seatId").asLong() == seatId) {
                assertEquals(1, s.get("occupiedSegments").size(), "one booking on the seat, no overlap");
                assertEquals("BOOKED", s.get("status").asText());
            }
        }
    }

    private HttpHeaders auth(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            h.setBearerAuth(token);
        }
        return h;
    }

    private JsonNode get(String url, String token) throws Exception {
        ResponseEntity<String> res = http.exchange(url, HttpMethod.GET, new HttpEntity<>(auth(token)), String.class);
        assertEquals(200, res.getStatusCode().value(), url + " -> " + res.getBody());
        return json.readTree(res.getBody());
    }
}
