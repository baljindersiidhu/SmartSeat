package com.smartseat.route;

import com.smartseat.route.RouteDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Public read-only access to stops and routes (used by search and operators). */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class RouteController {

    private final RouteService routeService;

    @GetMapping("/stops")
    public List<StopResponse> stops() {
        return routeService.allStops();
    }

    @GetMapping("/routes")
    public List<RouteResponse> routes() {
        return routeService.allRoutes();
    }

    @GetMapping("/routes/{id}")
    public RouteResponse route(@PathVariable("id") Long id) {
        return routeService.getRoute(id);
    }
}
