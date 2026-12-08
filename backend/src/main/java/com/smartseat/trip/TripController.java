package com.smartseat.trip;

import com.smartseat.trip.TripDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    /** e.g. GET /api/trips/search?from=1&to=4&date=2026-12-10&passengers=2 */
    @GetMapping("/search")
    public List<TripSearchResult> search(@RequestParam("from") Long fromStopId,
                                         @RequestParam("to") Long toStopId,
                                         @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                         @RequestParam(name = "passengers", defaultValue = "1") int passengers) {
        return tripService.search(fromStopId, toStopId, date, passengers);
    }

    @GetMapping("/{tripId}/seats")
    public SeatMapResponse seats(@PathVariable("tripId") Long tripId,
                                 @RequestParam("from") Long fromStopId,
                                 @RequestParam("to") Long toStopId) {
        return tripService.seatMap(tripId, fromStopId, toStopId);
    }

    @GetMapping("/{tripId}/smart-plan")
    public SmartPlanResponse smartPlan(@PathVariable("tripId") Long tripId,
                                       @RequestParam("from") Long fromStopId,
                                       @RequestParam("to") Long toStopId,
                                       @RequestParam(name = "passengers", defaultValue = "1") int passengers) {
        return tripService.smartPlan(tripId, fromStopId, toStopId, passengers);
    }
}
