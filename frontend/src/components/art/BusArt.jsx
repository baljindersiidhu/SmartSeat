/**
 * Side view of an Indian intercity coach, with an amber LED destination board.
 * `variant` picks the livery so each bus type is recognisable at a glance.
 */
const liveries = {
  VOLVO_AC: { body: '#0F5E3C', stripe: '#F2C230', roof: '#0A4329', glass: '#BFE3EE' },
  AC_SEATER: { body: '#F5F7F6', stripe: '#0F5E3C', roof: '#DCE1DE', glass: '#BFE3EE' },
  NON_AC_SEATER: { body: '#F2C230', stripe: '#0F5E3C', roof: '#D9A91C', glass: '#CFE6EC' },
}

/** Darken (negative) or lighten (positive) a hex colour. */
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)
  const r = mix(n >> 16), g = mix((n >> 8) & 255), b = mix(n & 255)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

/** Operator livery: Volvos in the brand colour, AC seaters white with a brand stripe, ordinary buses yellow. */
function brandLivery(variant, brand) {
  if (!brand || !/^#[0-9a-fA-F]{6}$/.test(brand)) return liveries[variant] || liveries.VOLVO_AC
  if (variant === 'AC_SEATER') return { body: '#F5F7F6', stripe: brand, roof: '#DCE1DE', glass: '#BFE3EE' }
  if (variant === 'NON_AC_SEATER') return { body: '#F2C230', stripe: brand, roof: '#D9A91C', glass: '#CFE6EC' }
  return { body: brand, stripe: '#F2C230', roof: shade(brand, -0.3), glass: '#BFE3EE' }
}

export default function BusArt({ variant = 'VOLVO_AC', board = 'SMARTSEAT', className = '', moving = false, title, brand }) {
  const c = brandLivery(variant, brand)
  const wheel = (cx) => (
    <g transform={`translate(${cx} 98)`}>
      <circle r="15" fill="#1F2328" />
      <g className={moving ? 'wheel-spin' : ''}>
        <circle r="8" fill="#9AA3AC" />
        <path d="M-8 0h16M0-8v16" stroke="#5B636C" strokeWidth="2" />
      </g>
      <circle r="3" fill="#E6EAE8" />
    </g>
  )
  return (
    <svg viewBox="0 0 320 120" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* shadow */}
      <ellipse cx="160" cy="113" rx="146" ry="5" fill="#000" opacity="0.18" />
      {/* body */}
      <path d="M14 30c0-10 8-18 18-18h236c14 0 24 8 30 20l10 22v38c0 6-4 10-10 10H24c-6 0-10-4-10-10z" fill={c.body} />
      <path d="M32 12h236c10 0 18 4 23 11H20c3-7 7-11 12-11z" fill={c.roof} />
      {/* destination board */}
      <rect x="236" y="16" width="60" height="11" rx="2" fill="#1F2328" />
      <text x="266" y="24.5" textAnchor="middle" fontSize="7.5" fontFamily="monospace" fontWeight="700" fill="#F2C230" letterSpacing="0.5">
        {board.slice(0, 11)}
      </text>
      {/* windows */}
      {[24, 62, 100, 138, 176, 214].map((x) => (
        <rect key={x} x={x} y="34" width="33" height="26" rx="4" fill={c.glass} opacity="0.95" />
      ))}
      <path d="M254 34h22c6 0 10 3 13 8l9 18h-44z" fill={c.glass} />
      {/* window glare */}
      {[24, 100, 176].map((x) => (
        <path key={x} d={`M${x + 6} 58l14-22h6l-14 22z`} fill="#fff" opacity="0.35" />
      ))}
      {/* livery stripe */}
      <path d="M14 70h296v9H14z" fill={c.stripe} />
      <path d="M14 82h296v3H14z" fill={c.stripe} opacity="0.5" />
      {/* door */}
      <rect x="254" y="64" width="20" height="30" rx="2" fill="none" stroke="#1F2328" strokeOpacity="0.25" strokeWidth="1.5" />
      {/* lights */}
      <rect x="302" y="84" width="7" height="6" rx="1.5" fill="#FFE9A8" />
      <rect x="14" y="84" width="5" height="6" rx="1.5" fill="#C8372D" />
      {/* wheel arches */}
      <path d="M48 104a22 22 0 0 1 44 0z" fill="#1F2328" opacity="0.85" />
      <path d="M228 104a22 22 0 0 1 44 0z" fill="#1F2328" opacity="0.85" />
      {wheel(70)}
      {wheel(250)}
    </svg>
  )
}
