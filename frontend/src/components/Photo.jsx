import { useState } from 'react'
import { photoUrl, photos } from '../utils/images'

/** Lazy-loaded photo that falls back to a branded gradient if it cannot load (e.g. offline). */
export default function Photo({ name, width = 1200, className = '', imgClassName = '' }) {
  const [failed, setFailed] = useState(false)
  const p = photos[name]
  return (
    <div className={`overflow-hidden bg-gradient-to-br from-sign to-sign-dark ${className || 'relative'}`}>
      {!failed && p && (
        <img
          src={photoUrl(name, width)}
          alt={p.alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  )
}
