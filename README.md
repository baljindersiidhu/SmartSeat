# SmartSeat

[![CI](https://github.com/baljindersiidhu/SmartSeat/actions/workflows/ci.yml/badge.svg)](https://github.com/baljindersiidhu/SmartSeat/actions/workflows/ci.yml)


Segment-based bus seat booking. On an Indian intercity bus, a passenger who gets off at Ludhiana leaves their seat empty all the way to Amritsar, and normal booking sites can't sell it, because they sell a seat for the whole route. SmartSeat sells every seat **by the stretch**: one physical seat can carry several passengers on the same trip, as long as their journeys don't overlap.

**Stack:** React 18, Vite, Tailwind CSS 4, Redux Toolkit, React Router, Recharts, Lucide · Java 17, Spring Boot 3.4, Spring Security, JWT, Spring Data JPA, Spring Mail, ZXing (QR), PostgreSQL (H2 for zero-setup dev) · Spring WebSocket (STOMP) · Swagger/OpenAPI · JUnit 5 + MockMvc, k6 load testing, JaCoCo · GitHub Actions CI · Docker Compose with Mailpit.

---

## Run it

### Option A — IntelliJ + VS Code (no database install needed)

**Backend (IntelliJ)**
1. `File → Open` → choose the `backend` folder → trust the Maven project. IntelliJ downloads the dependencies.
2. Make sure the project SDK is **Java 17 or newer** (`File → Project Structure → SDK`).
3. If Lombok asks, enable annotation processing (`Settings → Build → Compiler → Annotation Processors`).
4. Run `SmartSeatApplication`. It starts on **http://localhost:8080** with an in-memory H2 database and demo data.
5. API docs: **http://localhost:8080/swagger-ui.html**

**Frontend (VS Code terminal)**
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. Vite forwards `/api` calls to the backend on port 8080.

### Option B — Docker (PostgreSQL, backend and frontend together)
```bash
docker compose up --build
```
Open **http://localhost:3000**.

### Option C: deploy (Render + Neon, free)
1. **Neon:** create a project and copy its connection details. Set `DB_URL` to `jdbc:postgresql://<host>/<database>?sslmode=require` (the host is the part after `@` in Neon's connection string) and put the user and password in `DB_USERNAME` and `DB_PASSWORD`.
2. **Render:** go to `New → Blueprint`, pick this repo, and Render reads `render.yaml`. Paste the three DB values when it asks.
3. If Render added a suffix to either service URL, update `CORS_ORIGINS`/`FRONTEND_URL` on `smartseat-api` and `VITE_API_URL` on `smartseat-app`, then redeploy.

Free Render services sleep after 15 minutes without traffic, so the first request after that takes about a minute. Uploaded bus photos are lost on every restart because the free filesystem is ephemeral.

### Demo accounts (created on first start)

| Role | Email | Password |
|---|---|---|
| Passenger | passenger@smartseat.in | passenger123 |
| Operator | operator@smartseat.in | operator123 |
| Admin | admin@smartseat.in | admin123 |

Other operators: `panjaab@smartseat.in`, `sardar@smartseat.in`, `shivalik@smartseat.in` (password `operator123`); `majha@smartseat.in` is waiting for admin approval.

### Demo network
Operators are **fictional** (any resemblance to real companies is unintended); cities and bus stands are real, with typical distances and running times.

| Operator | Colour | Daily departures |
|---|---|---|
| Doaba Coach Lines | maroon | Chandigarh to Amritsar 06:15 (Volvo), 14:00 (AC); Delhi to Amritsar 21:30 (overnight Volvo) |
| Panj Aab Travels | blue | Delhi to Amritsar 07:30 (AC), 22:45 (overnight Volvo); Chandigarh to Pathankot 08:00 |
| Sardar Highways | orange | Chandigarh to Bathinda 06:00, 16:30; Chandigarh to Amritsar 17:45 |
| Shivalik Coachlines | green | Delhi to Chandigarh 06:30, 13:15, 23:00 |

Routes: Chandigarh–Amritsar (via Kharar, Ludhiana, Phagwara, Jalandhar), Delhi–Amritsar (via Panipat, Karnal, Ambala, Rajpura, Ludhiana, Phagwara, Jalandhar), Delhi–Chandigarh, Chandigarh–Bathinda (via Patiala, Sangrur, Barnala), Chandigarh–Pathankot (via Ropar, Garhshankar, Hoshiarpur, Dasuya, Mukerian).

> Seed data is created only on an empty database. If you used PostgreSQL before this change, reset it (`docker compose down -v`) to load the new network.

The login page has buttons that fill these in.

**Things to try:**
- Search **Chandigarh → Amritsar for tomorrow**. The 07:00 Volvo has many seats sold Chandigarh→Ludhiana *and* resold Ludhiana→Amritsar. Change the search to Ludhiana → Amritsar and watch those seats turn free.
- Search **Chandigarh → Amritsar for the day after tomorrow**. The 07:00 Volvo has no seat free end-to-end, so SmartSeat offers a **seat-change plan** (one seat until Ludhiana, another after).
- Log in as the operator and open the dashboard: the green band shows revenue that came only from segment resale.

---

## How it works

### The model
A route is an ordered list of stops `0..N`. Segment `k` is the road between stop `k` and stop `k+1`. A journey from stop `a` to stop `b` occupies the **half-open range `[a, b)`**, so Chandigarh→Ludhiana `[0,2)` and Ludhiana→Amritsar `[2,5)` don't overlap and can share a seat.

```
stops:     CHD ─── KHR ─── LDH ─── PGW ─── JUC ─── ASR
segments:     0       1       2       3       4
seat 14:   [ Simran: 0..2 ][   Arjun: 2..4  ][Neha: 4..5]
```

### Allocation engine — `booking/engine/SegmentAllocationEngine.java`
Pure Java with no Spring, so it's easy to unit test.
- Each seat keeps a `BitSet` of occupied segments. "Is seat free on `[a,b)`?" is `bits.nextSetBit(a)` being `-1` or `>= b`, which is O(segments).
- **Smart plan** (when no seat is free end-to-end): a greedy *farthest-reach* walk. From the current stop, pick the free seat that stays free the longest, jump to where it gets taken, and repeat. It's the classic interval-cover argument: choosing a seat that ends earlier can never lead to fewer seat changes, so the plan uses the **minimum number of switches**. Ties keep the passenger on the same seat.
- Group plans allocate passengers one after another on a snapshot, so a group never gets the same seat twice, and the engine's state is restored afterwards.

### No double booking under concurrency
`POST /api/bookings/hold` runs in one transaction that:
1. locks the trip row with `SELECT … FOR UPDATE` (`TripRepository.findByIdForUpdate`),
2. loads the active legs (CONFIRMED, or HELD and not expired), builds the engine, checks every requested leg,
3. inserts the booking.

Two people clicking the same seat at the same moment are serialised by the row lock; the second one gets **409 Conflict** with a message naming the seat.

### Booking lifecycle
`HELD` (10-minute hold) → pay → `CONFIRMED` → optional `CANCELLED` (up to 1 h before boarding).
Unpaid holds become `EXPIRED` via a `@Scheduled` job every 30 s. Availability queries also ignore expired holds, so seats free up even between job runs.

### Fares
`farePerKm × kilometres actually travelled`, with a ₹50 minimum per passenger (`FareCalculator`).

### Payments
`PaymentGateway` interface with two implementations, chosen by `app.payment.provider`:
- `mock` (default): works offline, and the frontend shows a clearly labelled test-payment sheet.
- `razorpay`: creates real Razorpay orders and verifies the `HMAC_SHA256(order_id|payment_id, secret)` signature on the server. Set `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (test keys work); the frontend opens Razorpay Checkout automatically.

### Live seat updates (WebSockets)
Everyone looking at a bus sees seats change in real time.
- Backend: STOMP over WebSocket at `/ws` (`WebSocketConfig`). `BookingService` publishes `SeatsChanged` when a seat is held, booked, released (cancel or expired hold) or the trip is cancelled; `SeatUpdatesBroadcaster` sends it to `/topic/trips/{tripId}` **after commit**, so the loser of a race never flashes a seat that was rolled back.
- Frontend: `useTripLive` (`@stomp/stompjs`, auto-reconnect) refetches the seat map, flashes the seats that changed, drops a seat you had selected if someone else takes it and tells you, and shows a "Live seats" badge.
- Scaling note: the in-memory simple broker covers one instance; with several instances you would switch to a RabbitMQ relay or Redis pub/sub.

### Bus photos (exterior and interior)
Operators upload photos per bus from the **Fleet** tab (`POST /api/operator/buses/{id}/photos`, multipart). Passengers see them on search results and in a gallery with a full-screen viewer on the seat page.
- `PhotoStorage` accepts only JPEG, PNG and WebP, **checked by the file's real bytes** (magic numbers), not its name or claimed type; max 5 MB; at most 8 per bus.
- Files are stored under random UUID names, so user input never becomes a file path; `/api/media/{name}` only serves names matching that pattern (no path traversal) and sends long-lived immutable cache headers plus `nosniff`.
- Storage is local disk (`UPLOADS_DIR`, a Docker volume in compose). For several servers, swap `PhotoStorage` for S3 or Cloudinary; nothing else changes.
- Demo buses use free photos from Unsplash (credited in the footer and photo viewer).

### Email e-tickets
When a payment confirms a booking, the passenger gets an HTML e-ticket with PNR, journey, seats (including seat-change plans) and a **QR code** generated on the server with ZXing and embedded inline. Cancellations, by the passenger or by an operator cancelling the trip, send a refund email.

- `BookingService` publishes `BookingConfirmed` / `BookingCancelled` events.
- `BookingNotificationListener` handles them with `@TransactionalEventListener(AFTER_COMMIT)` + `@Async`: mail goes out only after the booking is really saved, and a slow or failing mail server never delays or breaks the payment.
- Templates (`EmailTemplates`) use table layouts with inline styles so they render in Gmail, Outlook and phone apps, include a plain-text fallback, and HTML-escape every user-entered value.

**Development default:** `MAIL_ENABLED=false`, so the email is printed in the IntelliJ console instead of being sent.

**Send real emails with Gmail:**
1. Turn on 2-Step Verification for your Google account, then create an **App Password** (Google Account → Security → App passwords).
2. Set these environment variables on the IntelliJ run configuration (*Run → Edit Configurations → Environment variables*):
   ```
   MAIL_ENABLED=true
   MAIL_USERNAME=youraddress@gmail.com
   MAIL_PASSWORD=your-16-character-app-password
   MAIL_FROM=SmartSeat <youraddress@gmail.com>
   ```
3. Register a passenger account with **your real email address**. The demo accounts use made-up `@smartseat.in` addresses that can't receive mail.

**With Docker:** emails are caught by Mailpit. Open **http://localhost:8025** to see every e-ticket the app sends, no real inbox needed.

### Operator metrics
`operator/TripMetrics.java` computes per trip: passengers, revenue, occupancy as **seat-kilometres sold ÷ (seats × route km)**, seats resold, and **reuse revenue** (for every seat sold to more than one booking: everything except its single most valuable booking, i.e. money a whole-route system would not have made).

---

## Project structure

```
backend/src/main/java/com/smartseat/
  auth/        register, login, /me (JWT)
  security/    JwtService, JwtAuthFilter, principal
  config/      SecurityConfig (roles, CORS), OpenAPI
  user/        User entity, roles: PASSENGER, OPERATOR, ADMIN
  route/       Stop, Route, RouteStop (+ public read API)
  bus/         Bus, Seat (2+2 layout generation)
  trip/        Trip, search, seat map, smart plan, FareCalculator
  booking/     Booking, BookingLeg, hold/confirm/cancel/expire
    engine/    SegmentAllocationEngine  ← the core algorithm
  payment/     PaymentGateway, Mock + Razorpay, order/verify
  operator/    fleet, trips, manifest, dashboard metrics
  admin/       stops, routes, operator approval, platform stats
  seed/        DataSeeder (demo data)
  common/      BaseEntity, ApiException, GlobalExceptionHandler

frontend/src/
  pages/       Home, SearchResults, TripSeats, Checkout, BookingDetail,
               MyBookings, Login, Register, operator/, admin/
  components/  Layout, SearchForm, RouteLine, SegmentBar, ui
  store/       Redux Toolkit: auth, search, toasts
  api/         axios client with JWT interceptor
```

## API overview

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | anyone |
| GET | `/api/auth/me` | logged in |
| GET | `/api/stops`, `/api/routes` | anyone |
| GET | `/api/trips/search?from=&to=&date=&passengers=` | anyone |
| GET | `/api/trips/{id}/seats?from=&to=` | anyone |
| GET | `/api/trips/{id}/smart-plan?from=&to=&passengers=` | anyone |
| POST | `/api/bookings/hold` | passenger |
| GET | `/api/bookings/me`, `/api/bookings/{id}` | passenger |
| POST | `/api/bookings/{id}/cancel` | passenger |
| POST | `/api/payments/order`, `/api/payments/verify` | passenger |
| GET/POST | `/api/operator/buses`, `/api/operator/trips` | operator |
| POST | `/api/operator/trips/{id}/cancel` | operator |
| GET | `/api/operator/trips/{id}/manifest`, `/api/operator/dashboard` | operator |
| GET | `/api/admin/stats`, `/api/admin/operators` | admin |
| POST | `/api/admin/stops`, `/api/admin/routes` | admin |
| PATCH | `/api/admin/operators/{id}/approval`, `/api/admin/routes/{id}/active` | admin |

Full request/response schemas are in Swagger UI.

## Tests
```bash
cd backend
mvn verify        # tests + coverage report at target/site/jacoco/index.html
```
- `SegmentAllocationEngineTest`: overlap rules, reuse after drop-off, minimal smart plans, group plans, invalid ranges.
- `BookingFlowIntegrationTest`: full HTTP flow on the seeded data (search → seat map → hold → pay → overlap rejected with 409 → non-overlapping resale accepted), the smart plan on the full trip, and role checks.
- `ConcurrentBookingTest`: 20 passengers on real HTTP press Hold on the same seat at the same instant; exactly one wins, 19 get 409, the seat ends with one booking.
- `EmailTemplatesTest`: e-ticket content, HTML escaping, QR generation.
- `PhotoStorageTest`: real images accepted under random names; fake "images", empty and oversized files rejected; path traversal refused.

### Load test (k6)
`loadtest/race.js` races 200+ users for one seat and fails unless exactly one wins with zero double bookings and p95 latency under 1.5 s. See [`loadtest/README.md`](loadtest/README.md).

### Continuous integration
`.github/workflows/ci.yml` runs on every push and pull request: backend `mvn verify` (all tests + JaCoCo coverage, uploaded as an artifact) and the frontend production build. `.github/workflows/loadtest.yml` runs the k6 race against PostgreSQL on demand from the Actions tab.

In IntelliJ: right-click `src/test/java` → *Run All Tests*.

## Using PostgreSQL without Docker
Create a database `smartseat` (user/password `smartseat`), then run the backend with the `postgres` profile:
`SPRING_PROFILES_ACTIVE=postgres` (IntelliJ: *Run configuration → Active profiles: postgres*). Override `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` if yours differ.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` | `dev` = H2 in memory, `postgres` = PostgreSQL |
| `JWT_SECRET` | demo key | Base64 key, at least 32 bytes. **Change for production.** |
| `HOLD_MINUTES` | `10` | Seat hold while paying |
| `PAYMENT_PROVIDER` | `mock` | `mock` or `razorpay` |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed frontend origins |
| `SEED_DATA` | `true` | Fill an empty database with demo data |
| `app.timetable.days-ahead` | `7` | Daily services are kept bookable this many days ahead; `TimetableRoller` tops them up at startup and every night |
| `MAIL_ENABLED` | `false` | `true` sends real emails; `false` prints them to the log |
| `MAIL_HOST` / `MAIL_PORT` | `smtp.gmail.com` / `587` | SMTP server |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | empty | SMTP login (Gmail: address + App Password) |
| `MAIL_FROM` | `SmartSeat <no-reply@smartseat.in>` | Sender shown to passengers |
| `UPLOADS_DIR` | `uploads` | Folder for operator-uploaded bus photos |
| `FRONTEND_URL` | `http://localhost:5173` | Used for "View your ticket" links in emails |

## What's next
- Redis for the seat-search cache, distributed holds and WebSocket fan-out across several backend instances
- Flyway migrations instead of `ddl-auto: update`
- SMS/WhatsApp tickets, Razorpay refunds API on cancellation, retrying failed emails from an outbox table
- Sleeper and double-deck layouts

## Talking about it in interviews
- **Problem:** whole-route seat inventory wastes capacity on multi-stop routes.
- **Core idea:** model journeys as half-open segment intervals; a seat is a timeline, not a boolean.
- **Algorithm:** BitSet availability in O(segments); greedy farthest-reach seat-change planning, which is provably minimal (interval cover).
- **Correctness under load:** pessimistic row lock per trip makes check-then-insert atomic; holds with expiry stop abandoned checkouts from blocking seats.
- **Design:** modular monolith (auth, route, trip, booking, payment, operator, admin), payment provider behind an interface, role-based security with JWT.
- **Proof, not claims:** a JUnit race test in CI and a k6 load test (200 users, one seat: exactly one winner, zero double bookings).
- **Real-time:** STOMP WebSocket seat updates, broadcast after commit so viewers never see rolled-back changes.
- **Secure file uploads:** content sniffing by magic bytes, size limits, UUID names, no path traversal, cache headers; storage behind one class so it can move to S3.
- **Reliable notifications:** e-ticket emails are sent after commit and asynchronously, so email problems can never corrupt or slow down a booking.
- **Impact metric:** operator dashboard measures revenue earned only because of segment resale.
