package com.smartseat.route;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public final class RouteDtos {

    private RouteDtos() {
    }

    public record StopRequest(@NotBlank String name, @NotBlank String city,
                              @NotBlank @Size(min = 2, max = 8) String code) {
    }

    public record StopResponse(Long id, String name, String city, String code) {
        public static StopResponse from(Stop s) {
            return new StopResponse(s.getId(), s.getName(), s.getCity(), s.getCode());
        }
    }

    public record RouteStopRequest(@NotNull Long stopId, @Min(0) int distanceKm, @Min(0) int minutesFromStart) {
    }

    public record RouteRequest(@NotBlank String name,
                               @NotNull @Size(min = 2, message = "needs at least 2 stops") List<@Valid RouteStopRequest> stops) {
    }

    public record RouteStopResponse(int sequence, StopResponse stop, int distanceKm, int minutesFromStart) {
        public static RouteStopResponse from(RouteStop rs) {
            return new RouteStopResponse(rs.getSequence(), StopResponse.from(rs.getStop()), rs.getDistanceKm(),
                    rs.getMinutesFromStart());
        }
    }

    public record RouteResponse(Long id, String name, boolean active, int totalDistanceKm,
                                List<RouteStopResponse> stops) {
        public static RouteResponse from(Route r) {
            List<RouteStopResponse> stops = r.getStops().stream().map(RouteStopResponse::from).toList();
            int total = stops.isEmpty() ? 0 : stops.get(stops.size() - 1).distanceKm();
            return new RouteResponse(r.getId(), r.getName(), r.isActive(), total, stops);
        }
    }
}
