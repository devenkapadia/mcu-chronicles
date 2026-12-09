import { useLayoutEffect, useRef, useState } from 'react'
import { CalendarClock, Layers, Users } from 'lucide-react'
import { ConfidenceBadge } from './ui'
import { PRECISION_LABEL } from '../utils/timelineHelpers'

const MAX_CHARS = 6

/** The readable summary shown on hover / focus (desktop) and on tap of the info button (touch). */
export function EventPreview({ event }) {
  const chars = event.keyCharacters
  const precision = PRECISION_LABEL[event.datePrecision]
  return (
    <div>
      <p className="text-sm leading-relaxed text-paper">
        {event.hoverSummary || 'No summary has been recorded for this event.'}
      </p>
      <dl className="mt-3 grid gap-x-4 gap-y-2 text-xs text-mute">
        <div className="flex items-start gap-2">
          <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <dt className="sr-only">Date</dt>
            <dd>
              {event.dateDisplay}
              {precision && <span className="text-mute/80"> ({precision.toLowerCase()})</span>}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <dt className="sr-only">Era</dt>
            <dd>{event.era}</dd>
          </div>
        </div>
        {chars.length > 0 && (
          <div className="flex items-start gap-2">
            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <dt className="sr-only">Important characters</dt>
              <dd>
                {chars.slice(0, MAX_CHARS).join(', ')}
                {chars.length > MAX_CHARS && ` +${chars.length - MAX_CHARS} more`}
              </dd>
            </div>
          </div>
        )}
      </dl>
      {event.canonConfidence !== 'confirmed' && (
        <div className="mt-3">
          <ConfidenceBadge value={event.canonConfidence} long />
        </div>
      )}
    </div>
  )
}

const WIDTH = 360

/**
 * Floating information panel. Anchored to the hovered card, flips above it when there is no room below,
 * and follows the card while the page scrolls. `pointer-events: none` so it never blocks the cursor.
 */
export default function HoverPanel({ event, anchorId }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)

  useLayoutEffect(() => {
    if (!event) return undefined
    let raf = 0
    const place = () => {
      const anchor = document.getElementById(anchorId)
      const panel = ref.current
      if (!anchor || !panel) return
      const r = anchor.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const w = Math.min(WIDTH, vw - 16)
      const h = panel.offsetHeight
      const left = Math.max(8, Math.min(r.left + 56, vw - w - 8))
      const below = r.bottom + 10
      const above = r.top - h - 10
      let top = below + h <= vh - 8 ? below : above >= 64 ? above : Math.max(64, vh - h - 8)
      if (r.bottom < 0 || r.top > vh) top = -9999
      setPos({ left, top, width: w })
    }
    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(place)
    }
    place()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [event, anchorId])

  if (!event) return null
  return (
    <div
      ref={ref}
      id="event-hover-panel"
      role="tooltip"
      style={{ left: pos?.left ?? 0, top: pos?.top ?? -9999, width: pos?.width ?? WIDTH, visibility: pos ? 'visible' : 'hidden' }}
      className="pointer-events-none fixed z-[60] rounded-xl border border-gold/40 bg-navy-3/95 p-4 shadow-float backdrop-blur-md"
    >
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">{event.title}</p>
      <EventPreview event={event} />
    </div>
  )
}
