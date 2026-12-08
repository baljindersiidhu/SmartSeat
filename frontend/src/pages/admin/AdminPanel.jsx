import { useCallback, useEffect, useState } from 'react'
import { Building2, IndianRupee, Network, Plus, Trash2, Users } from 'lucide-react'
import api, { errorMessage } from '../../api/client'
import { ErrorBox, Spinner, Stat } from '../../components/ui'
import { toast } from '../../store'
import { money } from '../../utils/format'
import { CountUp } from '../../components/motion'

export default function AdminPanel() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const loadStats = useCallback(() => {
    api.get('/admin/stats').then(({ data }) => setStats(data)).catch((e) => setError(errorMessage(e)))
  }, [])
  useEffect(loadStats, [loadStats])

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-asphalt px-6 py-7 text-white sm:px-8">
        <p className="text-sm text-white/60">SmartSeat platform</p>
        <h1 className="type-sign mt-1 text-3xl font-extrabold">Admin console</h1>
        <p className="mt-2 max-w-xl text-white/75">Approve operators and manage the stops and routes they run on.</p>
      </div>
      {error && <ErrorBox message={error} onRetry={loadStats} />}
      {stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={IndianRupee} label="Revenue (confirmed)" value={<CountUp value={stats.totalRevenue} format={money} />} hint={`${stats.confirmedBookings} bookings, ${stats.cancelledBookings} cancelled`} />
          <Stat icon={Users} tone="yellow" label="Passengers" value={<CountUp value={stats.passengers} />} />
          <Stat icon={Building2} tone="slate" label="Operators" value={<CountUp value={stats.operators} />} hint={stats.pendingOperators ? `${stats.pendingOperators} waiting for approval` : 'All approved'} />
          <Stat icon={Network} label="Network" value={`${stats.routes} routes`} hint={`${stats.stops} stops, ${stats.scheduledTrips} scheduled trips`} />
        </div>
      ) : (
        !error && <Spinner />
      )}

      <Operators onChange={loadStats} />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <StopForm onChange={loadStats} />
        <Routes onChange={loadStats} />
      </div>
    </div>
  )
}

function Operators({ onChange }) {
  const [list, setList] = useState(null)
  const load = useCallback(() => {
    api.get('/admin/operators').then(({ data }) => setList(data)).catch((e) => toast(errorMessage(e), 'error'))
  }, [])
  useEffect(load, [load])

  const setApproval = async (op, approved) => {
    try {
      await api.patch(`/admin/operators/${op.id}/approval`, null, { params: { approved } })
      toast(approved ? `${op.companyName} can now publish trips.` : `${op.companyName} is suspended.`, 'success')
      load()
      onChange()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  return (
    <section className="panel">
      <h2 className="border-b border-kerb px-5 py-4 font-semibold">Operators</h2>
      {!list ? (
        <Spinner />
      ) : (
        <ul className="divide-y divide-kerb">
          {list.map((op) => (
            <li key={op.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="font-medium">{op.companyName}</p>
                <p className="text-sm text-gravel">{op.fullName}, {op.email}</p>
              </div>
              {op.approved ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-sign">Approved</span>
                  <button className="text-sm text-gravel underline" onClick={() => setApproval(op, false)}>Suspend</button>
                </div>
              ) : (
                <button className="btn-accent py-2" onClick={() => setApproval(op, true)}>Approve</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function StopForm({ onChange }) {
  const [form, setForm] = useState({ name: '', city: '', code: '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/admin/stops', form)
      toast(`Stop ${form.name} added.`, 'success')
      setForm({ name: '', city: '', code: '' })
      window.dispatchEvent(new Event('ss:stops-changed'))
      onChange()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="panel space-y-4 self-start p-5">
      <h2 className="font-semibold">Add a stop</h2>
      <div>
        <label className="label" htmlFor="sname">Stop name</label>
        <input id="sname" className="field" required placeholder="Moga Bus Stand" value={form.name} onChange={set('name')} />
      </div>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <div>
          <label className="label" htmlFor="scity">City</label>
          <input id="scity" className="field" required placeholder="Moga" value={form.city} onChange={set('city')} />
        </div>
        <div>
          <label className="label" htmlFor="scode">Code</label>
          <input id="scode" className="field uppercase" required minLength={2} maxLength={8} placeholder="MOG" value={form.code} onChange={set('code')} />
        </div>
      </div>
      <button className="btn-primary w-full" disabled={saving}>{saving ? 'Adding' : 'Add stop'}</button>
    </form>
  )
}

function Routes({ onChange }) {
  const [routes, setRoutes] = useState(null)
  const [stops, setStops] = useState([])
  const [draft, setDraft] = useState(null)

  const load = useCallback(() => {
    api.get('/routes').then(({ data }) => setRoutes(data))
    api.get('/stops').then(({ data }) => setStops(data))
  }, [])
  useEffect(() => {
    load()
    window.addEventListener('ss:stops-changed', load)
    return () => window.removeEventListener('ss:stops-changed', load)
  }, [load])

  const toggle = async (r) => {
    try {
      await api.patch(`/admin/routes/${r.id}/active`, null, { params: { value: !r.active } })
      load()
      onChange()
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const newDraft = () => setDraft({ name: '', stops: [{ stopId: '', distanceKm: 0, minutesFromStart: 0 }, { stopId: '', distanceKm: '', minutesFromStart: '' }] })
  const setStop = (i, k, v) => setDraft((d) => ({ ...d, stops: d.stops.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)) }))

  const save = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/routes', {
        name: draft.name,
        stops: draft.stops.map((s) => ({ stopId: Number(s.stopId), distanceKm: Number(s.distanceKm), minutesFromStart: Number(s.minutesFromStart) })),
      })
      toast(`Route ${draft.name} created. Operators can now schedule trips on it.`, 'success')
      setDraft(null)
      load()
      onChange()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <section className="panel">
      <div className="flex items-center justify-between border-b border-kerb px-5 py-4">
        <h2 className="font-semibold">Routes</h2>
        {!draft && <button className="btn-ghost py-2" onClick={newDraft}><Plus size={16} /> New route</button>}
      </div>

      {draft && (
        <form onSubmit={save} className="space-y-3 border-b border-kerb bg-road px-5 py-4">
          <div>
            <label className="label" htmlFor="rname">Route name</label>
            <input id="rname" className="field" required placeholder="Ludhiana – Bathinda" value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-[1fr_6rem_6rem_2rem] gap-2 text-xs text-gravel">
            <span>Stop, in travel order</span><span>Km from start</span><span>Minutes</span><span />
          </div>
          {draft.stops.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_6rem_6rem_2rem] items-center gap-2">
              <select className="field" required value={s.stopId} onChange={(e) => setStop(i, 'stopId', e.target.value)} aria-label={`Stop ${i + 1}`}>
                <option value="">Select</option>
                {stops.map((st) => <option key={st.id} value={st.id}>{st.city} — {st.name}</option>)}
              </select>
              <input className="field" type="number" min="0" required disabled={i === 0} value={s.distanceKm}
                onChange={(e) => setStop(i, 'distanceKm', e.target.value)} aria-label={`Stop ${i + 1} distance`} />
              <input className="field" type="number" min="0" required disabled={i === 0} value={s.minutesFromStart}
                onChange={(e) => setStop(i, 'minutesFromStart', e.target.value)} aria-label={`Stop ${i + 1} minutes`} />
              {i > 1 ? (
                <button type="button" aria-label="Remove stop" className="text-gravel hover:text-signal"
                  onClick={() => setDraft((d) => ({ ...d, stops: d.stops.filter((_, idx) => idx !== i) }))}>
                  <Trash2 size={16} />
                </button>
              ) : <span />}
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button type="button" className="text-sm font-medium text-sign underline"
              onClick={() => setDraft((d) => ({ ...d, stops: [...d.stops, { stopId: '', distanceKm: '', minutesFromStart: '' }] }))}>
              Add another stop
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>Cancel</button>
              <button className="btn-primary">Create route</button>
            </div>
          </div>
        </form>
      )}

      {!routes ? (
        <Spinner />
      ) : (
        <ul className="divide-y divide-kerb">
          {routes.map((r) => (
            <li key={r.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{r.name} <span className="font-normal text-gravel">({r.totalDistanceKm} km)</span></p>
                <button onClick={() => toggle(r)} className={`text-sm underline ${r.active ? 'text-gravel' : 'text-sign'}`}>
                  {r.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
              <p className="mt-1 text-sm text-gravel">
                {r.stops.map((s) => `${s.stop.city} (${s.distanceKm} km)`).join(', ')}
              </p>
              {!r.active && <p className="mt-1 text-xs text-signal">Inactive: hidden from search and scheduling.</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
