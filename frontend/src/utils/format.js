const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const money = (n) => inr.format(Number(n || 0))

export const time = (iso) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })

export const day = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

export const dateTime = (iso) => `${day(iso)}, ${time(iso)}`

export const duration = (minutes) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m ? `${m}m` : ''}`.trim() : `${m}m`
}

/** yyyy-mm-dd in local time (not UTC, which would shift dates in India). */
export const isoDate = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const addDays = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return isoDate(d)
}

export const busTypeLabel = {
  NON_AC_SEATER: 'Non-AC seater',
  AC_SEATER: 'AC seater',
  VOLVO_AC: 'Volvo AC',
}

export const statusTone = {
  CONFIRMED: 'bg-sign-soft text-sign',
  HELD: 'bg-milestone-soft text-asphalt',
  CANCELLED: 'bg-signal/10 text-signal',
  EXPIRED: 'bg-kerb text-gravel',
  SCHEDULED: 'bg-sign-soft text-sign',
  COMPLETED: 'bg-kerb text-gravel',
}

export const statusLabel = {
  CONFIRMED: 'Confirmed',
  HELD: 'Awaiting payment',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Hold expired',
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
}
