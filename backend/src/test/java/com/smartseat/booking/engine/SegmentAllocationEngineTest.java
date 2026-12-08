package com.smartseat.booking.engine;

import com.smartseat.booking.engine.SegmentAllocationEngine.Leg;
import com.smartseat.booking.engine.SegmentAllocationEngine.Occupancy;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Route used in these tests: 0 Chandigarh, 1 Ludhiana, 2 Jalandhar, 3 Amritsar (3 segments).
 */
class SegmentAllocationEngineTest {

    @Test
    @DisplayName("A seat freed at Ludhiana can be sold again from Ludhiana")
    void seatIsReusableAfterDrop() {
        var engine = new SegmentAllocationEngine(List.of(1L), 3, List.of(new Occupancy(1, 0, 1)));
        assertFalse(engine.isFree(1, 0, 2), "Chandigarh→Jalandhar overlaps the existing booking");
        assertTrue(engine.isFree(1, 1, 3), "Ludhiana→Amritsar does not overlap");
    }

    @Test
    @DisplayName("Touching ranges do not overlap (half-open intervals)")
    void touchingRangesDoNotOverlap() {
        var engine = new SegmentAllocationEngine(List.of(1L), 3, List.of(new Occupancy(1, 1, 2)));
        assertTrue(engine.isFree(1, 0, 1));
        assertTrue(engine.isFree(1, 2, 3));
        assertFalse(engine.isFree(1, 0, 3));
    }

    @Test
    void occupyRejectsDoubleBooking() {
        var engine = new SegmentAllocationEngine(List.of(1L), 3, List.of());
        engine.occupy(1, 0, 2);
        assertThrows(IllegalStateException.class, () -> engine.occupy(1, 1, 3));
        engine.occupy(1, 2, 3);
        assertEquals(1, engine.occupiedRanges(1).size(), "adjacent ranges merge for display");
    }

    @Test
    void availableSeatsKeepsDisplayOrder() {
        var engine = new SegmentAllocationEngine(List.of(3L, 1L, 2L), 3, List.of(new Occupancy(1, 0, 1)));
        assertEquals(List.of(3L, 2L), engine.availableSeats(0, 3));
    }

    @Test
    void partialAvailability() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L), 3,
                List.of(new Occupancy(1, 0, 1), new Occupancy(2, 0, 3)));
        assertTrue(engine.isPartiallyFree(1, 0, 3));
        assertFalse(engine.isPartiallyFree(2, 0, 3));
    }

    @Test
    @DisplayName("Smart plan finds a seat change when no seat is free end-to-end")
    void smartPlanWithOneSwitch() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L), 3,
                List.of(new Occupancy(1, 0, 1), new Occupancy(2, 2, 3)));
        assertTrue(engine.availableSeats(0, 3).isEmpty());
        List<Leg> plan = engine.smartPlan(0, 3);
        assertEquals(List.of(new Leg(2, 0, 2), new Leg(1, 2, 3)), plan);
    }

    @Test
    @DisplayName("Smart plan uses the fewest possible seat changes")
    void smartPlanIsMinimal() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L, 3L), 4,
                List.of(new Occupancy(1, 1, 2), new Occupancy(2, 2, 4), new Occupancy(3, 0, 1)));
        // seat 2 covers 0..2, seat 1 covers 2..4 → one change is enough
        assertEquals(2, engine.smartPlan(0, 4).size());
    }

    @Test
    void smartPlanPrefersStayingOnTheSameSeat() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L), 3, List.of());
        assertEquals(List.of(new Leg(1, 0, 3)), engine.smartPlan(0, 3));
    }

    @Test
    void smartPlanImpossibleWhenASegmentIsFull() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L), 3,
                List.of(new Occupancy(1, 1, 2), new Occupancy(2, 0, 3)));
        assertTrue(engine.smartPlan(0, 3).isEmpty());
    }

    @Test
    void smartPlanForGroupDoesNotReuseSeatsWithinTheGroup() {
        var engine = new SegmentAllocationEngine(List.of(1L, 2L, 3L), 2, List.of(new Occupancy(3, 0, 1)));
        var plans = engine.smartPlan(0, 2, 2);
        assertEquals(2, plans.size());
        assertNotEquals(plans.get(0).get(0).seatId(), plans.get(1).get(0).seatId());
        assertTrue(engine.smartPlan(0, 2, 3).isEmpty(), "segment 0 only has 2 free seats");
        // planning must not change the engine state
        assertEquals(2, engine.availableSeats(0, 2).size());
    }

    @Test
    void rejectsInvalidRanges() {
        var engine = new SegmentAllocationEngine(List.of(1L), 3, List.of());
        assertThrows(IllegalArgumentException.class, () -> engine.isFree(1, 2, 2));
        assertThrows(IllegalArgumentException.class, () -> engine.isFree(1, 2, 1));
        assertThrows(IllegalArgumentException.class, () -> engine.isFree(1, 0, 4));
    }
}
