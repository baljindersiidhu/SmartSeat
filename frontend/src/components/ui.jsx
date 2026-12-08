import { Loader2, X } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { statusLabel, statusTone } from '../utils/format'
import { EmptyRoadArt } from './art/SpotArt'

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-gravel" role="status">
      <Loader2 className="animate-spin" size={20} />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function StatusPill({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone[status] || 'bg-kerb'}`}>
      {statusLabel[status] || status}
    </span>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <EmptyRoadArt className="mb-4 h-28" />
      <h3 className="type-sign text-lg font-bold">{title}</h3>
      {children && <p className="mt-2 max-w-md text-sm text-gravel">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="rounded-lg border border-signal/30 bg-signal/5 px-4 py-3 text-sm text-signal">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-3 font-semibold underline">
          Try again
        </button>
      )}
    </div>
  )
}

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-asphalt/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-t-xl bg-white sm:rounded-xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-kerb bg-white px-5 py-4">
          <h2 className="type-sign font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-gravel hover:text-asphalt">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

const tones = {
  green: 'bg-sign-soft text-sign',
  yellow: 'bg-milestone-soft text-[#8A6A0B]',
  slate: 'bg-kerb/60 text-asphalt',
  red: 'bg-signal/10 text-signal',
}

export function Stat({ label, value, hint, icon: Icon, tone = 'green' }) {
  return (
    <div className="rounded-2xl border border-kerb bg-white px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gravel">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <p className="type-sign mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-gravel">{hint}</p>}
    </div>
  )
}
