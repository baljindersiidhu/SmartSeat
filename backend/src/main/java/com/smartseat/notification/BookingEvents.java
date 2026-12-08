package com.smartseat.notification;

/** Domain events published by the booking module and handled after the transaction commits. */
public final class BookingEvents {

    private BookingEvents() {
    }

    public record BookingConfirmed(Long bookingId) {
    }

    /** @param byOperator true when the operator cancelled the whole trip */
    public record BookingCancelled(Long bookingId, boolean byOperator) {
    }
}
