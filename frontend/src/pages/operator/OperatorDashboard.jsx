import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { refreshMe } from '../../store/authSlice'
import { BusPhoto } from '../../components/BusGallery'
import { useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarClock, Gauge, ImagePlus, IndianRupee, Plus, Ticket, Trash2 } from 'lucide-react'
import BusArt from '../../components/art/BusArt'
import { CountUp, Reveal } from '../../components/motion'
import api, { errorMessage } from '../../api/client'
import { Empty, ErrorBox, Modal, Spinner, Stat, StatusPill } from '../../components/ui'
import { toast } from '../../store'
import { busTypeLabel, dateTime, isoDate, money } from '../../utils/format'


const tabs = [
  ['overview', 'Overview'],
  ['trips', 'Trips'],
  ['fleet', 'Fleet'],
]

export default function OperatorDashboard() {
  const dispatch = useDispatch()
  const user = useSelector((s) => s.auth.user)
  // pick up brand colour and approval changes made since login
  useEffect(() => {
    dispatch(refreshMe())
  }, [dispatch])
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'overview'
  const [dash, setDash] = useState(null)
  const [error, setError] = useState('')

  const loadDash = useCallback(() => {
    api.get('/operator/dashboard').then(({ data }) => setDash(data)).catch((e) => setError(errorMessage(e)))
  }, [])
  useEffect(loadDash, [loadDash])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-sign-dark px-6 py-7 text-white sm:px-8">
        <div className="relative z-10 max-w-lg">
          <p className="text-sm text-white/70">Operator dashboard</p>
          <h1 className="type-sign mt-1 text-3xl font-extrabold">{dash?.companyName || 'Your company'}</h1>
          <p className="mt-2 text-white/80">Your fleet, your trips and how much segment resale is earning you.</p>
          <button className="btn-accent mt-5" onClick={() => setParams({ tab: 'trips' })}>
            <Plus size={16} /> Schedule a trip
          </button>
        </div>
        <div className="pointer-events-none absolute bottom-2 right-6 hidden w-[420px] md:block" aria-hidden="true">
          <div className="absolute bottom-4 left-0 h-2 w-full rounded-full bg-black/25" />
          <BusArt variant="AC_SEATER" brand={user?.brandColor} board="BATHINDA" className="absolute bottom-6 left-0 w-56 opacity-90" />
          <BusArt variant="VOLVO_AC" brand={user?.brandColor} board="AMRITSAR" className="relative ml-auto w-64" />
        </div>
      </div>
      {dash && !dash.approved && (
        <p className="mt-4 rounded-lg border-2 border-milestone bg-milestone-soft px-4 py-3 text-sm">
          Your account is waiting for admin approval. You can add buses now and publish trips once approved.
        </p>
      )}

      <div className="mt-5 flex gap-1 border-b border-kerb" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === k ? 'border-sign text-sign' : 'border-transparent text-gravel hover:text-asphalt'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {error && <ErrorBox message={error} onRetry={loadDash} />}
        {tab === 'overview' && (dash ? <Overview d={dash} /> : !error && <Spinner />)}
        {tab === 'trips' && <Trips onChange={loadDash} />}
        {tab === 'fleet' && <Fleet onChange={loadDash} brand={user?.brandColor} />}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- overview

function Overview({ d }) {
  const revenue = d.revenueByDay.map((r) => ({
    day: new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    revenue: Number(r.revenue),
    bookings: r.bookings,
  }))
  const occupancy = d.upcomingOccupancy.map((o) => ({
    name: `${new Date(o.departureTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ${new Date(o.departureTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}`,
    occupancy: o.occupancyPercent,
    label: o.label,
  }))
  const share = Number(d.totalRevenue) > 0 ? Math.round((Number(d.reuseRevenue) / Number(d.totalRevenue)) * 100) : 0

  return (
    <div className="space-y-6">
      {/* the number this product exists for gets its own band */}
      <div className="rounded-2xl bg-milestone p-6 text-asphalt">
        <p className="font-medium text-asphalt/75">Earned from reselling freed-up segments</p>
        <p className="type-sign mt-1 text-4xl font-extrabold"><CountUp value={d.reuseRevenue} format={money} /></p>
        <p className="mt-2 max-w-2xl text-sm text-asphalt/80">
          {d.reusedSeats} seats were sold to more than one passenger on the same trip. That is {share}% of your
          revenue a whole-route booking system would not have earned.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={IndianRupee} tone="green" label="Total revenue" value={<CountUp value={d.totalRevenue} format={money} />} hint="Confirmed bookings only" />
        <Stat icon={Ticket} tone="yellow" label="Confirmed bookings" value={<CountUp value={d.confirmedBookings} />} hint={`${d.passengers} passengers`} />
        <Stat icon={Gauge} tone="slate" label="Average occupancy" value={<CountUp value={d.averageOccupancy} format={(n) => `${n.toFixed(1)}%`} />} hint="Seat-km sold on trips with bookings" />
        <Stat icon={CalendarClock} tone="green" label="Upcoming trips" value={<CountUp value={d.upcomingTrips} />} hint={`${d.buses} buses in your fleet`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel p-5">
          <h2 className="font-semibold">Revenue, last 14 days</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid stroke="#DCE1DE" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B7480' }} tickLine={false} axisLine={false} interval={1} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7480' }} tickLine={false} axisLine={false} width={56}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`} />
                <Tooltip formatter={(v) => money(v)} />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#0F5E3C" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-semibold">Occupancy of your next trips</h2>
          {occupancy.length === 0 ? (
            <p className="mt-4 text-sm text-gravel">No upcoming trips. Schedule one from the Trips tab.</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancy} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid stroke="#DCE1DE" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6B7480' }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7480' }} tickLine={false} axisLine={false} width={40}
                    tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v) => `${v}%`} labelFormatter={(l, p) => p?.[0]?.payload.label || l} />
                  <Bar dataKey="occupancy" name="Occupancy" fill="#F2C230" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="panel p-5">
        <h2 className="font-semibold">Most booked stretches</h2>
        {d.topJourneys.length === 0 ? (
          <p className="mt-3 text-sm text-gravel">No bookings yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {d.topJourneys.map((j) => {
              const max = d.topJourneys[0].passengers
              return (
                <li key={j.journey} className="grid grid-cols-[minmax(8rem,14rem)_1fr_3rem] items-center gap-3 text-sm">
                  <span>{j.journey}</span>
                  <span className="h-2.5 rounded bg-kerb">
                    <span className="block h-full rounded bg-sign" style={{ width: `${(j.passengers / max) * 100}%` }} />
                  </span>
                  <span className="text-right text-gravel">{j.passengers}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- trips

function Trips({ onChange }) {
  const [trips, setTrips] = useState(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [manifest, setManifest] = useState(null)
  const [filter, setFilter] = useState('upcoming')

  const load = useCallback(() => {
    api.get('/operator/trips').then(({ data }) => setTrips(data)).catch((e) => setError(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  const cancelTrip = async (t) => {
    if (!window.confirm(`Cancel the ${dateTime(t.departureTime)} trip? All ${t.bookings} bookings will be refunded.`)) return
    try {
      await api.post(`/operator/trips/${t.id}/cancel`)
      toast('Trip cancelled and passengers refunded.', 'success')
      load()
      onChange()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const openManifest = async (t) => {
    try {
      const { data } = await api.get(`/operator/trips/${t.id}/manifest`)
      setManifest({ trip: t, rows: data })
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!trips) return <Spinner />

  const now = Date.now()
  const shown = trips
    .filter((t) => (filter === 'upcoming' ? new Date(t.departureTime) > now && t.status === 'SCHEDULED' : !(new Date(t.departureTime) > now && t.status === 'SCHEDULED')))
    .sort((a, b) => (filter === 'upcoming' ? new Date(a.departureTime) - new Date(b.departureTime) : new Date(b.departureTime) - new Date(a.departureTime)))

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-kerb bg-white p-1">
          {[['upcoming', 'Upcoming'], ['past', 'Past and cancelled']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
              className={`rounded-md px-3 py-1.5 text-sm ${filter === k ? 'bg-sign text-white' : 'text-gravel'}`}>{l}</button>
          ))}
        </div>
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Schedule a trip</button>
      </div>

      {shown.length === 0 ? (
        <Empty title={filter === 'upcoming' ? 'No upcoming trips' : 'No past trips'}>
          {filter === 'upcoming' ? 'Schedule a trip to start selling seats.' : null}
        </Empty>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-kerb text-left text-gravel">
              <tr>
                <th className="px-4 py-3 font-normal">Departure</th>
                <th className="px-4 py-3 font-normal">Route and bus</th>
                <th className="px-4 py-3 text-right font-normal">Passengers</th>
                <th className="px-4 py-3 text-right font-normal">Occupancy</th>
                <th className="px-4 py-3 text-right font-normal">Revenue</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-kerb">
              {shown.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{dateTime(t.departureTime)}</td>
                  <td className="px-4 py-3">
                    {t.routeName}
                    <div className="text-xs text-gravel">{t.busName}, {t.busRegistration}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {t.passengers}
                    {t.reusedSeats > 0 && <div className="text-xs text-sign">{t.reusedSeats} seats resold</div>}
                  </td>
                  <td className="px-4 py-3 text-right">{t.occupancyPercent}%</td>
                  <td className="px-4 py-3 text-right">{money(t.revenue)}</td>
                  <td className="px-4 py-3"><StatusPill status={t.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button className="font-medium text-sign underline" onClick={() => openManifest(t)}>Manifest</button>
                    {t.status === 'SCHEDULED' && new Date(t.departureTime) > now && (
                      <button className="ml-4 font-medium text-signal underline" onClick={() => cancelTrip(t)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <CreateTrip
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false)
            load()
            onChange()
          }}
        />
      )}

      {manifest && (
        <Modal wide title={`Passenger manifest, ${dateTime(manifest.trip.departureTime)}`} onClose={() => setManifest(null)}>
          {manifest.rows.length === 0 ? (
            <p className="text-sm text-gravel">No confirmed passengers yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-gravel">
                <tr>
                  <th className="pb-2 font-normal">Seat</th>
                  <th className="pb-2 font-normal">Passenger</th>
                  <th className="pb-2 font-normal">Boards</th>
                  <th className="pb-2 font-normal">Drops</th>
                  <th className="pb-2 font-normal">PNR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kerb">
                {manifest.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="py-2 font-semibold">{r.seatNumber}</td>
                    <td className="py-2">{r.passengerName} <span className="text-gravel">({r.age})</span></td>
                    <td className="py-2">{r.boardAt.split(' ')[0]}</td>
                    <td className="py-2">{r.dropAt.split(' ')[0]}</td>
                    <td className="py-2 text-gravel">{r.pnr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
    </div>
  )
}

function CreateTrip({ onClose, onCreated }) {
  const [routes, setRoutes] = useState([])
  const [buses, setBuses] = useState([])
  const [form, setForm] = useState({ routeId: '', busId: '', date: isoDate(new Date(Date.now() + 86400000)), time: '08:00', farePerKm: '3' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/routes').then(({ data }) => setRoutes(data.filter((r) => r.active)))
    api.get('/operator/buses').then(({ data }) => setBuses(data))
  }, [])

  const route = routes.find((r) => String(r.id) === form.routeId)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/operator/trips', {
        routeId: Number(form.routeId),
        busId: Number(form.busId),
        departureTime: `${form.date}T${form.time}:00`,
        farePerKm: Number(form.farePerKm),
      })
      toast('Trip scheduled. It is now visible in search.', 'success')
      onCreated()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Schedule a trip" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="route">Route</label>
          <select id="route" className="field" required value={form.routeId} onChange={set('routeId')}>
            <option value="">Choose a route</option>
            {routes.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.totalDistanceKm} km)</option>)}
          </select>
          {route && (
            <p className="mt-1 text-xs text-gravel">
              Stops: {route.stops.map((s) => s.stop.city).join(', ')}
            </p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="bus">Bus</label>
          <select id="bus" className="field" required value={form.busId} onChange={set('busId')}>
            <option value="">Choose a bus</option>
            {buses.map((b) => <option key={b.id} value={b.id}>{b.name}, {b.registrationNumber} ({b.totalSeats} seats)</option>)}
          </select>
          {buses.length === 0 && <p className="mt-1 text-xs text-signal">Add a bus in the Fleet tab first.</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="date">Departure date</label>
            <input id="date" type="date" className="field" min={isoDate()} required value={form.date} onChange={set('date')} />
          </div>
          <div>
            <label className="label" htmlFor="time">Time from first stop</label>
            <input id="time" type="time" className="field" required value={form.time} onChange={set('time')} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="fare">Fare per km (₹)</label>
          <input id="fare" type="number" step="0.1" min="0.5" max="20" className="field" required value={form.farePerKm} onChange={set('farePerKm')} />
          {route && (
            <p className="mt-1 text-xs text-gravel">
              Full route fare: {money(route.totalDistanceKm * Number(form.farePerKm || 0))}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving ? 'Scheduling' : 'Schedule trip'}</button>
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------- fleet

/** One bus in the fleet, with its photo manager (upload with progress, delete). */
function FleetBus({ bus, brand, onUpdated }) {
  const [kind, setKind] = useState('EXTERIOR')
  const [progress, setProgress] = useState(null)
  const input = useRef(null)

  const upload = async (file) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Choose a JPEG, PNG or WebP photo.', 'error')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Photos can be at most 5 MB.', 'error')
      return
    }
    const body = new FormData()
    body.append('file', file)
    body.append('kind', kind)
    body.append('caption', file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120))
    setProgress(0)
    try {
      const { data } = await api.post(`/operator/buses/${bus.id}/photos`, body, {
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)),
      })
      onUpdated(data)
      toast('Photo added. Passengers see it when choosing seats.', 'success')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setProgress(null)
      if (input.current) input.current.value = ''
    }
  }

  const remove = async (photo) => {
    if (!window.confirm('Remove this photo?')) return
    try {
      const { data } = await api.delete(`/operator/buses/${bus.id}/photos/${photo.id}`)
      onUpdated(data)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-kerb bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="w-32 rounded-xl bg-road px-2 py-3"><BusArt variant={bus.busType} brand={brand} board={bus.registrationNumber} className="w-full" /></div>
        <div className="flex-1">
          <p className="font-semibold">{bus.name}</p>
          <p className="text-sm text-gravel">{bus.registrationNumber}, {busTypeLabel[bus.busType]}</p>
          {bus.amenities && <p className="mt-1 text-xs text-gravel">{bus.amenities.split(',').join(', ')}</p>}
        </div>
        <p className="type-sign text-xl font-bold">{bus.totalSeats} <span className="text-sm font-normal text-gravel">seats</span></p>
      </div>
      <div className="border-t border-kerb bg-road/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">Photos <span className="text-gravel">({bus.photos.length} of 8)</span></p>
          <div className="flex items-center gap-2">
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="field w-auto py-1.5 text-xs" aria-label="Photo type">
              <option value="EXTERIOR">Outside</option>
              <option value="INTERIOR">Inside</option>
            </select>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            <button type="button" disabled={progress !== null || bus.photos.length >= 8} onClick={() => input.current?.click()} className="btn-primary px-3 py-1.5 text-xs">
              <ImagePlus size={14} /> {progress !== null ? `Uploading ${progress}%` : 'Add photo'}
            </button>
          </div>
        </div>
        {progress !== null && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-kerb">
            <div className="h-full bg-sign transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        )}
        {bus.photos.length === 0 ? (
          <p className="mt-3 text-xs text-gravel">Passengers book more often when they can see the bus. Add outside and inside photos (JPEG, PNG or WebP, up to 5 MB).</p>
        ) : (
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {bus.photos.map((p) => (
              <div key={p.id} className="group relative aspect-square overflow-hidden rounded-lg bg-kerb">
                <BusPhoto src={p.url} alt={p.caption || 'Bus photo'} busType={bus.busType} brand={brand} className="h-full w-full" />
                <span className="absolute left-1 top-1 rounded bg-black/55 px-1.5 text-[10px] text-white">{p.kind === 'INTERIOR' ? 'Inside' : 'Outside'}</span>
                <button type="button" onClick={() => remove(p)} aria-label="Remove photo"
                  className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-signal opacity-0 shadow transition-opacity focus:opacity-100 group-hover:opacity-100">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Fleet({ onChange, brand }) {
  const [buses, setBuses] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', registrationNumber: '', busType: 'AC_SEATER', totalSeats: 36, amenities: 'Charging Point,Water Bottle' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    api.get('/operator/buses').then(({ data }) => setBuses(data)).catch((e) => setError(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/operator/buses', { ...form, totalSeats: Number(form.totalSeats) })
      toast('Bus added to your fleet.', 'success')
      setForm({ ...form, name: '', registrationNumber: '' })
      load()
      onChange()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />
  if (!buses) return <Spinner />

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        {buses.length === 0 && <Empty title="No buses yet">Add your first bus with the form.</Empty>}
        {buses.map((b) => (
          <FleetBus key={b.id} bus={b} brand={brand} onUpdated={(nb) => setBuses((list) => list.map((x) => (x.id === nb.id ? nb : x)))} />
        ))}
      </div>

      <form onSubmit={submit} className="panel space-y-4 self-start p-5">
        <h2 className="font-semibold">Add a bus</h2>
        <div>
          <label className="label" htmlFor="bname">Name</label>
          <input id="bname" className="field" required placeholder="Volvo 9600" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label" htmlFor="reg">Registration number</label>
          <input id="reg" className="field" required placeholder="PB10AB1234" value={form.registrationNumber} onChange={set('registrationNumber')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="btype">Type</label>
            <select id="btype" className="field" value={form.busType} onChange={set('busType')}>
              {Object.entries(busTypeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="seats">Seats</label>
            <input id="seats" type="number" min="4" max="60" className="field" required value={form.totalSeats} onChange={set('totalSeats')} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="amen">Amenities</label>
          <input id="amen" className="field" placeholder="WiFi,Charging Point" value={form.amenities} onChange={set('amenities')} />
          <p className="mt-1 text-xs text-gravel">Separate with commas. Seats are laid out 2 + 2.</p>
        </div>
        <button className="btn-primary w-full" disabled={saving}>{saving ? 'Adding' : 'Add bus'}</button>
      </form>
    </div>
  )
}
