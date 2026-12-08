package com.smartseat.route;

import com.smartseat.common.ApiException;
import com.smartseat.route.RouteDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RouteService {

    private final StopRepository stopRepository;
    private final RouteRepository routeRepository;

    @Transactional(readOnly = true)
    public List<StopResponse> allStops() {
        return stopRepository.findAllByOrderByCityAscNameAsc().stream().map(StopResponse::from).toList();
    }

    @Transactional
    public StopResponse createStop(StopRequest req) {
        if (stopRepository.existsByCodeIgnoreCase(req.code()) || stopRepository.existsByNameIgnoreCase(req.name())) {
            throw ApiException.conflict("A stop with this name or code already exists");
        }
        Stop stop = stopRepository.save(Stop.builder()
                .name(req.name().trim()).city(req.city().trim()).code(req.code().trim().toUpperCase()).build());
        return StopResponse.from(stop);
    }

    @Transactional(readOnly = true)
    public List<RouteResponse> allRoutes() {
        return routeRepository.findAllByOrderByNameAsc().stream().map(RouteResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RouteResponse getRoute(Long id) {
        return RouteResponse.from(routeRepository.findById(id).orElseThrow(() -> ApiException.notFound("Route")));
    }

    @Transactional
    public RouteResponse createRoute(RouteRequest req) {
        if (routeRepository.existsByNameIgnoreCase(req.name())) {
            throw ApiException.conflict("A route with this name already exists");
        }
        Set<Long> seen = new HashSet<>();
        int prevKm = -1;
        int prevMin = -1;
        Route route = Route.builder().name(req.name().trim()).build();
        for (int i = 0; i < req.stops().size(); i++) {
            RouteStopRequest rs = req.stops().get(i);
            if (!seen.add(rs.stopId())) {
                throw ApiException.badRequest("A stop can appear only once on a route");
            }
            if (i == 0 && (rs.distanceKm() != 0 || rs.minutesFromStart() != 0)) {
                throw ApiException.badRequest("The first stop must have distance 0 and time 0");
            }
            if (rs.distanceKm() <= prevKm || rs.minutesFromStart() <= prevMin) {
                throw ApiException.badRequest("Distance and time must increase along the route");
            }
            prevKm = rs.distanceKm();
            prevMin = rs.minutesFromStart();
            Stop stop = stopRepository.findById(rs.stopId()).orElseThrow(() -> ApiException.notFound("Stop"));
            route.getStops().add(RouteStop.builder().route(route).stop(stop).sequence(i)
                    .distanceKm(rs.distanceKm()).minutesFromStart(rs.minutesFromStart()).build());
        }
        return RouteResponse.from(routeRepository.save(route));
    }

    @Transactional
    public RouteResponse setActive(Long id, boolean active) {
        Route route = routeRepository.findById(id).orElseThrow(() -> ApiException.notFound("Route"));
        route.setActive(active);
        return RouteResponse.from(route);
    }
}
