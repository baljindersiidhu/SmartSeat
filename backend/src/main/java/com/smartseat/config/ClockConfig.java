package com.smartseat.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/**
 * One clock for every "now" check in the app. Trip times are stored as local India times, so
 * comparisons must use Asia/Kolkata rather than the server's default zone (often UTC).
 */
@Configuration
public class ClockConfig {

    public static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    @Bean
    public Clock appClock() {
        return Clock.system(APP_ZONE);
    }
}
