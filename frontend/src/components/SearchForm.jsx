import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ArrowLeftRight, CalendarDays, CircleDot, MapPin, Search, Users } from 'lucide-react'
import api from '../api/client'
import { setSearch } from '../store'
import { addDays, isoDate } from '../utils/format'

let stopsCache = null
const listeners = new Set()

export function useStops() {
  const [stops, setStops] = useState(stopsCache || [])
  useEffect(() => {
    listeners.add(setStops)
    if (!stopsCache) {
      api.get('/stops').then(({ data }) => {
        stopsCache = data
        listeners.forEach((l) => l(data))
      }).catch(() => {})
    }
    return () => listeners.delete(setStops)
  }, [])
  return stops
}

/** Builds a search URL from stop codes, e.g. searchUrl(stops, 'CHD', 'ASR'). */
export function searchUrl(stops, fromCode, toCode, date = addDays(1), passengers = 1) {
  const f = stops.find((s) => s.code === fromCode)
  const t = stops.find((s) => s.code === toCode)
  if (!f || !t) return null
  return `/search?from=${f.id}&to=${t.id}&date=${date}&passengers=${passengers}`
}

function Field({ icon: Icon, label, htmlFor, children, className = '' }) {
  return (
    <div className={`group relative rounded-xl px-4 pb-2.5 pt-2 transition-colors focus-within:bg-road hover:bg-road ${className}`}>
      <label htmlFor={htmlFor} className="flex items-center gap-1.5 text-xs font-medium text-gravel">
        <Icon size={13} className="text-sign" /> {label}
      </label>
      {children}
    </div>
  )
}

const bare = 'mt-0.5 w-full cursor-pointer appearance-none bg-transparent text-[15px] font-semibold text-asphalt outline-none'

export default function SearchForm({ compact = false }) {
  const stops = useStops()
  const last = useSelector((s) => s.search)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    from: last.from || '',
    to: last.to || '',
    date: last.date || addDays(1),
    passengers: last.passengers || 1,
  })
  const [error, setError] = useState('')

  useEffect(() => {
    setForm((f) => ({ ...f, ...Object.fromEntries(Object.entries(last).filter(([, v]) => v)) }))
  }, [last])

  // sensible default: Chandigarh to Amritsar, the flagship route
  useEffect(() => {
    if (stops.length && !form.from && !form.to) {
      const chd = stops.find((s) => s.code === 'CHD')
      const asr = stops.find((s) => s.code === 'ASR')
      if (chd && asr) setForm((f) => ({ ...f, from: String(chd.id), to: String(asr.id) }))
    }
  }, [stops]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const swap = () => setForm((f) => ({ ...f, from: f.to, to: f.from }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.from || !form.to) return setError('Choose where you board and where you get off.')
    if (form.from === form.to) return setError('Boarding and destination must be different stops.')
    setError('')
    dispatch(setSearch(form))
    navigate(`/search?from=${form.from}&to=${form.to}&date=${form.date}&passengers=${form.passengers}`)
  }

  const options = (
    <>
      <option value="">Select a stop</option>
      {stops.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </>
  )

  return (
    <form onSubmit={submit} className={`rounded-2xl bg-white ${compact ? 'border border-kerb p-1.5' : 'p-2 shadow-[0_24px_60px_-20px_rgba(10,67,41,0.45)] ring-1 ring-black/5'}`}>
      <div className="grid gap-1 lg:grid-cols-[1fr_auto_1fr_11rem_8rem_auto] lg:items-center">
        <Field icon={CircleDot} label="From" htmlFor="from">
          <select id="from" className={bare} value={form.from} onChange={update('from')}>{options}</select>
        </Field>
        <button
          type="button"
          onClick={swap}
          className="mx-auto -my-3 flex h-9 w-9 items-center justify-center rounded-full border border-kerb bg-white text-sign shadow-sm transition-transform hover:rotate-180 lg:my-0"
          aria-label="Swap boarding and destination"
        >
          <ArrowLeftRight size={15} className="rotate-90 lg:rotate-0" />
        </button>
        <Field icon={MapPin} label="To" htmlFor="to">
          <select id="to" className={bare} value={form.to} onChange={update('to')}>{options}</select>
        </Field>
        <div className="grid grid-cols-[1fr_8rem] gap-1 lg:contents">
          <Field icon={CalendarDays} label="Date" htmlFor="date" className="lg:border-l lg:border-kerb lg:rounded-none">
            <input id="date" type="date" className={bare} min={isoDate()} value={form.date} onChange={update('date')} required />
          </Field>
          <Field icon={Users} label="Travellers" htmlFor="pax" className="lg:border-l lg:border-kerb lg:rounded-none">
            <select id="pax" className={bare} value={form.passengers} onChange={update('passengers')}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n} {n === 1 ? 'person' : 'people'}</option>
              ))}
            </select>
          </Field>
        </div>
        <button type="submit" className={`btn-accent h-full min-h-12 rounded-xl px-6 text-[15px] ${compact ? '' : 'lg:min-h-16'}`}>
          <Search size={17} /> Search buses
        </button>
      </div>
      {error && <p className="px-4 pb-2 pt-1 text-sm text-signal">{error}</p>}
    </form>
  )
}
