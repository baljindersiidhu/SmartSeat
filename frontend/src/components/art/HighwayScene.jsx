import BusArt from './BusArt'

/**
 * Golden hour on a Punjab highway: Shivalik hills, poplar rows, mustard fields and kilometre stones,
 * with a SmartSeat coach driving through. Lane marks and stones scroll to suggest motion.
 */
export default function HighwayScene({ className = '', board = 'AMRITSAR' }) {
  const poplars = Array.from({ length: 34 }, (_, i) => i * 44 + ((i * 17) % 23))
  return (
    <div className={`overflow-hidden ${className || 'relative'}`} aria-hidden="true">
      <svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0E2A3B" />
            <stop offset="0.45" stopColor="#2F5866" />
            <stop offset="0.78" stopColor="#D99A57" />
            <stop offset="1" stopColor="#F4C77A" />
          </linearGradient>
          <radialGradient id="sunglow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FFE7A8" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#FBCF7A" stopOpacity="0.5" />
            <stop offset="1" stopColor="#F4B860" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mustard" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D9A92A" />
            <stop offset="1" stopColor="#F2C230" />
          </linearGradient>
          <pattern id="rows" width="14" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 9h14" stroke="#B88A1C" strokeWidth="1.2" opacity="0.45" />
          </pattern>
          <linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3A3F46" />
            <stop offset="1" stopColor="#22272E" />
          </linearGradient>
        </defs>

        <rect width="1440" height="640" fill="url(#sky)" />
        {/* faint stars high up */}
        {[[120, 60], [340, 110], [520, 40], [760, 90], [980, 50], [1220, 120], [1350, 70], [60, 170], [880, 160]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill="#fff" opacity="0.55" />
        ))}
        {/* sun */}
        <circle cx="1130" cy="400" r="210" fill="url(#sunglow)" />
        <circle cx="1130" cy="400" r="52" fill="#FFE3A0" />

        {/* birds */}
        <g fill="none" stroke="#1C3440" strokeWidth="2" strokeLinecap="round" opacity="0.7">
          <path d="M930 220q8-8 16 0q8-8 16 0" />
          <path d="M975 245q6-6 12 0q6-6 12 0" />
          <path d="M900 260q5-5 10 0q5-5 10 0" />
        </g>

        {/* Shivalik hills */}
        <path d="M0 410 C120 360 220 380 320 350 C430 318 520 372 640 352 C760 330 860 372 980 356 C1100 340 1220 380 1440 350 V450 H0Z" fill="#46707A" opacity="0.55" />
        <path d="M0 430 C160 395 300 420 440 398 C600 374 720 418 900 400 C1060 384 1240 420 1440 396 V460 H0Z" fill="#35596A" opacity="0.7" />

        {/* poplar tree line */}
        <g fill="#1E4436">
          {poplars.map((x, i) => (
            <ellipse key={x} cx={x} cy={440 - (i % 3) * 4} rx={7 + (i % 2) * 2} ry={26 + (i % 4) * 5} />
          ))}
        </g>
        <rect y="440" width="1440" height="14" fill="#2C5B3B" />

        {/* fields: mustard then green wheat */}
        <rect y="452" width="1440" height="58" fill="url(#mustard)" />
        <rect y="452" width="1440" height="58" fill="url(#rows)" />
        <rect y="508" width="1440" height="16" fill="#5E8C3A" />
        <rect y="508" width="1440" height="16" fill="url(#rows)" opacity="0.6" />

        {/* road */}
        <rect y="522" width="1440" height="84" fill="url(#asphalt)" />
        <rect y="526" width="1440" height="3" fill="#E6EAE8" opacity="0.85" />
        <rect y="598" width="1440" height="3" fill="#E6EAE8" opacity="0.85" />

        {/* moving: lane dashes + kilometre stones */}
        <g className="road-scroll">
          {Array.from({ length: 16 }, (_, i) => (
            <rect key={i} x={i * 110} y="561" width="56" height="5" rx="2" fill="#F2C230" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <g key={`m${i}`} transform={`translate(${i * 220 + 40} 500)`}>
              <path d="M0 0h18v16a9 9 0 0 1-18 0z" fill="#fff" />
              <path d="M0 0h18v6H0z" fill="#F2C230" />
              <rect x="3" y="10" width="12" height="2" rx="1" fill="#0F5E3C" />
            </g>
          ))}
        </g>

        {/* verge */}
        <path d="M0 604 H1440 V640 H0Z" fill="#2F5B2C" />
        <g fill="#3E7236">
          {Array.from({ length: 48 }, (_, i) => (
            <path key={i} d={`M${i * 31} 606 l4 -10 l4 10z`} />
          ))}
        </g>
      </svg>

      {/* the coach, as HTML so it can bob independently */}
      <div className="bus-bob absolute bottom-[7.5%] left-[46%] w-[34%] min-w-[200px] max-w-[440px]">
        <BusArt variant="VOLVO_AC" board={board} moving className="w-full drop-shadow-xl" />
      </div>
    </div>
  )
}
