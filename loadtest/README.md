# Load test: the double-booking race

`race.js` registers N passengers (200 by default), then has all of them press **Hold** on the **same seat** at the same moment.

The run **fails** unless all of these hold:

| Threshold | Meaning |
|---|---|
| `holds_won count==1` | exactly one passenger gets the seat |
| `holds_rejected count==N-1` | everyone else gets `409 Conflict` |
| `unexpected_errors count==0` | no 5xx, no timeouts |
| `double_bookings count==0` | afterwards the seat has a single occupant for that stretch |
| `http_req_duration{name:hold} p(95)<1500` | 95% of hold requests answer within 1.5 s under the pile-up |

## Run it

1. Install k6: `winget install k6` (Windows), `brew install k6` (Mac), or see https://grafana.com/docs/k6/latest/set-up/install-k6/
2. Start the backend. Use PostgreSQL for realistic numbers (`docker compose up db` and the `postgres` profile); the H2 default also works.
3. From the project folder:
   ```
   k6 run loadtest/race.js
   k6 run -e USERS=500 loadtest/race.js            # bigger crowd
   k6 run -e FROM=LDH -e TO=ASR -e DAYS_AHEAD=4 loadtest/race.js
   ```
   Each run picks a free seat, so you can run it several times. If it says no seat is left, change `DAYS_AHEAD`.

## Reading the result

```
✓ holds_won......................: 1
✓ holds_rejected.................: 199
✓ unexpected_errors..............: 0
✓ double_bookings................: 0
✓ { name:hold }..................: avg=…  p(95)=…
```

Put your **own** numbers on your resume, for example:
"Load-tested with k6: 200 concurrent users racing for one seat, exactly 1 confirmed, 0 double bookings, p95 latency of X ms."

## Why it holds

`BookingService.hold()` locks the trip row with `SELECT … FOR UPDATE` before checking availability and inserting the hold, so concurrent requests for one trip run one after another. The loser of each race sees the winner's hold and gets `409`. A lock wait that runs out also returns `409` ("try again"), never a `500`.
