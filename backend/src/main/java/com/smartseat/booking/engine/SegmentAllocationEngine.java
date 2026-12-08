package com.smartseat.booking.engine;

import java.util.*;

/**
 * Pure, framework-free allocation engine.
 *
 * <p>A route with stops 0..N has N segments: segment k is the stretch between stop k and stop k+1.
 * A journey from stop a to stop b (a &lt; b) occupies segments a..b-1, i.e. the half-open range [a, b).
 * Two journeys can share a physical seat as long as their ranges do not overlap, so a passenger getting
 * off at Ludhiana frees the seat for someone boarding at Ludhiana.</p>
 *
 * <p>Each seat keeps a {@link BitSet} of occupied segments, so availability checks are O(segments).</p>
 */
public class SegmentAllocationEngine {

    /** A seat blocked on [fromSeq, toSeq). */
    public record Occupancy(long seatId, int fromSeq, int toSeq) {
    }

    /** One part of a passenger's journey on a single seat. */
    public record Leg(long seatId, int fromSeq, int toSeq) {
    }

    private final int segmentCount;
    private final List<Long> seatOrder;
    private final Map<Long, BitSet> occupied = new HashMap<>();

    /**
     * @param seatIds      seats on the bus, in display order (used as a deterministic tie-breaker)
     * @param segmentCount number of segments on the route (stops - 1)
     * @param occupancies  current confirmed or held occupancies
     */
    public SegmentAllocationEngine(List<Long> seatIds, int segmentCount, Collection<Occupancy> occupancies) {
        if (segmentCount < 1) {
            throw new IllegalArgumentException("A route needs at least one segment");
        }
        this.segmentCount = segmentCount;
        this.seatOrder = List.copyOf(seatIds);
        for (Long id : seatIds) {
            occupied.put(id, new BitSet(segmentCount));
        }
        for (Occupancy o : occupancies) {
            BitSet bits = occupied.get(o.seatId());
            if (bits != null) {
                validateRange(o.fromSeq(), o.toSeq());
                bits.set(o.fromSeq(), o.toSeq());
            }
        }
    }

    public int segmentCount() {
        return segmentCount;
    }

    public boolean hasSeat(long seatId) {
        return occupied.containsKey(seatId);
    }

    /** True if the seat is free on every segment in [fromSeq, toSeq). */
    public boolean isFree(long seatId, int fromSeq, int toSeq) {
        validateRange(fromSeq, toSeq);
        BitSet bits = occupied.get(seatId);
        if (bits == null) {
            return false;
        }
        int next = bits.nextSetBit(fromSeq);
        return next == -1 || next >= toSeq;
    }

    /** True if the seat is free on at least one segment in [fromSeq, toSeq). */
    public boolean isPartiallyFree(long seatId, int fromSeq, int toSeq) {
        validateRange(fromSeq, toSeq);
        BitSet bits = occupied.get(seatId);
        if (bits == null) {
            return false;
        }
        int nextFree = bits.nextClearBit(fromSeq);
        return nextFree < toSeq;
    }

    /** Marks a seat as taken. Throws if any part of the range is already taken. */
    public void occupy(long seatId, int fromSeq, int toSeq) {
        if (!isFree(seatId, fromSeq, toSeq)) {
            throw new IllegalStateException("Seat " + seatId + " is not free between " + fromSeq + " and " + toSeq);
        }
        occupied.get(seatId).set(fromSeq, toSeq);
    }

    /** Seats free for the whole range, in display order. */
    public List<Long> availableSeats(int fromSeq, int toSeq) {
        List<Long> result = new ArrayList<>();
        for (Long id : seatOrder) {
            if (isFree(id, fromSeq, toSeq)) {
                result.add(id);
            }
        }
        return result;
    }

    /** Occupied segments of a seat merged into contiguous ranges, for the UI. */
    public List<int[]> occupiedRanges(long seatId) {
        BitSet bits = occupied.get(seatId);
        List<int[]> ranges = new ArrayList<>();
        if (bits == null) {
            return ranges;
        }
        int start = bits.nextSetBit(0);
        while (start != -1) {
            int end = bits.nextClearBit(start);
            ranges.add(new int[]{start, end});
            start = bits.nextSetBit(end);
        }
        return ranges;
    }

    /**
     * Smart plan: when no single seat is free for the whole journey, find the fewest seat changes that still
     * get the passenger from `fromSeq` to `toSeq`.
     *
     * <p>Greedy "farthest reach" (the classic interval-cover argument): at every position pick the free seat
     * that stays free the longest. Choosing anything that ends earlier can never lead to fewer switches.
     * If the seat used for the previous leg reaches just as far, it is kept so passengers move as little as
     * possible.</p>
     *
     * @return the legs, or an empty list if some segment has no free seat at all
     */
    public List<Leg> smartPlan(int fromSeq, int toSeq) {
        validateRange(fromSeq, toSeq);
        List<Leg> legs = new ArrayList<>();
        int position = fromSeq;
        Long previousSeat = null;
        while (position < toSeq) {
            Long bestSeat = null;
            int bestReach = position;
            for (Long id : seatOrder) {
                int reach = reachFrom(id, position, toSeq);
                if (reach > bestReach || (reach == bestReach && reach > position && id.equals(previousSeat))) {
                    bestReach = reach;
                    bestSeat = id;
                }
            }
            if (bestSeat == null) {
                return List.of();
            }
            legs.add(new Leg(bestSeat, position, bestReach));
            previousSeat = bestSeat;
            position = bestReach;
        }
        return legs;
    }

    /** Smart plans for several passengers travelling together, allocated one after another. */
    public List<List<Leg>> smartPlan(int fromSeq, int toSeq, int passengers) {
        List<List<Leg>> plans = new ArrayList<>();
        Map<Long, BitSet> backup = snapshot();
        for (int p = 0; p < passengers; p++) {
            List<Leg> plan = smartPlan(fromSeq, toSeq);
            if (plan.isEmpty()) {
                restore(backup);
                return List.of();
            }
            plan.forEach(l -> occupy(l.seatId(), l.fromSeq(), l.toSeq()));
            plans.add(plan);
        }
        restore(backup);
        return plans;
    }

    /** How far (exclusive end) the seat stays free starting at `position`, capped at `limit`. */
    private int reachFrom(long seatId, int position, int limit) {
        BitSet bits = occupied.get(seatId);
        int nextTaken = bits.nextSetBit(position);
        if (nextTaken == -1 || nextTaken >= limit) {
            return limit;
        }
        return nextTaken;
    }

    private Map<Long, BitSet> snapshot() {
        Map<Long, BitSet> copy = new HashMap<>();
        occupied.forEach((k, v) -> copy.put(k, (BitSet) v.clone()));
        return copy;
    }

    private void restore(Map<Long, BitSet> snapshot) {
        occupied.clear();
        occupied.putAll(snapshot);
    }

    private void validateRange(int fromSeq, int toSeq) {
        if (fromSeq < 0 || toSeq > segmentCount || fromSeq >= toSeq) {
            throw new IllegalArgumentException("Invalid segment range [" + fromSeq + ", " + toSeq + ")");
        }
    }
}
