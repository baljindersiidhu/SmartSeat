/** A roadside kilometre stone: white body, yellow cap. */
export default function Logo({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M9 6h14v13a7 7 0 0 1-14 0z" fill="#fff" />
      <path d="M9 6h14v5H9z" fill="#F2C230" />
      <rect x="12" y="15" width="8" height="2.4" rx="1.2" fill="#0F5E3C" />
      <rect x="5" y="27" width="22" height="2.5" rx="1.25" fill="#F2C230" />
    </svg>
  )
}
