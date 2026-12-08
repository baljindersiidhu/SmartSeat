package com.smartseat.trip;

import com.smartseat.bus.Bus;
import com.smartseat.route.Route;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TimetableRollerTest {

    private final Route route = withId(new Route(), 1L);
    private final Bus bus = withId(new Bus(), 7L);

    private static <T extends com.smartseat.common.BaseEntity> T withId(T e, Long id) {
        e.setId(id);
        return e;
    }

    private Trip trip(LocalDate day, LocalTime time, TripStatus status) {
        return Trip.builder().route(route).bus(bus).departureTime(day.atTime(time))
                .farePerKm(new BigDecimal("1.60")).status(status).build();
    }

    @Test
    @SuppressWarnings("unchecked")
    void topsUpDailyServicesButNotOneOffsOrCancelledDays() {
        LocalDate today = LocalDate.now();
        LocalTime six = LocalTime.of(6, 0);
        TripRepository repo = mock(TripRepository.class);
        when(repo.findByDepartureTimeGreaterThanEqual(any())).thenReturn(List.of(
                // daily 06:00 service that stopped being seeded 3 days ago
                trip(today.minusDays(5), six, TripStatus.SCHEDULED),
                trip(today.minusDays(4), six, TripStatus.SCHEDULED),
                trip(today.minusDays(3), six, TripStatus.SCHEDULED),
                // operator cancelled tomorrow's run: must stay cancelled, not be recreated
                trip(today.plusDays(1), six, TripStatus.CANCELLED),
                // a one-off 19:00 special: must not become daily
                trip(today.minusDays(2), LocalTime.of(19, 0), TripStatus.SCHEDULED)));

        int added = new TimetableRoller(repo, 7, 60).roll();

        ArgumentCaptor<List<Trip>> saved = ArgumentCaptor.forClass(List.class);
        verify(repo).saveAll(saved.capture());
        // today..today+7 is 8 days, minus tomorrow which already has a (cancelled) trip
        assertEquals(7, added);
        assertEquals(7, saved.getValue().size());
        assertTrue(saved.getValue().stream().allMatch(t -> t.getDepartureTime().toLocalTime().equals(six)));
        assertTrue(saved.getValue().stream().noneMatch(t -> t.getDepartureTime().toLocalDate().equals(today.plusDays(1))));
        assertTrue(saved.getValue().stream().allMatch(t -> t.getStatus() == TripStatus.SCHEDULED));
    }

    @Test
    void doesNothingWhenTheWeekIsAlreadyScheduled() {
        LocalDate today = LocalDate.now();
        TripRepository repo = mock(TripRepository.class);
        List<Trip> week = new java.util.ArrayList<>();
        for (int d = 0; d <= 7; d++) {
            week.add(trip(today.plusDays(d), LocalTime.of(6, 15), TripStatus.SCHEDULED));
        }
        when(repo.findByDepartureTimeGreaterThanEqual(any())).thenReturn(week);

        assertEquals(0, new TimetableRoller(repo, 7, 60).roll());
        verify(repo, never()).saveAll(any());
    }
}
