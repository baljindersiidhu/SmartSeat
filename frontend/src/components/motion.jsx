import { useEffect, useRef, useState } from 'react'

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** True once the element has scrolled into view (stays true). */
export function useInView(options = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView) return undefined
    if (!('IntersectionObserver' in window)) {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.15, ...options },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [inView]) // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, inView]
}

/** Fades and lifts its children in when scrolled into view. `delay` staggers siblings. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView()
  return (
    <Tag ref={ref} className={`reveal ${inView ? 'in' : ''} ${className}`} style={{ '--d': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  )
}

/** Counts up to `value` the first time it becomes visible. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-IN'), duration = 1100 }) {
  const [ref, inView] = useInView()
  const target = Number(value) || 0
  const [shown, setShown] = useState(reduceMotion() ? target : 0)
  useEffect(() => {
    if (!inView) return undefined
    if (reduceMotion()) {
      setShown(target)
      return undefined
    }
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(target * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, target, duration])
  return <span ref={ref} className="nums">{format(shown)}</span>
}

/** Current time, refreshed every `ms`. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** "2d 4h", "3h 12m", "12m 05s". */
export function formatLeft(msLeft) {
  if (msLeft <= 0) return null
  const s = Math.floor(msLeft / 1000)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  return `${m}m ${String(sec).padStart(2, '0')}s`
}

/** Live "Departs in 3h 12m" pill. */
export function Countdown({ to, className = '' }) {
  const now = useNow(1000)
  const left = formatLeft(new Date(to) - now)
  const soon = new Date(to) - now < 3 * 3600_000
  return (
    <span className={`nums inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      !left ? 'bg-kerb text-gravel' : soon ? 'bg-milestone text-asphalt' : 'bg-sign-soft text-sign'
    } ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${!left ? 'bg-gravel' : soon ? 'bg-asphalt led-pulse' : 'bg-sign led-pulse'}`} />
      {left ? `Departs in ${left}` : 'Departed'}
    </span>
  )
}
