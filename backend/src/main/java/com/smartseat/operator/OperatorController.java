package com.smartseat.operator;

import com.smartseat.bus.BusDtos.*;
import com.smartseat.bus.BusPhoto;
import com.smartseat.bus.BusService;
import com.smartseat.operator.OperatorDtos.OperatorDashboard;
import com.smartseat.security.CurrentUser;
import com.smartseat.trip.TripDtos.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Everything a bus operator does. Secured to ROLE_OPERATOR in SecurityConfig. */
@RestController
@RequestMapping("/api/operator")
@RequiredArgsConstructor
public class OperatorController {

    private final BusService busService;
    private final OperatorService operatorService;

    @GetMapping("/dashboard")
    public OperatorDashboard dashboard() {
        return operatorService.dashboard(CurrentUser.id());
    }

    @GetMapping("/buses")
    public List<BusResponse> buses() {
        return busService.myBuses(CurrentUser.id());
    }

    @PostMapping("/buses")
    @ResponseStatus(HttpStatus.CREATED)
    public BusResponse addBus(@Valid @RequestBody BusRequest req) {
        return busService.create(CurrentUser.id(), req);
    }

    /** multipart/form-data: file, kind (EXTERIOR or INTERIOR), caption (optional) */
    @PostMapping(value = "/buses/{busId}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public BusResponse addPhoto(@PathVariable("busId") Long busId,
                                @RequestParam("file") MultipartFile file,
                                @RequestParam(name = "kind", defaultValue = "EXTERIOR") BusPhoto.Kind kind,
                                @RequestParam(name = "caption", required = false) String caption) {
        return busService.addPhoto(CurrentUser.id(), busId, file, kind, caption);
    }

    @DeleteMapping("/buses/{busId}/photos/{photoId}")
    public BusResponse deletePhoto(@PathVariable("busId") Long busId, @PathVariable("photoId") Long photoId) {
        return busService.deletePhoto(CurrentUser.id(), busId, photoId);
    }

    @GetMapping("/trips")
    public List<OperatorTripResponse> trips() {
        return operatorService.myTrips(CurrentUser.id());
    }

    @PostMapping("/trips")
    @ResponseStatus(HttpStatus.CREATED)
    public OperatorTripResponse createTrip(@Valid @RequestBody TripRequest req) {
        return operatorService.createTrip(CurrentUser.id(), req);
    }

    @PostMapping("/trips/{id}/cancel")
    public OperatorTripResponse cancelTrip(@PathVariable("id") Long id) {
        return operatorService.cancelTrip(CurrentUser.id(), id);
    }

    @GetMapping("/trips/{id}/manifest")
    public List<ManifestEntry> manifest(@PathVariable("id") Long id) {
        return operatorService.manifest(CurrentUser.id(), id);
    }
}
