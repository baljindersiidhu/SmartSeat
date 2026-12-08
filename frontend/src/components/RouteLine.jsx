import { useEffect, useState } from 'react'
import { time } from '../utils/format'
import BusArt from './art/BusArt'
import { useInView } from './motion'

/**
 * The route as a road with kilometre stones. Stops inside the passenger's journey are drawn as
 * milestones (yellow cap); the travelled stretch of road is signage green.
 */
export default function RouteLine({ stops, fromSeq, toSeq, compact = false, drive = false }) {
  const last = stops.length - 1
  const [ref, inView] = useInView()
  const [arrived, setArrived] = useState(false)
  useEffect(() => {
    if (!drive || !inView) return undefined
    const id = setTimeout(() => setArrived(true), 250)
    return () => clearTimeout(id)
  }, [drive, inView])
  const pos = (i) => `${((i + 0.5) / stops.length) * 100}%`
  return (
    <div ref={ref} className={`overflow-x-auto pb-1 ${drive ? 'pt-11' : ''}`}>
      <ol className="relative flex w-full min-w-max items-start">
        {drive && (
          <li
            aria-hidden="true"
            className="route-bus pointer-events-none absolute -top-11 z-20 w-20 -translate-x-1/2"
            style={{ left: pos(arrived ? toSeq : fromSeq) }}
          >
            <BusArt variant="VOLVO_AC" board="" moving={inView && !arrived ? true : false} className="w-full" />
          </li>
        )}
        {stops.map((s, i) => {
          const inside = i >= fromSeq && i <= toSeq
          const travelled = i >= fromSeq && i < toSeq
          return (
            <li key={s.sequence ?? i} className={`relative flex flex-1 flex-col items-center ${compact ? 'min-w-20' : 'min-w-28'}`}>
              {i < last && (
                <span
                  className={`absolute top-[13px] left-1/2 h-1.5 w-full ${travelled ? 'bg-sign' : 'bg-kerb'}`}
                  aria-hidden="true"
                />
              )}
              <Milestone active={inside} endpoint={i === fromSeq || i === toSeq} />
              <span className={`mt-2 px-1 text-center text-xs leading-tight ${inside ? 'font-semibold text-asphalt' : 'text-gravel'}`}>
                {s.stop?.city ?? s.name}
              </span>
              {s.time && !compact && <span className="text-[11px] text-gravel">{time(s.time)}</span>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Milestone({ active, endpoint }) {
  return (
    <svg viewBox="0 0 20 28" className={`relative z-10 ${endpoint ? 'h-8 w-6' : 'h-7 w-5'}`} aria-hidden="true">
      <path
        d="M2 2h16v16a8 8 0 0 1-16 0z"
        fill="#fff"
        stroke={active ? '#0F5E3C' : '#C6CDC9'}
        strokeWidth="2"
      />
      <path d="M3 3h14v5H3z" fill={active ? '#F2C230' : '#E6EAE8'} />
    </svg>
  )
}
