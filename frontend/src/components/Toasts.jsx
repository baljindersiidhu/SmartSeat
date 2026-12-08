import { useDispatch, useSelector } from 'react-redux'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import { dismissToast } from '../store'

const tones = {
  success: { icon: CheckCircle2, cls: 'border-sign/30 text-sign' },
  error: { icon: AlertTriangle, cls: 'border-signal/30 text-signal' },
  info: { icon: Info, cls: 'border-kerb text-asphalt' },
}

export default function Toasts() {
  const toasts = useSelector((s) => s.toasts)
  const dispatch = useDispatch()
  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => {
        const { icon: Icon, cls } = tones[t.tone] || tones.info
        return (
          <div key={t.id} className={`flex items-start gap-3 rounded-lg border bg-white px-4 py-3 shadow-lg ${cls}`}>
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm text-asphalt">{t.message}</p>
            <button onClick={() => dispatch(dismissToast(t.id))} aria-label="Dismiss" className="text-gravel">
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
