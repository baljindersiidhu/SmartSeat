/**
 * SmartSeat double-booking race test (k6).
 *
 * N passengers, each with their own account, press "Hold" on the SAME seat at the same moment.
 * Pass criteria (enforced as k6 thresholds, so the run fails if any is broken):
 *   - exactly 1 hold succeeds (201)
 *   - the other N-1 get 409 Conflict ("seat just taken")
 *   - zero unexpected errors (5xx, timeouts)
 *   - zero double bookings: afterwards the seat has a single occupant for that stretch
 *   - 95% of hold requests answer within 1.5 s even under the pile-up
 *
 * Run (backend on :8080):   k6 run loadtest/race.js
 * Options:                  k6 run -e USERS=500 -e FROM=CHD -e TO=ASR -e DAYS_AHEAD=6 -e BASE_URL=http://localhost:8080 loadtest/race.js
 */
import http from 'k6/http'
import exec from 'k6/execution'
import { check, fail } from 'k6'
import { Counter } from 'k6/metrics'

const BASE = __ENV.BASE_URL || 'http://localhost:8080'
const USERS = Number(__ENV.USERS || 200)
const FROM = __ENV.FROM || 'CHD'
const TO = __ENV.TO || 'ASR'
const DAYS_AHEAD = Number(__ENV.DAYS_AHEAD || 6)

const holdsWon = new Counter('holds_won')
const holdsRejected = new Counter('holds_rejected')
const unexpected = new Counter('unexpected_errors')
const doubleBookings = new Counter('double_bookings')

export const options = {
  setupTimeout: '300s',
  scenarios: {
    race: {
      executor: 'shared-iterations',
      vus: USERS,
      iterations: USERS,
      maxDuration: '2m',
    },
  },
  thresholds: {
    holds_won: ['count==1'],
    holds_rejected: [`count==${USERS - 1}`],
    unexpected_errors: ['count==0'],
    double_bookings: ['count==0'],
    'http_req_duration{name:hold}': ['p(95)<1500'],
  },
}

const json = { headers: { 'Content-Type': 'application/json' } }
const authed = (token) => ({ headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, tags: { name: 'hold' } })

function isoDate(daysAhead) {
  const d = new Date(Date.now() + daysAhead * 86400000)
  return d.toISOString().slice(0, 10)
}

export function setup() {
  const stops = http.get(`${BASE}/api/stops`).json()
  const from = stops.find((s) => s.code === FROM)
  const to = stops.find((s) => s.code === TO)
  if (!from || !to) fail(`stops ${FROM}/${TO} not found: is the backend running with demo data?`)

  const date = isoDate(DAYS_AHEAD)
  const trips = http.get(`${BASE}/api/trips/search?from=${from.id}&to=${to.id}&date=${date}`).json()
  if (!trips.length) fail(`no trip ${FROM} to ${TO} on ${date}`)
  const tripId = trips[0].tripId

  const map = http.get(`${BASE}/api/trips/${tripId}/seats?from=${from.id}&to=${to.id}`).json()
  const seat = map.seats.find((s) => s.status === 'AVAILABLE')
  if (!seat) fail('no free seat left on that trip: pick another DAYS_AHEAD')

  // one account per passenger, created in parallel batches
  const run = `${Date.now()}`
  const tokens = []
  for (let start = 0; start < USERS; start += 25) {
    const batch = []
    for (let i = start; i < Math.min(USERS, start + 25); i++) {
      batch.push(['POST', `${BASE}/api/auth/register`,
        JSON.stringify({ fullName: `Load Tester ${i}`, email: `k6-${run}-${i}@loadtest.local`, password: 'secret123' }), json])
    }
    for (const res of http.batch(batch)) {
      if (res.status !== 201) fail(`registration failed: ${res.status} ${res.body}`)
      tokens.push(res.json('token'))
    }
  }
  console.log(`Racing ${USERS} passengers for seat ${seat.seatNumber} on trip ${tripId} (${FROM} to ${TO}, ${date})`)
  return { tripId, seatId: seat.seatId, seatNumber: seat.seatNumber, fromId: from.id, toId: to.id, tokens }
}

export default function (data) {
  const i = exec.scenario.iterationInTest
  const body = JSON.stringify({
    tripId: data.tripId,
    fromStopId: data.fromId,
    toStopId: data.toId,
    passengers: [{ name: `Load Tester ${i}`, age: 30, gender: 'MALE', seatId: data.seatId }],
  })
  const res = http.post(`${BASE}/api/bookings/hold`, body, authed(data.tokens[i]))
  if (res.status === 201) holdsWon.add(1)
  else if (res.status === 409) holdsRejected.add(1)
  else {
    unexpected.add(1)
    console.error(`unexpected ${res.status}: ${res.body}`)
  }
  check(res, { 'hold answered with 201 or 409': (r) => r.status === 201 || r.status === 409 })
}

export function teardown(data) {
  const map = http.get(`${BASE}/api/trips/${data.tripId}/seats?from=${data.fromId}&to=${data.toId}`).json()
  const seat = map.seats.find((s) => s.seatId === data.seatId)
  const ranges = seat.occupiedSegments
  // a correct system leaves exactly one occupied range on this seat for our stretch
  const ok = ranges.length === 1
  if (!ok) doubleBookings.add(ranges.length - 1)
  check(seat, { 'seat has exactly one booking afterwards': () => ok })
  console.log(`Seat ${data.seatNumber} occupied ranges after the race: ${JSON.stringify(ranges)}`)
}
