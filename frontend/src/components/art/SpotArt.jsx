/** Small illustrations for steps, features and empty states. Same palette as the hero. */

export function SearchArt({ className = 'h-28' }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="10" y="18" width="180" height="110" rx="14" fill="#E3F0E8" />
      <path d="M30 100 C60 60 90 110 120 70 S170 50 175 40" fill="none" stroke="#0F5E3C" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
      {[[30, 100], [120, 70], [175, 40]].map(([x, y]) => (
        <g key={x} transform={`translate(${x - 7} ${y - 18})`}>
          <path d="M0 0h14v12a7 7 0 0 1-14 0z" fill="#fff" stroke="#0F5E3C" strokeWidth="2" />
          <path d="M1 1h12v4H1z" fill="#F2C230" />
        </g>
      ))}
      <circle cx="78" cy="56" r="22" fill="#fff" stroke="#22272E" strokeWidth="5" />
      <path d="M94 72l18 18" stroke="#22272E" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

export function SeatArt({ className = 'h-28' }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="10" y="18" width="180" height="110" rx="14" fill="#FDF3CF" />
      <path d="M70 40h60a8 8 0 0 1 8 8v38H62V48a8 8 0 0 1 8-8z" fill="#0F5E3C" />
      <rect x="56" y="82" width="88" height="16" rx="6" fill="#0A4329" />
      <rect x="62" y="98" width="8" height="16" fill="#22272E" />
      <rect x="130" y="98" width="8" height="16" fill="#22272E" />
      <rect x="76" y="50" width="48" height="8" rx="4" fill="#F2C230" />
      <g transform="translate(36 120)">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={i * 26} width="22" height="7" rx="2" fill={i < 2 ? '#6B7480' : i < 4 ? '#0F5E3C' : '#DCE1DE'} />
        ))}
      </g>
    </svg>
  )
}

export function TicketArt({ className = 'h-28' }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="10" y="18" width="180" height="110" rx="14" fill="#E3F0E8" />
      <path d="M40 38h120a6 6 0 0 1 6 6v14a10 10 0 0 0 0 20v14a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6V78a10 10 0 0 0 0-20V44a6 6 0 0 1 6-6z" fill="#fff" stroke="#0F5E3C" strokeWidth="2.5" />
      <path d="M118 42v56" stroke="#DCE1DE" strokeWidth="2" strokeDasharray="4 4" />
      <rect x="48" y="52" width="54" height="7" rx="3" fill="#22272E" />
      <rect x="48" y="66" width="38" height="5" rx="2.5" fill="#6B7480" />
      <rect x="48" y="78" width="46" height="5" rx="2.5" fill="#6B7480" />
      <g fill="#22272E">
        {[[128, 54], [140, 54], [128, 66], [146, 72], [134, 80], [146, 54], [128, 80], [140, 66]].map(([x, y]) => (
          <rect key={`${x}${y}`} x={x} y={y} width="8" height="8" rx="1" />
        ))}
      </g>
    </svg>
  )
}

/** An empty stretch of road with one kilometre stone. */
export function EmptyRoadArt({ className = 'h-32', label = '0 km' }) {
  return (
    <svg viewBox="0 0 260 120" className={className} aria-hidden="true">
      <ellipse cx="130" cy="96" rx="120" ry="16" fill="#DCE1DE" />
      <path d="M40 98 L110 40 H150 L220 98Z" fill="#3A3F46" />
      <path d="M128 44h4v8h-4zM127 60h6v10h-6zM126 78h8v14h-8z" fill="#F2C230" />
      <g transform="translate(176 52)">
        <path d="M0 0h30v28a15 15 0 0 1-30 0z" fill="#fff" stroke="#C6CDC9" strokeWidth="2" />
        <path d="M1 1h28v10H1z" fill="#F2C230" />
        <text x="15" y="30" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F5E3C" fontFamily="sans-serif">{label}</text>
      </g>
    </svg>
  )
}
