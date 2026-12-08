import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { Empty, ErrorBox, Spinner, StatusPill } from '../components/ui'
import { dateTime, money } from '../utils/format'
import Photo from '../components/Photo'
import { Countdown, Reveal } from '../components/motion'
import { photoForCity } from '../utils/images'

export default function MyBookings() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('upcoming')

  const load = useCallback(() => {
    api.get('/bookings/me').then(({ data }) => setList(data)).catch((e) => setError(errorMessage(e)))
  }, [])
  useEffect(load, [load])

  if (error) return <div className="mx-auto max-w-4xl px-4 py-10"><ErrorBox message={error} onRetry={load} /></div>
  if (!list) return <Spinner />

  const now = Date.now()
  const upcoming = list.filter((b) => new Date(b.departAt) > now && ['CONFIRMED', 'HELD'].includes(b.status))
  const past = list.filter((b) => !upcoming.includes(b))
  const shown = tab === 'upcoming' ? upcoming : past

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="type-sign text-3xl font-bold">My trips</h1>
      <p className="mt-1 text-gravel">Your tickets, upcoming journeys and past trips.</p>
      <div className="mt-4 flex gap-1 border-b border-kerb" role="tablist">
        {[
          ['upcoming', `Upcoming (${upcoming.length})`],
          ['past', `Past and cancelled (${past.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === k ? 'border-sign text-sign' : 'border-transparent text-gravel'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {shown.length === 0 && (
          <Empty
            title={tab === 'upcoming' ? 'No upcoming trips' : 'Nothing here yet'}
            action={tab === 'upcoming' && <Link to="/" className="btn-primary">Book a seat</Link>}
          >
            {tab === 'upcoming' ? 'Trips you book will show up here with their PNR and seats.' : null}
          </Empty>
        )}
        {shown.map((b, i) => (
          <Reveal key={b.id} delay={i * 80}>
          <Link
            to={`/bookings/${b.id}`}
            className="group flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-kerb bg-white pr-5 transition-shadow hover:shadow-[0_16px_40px_-20px_rgba(10,67,41,0.35)]"
          >
            <div className="flex items-center gap-5">
            <Photo name={photoForCity(b.toStop.city)} width={300} className="h-28 w-28 shrink-0 sm:w-36" imgClassName="transition-transform duration-500 group-hover:scale-105" />
            <div className="py-4">
              <p className="type-sign font-bold">
                {b.fromStop.city} to {b.toStop.city}
              </p>
              <p className="text-sm text-gravel">
                {dateTime(b.departAt)}, {b.operatorName}
              </p>
              <p className="mt-1 text-sm">
                Seat{b.passengers.flatMap((p) => p.legs).length > 1 ? 's' : ''}{' '}
                {[...new Set(b.passengers.flatMap((p) => p.legs.map((l) => l.seatNumber)))].join(', ')}
                <span className="text-gravel">, PNR {b.pnr}</span>
              </p>
            </div>
            </div>
            <div className="flex flex-col items-end gap-2 py-4">
              <div className="flex items-center gap-3">
                <span className="type-sign nums text-lg font-bold">{money(b.totalAmount)}</span>
                <StatusPill status={b.status} />
              </div>
              {b.status === 'CONFIRMED' && new Date(b.departAt) > Date.now() && <Countdown to={b.departAt} />}
            </div>
          </Link>
          </Reveal>
        ))}
      </div>
    </div>
  )
}
