import { ACCENT } from '../utils/timelineHelpers'

/**
 * Timeline marker. Importance is encoded by SHAPE and SIZE (not only colour):
 * critical = large diamond with halo, high = large disc, medium = small disc, low = hollow ring.
 */
export default function TimelineMarker({ importance, accent = 'plain', className = '' }) {
  const a = ACCENT[accent] || ACCENT.plain
  const shape = {
    critical: 'h-[18px] w-[18px] rotate-45 rounded-[3px] border-2 ring-4 ring-gold/15',
    high: 'h-4 w-4 rounded-full border-2',
    medium: 'h-3 w-3 rounded-full border',
    low: 'h-2.5 w-2.5 rounded-full border !bg-ink !shadow-none',
  }[importance] || 'h-3 w-3 rounded-full border'
  return <span aria-hidden="true" className={`block ${shape} ${a.marker} ${className}`} />
}
