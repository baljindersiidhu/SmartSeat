import { useNavigate } from 'react-router-dom'
import { searchUrl, useStops } from './SearchForm'
import { useInView, useNow, formatLeft } from './motion'
import { isoDate } from '../utils/format'

/**
 * Split-flap style board of SmartSeat's daily timetable (the same departures the seeded network runs).
 * Shows the next departures from now, with a ticking clock; characters flap in when the board scrolls into view.
 */
const timetable = [
  { time: '06:00', from: 'CHD', to: 'BTI', route: 'Chandigarh to Bathinda', via: 'Patiala, Sangrur, Barnala', bus: 'Sardar, AC' },
  { time: '06:15', from: 'CHD', to: 'ASR', route: 'Chandigarh to Amritsar', via: 'Ludhiana, Jalandhar', bus: 'Doaba, Volvo' },
  { time: '06:30', from: 'DEL', to: 'CHD', route: 'Delhi to Chandigarh', via: 'Panipat, Karnal, Ambala', bus: 'Shivalik, Volvo' },
  { time: '07:30', from: 'DEL', to: 'ASR', route: 'Delhi to Amritsar', via: 'Ambala, Ludhiana, Jalandhar', bus: 'Panj Aab, AC' },
  { time: '08:00', from: 'CHD', to: 'PTK', route: 'Chandigarh to Pathankot', via: 'Ropar, Hoshiarpur, Mukerian', bus: 'Panj Aab, AC' },
  { time: '13:15', from: 'DEL', to: 'CHD', route: 'Delhi to Chandigarh', via: 'Panipat, Karnal, Ambala', bus: 'Shivalik, AC' },
  { time: '14:00', from: 'CHD', to: 'ASR', route: 'Chandigarh to Amritsar', via: 'Ludhiana, Jalandhar', bus: 'Doaba, AC' },
  { time: '16:30', from: 'CHD', to: 'BTI', route: 'Chandigarh to Bathinda', via: 'Patiala, Sangrur, Barnala', bus: 'Sardar, Non-AC' },
  { time: '17:45', from: 'CHD', to: 'ASR', route: 'Chandigarh to Amritsar', via: 'Ludhiana, Jalandhar', bus: 'Sardar, Non-AC' },
  { time: '21:30', from: 'DEL', to: 'ASR', route: 'Delhi to Amritsar', via: 'Ambala, Ludhiana, Jalandhar', bus: 'Doaba, Volvo' },
  { time: '22:45', from: 'DEL', to: 'ASR', route: 'Delhi to Amritsar', via: 'Ambala, Ludhiana, Jalandhar', bus: 'Panj Aab, Volvo' },
  { time: '23:00', from: 'DEL', to: 'CHD', route: 'Delhi to Chandigarh', via: 'Panipat, Karnal, Ambala', bus: 'Shivalik, Volvo' },
]

function nextDepartures(now, count) {
  const list = []
  for (let dayOffset = 0; list.length < count && dayOffset < 2; dayOffset++) {
    for (const t of timetable) {
      const [h, m] = t.time.split(':').map(Number)
      const at = new Date(now)
      at.setDate(at.getDate() + dayOffset)
      at.setHours(h, m, 0, 0)
      if (at > now && list.length < count) list.push({ ...t, at, dayOffset })
    }
  }
  return list
}

function Flap({ text, start = 0, play }) {
  return (
    <>
      {[...text].map((ch, i) => (
        <span key={i} className={play ? 'flap' : 'opacity-0'} style={{ animationDelay: `${start + i * 28}ms` }}>
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </>
  )
}

export default function DepartureBoard() {
  const now = useNow(1000)
  const [ref, inView] = useInView()
  const stops = useStops()
  const navigate = useNavigate()
  const rows = nextDepartures(now, 5)
  const clock = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

  const go = (r) => {
    const url = searchUrl(stops, r.from, r.to, isoDate(r.at))
    if (url) navigate(url)
  }

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl bg-[#14181D] text-[#F7C948] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)] ring-1 ring-black">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="led-pulse h-2 w-2 rounded-full bg-[#4ADE80]" />
          <p className="font-semibold tracking-wide text-white">Next departures</p>
        </div>
        <p className="nums font-mono text-lg tracking-widest" aria-label={`Time now ${clock}`}>{clock}</p>
      </div>

      <div className="hidden grid-cols-[5rem_1fr_8.5rem_8rem] gap-4 px-5 pt-3 text-[11px] font-medium text-white/40 sm:grid">
        <span>Time</span><span>Destination</span><span>Bus</span><span className="text-right">Status</span>
      </div>

      <ul className="divide-y divide-white/[0.06] px-2 pb-2 pt-1">
        {rows.map((r, idx) => {
          const left = r.at - now
          const boarding = left < 30 * 60_000
          return (
            <li key={`${r.time}-${r.dayOffset}`}>
              <button
                onClick={() => go(r)}
                className="grid w-full grid-cols-[4.5rem_1fr_auto] items-center gap-4 rounded-lg px-3 py-3 text-left font-mono transition-colors hover:bg-white/[0.04] sm:grid-cols-[5rem_1fr_8.5rem_8rem]"
              >
                <span className="nums text-xl font-bold tracking-wider">
                  <Flap text={r.time} start={idx * 120} play={inView} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold uppercase tracking-wider text-[#FDE68A]">
                    <Flap text={r.route.split(' to ')[1]} start={idx * 120 + 120} play={inView} />
                  </span>
                  <span className="block truncate font-sans text-xs text-white/45">
                    from {r.route.split(' to ')[0]}, via {r.via}{r.dayOffset ? ', tomorrow' : ''}
                  </span>
                </span>
                <span className="hidden font-sans text-sm text-white/60 sm:block">{r.bus}</span>
                <span className="text-right">
                  {boarding ? (
                    <span className="led-pulse inline-block rounded bg-[#F7C948] px-2 py-0.5 text-xs font-bold text-[#14181D]">BOARDING</span>
                  ) : (
                    <span className="nums text-sm text-[#4ADE80]">in {formatLeft(left)?.replace(/ \d+s$/, '')}</span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
