package com.smartseat.notification;

import com.smartseat.notification.BookingEvents.BookingCancelled;
import com.smartseat.notification.BookingEvents.BookingConfirmed;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Emails passengers about their bookings.
 *
 * <ul>
 *   <li><b>AFTER_COMMIT</b>: an email only goes out once the booking is really saved.</li>
 *   <li><b>@Async</b>: a slow or failing mail server never delays the payment response.</li>
 *   <li>Failures are logged, never rethrown: the booking stays confirmed even if the email bounces.</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class BookingNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(BookingNotificationListener.class);

    private final BookingEmailComposer composer;
    private final EmailSender sender;

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onConfirmed(BookingConfirmed event) {
        try {
            TicketData data = composer.load(event.bookingId());
            byte[] qr = QrCodes.png(QrCodes.ticketContent(data.pnr(), data.tripId()), 240);
            sender.send(data.recipientEmail(), EmailTemplates.confirmation(data), qr);
        } catch (Exception e) {
            log.error("Could not send confirmation email for booking {}", event.bookingId(), e);
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onCancelled(BookingCancelled event) {
        try {
            TicketData data = composer.load(event.bookingId());
            sender.send(data.recipientEmail(), EmailTemplates.cancellation(data, event.byOperator()), null);
        } catch (Exception e) {
            log.error("Could not send cancellation email for booking {}", event.bookingId(), e);
        }
    }
}
