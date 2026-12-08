package com.smartseat.live;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Broadcasts seat changes over STOMP/WebSocket after the booking transaction commits, so viewers never see
 * a seat flip for a booking that was rolled back (for example, the loser of a race for the same seat).
 */
@Component
@RequiredArgsConstructor
public class SeatUpdatesBroadcaster {

    private static final Logger log = LoggerFactory.getLogger(SeatUpdatesBroadcaster.class);

    private final SimpMessagingTemplate messaging;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onSeatsChanged(SeatsChanged event) {
        try {
            messaging.convertAndSend("/topic/trips/" + event.tripId(), event);
        } catch (Exception e) {
            // live updates are best effort: the seat map is always correct on the next fetch
            log.warn("Could not broadcast seat update for trip {}", event.tripId(), e);
        }
    }
}
