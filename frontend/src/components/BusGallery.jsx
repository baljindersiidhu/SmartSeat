import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import BusArt from './art/BusArt'

/** Resolves /api/media/... against the backend when the frontend is deployed separately. */
export const mediaUrl = (url) =>
  url && url.startsWith('/api/') ? `${import.meta.env.VITE_API_URL || ''}${url}` : url

/** Photo that falls back to the bus illustration if it cannot load. */
export function BusPhoto({ src, alt, className = '', busType, brand, board }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-road p-3 ${className}`}>
        <BusArt variant={busType} brand={brand} board={board} className="w-full max-w-[220px]" />
      </div>
    )
  }
  return <img src={mediaUrl(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}

/**
 * Exterior and interior photos of a bus: a large photo, thumbnails, and a full-screen viewer with
 * keyboard navigation (left/right arrows, Escape).
 */
export default function BusGallery({ photos = [], busType, brand, board, className = '' }) {
  const [open, setOpen] = useState(null)
  if (!photos.length) {
    return (
      <div className={`flex items-center justify-center rounded-xl bg-road px-3 py-4 ${className}`}>
        <BusArt variant={busType} brand={brand} board={board} className="w-full" />
      </div>
    )
  }
  const thumbs = photos.slice(1, 4)
  return (
    <div className={className}>
      <button onClick={() => setOpen(0)} className="group relative block w-full overflow-hidden rounded-xl" aria-label="Open bus photos">
        <BusPhoto src={photos[0].url} alt={photos[0].caption || 'Bus photo'} busType={busType} brand={brand} board={board}
          className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
          <Images size={13} /> {photos.length}
        </span>
      </button>
      {thumbs.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {thumbs.map((p, i) => (
            <button key={p.id ?? i} onClick={() => setOpen(i + 1)} className="overflow-hidden rounded-lg" aria-label={`Open photo: ${p.caption || p.kind}`}>
              <BusPhoto src={p.url} alt={p.caption || 'Bus photo'} busType={busType} brand={brand}
                className="aspect-square w-full transition-transform duration-300 hover:scale-110" />
            </button>
          ))}
        </div>
      )}
      {open !== null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Lightbox({ photos, start, onClose }) {
  const [i, setI] = useState(start)
  const next = useCallback(() => setI((v) => (v + 1) % photos.length), [photos.length])
  const prev = useCallback(() => setI((v) => (v - 1 + photos.length) % photos.length), [photos.length])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [next, prev, onClose])

  const p = photos[i]
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Bus photos" onClick={onClose}>
      <div className="flex items-center justify-between px-5 py-4 text-white" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm">
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold">{p.kind === 'INTERIOR' ? 'Inside' : 'Outside'}</span>
          <span className="ml-2">{p.caption}</span>
        </p>
        <div className="flex items-center gap-4">
          <span className="nums text-sm text-white/60">{i + 1} / {photos.length}</span>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-white/10"><X size={22} /></button>
        </div>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-14 pb-4" onClick={(e) => e.stopPropagation()}>
        <img key={p.url} src={mediaUrl(p.url)} alt={p.caption || 'Bus photo'} className="page-in max-h-[75vh] max-w-full rounded-lg object-contain shadow-2xl" />
        {photos.length > 1 && (
          <>
            <button onClick={prev} aria-label="Previous photo" className="absolute left-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"><ChevronLeft size={24} /></button>
            <button onClick={next} aria-label="Next photo" className="absolute right-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"><ChevronRight size={24} /></button>
          </>
        )}
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto px-5 pb-5" onClick={(e) => e.stopPropagation()}>
        {photos.map((ph, idx) => (
          <button key={ph.id ?? idx} onClick={() => setI(idx)} aria-label={`Photo ${idx + 1}`}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition ${idx === i ? 'ring-milestone' : 'opacity-50 ring-transparent hover:opacity-100'}`}>
            <img src={mediaUrl(ph.url)} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {p.credit && <p className="pb-4 text-center text-[11px] text-white/40">Photo: {p.credit} (Unsplash)</p>}
    </div>,
    document.body,
  )
}
