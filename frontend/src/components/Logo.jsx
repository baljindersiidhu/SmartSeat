import { useId } from 'react'

/**
 * SmartSeat app icon: a bus front on a road-sign green tile, with a yellow seat in the windshield.
 * Alive by default: the road scrolls, the headlights breathe and the bus idles; hovering the icon
 * (or any `.group` around it) lifts the tile and sweeps a light sheen across it.
 * Pass `animated={false}` for a still version (print, emails). Reduced-motion users get it still too.
 */
export default function Logo({ className = 'h-9 w-9', animated = true }) {
  // useId gives ":r0:"; colons break url(#…) references, so keep letters and digits only
  const id = `ss${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <svg
      viewBox="0 0 48 48"
      className={`ss-logo ${animated ? 'ss-logo--live' : ''} ${className}`}
      role="img"
      aria-label="SmartSeat"
    >
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1B8A57" />
          <stop offset="0.55" stopColor="#0F5E3C" />
          <stop offset="1" stopColor="#083821" />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E4ECE7" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E3A2D" />
          <stop offset="1" stopColor="#0B2418" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#FFE27A" stopOpacity="0.95" />
          <stop offset="1" stopColor="#F2C230" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <rect width="48" height="48" rx="12" />
        </clipPath>
      </defs>

      <g className="ss-logo-tile">
        {/* tile */}
        <rect width="48" height="48" rx="12" fill={`url(#${id}-tile)`} />
        <g clipPath={`url(#${id}-clip)`}>
          {/* top gloss */}
          <ellipse cx="24" cy="-6" rx="34" ry="18" fill="#fff" opacity="0.12" />

          {/* road with moving centre-line */}
          <rect x="0" y="40" width="48" height="8" fill="#062A19" opacity="0.55" />
          <line
            className="ss-logo-road"
            x1="-12" y1="44.2" x2="60" y2="44.2"
            stroke="#F2C230" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="5 5"
          />

          {/* the bus */}
          <g className="ss-logo-bus">
            {/* soft shadow under the bus */}
            <ellipse cx="24" cy="40.5" rx="12" ry="1.6" fill="#000" opacity="0.28" />
            {/* mirrors */}
            <path d="M12.2 15.5h-2.2v5" stroke="#E4ECE7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M35.8 15.5h2.2v5" stroke="#E4ECE7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {/* wheels */}
            <rect x="14.5" y="35" width="4.4" height="5" rx="1.4" fill="#0B1F15" />
            <rect x="29.1" y="35" width="4.4" height="5" rx="1.4" fill="#0B1F15" />
            {/* body */}
            <rect x="12" y="8" width="24" height="29" rx="6.5" fill={`url(#${id}-body)`} />
            {/* destination board */}
            <rect x="15" y="11" width="18" height="4.2" rx="1.6" fill="#F2C230" />
            <rect className="ss-logo-led" x="17.2" y="12.5" width="9" height="1.2" rx="0.6" fill="#0F5E3C" />
            <circle className="ss-logo-led" cx="29.8" cy="13.1" r="0.75" fill="#0F5E3C" />
            {/* windshield with a seat inside */}
            <rect x="14.6" y="17.2" width="18.8" height="10.6" rx="2.6" fill={`url(#${id}-glass)`} />
            <path d="M14.6 21.5 24 17.2h4.2l-13.6 6.3z" fill="#fff" opacity="0.08" />
            <rect x="20.4" y="19.4" width="7.2" height="5.8" rx="1.8" fill="#F2C230" />
            <rect x="19" y="24.2" width="10" height="2.4" rx="1.1" fill="#F2C230" />
            <rect x="21.6" y="20.4" width="4.8" height="1" rx="0.5" fill="#fff" opacity="0.45" />
            {/* grille */}
            <rect x="20" y="31.2" width="8" height="1.3" rx="0.65" fill="#B8C6BE" />
            {/* headlights with glow */}
            <circle className="ss-logo-glow" cx="17.2" cy="32" r="4.2" fill={`url(#${id}-glow)`} />
            <circle className="ss-logo-glow" cx="30.8" cy="32" r="4.2" fill={`url(#${id}-glow)`} />
            <circle cx="17.2" cy="32" r="1.7" fill="#F2C230" />
            <circle cx="30.8" cy="32" r="1.7" fill="#F2C230" />
            <circle cx="16.7" cy="31.5" r="0.55" fill="#fff" />
            <circle cx="30.3" cy="31.5" r="0.55" fill="#fff" />
          </g>

          {/* hover sheen */}
          <g transform="rotate(20 24 24)">
            <rect className="ss-logo-sheen" x="-30" y="-10" width="18" height="70" fill={`url(#${id}-sheen)`} />
          </g>
        </g>
        {/* crisp inner edge */}
        <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" fill="none" stroke="#fff" strokeOpacity="0.14" />
      </g>
    </svg>
  )
}
