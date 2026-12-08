/**
 * A seat's day on the road: one cell per route segment. Taken segments are asphalt; the passenger's
 * own journey is outlined so they can see exactly where a seat clashes.
 */
export default function SegmentBar({ segmentCount, occupied = [], fromSeq, toSeq, className = '' }) {
  const taken = new Array(segmentCount).fill(false)
  occupied.forEach(([a, b]) => {
    for (let i = a; i < b; i++) taken[i] = true
  })
  return (
    <div className={`flex h-1.5 w-full gap-px ${className}`} aria-hidden="true">
      {taken.map((t, i) => {
        const mine = fromSeq != null && i >= fromSeq && i < toSeq
        return (
          <span
            key={i}
            className={`flex-1 rounded-[1px] ${t ? (mine ? 'bg-asphalt' : 'bg-gravel/45') : mine ? 'bg-sign/70' : 'bg-kerb'}`}
          />
        )
      })}
    </div>
  )
}
