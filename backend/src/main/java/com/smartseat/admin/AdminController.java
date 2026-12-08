package com.smartseat.admin;

import com.smartseat.admin.AdminService.PlatformStats;
import com.smartseat.auth.AuthDtos.UserResponse;
import com.smartseat.route.RouteDtos.*;
import com.smartseat.route.RouteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Platform administration. Secured to ROLE_ADMIN in SecurityConfig. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final RouteService routeService;

    @GetMapping("/stats")
    public PlatformStats stats() {
        return adminService.stats();
    }

    @PostMapping("/stops")
    @ResponseStatus(HttpStatus.CREATED)
    public StopResponse createStop(@Valid @RequestBody StopRequest req) {
        return routeService.createStop(req);
    }

    @PostMapping("/routes")
    @ResponseStatus(HttpStatus.CREATED)
    public RouteResponse createRoute(@Valid @RequestBody RouteRequest req) {
        return routeService.createRoute(req);
    }

    @PatchMapping("/routes/{id}/active")
    public RouteResponse setRouteActive(@PathVariable("id") Long id, @RequestParam("value") boolean value) {
        return routeService.setActive(id, value);
    }

    @GetMapping("/operators")
    public List<UserResponse> operators() {
        return adminService.operators();
    }

    @PatchMapping("/operators/{id}/approval")
    public UserResponse approve(@PathVariable("id") Long id, @RequestParam("approved") boolean approved) {
        return adminService.setOperatorApproval(id, approved);
    }
}
