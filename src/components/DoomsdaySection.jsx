import { useCallback, useMemo, useState } from 'react'
import { ChevronDown, GitBranch } from 'lucide-react'
import { useData } from '../context/DataContext'
import { buildDoomsdayThreads, getDoomsdayRelease } from '../utils/timelineHelpers'
import { ConfidenceBadge, SectionHeading } from './ui'
import Countdown from './Countdown'
import Collapse from './Collapse'
import { Details } from './TimelineEvent'

function EventLink({ event, open, onToggle, onOpenEvent, canOpen }) {
  const panelId = `doom-${event.id}-details`
  return (
    <div className={`rounded-lg border bg-ink/40 transition ${open ? 'border-gold/60 bg-navy-3' : 'border-line hover:border-gold/60'}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onToggle}
        className="group flex w-full items-start gap-3 rounded-lg p-3 text-left"
      >
        <ChevronDown
          className={`mt-1 h-4 w-4 shrink-0 text-gold transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
        <span className="min-w-0">
          <span className="block text-xs uppercase tracking-[0.15em] text-gold">{event.dateDisplay}</span>
          <span className="block font-medium text-paper group-hover:text-gold-soft">{event.title}</span>
          {!open && <span className="mt-1 block text-sm text-mute">{event.hoverSummary}</span>}
          {event.canonConfidence !== 'confirmed' && (
            <span className="mt-2 block">
              <ConfidenceBadge value={event.canonConfidence} long />
            </span>
          )}
        </span>
      </button>
      <Collapse open={open} id={panelId}>
        <Details event={event} onOpenEvent={onOpenEvent} onCollapse={onToggle} canOpen={canOpen} />
      </Collapse>
    </div>
  )
}
export default function DoomsdaySection() {
  const { index } = useData()
  const [openId, setOpenId] = useState(null)
  const release = getDoomsdayRelease(index)
  const setup = useMemo(() => index.events.filter((e) => e.doomsdaySetup), [index])
  const threads = useMemo(() => buildDoomsdayThreads(setup), [setup])
  const setupIds = useMemo(() => new Set(setup.map((e) => e.id)), [setup])
  const canOpen = useCallback((id) => setupIds.has(id), [setupIds])
  const toggle = useCallback((id) => setOpenId((cur) => (cur === id ? null : id)), [])
  const openHere = useCallback((id) => {
    setOpenId(id)
    for (const t of [60, 450]) setTimeout(() => document.getElementById(`doom-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), t)
  }, [])
  const uncertain = setup.filter((e) => e.canonConfidence === 'uncertain').length

  // The database's own official-reveals entry, if present, is surfaced as the anchor for "what is officially known".
  const reveals = setup.find((e) => /official .*reveal/i.test(e.title))

  return (
    <section id="doomsday" className="relative isolate overflow-hidden px-5 pt-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgb(var(--c-danger)/0.12),transparent_60%)]" />
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Confirmed developments only" title="THE ROAD TO DOOMSDAY">
          <p>
            {setup.length} events in the database are flagged as setup for {release.title}. They are grouped by storyline
            below and linked back to their full entries. This section reports what the database records as confirmed or
            reported before release. It does not predict the film&apos;s plot.
          </p>
          {uncertain > 0 && (
            <p className="mt-2 text-sm">
              {uncertain} of them {uncertain === 1 ? 'is' : 'are'} marked <em>uncertain</em> in the source data (reports or
              inference, not official confirmation) and carry a visible badge.
            </p>
          )}
        </SectionHeading>

        <div className="space-y-12">
          {threads.map((t) => (
            <section key={t.id} aria-labelledby={`thread-${t.id}`}>
              <h3 id={`thread-${t.id}`} className="mb-4 flex items-center gap-3 font-display text-xl text-gold-soft sm:text-2xl">
                <GitBranch className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                {t.label}
              </h3>
              <ol className="relative ml-2 grid gap-3 border-l border-gold/40 pl-5 shadow-[-4px_0_14px_-8px_rgb(var(--c-gold)/0.7)] md:grid-cols-2">
                {t.events.map((e) => {
                  const links = e.relatedEvents.map((id) => index.byId.get(id)).filter((r) => r && setupIds.has(r.id))
                  return (
                    <li key={e.id} id={`doom-${e.id}`} className={`relative scroll-mt-24 ${openId === e.id ? 'md:col-span-2' : ''}`}>
                      <span aria-hidden="true" className="absolute -left-[26px] top-4 h-2 w-2 rounded-full bg-gold shadow-[0_0_8px_2px_rgb(var(--c-gold)/0.6)]" />
                      <EventLink event={e} open={openId === e.id} onToggle={() => toggle(e.id)} onOpenEvent={openHere} canOpen={canOpen} />
                      {links.length > 0 && (
                        <p className="mt-1.5 px-1 text-xs text-mute">
                          Connects to:{' '}
                          {links.map((l, i) => (
                            <span key={l.id}>
                              {i > 0 && ', '}
                              <button type="button" onClick={() => openHere(l.id)} className="text-gold-soft underline decoration-gold/30 underline-offset-4 hover:text-gold">
                                {l.title}
                              </button>
                            </span>
                          ))}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>

        {reveals && (
          <p className="mt-10 text-sm text-mute">
            For the official reveals recorded so far, open{' '}
            <button type="button" onClick={() => openHere(reveals.id)} className="text-gold-soft underline decoration-gold/30 underline-offset-4 hover:text-gold">
              {reveals.title}
            </button>
            .
          </p>
        )}
      </div>

      {/* Closing cinematic */}
      <div className="relative mx-auto mt-28 max-w-4xl pb-32 text-center">
        <div aria-hidden="true" className="absolute inset-x-0 -top-10 mx-auto h-px w-2/3 bg-gradient-to-r from-transparent via-gold to-transparent" />
        <p className="font-display text-sm tracking-[0.5em] text-mute">&nbsp;</p>
        <h2 className="mt-4 font-display text-4xl font-bold tracking-[0.12em] text-paper sm:text-6xl">THE NEXT CHAPTER BEGINS.</h2>
        <p className="mt-8 font-display text-3xl font-bold tracking-[0.2em] sm:text-5xl">
          <span className="text-gold-gradient">AVENGERS: DOOMSDAY</span>
        </p>
        {release.display && <p className="mt-5 text-lg text-gold-soft">In theaters {release.display}.</p>}
        <div className="mt-10 flex justify-center">
          <Countdown iso={release.iso} display={release.display} title={release.title} />
        </div>
        {release.notes && <p className="mx-auto mt-6 max-w-xl text-xs text-mute">Release note from the database: {release.notes}</p>}
        <a href="#/timeline" className="btn-ghost mt-10">
          Return to the timeline
        </a>
      </div>
    </section>
  )
}
