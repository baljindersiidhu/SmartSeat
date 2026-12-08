package com.smartseat.trip;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

/**
 * Keeps daily services bookable. A "service" is the same bus on the same route at the same
 * departure time, seen on at least two different days recently. For every service, a trip is
 * created for each of the next {@code app.timetable.days-ahead} days that doesn't have one yet.
 *
 * Without this, seeded trips (and a database that outlives them, like PostgreSQL) run out after a
 * week and every search comes back empty. A day the operator cancelled counts as "has a trip",
 * so cancellations are never undone. One-off trips (seen on a single day) are not repeated.
 */
@Component
public class TimetableRoller {

    private static final Logger log = LoggerFactory.getLogger(TimetableRoller.class);

    private record Service(Long routeId, Long busId, LocalTime time) {}

    private final TripRepository tripRepository;
    private final int daysAhead;
    private final int lookbackDays;

    public TimetableRoller(TripRepository tripRepository,
                           @Value("${app.timetable.days-ahead:7}") int daysAhead,
                           @Value("${app.timetable.lookback-days:60}") int lookbackDays) {
        this.tripRepository = tripRepository;
        this.daysAhead = daysAhead;
        this.lookbackDays = lookbackDays;
    }

    /** Runs after startup (and after the demo seeder) so an old database is topped up straight away. */
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        roll();
    }

    /** Shortly after midnight, add the newest day. */
    @Scheduled(cron = "${app.timetable.cron:0 5 0 * * *}")
    public void nightly() {
        roll();
    }

    @Transactional
    public int roll() {
        LocalDate today = LocalDate.now();
        List<Trip> recent = tripRepository.findByDepartureTimeGreaterThanEqual(
                today.minusDays(lookbackDays).atStartOfDay());

        Map<Service, Set<LocalDate>> daysByService = new HashMap<>();
        Map<Service, Trip> latest = new HashMap<>();
        for (Trip t : recent) {
            Service s = new Service(t.getRoute().getId(), t.getBus().getId(), t.getDepartureTime().toLocalTime());
            daysByService.computeIfAbsent(s, k -> new HashSet<>()).add(t.getDepartureTime().toLocalDate());
            Trip prev = latest.get(s);
            if (prev == null || t.getDepartureTime().isAfter(prev.getDepartureTime())) {
                latest.put(s, t);
            }
        }

        List<Trip> created = new ArrayList<>();
        for (Map.Entry<Service, Set<LocalDate>> e : daysByService.entrySet()) {
            Set<LocalDate> days = e.getValue();
            if (days.size() < 2) {
                continue; // a one-off trip, not a daily service
            }
            Trip template = latest.get(e.getKey());
            for (int d = 0; d <= daysAhead; d++) {
                LocalDate day = today.plusDays(d);
                if (!days.contains(day)) {
                    created.add(Trip.builder()
                            .route(template.getRoute())
                            .bus(template.getBus())
                            .departureTime(day.atTime(e.getKey().time()))
                            .farePerKm(template.getFarePerKm())
                            .build());
                }
            }
        }
        if (!created.isEmpty()) {
            tripRepository.saveAll(created);
            log.info("Timetable: added {} trips so daily services run through {}", created.size(), today.plusDays(daysAhead));
        }
        return created.size();
    }
}
