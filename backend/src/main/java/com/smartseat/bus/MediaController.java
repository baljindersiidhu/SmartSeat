package com.smartseat.bus;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/** Serves uploaded photos. File names are random and immutable, so browsers may cache them for a year. */
@RestController
@RequiredArgsConstructor
public class MediaController {

    private final PhotoStorage storage;

    @GetMapping("/api/media/{name}")
    public ResponseEntity<?> get(@PathVariable("name") String name) {
        return storage.load(name)
                .<ResponseEntity<?>>map(r -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(PhotoStorage.contentType(name)))
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                        .header("X-Content-Type-Options", "nosniff")
                        .body(r))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
