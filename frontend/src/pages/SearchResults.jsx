import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setSearch } from '../store'
import { Armchair, BatteryCharging, Coffee, Droplets, Images, Lamp, Shuffle, SlidersHorizontal, Snowflake, Sun, Sunrise, Sunset, Moon, Wifi } from 'lucide-react'
import api, { errorMessage } from '../api/client'
import SearchForm, { useStops } from '../components/SearchForm'
import Photo from '../components/Photo'
import { BusPhoto } from '../components/BusGallery'
import { EmptyRoadArt } from '../components/art/SpotArt'
import { ErrorBox } from '../components/ui'
import { Reveal } from '../components/motion'
import { photoForCity } from '../utils/images'
import { busTypeLabel, duration, isoDate, money, time } from '../utils/format'

const sorts = {
  departure: { label: 'Earliest', fn: (a, b) => new Date(a.departAt) - new Date(b.departAt) },
  fare: { label: 'Cheapest', fn: (a, b) => a.fare - b.fare },
  seats: { label: 'Most seats', fn: (a, b) => b.availableSeats - a.availableSeats },
}

const slots = [
  { key: 'morning', label: 'Morning', hint: '6 am to 12 pm', icon: Sunrise, test: (h) => h >= 6 && h < 12 },
  { key: 'afternoon', label: 'Afternoon', hint: '12 to 6 pm', icon: Sun, test: (h) => h >= 12 && h < 18 },
  { key: 'evening', label: 'Evening', hint: '6 to 11 pm', icon: Sunset, test: (h) => h >= 18 && h < 23 },
  { key: 'night', label: 'Night', hint: '11 pm to 6 am', icon: Moon, test: (h) => h >= 23 || h < 6 },
]

export const amenityIcon = {
  WiFi: Wifi,
  'Charging Point': BatteryCharging,
  'Water Bottle': Droplets,
  Blanket: Snowflake,
  'Reading Light': Lamp,
  Snacks: Coffee,
}

export default function SearchResults() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const stops = useStops()
  const from = params.get('from')
  const to = params.get('to')
  const date = params.get('date')
  const passengers = Number(params.get('passengers') || 1)
  const [state, setState] = useState({ loading: true, error: '', results: [] })
  const [sort, setSort] = useState('departure')
  const [types, setTypes] = useState([])
  const [times, setTimes] = useState([])
  const [showFilters, setShowFilters] = useState(false)

  const load = useCallback(() => {
    setState({ loading: true, error: '', results: [] })
    api
      .get('/trips/search', { params: { from, to, date, passengers } })
      .then(({ data }) => setState({ loading: false, error: '', results: data }))
      .catch((e) => setState({ loading: false, error: errorMessage(e), results: [] }))
  }, [from, to, date, passengers])
  useEffect(load, [load])

  const dispatch = useDispatch()
  useEffect(() => {
    if (from && to && date) dispatch(setSearch({ from, to, date, passengers }))
  }, [from, to, date, passengers, dispatch])

  const fromStop = stops.find((s) => String(s.id) === from)
  const toStop = stops.find((s) => String(s.id) === to)

  const days = useMemo(() => {
    const base = new Date(`${date}T00:00:00`)
    const today = new Date(new Date().toDateString())
    const start = new Date(Math.max(today, base.getTime() - 2 * 86400000))
    return Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * 86400000))
  }, [date])

  const results = state.results
    .filter((r) => !types.length || types.includes(r.busType))
    .filter((r) => !times.length || times.some((k) => slots.find((s) => s.key === k).test(new Date(r.departAt).getHours())))
    .sort(sorts[sort].fn)

  const toggle = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const typeCounts = state.results.reduce((acc, r) => ({ ...acc, [r.busType]: (acc[r.busType] || 0) + 1 }), {})
  const cheapest = state.results.length ? Math.min(...state.results.map((r) => Number(r.fare))) : null

  return (
    <div>
      {/* destination banner */}
      <section className="relative">
        <Photo name={photoForCity(toStop?.city)} width={1600} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-r from-sign-dark/95 via-sign-dark/80 to-sign-dark/40" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-10 text-white sm:px-6">
          <p className="text-sm text-white/75">{state.loading ? 'Searching buses' : `${state.results.length} bus${state.results.length === 1 ? '' : 'es'} found`}</p>
          <h1 className="type-sign mt-1 text-3xl font-extrabold sm:text-4xl">
            {fromStop?.city || 'From'} <span className="text-milestone">to</span> {toStop?.city || 'destination'}
          </h1>
          {cheapest != null && <p className="mt-2 text-white/80">Fares from {money(cheapest)} per person</p>}
        </div>
      </section>

      <div className="relative mx-auto -mt-12 max-w-6xl px-4 sm:px-6">
        <SearchForm compact />

        {/* date strip */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Travel date">
          {days.map((d) => {
            const iso = isoDate(d)
            const active = iso === date
            return (
              <button
                key={iso}
                role="tab"
                aria-selected={active}
                onClick={() => navigate(`/search?from=${from}&to=${to}&date=${iso}&passengers=${passengers}`)}
                className={`min-w-[5.5rem] flex-1 rounded-xl border px-3 py-2 text-center transition-colors ${
                  active ? 'border-sign bg-sign text-white' : 'border-kerb bg-white hover:border-sign'
                }`}
              >
                <span className={`block text-xs ${active ? 'text-white/80' : 'text-gravel'}`}>
                  {d.toLocaleDateString('en-IN', { weekday: 'short' })}
                </span>
                <span className="block font-semibold">{d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[250px_1fr]">
        {/* filters */}
        <aside className={`${showFilters ? 'block' : 'hidden'} space-y-6 lg:block`}>
          <div className="rounded-2xl border border-kerb bg-white p-5">
            <p className="font-semibold">Departure time</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {slots.map(({ key, label, hint, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => toggle(times, setTimes, key)}
                  aria-pressed={times.includes(key)}
                  title={hint}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs transition-colors ${
                    times.includes(key) ? 'border-sign bg-sign-soft text-sign' : 'border-kerb text-gravel hover:border-gravel'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-6 font-semibold">Bus type</p>
            <div className="mt-3 space-y-2">
              {Object.entries(busTypeLabel).map(([k, v]) => (
                <label key={k} className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4 accent-[#0F5E3C]" checked={types.includes(k)} onChange={() => toggle(types, setTypes, k)} />
                    {v}
                  </span>
                  <span className="text-gravel">{typeCounts[k] || 0}</span>
                </label>
              ))}
            </div>
            {(types.length > 0 || times.length > 0) && (
              <button onClick={() => { setTypes([]); setTimes([]) }} className="mt-5 text-sm font-medium text-sign underline">
                Clear filters
              </button>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl bg-sign p-5 text-white">
            <Shuffle size={20} className="text-milestone" />
            <p className="mt-2 font-semibold">Bus looks full?</p>
            <p className="mt-1 text-sm text-white/80">Open it anyway. If seats free up along the way, we&apos;ll plan a seat change for you.</p>
          </div>
        </aside>

        {/* results */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <button onClick={() => setShowFilters((v) => !v)} className="btn-ghost py-2 lg:hidden">
              <SlidersHorizontal size={16} /> Filters
            </button>
            <p className="hidden text-sm text-gravel lg:block">
              {passengers} traveller{passengers > 1 ? 's' : ''}, showing {results.length} of {state.results.length}
            </p>
            <div className="flex rounded-xl border border-kerb bg-white p-1" role="group" aria-label="Sort results">
              {Object.entries(sorts).map(([k, v]) => (
                <button key={k} onClick={() => setSort(k)} aria-pressed={sort === k}
                  className={`rounded-lg px-3 py-1.5 text-sm ${sort === k ? 'bg-sign text-white' : 'text-gravel hover:text-asphalt'}`}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {state.error && <ErrorBox message={state.error} onRetry={load} />}
          {state.loading && (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton h-44 rounded-2xl border border-kerb" />)}
            </div>
          )}
          {!state.loading && !state.error && results.length === 0 && (
            <div className="flex flex-col items-center rounded-2xl border border-kerb bg-white px-6 py-14 text-center">
              <EmptyRoadArt className="h-28" />
              <h3 className="type-sign mt-4 text-lg font-bold">
                {state.results.length ? 'No buses match these filters' : 'No buses on this date'}
              </h3>
              <p className="mt-2 max-w-md text-sm text-gravel">
                {state.results.length
                  ? 'Clear a filter to see the other buses.'
                  : 'No scheduled bus serves this stretch that day, or they have already left your stop. Pick another date above.'}
              </p>
            </div>
          )}
          <ul className="space-y-4">
            {results.map((r, i) => (
              <Reveal as="li" key={`${r.tripId}-${sort}-${types.join()}-${times.join()}`} delay={i * 90}>
                <TripCard r={r} passengers={passengers} />
              </Reveal>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

function TripCard({ r, passengers }) {
  const soldOut = r.availableSeats < passengers && !r.smartPlanAvailable
  const link = `/trip/${r.tripId}?from=${r.fromStop.id}&to=${r.toStop.id}&passengers=${passengers}`
  const pct = Math.round((r.availableSeats / r.totalSeats) * 100)
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-kerb bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-sign/30 hover:shadow-[0_20px_40px_-22px_rgba(10,67,41,0.45)] ${soldOut ? 'opacity-60' : 'cursor-pointer'}`}>
      <div className="grid gap-5 p-5 md:grid-cols-[170px_1fr_auto] md:items-center">
        <div className="flex items-center gap-4 md:block">
          <div className="relative w-36 shrink-0 overflow-hidden rounded-xl md:w-full">
            <BusPhoto src={r.coverPhotoUrl} alt={`${r.operatorName} bus`} busType={r.busType} brand={r.operatorColor}
              board={r.toStop.city.toUpperCase()} className="aspect-[4/3] w-full" />
            {r.photoCount > 1 && (
              <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                <Images size={11} /> {r.photoCount}
              </span>
            )}
          </div>
          <div className="md:mt-3">
            <p className="flex items-center gap-1.5 font-semibold leading-tight">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.operatorColor || '#0F5E3C' }} />
              {r.operatorName}
            </p>
            <p className="text-sm text-gravel">{busTypeLabel[r.busType]}</p>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-4">
            <div>
              <p className="type-sign text-2xl font-bold">{time(r.departAt)}</p>
              <p className="text-sm text-gravel">{r.fromStop.city}</p>
            </div>
            <div className="flex flex-1 flex-col items-center">
              <span className="text-xs font-medium text-gravel">{duration(r.durationMinutes)}</span>
              <span className="relative my-1.5 h-0.5 w-full bg-kerb">
                <span className="absolute -top-1 left-0 h-2.5 w-2.5 rounded-full border-2 border-sign bg-white" />
                <span className="absolute -top-1 right-0 h-2.5 w-2.5 rounded-full bg-sign" />
              </span>
              <span className="text-xs text-gravel">{r.distanceKm} km</span>
            </div>
            <div className="text-right">
              <p className="type-sign text-2xl font-bold">{time(r.arriveAt)}</p>
              <p className="text-sm text-gravel">{r.toStop.city}</p>
            </div>
          </div>
          {r.amenities.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {r.amenities.map((a) => {
                const Icon = amenityIcon[a] || Armchair
                return (
                  <li key={a} className="flex items-center gap-1 rounded-full bg-road px-2.5 py-1 text-xs text-gravel">
                    <Icon size={12} /> {a}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-end justify-between gap-5 border-t border-kerb pt-4 md:flex-col md:items-end md:border-0 md:pt-0">
          <div className="md:text-right">
            <p className="text-xs text-gravel">per person</p>
            <p className="type-sign text-2xl font-extrabold">{money(r.fare)}</p>
          </div>
          {soldOut ? (
            <span className="btn-ghost pointer-events-none">Full</span>
          ) : (
            // the link's ::after covers the whole card, so clicking anywhere on the bus opens it
            <Link to={link} className="btn-primary px-5 after:absolute after:inset-0 after:content-['']">Select seats</Link>
          )}
        </div>
      </div>

      {/* availability strip */}
      <div className="flex items-center gap-3 border-t border-kerb bg-road/60 px-5 py-2.5 text-sm">
        {r.availableSeats >= passengers ? (
          <>
            <span className="h-1.5 w-28 overflow-hidden rounded-full bg-kerb">
              <span className={`block h-full rounded-full ${pct < 20 ? 'bg-signal' : 'bg-sign'}`} style={{ width: `${Math.max(pct, 4)}%` }} />
            </span>
            <span className={pct < 20 ? 'font-medium text-signal' : 'text-sign'}>
              {r.availableSeats} of {r.totalSeats} seats free{pct < 20 ? ', filling fast' : ''}
            </span>
          </>
        ) : r.smartPlanAvailable ? (
          <span className="flex items-center gap-1.5 font-medium text-asphalt">
            <Shuffle size={14} className="text-sign" /> No seat is free all the way, but you can travel with one seat change
          </span>
        ) : (
          <span className="text-signal">Full for this stretch</span>
        )}
      </div>
    </div>
  )
}
