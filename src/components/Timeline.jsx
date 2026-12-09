import { useId, useMemo, useState } from 'react'
import { RotateCcw, SearchX, SlidersHorizontal } from 'lucide-react'
import { useData } from '../context/DataContext'
import { activeFilterKeys } from '../utils/searchHelpers'

import { SectionHeading } from './ui'
import SearchBar from './SearchBar'
import SagaNavigation from './SagaNavigation'
import TimelineFilters, { ActiveFilters } from './TimelineFilters'
import TimelineEvent from './TimelineEvent'
import TimelineMarker from './TimelineMarker'
import HoverPanel from './HoverPanel'

function Legend() {
  return (
    <details className="glass mb-6 rounded-xl px-4 py-3 text-sm text-mute">
      <summary className="cursor-pointer select-none text-paper">How to read the timeline</summary>
      <div className="mt-3 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.18em] text-gold">Importance (shape and size)</p>
          <ul className="space-y-2">
            {[
              ['critical', 'Critical: large diamond'],
              ['high', 'High: large disc'],
              ['medium', 'Medium: small disc'],
              ['low', 'Low: hollow ring'],
            ].map(([k, label]) => (
              <li key={k} className="flex items-center gap-3">
                <span className="flex w-6 justify-center">
                  <TimelineMarker importance={k} accent="gold" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.18em] text-gold">Accent colour (secondary cue)</p>
          <ul className="space-y-2">
            {[
              ['gold', 'Gold: major Infinity Saga event'],
              ['nova', 'Violet: multiverse, branch or alternate reality'],
              ['crimson', 'Red: major conflict or catastrophe'],
              ['plain', 'Grey: everything else'],
            ].map(([k, label]) => (
              <li key={k} className="flex items-center gap-3">
                <span className="flex w-6 justify-center">
                  <TimelineMarker importance="high" accent={k} />
                </span>
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs">
            Every card also states its importance and canon confidence in words, so colour is never the only signal.
            Hover, focus or tap a card for a quick summary; select it to expand the full entry.
          </p>
        </div>
      </div>
    </details>
  )
}

export default function Timeline() {
  const { index, filters, filtered, resetView, clearFilters } = useData()
  const [showFilters, setShowFilters] = useState(false)
  const [hoverId, setHoverId] = useState(null)
  const filtersId = useId()

  const activeCount = activeFilterKeys(filters).length
  const hovered = hoverId ? index.byId.get(hoverId) : null

  // Mark the first card of each era so the era heading appears once per run.
  const rows = useMemo(() => filtered.map((e, i) => ({ e, showEra: i === 0 || filtered[i - 1].era !== e.era })), [filtered])

  return (
    <section id="timeline" className="relative px-5 py-24">
      <div className="mx-auto max-w-5xl">
        <SectionHeading eyebrow="The chronicle" title="The Main Timeline">
          <p>
            All {index.stats.events} events in story order (not release order), sorted by story year and then by the
            database&apos;s own sort order. Dates marked approximate or unknown are shown exactly as recorded.
          </p>
        </SectionHeading>

        {/* Sticky toolbar (desktop). On phones it scrolls away so the cards keep the whole screen. */}
        <div className="z-30 -mx-3 rounded-2xl border border-line bg-ink/90 p-3 backdrop-blur-md md:sticky md:top-14">
          <div className="flex flex-wrap items-center gap-2">
            <SearchBar />
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls={filtersId}
              className="btn-ghost relative"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
              {activeCount > 0 && (
                <span className="rounded-full bg-gold px-1.5 text-xs font-semibold text-ink" aria-label={`${activeCount} active`}>
                  {activeCount}
                </span>
              )}
            </button>
            <button type="button" onClick={resetView} className="btn-ghost" title="Clear filters, collapse any open card and return to the start">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset view
            </button>
          </div>
          <div className="mt-3">
            <SagaNavigation />
          </div>
          <TimelineFilters open={showFilters} id={filtersId} />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-sm text-mute" role="status" aria-live="polite">
              Showing <strong className="text-paper">{filtered.length}</strong> of {index.stats.events} events
            </p>
            <ActiveFilters />
          </div>
        </div>

        <div className="mt-6">
          <Legend />
        </div>

        <div id="timeline-list" className="scroll-mt-40">
          {filtered.length ? (
            <ol className="relative" aria-label="MCU events in chronological order">
              {rows.map(({ e, showEra }) => (
                <TimelineEvent key={e.id} event={e} showEra={showEra} onHover={setHoverId} />
              ))}
              <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] sm:grid-cols-[3rem_minmax(0,1fr)]" aria-hidden="true">
                <span className="relative">
                  <span className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-gradient-to-b from-gold/50 to-transparent" />
                </span>
                <span className="pt-6 text-xs uppercase tracking-[0.25em] text-mute">
                  {activeCount ? 'End of matching events' : 'End of the recorded timeline'}
                </span>
              </li>
            </ol>
          ) : (
            <div className="glass rounded-2xl p-10 text-center">
              <SearchX className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
              <p className="mt-3 font-display text-xl">No events match these filters</p>
              <p className="mt-1 text-mute">Try a broader search, or remove a filter.</p>
              <button type="button" onClick={clearFilters} className="btn-gold mt-5 !px-5 !py-2.5">
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>
      <HoverPanel event={hovered} anchorId={hovered?.id} />
    </section>
  )
}


