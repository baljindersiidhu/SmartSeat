package com.smartseat.trip;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Distance-based fare: you only pay for the segments you actually travel. */
@Component
public class FareCalculator {

    private final BigDecimal minFare;

    public FareCalculator(@Value("${app.booking.min-fare}") BigDecimal minFare) {
        this.minFare = minFare;
    }

    public int distanceKm(Trip trip, int fromSeq, int toSeq) {
        return trip.getRoute().stopAt(toSeq).getDistanceKm() - trip.getRoute().stopAt(fromSeq).getDistanceKm();
    }

    /** Raw fare for a stretch, without the minimum applied (used for individual legs). */
    public BigDecimal legFare(Trip trip, int fromSeq, int toSeq) {
        return trip.getFarePerKm().multiply(BigDecimal.valueOf(distanceKm(trip, fromSeq, toSeq)))
                .setScale(0, RoundingMode.HALF_UP);
    }

    /** Fare for one passenger's whole journey, with the minimum fare applied. */
    public BigDecimal journeyFare(Trip trip, int fromSeq, int toSeq) {
        return legFare(trip, fromSeq, toSeq).max(minFare);
    }

    public BigDecimal getMinFare() {
        return minFare;
    }
}
