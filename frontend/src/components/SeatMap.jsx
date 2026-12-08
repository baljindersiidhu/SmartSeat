import { useId } from 'react'
import { Check, DoorOpen, SteeringWheel, X } from 'lucide-react'
import { money } from '../utils/format'

/**
 * Top-down view of the coach. Seats face the front (top), so each seat's backrest is at the bottom,
 * and the backrest doubles as the seat's route strip: one cell per segment of the route.
 */
export default function SeatMap({ map, selected, planSeatIds = new Set(), onToggle, onClear, flash = new Set() }) {
  const segCount = map.segments.length
  const fromSeq = map.from.sequence
  const toSeq = map.to.sequence
  const cities = map.routeStops.map((s) => s.stop.city)

  const rows = []
  map.seats.forEach((s) => {
    rows[s.row] = rows[s.row] || []
    rows[s.row][s.column] = s
  })
  const seatById = Object.fromEntries(map.seats.map((s) => [s.seatId, s]))

  return (
    <div>
      {/* header: legend + current selection */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gravel">
          <LegendItem state="available" label="Free for your stretch" />
          <LegendItem state="selected" label="Your seat" />
          <LegendItem state="partial" label="Free for part of it" />
          <LegendItem state="booked" label="Taken" />
        </ul>
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selected.map((id) => (
              <span key={id} className="flex items-center gap-1 rounded-full bg-sign py-1 pl-3 pr-1.5 text-xs font-semibold text-white">
                Seat {seatById[id]?.seatNumber}
                <button onClick={() => onToggle(seatById[id])} aria-label={`Remove seat ${seatById[id]?.seatNumber}`}
                  className="rounded-full p-0.5 hover:bg-white/20">
                  <X size={12} />
                </button>
              </span>
            ))}
            {selected.length > 1 && (
              <button onClick={onClear} className="text-xs text-gravel underline">Clear</button>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-xl bg-road px-3 py-2 text-xs text-gravel">
        <span className="flex h-3 w-24 gap-px" aria-hidden="true">
          {Array.from({ length: segCount }, (_, i) => (
            <span key={i} className={`flex-1 rounded-[2px] ${i >= fromSeq && i < toSeq ? 'bg-sign' : 'bg-kerb'}`} />
          ))}
        </span>
        <span>
          Each backrest is a strip of the route, {cities[0]} to {cities[cities.length - 1]}. Hover a seat to see
          who has it where.
        </span>
      </div>

      {/* the coach */}
      <div className="mx-auto mt-6 w-full max-w-[400px]">
        <div className="relative rounded-[2.75rem] border-[5px] border-[#C9D0CC] bg-gradient-to-b from-white to-[#FAFBFA] px-3 pb-6 pt-4 shadow-[inset_0_0_0_2px_#fff,0_24px_50px_-30px_rgba(34,39,46,0.45)]">
          {/* windshield */}
          <div className="mx-6 h-3 rounded-b-[50%] rounded-t-md bg-gradient-to-b from-[#9FD0E0] to-[#D6EEF5]" aria-hidden="true" />

          {/* cabin: door on the left, driver on the right (India drives on the left) */}
          <div className="mt-3 flex items-end justify-between border-b-2 border-dashed border-kerb px-1 pb-3">
            <div className="flex flex-col items-center gap-1 text-[10px] font-medium text-gravel">
              <span className="flex h-10 w-12 items-center justify-center rounded-md border-2 border-dashed border-sign/40 bg-sign-soft/50 text-sign">
                <DoorOpen size={18} />
              </span>
              Entry
            </div>
            <div className="flex flex-col items-center gap-1 text-[10px] font-medium text-gravel">
              <span className="flex h-10 w-12 items-center justify-center rounded-md bg-asphalt text-white">
                <SteeringWheel size={20} />
              </span>
              Driver
            </div>
          </div>

          {/* seat rows, with a window pane beside each row */}
          <div className="mt-4 space-y-2">
            {rows.map((row, r) => (
              <div key={r} className="grid grid-cols-[6px_1fr_1fr_0.7fr_1fr_1fr_6px] items-center gap-x-2">
                <span className="h-9 rounded-full bg-gradient-to-b from-[#BFE3EE] to-[#9FD0E0]" aria-hidden="true" />
                {[0, 1, null, 2, 3].map((col, ci) =>
                  col === null ? (
                    <span key={ci} className="text-center text-[10px] font-medium text-kerb" aria-hidden="true">{r + 1}</span>
                  ) : row?.[col] ? (
                    <Seat
                      key={ci}
                      seat={row[col]}
                      selected={selected.includes(row[col].seatId)}
                      inPlan={planSeatIds.has(row[col].seatId)}
                      onToggle={onToggle}
                      segCount={segCount}
                      fromSeq={fromSeq}
                      toSeq={toSeq}
                      cities={cities}
                      fare={map.farePerPassenger}
                      tipBelow={r < 2}
                      flashing={flash.has(row[col].seatNumber)}
                    />
                  ) : (
                    <span key={ci} />
                  ),
                )}
                <span className="h-9 rounded-full bg-gradient-to-b from-[#BFE3EE] to-[#9FD0E0]" aria-hidden="true" />
              </div>
            ))}
          </div>

          {/* rear */}
          <div className="mt-5 flex items-center justify-between border-t-2 border-dashed border-kerb px-1 pt-3 text-[10px] font-medium text-gravel">
            <span className="rounded bg-signal/10 px-2 py-0.5 text-signal">Emergency exit</span>
            <span className="flex gap-1" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-3 w-1 rounded-full bg-kerb" />)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- seat

function seatState(seat, selected, inPlan) {
  if (selected || inPlan) return 'selected'
  if (seat.status === 'AVAILABLE') return 'available'
  if (seat.status === 'PARTIAL') return 'partial'
  return 'booked'
}

const palette = {
  available: { cushion: '#FFFFFF', stroke: '#0F5E3C', arm: '#CFE3D7', text: '#22272E' },
  selected: { cushion: '#0F5E3C', stroke: '#0A4329', arm: '#0A4329', text: '#FFFFFF' },
  partial: { cushion: 'url(#hatch)', stroke: '#E0B12A', arm: '#F5E2A6', text: '#22272E' },
  booked: { cushion: '#E4E8E6', stroke: '#CCD3CF', arm: '#D6DCD9', text: '#8A929B' },
}

function SeatShape({ state, number, cells, uid, className = '' }) {
  const c = palette[state]
  const cellW = 28 / Math.max(cells.length, 1)
  return (
    <svg viewBox="0 0 40 46" className={className} aria-hidden="true">
      <defs>
        <pattern id={`hatch${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#FFF8E1" />
          <rect width="3" height="6" fill="#FBE7A6" />
        </pattern>
      </defs>
      {/* armrests */}
      <rect x="0.5" y="7" width="4" height="27" rx="2" fill={c.arm} />
      <rect x="35.5" y="7" width="4" height="27" rx="2" fill={c.arm} />
      {/* cushion */}
      <rect x="5" y="2" width="30" height="31" rx="7" fill={state === 'partial' ? `url(#hatch${uid})` : c.cushion} stroke={c.stroke} strokeWidth="1.6" />
      <rect x="9" y="5" width="22" height="4" rx="2" fill={state === 'selected' ? '#ffffff' : c.stroke} opacity="0.12" />
      <text x="20" y="22.5" textAnchor="middle" fontSize="11" fontWeight="700" fill={c.text} fontFamily="Schibsted Grotesk Variable, sans-serif">
        {number}
      </text>
      {/* backrest = route strip */}
      <rect x="5" y="35" width="30" height="10" rx="3" fill={state === 'selected' ? '#0A4329' : '#F1F3F2'} stroke={c.stroke} strokeOpacity="0.35" />
      {cells.map((cell, i) => (
        <rect key={i} x={6 + i * cellW + 0.4} y="37" width={cellW - 0.8} height="6" rx="1" fill={cell} />
      ))}
    </svg>
  )
}

function Seat({ seat, selected, inPlan, onToggle, segCount, fromSeq, toSeq, cities, fare, tipBelow, flashing }) {
  const uid = useId().replace(/:/g, '')
  const state = seatState(seat, selected, inPlan)
  const taken = new Array(segCount).fill(false)
  seat.occupiedSegments.forEach(([a, b]) => {
    for (let i = a; i < b; i++) taken[i] = true
  })
  const cells = taken.map((t, i) => {
    const mine = i >= fromSeq && i < toSeq
    if (state === 'selected') return mine ? '#F2C230' : t ? '#5B8C72' : '#2E7A55'
    if (t) return mine ? '#22272E' : '#A7AFB6'
    return mine ? '#0F5E3C' : '#DCE1DE'
  })

  // merge consecutive segments into "City to City" ranges for the hover card
  const ranges = (want) => {
    const out = []
    let start = null
    for (let i = 0; i <= segCount; i++) {
      const hit = i < segCount && taken[i] === want
      if (hit && start === null) start = i
      if (!hit && start !== null) {
        out.push(`${cities[start]} to ${cities[i]}`)
        start = null
      }
    }
    return out
  }
  const free = ranges(false)
  const occupied = ranges(true)
  const clickable = seat.status === 'AVAILABLE'
  const kind = seat.window ? 'Window' : 'Aisle'

  const label =
    state === 'selected' ? 'your seat' : state === 'available' ? 'free for your stretch' : state === 'partial' ? 'free for part of your stretch' : 'taken'

  return (
    <div className={`group relative rounded-lg hover:z-40 has-[:focus-visible]:z-40 ${flashing ? 'seat-flash' : ''}`}>
      <button
        type="button"
        onClick={() => clickable && onToggle(seat)}
        aria-disabled={!clickable}
        aria-pressed={selected}
        aria-label={`Seat ${seat.seatNumber}, ${kind.toLowerCase()}, ${label}`}
        className={`relative block w-full rounded-lg transition-transform duration-150 ${
          clickable ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0' : 'cursor-not-allowed'
        } ${selected ? 'seat-pop' : ''}`}
      >
        <SeatShape state={state} number={seat.seatNumber} cells={cells} uid={uid} className="w-full drop-shadow-[0_2px_2px_rgba(34,39,46,0.08)]" />
        {selected && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-milestone text-asphalt ring-2 ring-white">
            <Check size={10} strokeWidth={3.5} />
          </span>
        )}
      </button>

      {/* hover / focus card */}
      <div
        role="tooltip"
        className={`pointer-events-none invisible absolute left-1/2 z-30 w-60 -translate-x-1/2 rounded-xl bg-asphalt p-3 text-left text-xs text-white opacity-0 shadow-xl transition-opacity duration-150 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-hover:visible group-hover:opacity-100 ${
          tipBelow ? 'top-full mt-2' : 'bottom-full mb-2'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Seat {seat.seatNumber}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5">{kind}</span>
        </div>
        <div className="mt-2 flex h-2 gap-px">
          {cells.map((cell, i) => <span key={i} className="flex-1 rounded-[1px]" style={{ background: state === 'selected' ? cell : taken[i] ? '#6B7480' : i >= fromSeq && i < toSeq ? '#3FAF78' : '#4A5058' }} />)}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-white/50">
          <span>{cities[0]}</span>
          <span>{cities[cities.length - 1]}</span>
        </div>
        {free.length > 0 && (
          <p className="mt-2"><span className="text-[#7BD3A5]">Free</span> {free.join(', ')}</p>
        )}
        {occupied.length > 0 && (
          <p className="mt-1"><span className="text-white/55">Taken</span> {occupied.join(', ')}</p>
        )}
        <p className="mt-2 border-t border-white/10 pt-2 font-semibold">
          {state === 'available' && `${money(fare)} for your stretch. Click to choose.`}
          {state === 'selected' && 'Selected. Click again to remove.'}
          {state === 'partial' && 'Not free for your whole stretch.'}
          {state === 'booked' && 'Booked for your whole stretch.'}
        </p>
      </div>
    </div>
  )
}

function LegendItem({ state, label }) {
  const uid = useId().replace(/:/g, '')
  const cells = state === 'booked' ? ['#22272E', '#22272E', '#22272E'] : state === 'partial' ? ['#22272E', '#0F5E3C', '#0F5E3C'] : state === 'selected' ? ['#F2C230', '#F2C230', '#F2C230'] : ['#0F5E3C', '#0F5E3C', '#0F5E3C']
  return (
    <li className="flex items-center gap-1.5">
      <SeatShape state={state} number="" cells={cells} uid={uid} className="h-6 w-5" />
      {label}
    </li>
  )
}
