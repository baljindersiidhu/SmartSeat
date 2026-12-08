import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { ChevronLeft, Shuffle, SteeringWheel } from 'lucide-react'
import api, { errorMessage } from '../api/client'
import RouteLine from '../components/RouteLine'
import BusGallery from '../components/BusGallery'
import { amenityIcon } from './SearchResults'
import SeatMap from '../components/SeatMap'
import { ErrorBox, Spinner } from '../components/ui'
import { toast } from '../store'
import { useTripLive } from '../api/live'
import { busTypeLabel, dateTime, money } from '../utils/format'

const blankPassenger = { name: '', age: '', gender: 'MALE' }

export default function TripSeats() {
  const { tripId } = useParams()
  const [params] = useSearchParams()
  const from = params.get('from')
  const to = params.get('to')
  const pax = Math.min(6, Math.max(1, Number(params.get('passengers') || 1)))
  const navigate = useNavigate()
  const user = useSelector((s) => s.auth.user)

  const [map, setMap] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState([])
  const [plan, setPlan] = useState(null) // smart plan response, when the passenger chooses it
  const [passengers, setPassengers] = useState(() => Array.from({ length: pax }, () => ({ ...blankPassenger })))
  const [phone, setPhone] = useState(user?.phone || '')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(() => {
    setError('')
    api
      .get(`/trips/${tripId}/seats`, { params: { from, to } })
      .then(({ data }) => setMap(data))
      .catch((e) => setError(errorMessage(e)))
  }, [tripId, from, to])

  useEffect(load, [load])

  // ---------------------------------------------------------------- live seat updates
  const [flash, setFlash] = useState(() => new Set())
  const mapRef = useRef(map)
  mapRef.current = map
  const selectedRef = useRef(selected)
  selectedRef.current = selected

  const { connected } = useTripLive(tripId, async (evt) => {
    const current = mapRef.current
    if (!current) return
    if (evt.action === 'TRIP_CANCELLED') {
      toast('The operator has just cancelled this trip.', 'error')
      load()
      return
    }
    const a = current.from.sequence
    const b = current.to.sequence
    const overlaps = evt.legs.filter((l) => l.fromSeq < b && a < l.toSeq)

    let fresh
    try {
      fresh = (await api.get(`/trips/${tripId}/seats`, { params: { from, to } })).data
    } catch {
      return
    }
    setMap(fresh)

    // drop any seat the passenger had picked that someone else just took
    const stillFree = new Set(fresh.seats.filter((s) => s.status === 'AVAILABLE').map((s) => s.seatId))
    const lost = selectedRef.current.filter((id) => !stillFree.has(id))
    if (lost.length) {
      const names = lost.map((id) => fresh.seats.find((s) => s.seatId === id)?.seatNumber).join(', ')
      setSelected((sel) => sel.filter((id) => stillFree.has(id)))
      toast(`Seat ${names} was just taken by another passenger. Please pick another seat.`, 'error')
    } else if (overlaps.length && evt.action === 'HELD') {
      toast(`Seat ${overlaps.map((l) => l.seatNumber).join(', ')} was just reserved by someone else.`)
    } else if (overlaps.length && evt.action === 'RELEASED') {
      toast(`Seat ${overlaps.map((l) => l.seatNumber).join(', ')} is free again for your stretch.`, 'success')
    }

    if (evt.legs.length) {
      setFlash(new Set(evt.legs.map((l) => l.seatNumber)))
      setTimeout(() => setFlash(new Set()), 2400)
    }
  })

  // prefill the first passenger with the logged-in user's name
  useEffect(() => {
    if (user?.role === 'PASSENGER' && user.fullName) {
      setPassengers((ps) => (ps[0].name ? ps : [{ ...ps[0], name: user.fullName }, ...ps.slice(1)]))
    }
  }, [user])

  const needsSmartPlan = map && map.availableCount < pax

  const toggle = (seat) => {
    if (seat.status !== 'AVAILABLE') return
    setPlan(null)
    setSelected((sel) => {
      if (sel.includes(seat.seatId)) return sel.filter((id) => id !== seat.seatId)
      // Already have enough seats? Swap: the earliest pick makes way for the new one.
      // With one traveller this simply moves the selection to the clicked seat.
      if (sel.length >= pax) return [...sel.slice(1), seat.seatId]
      return [...sel, seat.seatId]
    })
  }

  const loadSmartPlan = async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/smart-plan`, { params: { from, to, passengers: pax } })
      if (!data.possible) {
        toast('Even with seat changes there is no room for your group on this bus.', 'error')
        return
      }
      setSelected([])
      setPlan(data)
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const setPassenger = (i, key, value) =>
    setPassengers((ps) => ps.map((p, idx) => (idx === i ? { ...p, [key]: value } : p)))

  const ready = plan ? true : selected.length === pax
  const total = map ? Number(map.farePerPassenger) * pax : 0

  const goToLogin = () =>
    navigate('/login', { state: { from: window.location.pathname + window.location.search } })

  const submit = async (e) => {
    e.preventDefault()
    if (!user) {
      goToLogin()
      return
    }
    if (user.role !== 'PASSENGER') {
      toast('Log in with a passenger account to book seats.', 'error')
      return
    }
    if (!ready) {
      toast(`Select ${pax} seat${pax > 1 ? 's' : ''} to continue.`)
      return
    }
    const stopIdAt = (seq) => map.routeStops[seq].stop.id
    const body = {
      tripId: Number(tripId),
      fromStopId: Number(from),
      toStopId: Number(to),
      contactPhone: phone,
      passengers: passengers.map((p, i) => ({
        name: p.name,
        age: Number(p.age),
        gender: p.gender,
        ...(plan
          ? { legs: plan.plans[i].map((l) => ({ seatId: l.seatId, fromStopId: stopIdAt(l.fromSeq), toStopId: stopIdAt(l.toSeq) })) }
          : { seatId: selected[i] }),
      })),
    }
    setSubmitting(true)
    try {
      const { data } = await api.post('/bookings/hold', body)
      navigate(`/checkout/${data.id}`)
    } catch (err) {
      toast(errorMessage(err), 'error')
      if (err.response?.status === 409) {
        setSelected([])
        setPlan(null)
        load()
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (error) return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><ErrorBox message={error} onRetry={load} /></div>
  if (!map) return <Spinner label="Loading seat map" />

  const seatNo = Object.fromEntries(map.seats.map((s) => [s.seatId, s.seatNumber]))

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1 text-sm text-gravel hover:text-asphalt">
        <ChevronLeft size={16} /> Back to results
      </button>

      <div className="mb-6 overflow-hidden rounded-2xl border border-kerb bg-white">
        <div className="grid gap-5 p-5 md:grid-cols-[260px_1fr_auto] md:items-center">
          <BusGallery photos={map.photos} busType={map.busType} brand={map.operatorColor} board={map.to.stop.city.toUpperCase()} />
          <div>
            <h1 className="type-sign text-2xl font-bold">
              {map.from.stop.city} <span className="text-sign">to</span> {map.to.stop.city}
              <span
                title={connected ? 'Seat changes by other passengers appear instantly' : 'Connecting to live updates'}
                className={`ml-3 inline-flex translate-y-[-3px] items-center gap-1.5 rounded-full px-2.5 py-1 align-middle text-xs font-semibold ${
                  connected ? 'bg-sign-soft text-sign' : 'bg-kerb text-gravel'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${connected ? 'led-pulse bg-[#22C55E]' : 'bg-gravel'}`} />
                {connected ? 'Live seats' : 'Connecting'}
              </span>
            </h1>
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-gravel">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: map.operatorColor || '#0F5E3C' }} />
              <span><b className="text-asphalt">{map.operatorName}</b>, {map.busName} ({busTypeLabel[map.busType]})</span>
            </p>
            {map.operatorTagline && <p className="mt-0.5 text-xs text-gravel">{map.operatorTagline}</p>}
            <p className="mt-1 text-sm">Boards {dateTime(map.from.time)} at {map.from.stop.name}</p>
            {map.amenities.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {map.amenities.map((a) => {
                  const Icon = amenityIcon[a] || SteeringWheel
                  return (
                    <li key={a} className="flex items-center gap-1 rounded-full bg-road px-2.5 py-1 text-xs text-gravel">
                      <Icon size={12} /> {a}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="rounded-xl bg-sign-soft px-4 py-3 text-center">
            <p className="type-sign text-3xl font-extrabold text-sign">{map.availableCount}</p>
            <p className="text-xs text-sign">seat{map.availableCount === 1 ? '' : 's'} free for your stretch</p>
          </div>
        </div>
        <div className="border-t border-kerb px-4 py-5">
          <RouteLine stops={map.routeStops} fromSeq={map.from.sequence} toSeq={map.to.sequence} drive />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* ------------------------------------------------ seat map */}
        <section className="panel p-5 sm:p-6" aria-label="Seat map">
          <SeatMap
            map={map}
            selected={selected}
            planSeatIds={new Set(plan ? plan.plans.flat().map((l) => l.seatId) : [])}
            onToggle={toggle}
            onClear={() => setSelected([])}
            flash={flash}
          />
        </section>

        {/* ------------------------------------------------ booking panel */}
        <form onSubmit={submit} className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {needsSmartPlan && (
            <div className="rounded-xl border-2 border-milestone bg-milestone-soft p-4">
              <p className="flex items-center gap-2 font-semibold">
                <Shuffle size={16} /> {map.availableCount === 0 ? 'No seat is free all the way' : `Only ${map.availableCount} seat${map.availableCount > 1 ? 's are' : ' is'} free all the way`}
              </p>
              <p className="mt-1 text-sm leading-relaxed">
                You can still travel by changing seats at a stop along the way. Same fare, planned with the fewest
                changes.
              </p>
              {!plan && (
                <button type="button" onClick={loadSmartPlan} className="btn-primary mt-3 w-full">
                  Show me a seat-change plan
                </button>
              )}
            </div>
          )}

          {plan && (
            <div className="panel p-4">
              <p className="font-semibold">Your seat plan</p>
              {plan.plans.map((legs, i) => (
                <div key={i} className="mt-3">
                  {pax > 1 && <p className="text-xs text-gravel">Traveller {i + 1}</p>}
                  <ol className="mt-1 space-y-1.5">
                    {legs.map((l, j) => (
                      <li key={j} className="flex items-center justify-between rounded-md bg-road px-3 py-2 text-sm">
                        <span>
                          Seat <b>{l.seatNumber}</b>
                        </span>
                        <span className="text-gravel">
                          {l.fromStop.split(' ')[0]} to {l.toStop.split(' ')[0]}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
              <button type="button" onClick={() => setPlan(null)} className="mt-3 text-sm text-gravel underline">
                Pick seats myself instead
              </button>
            </div>
          )}

          <div className="panel p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-semibold">Travellers</p>
              {!plan && (
                <p className="text-sm text-gravel">
                  {selected.length} of {pax} seat{pax > 1 ? 's' : ''} chosen
                </p>
              )}
            </div>
            <div className="mt-3 space-y-4">
              {passengers.map((p, i) => (
                <fieldset key={i} className="space-y-2">
                  <legend className="mb-1 text-sm text-gravel">
                    {plan
                      ? `Traveller ${i + 1}`
                      : selected[i]
                        ? `Seat ${seatNo[selected[i]]}`
                        : `Traveller ${i + 1}, pick a seat`}
                  </legend>
                  <input
                    className="field"
                    placeholder="Full name"
                    aria-label={`Traveller ${i + 1} name`}
                    value={p.name}
                    onChange={(e) => setPassenger(i, 'name', e.target.value)}
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="field"
                      type="number"
                      min="1"
                      max="120"
                      placeholder="Age"
                      aria-label={`Traveller ${i + 1} age`}
                      value={p.age}
                      onChange={(e) => setPassenger(i, 'age', e.target.value)}
                      required
                    />
                    <select
                      className="field"
                      aria-label={`Traveller ${i + 1} gender`}
                      value={p.gender}
                      onChange={(e) => setPassenger(i, 'gender', e.target.value)}
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </fieldset>
              ))}
              <div>
                <label className="label" htmlFor="phone">Contact phone</label>
                <input id="phone" className="field" placeholder="98xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="panel p-4">
            <div className="flex justify-between text-sm text-gravel">
              <span>
                {money(map.farePerPassenger)} × {pax}
              </span>
              <span>{map.to.distanceKm - map.from.distanceKm} km</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-semibold">Total</span>
              <span className="type-sign text-2xl font-bold">{money(total)}</span>
            </div>
            {user ? (
              <button type="submit" disabled={submitting || !ready} className="btn-accent mt-4 w-full py-3 text-base">
                {submitting ? 'Holding your seats' : 'Hold seats and pay'}
              </button>
            ) : (
              // a plain button, not a submit: logging in shouldn't make you fill in traveller details first
              <button type="button" onClick={goToLogin} className="btn-accent mt-4 w-full py-3 text-base">
                Log in to book
              </button>
            )}
            <p className="mt-2 text-center text-xs text-gravel">Seats are held for 10 minutes while you pay.</p>
          </div>
        </form>
      </div>
    </div>
  )
}
