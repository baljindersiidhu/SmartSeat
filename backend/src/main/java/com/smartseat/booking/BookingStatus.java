package com.smartseat.booking;

public enum BookingStatus {
    /** Seats reserved while the passenger pays; released automatically after the hold window. */
    HELD,
    CONFIRMED,
    CANCELLED,
    EXPIRED
}
