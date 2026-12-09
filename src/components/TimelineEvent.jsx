import { memo, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, Clapperboard, Copy, Film, GitBranch, Info, ScrollText, Tv, Users, Zap,
} from 'lucide-react'
import { useData } from '../context/DataContext'
import Collapse from './Collapse'
import TimelineMarker from './TimelineMarker'
import { EventPreview } from './HoverPanel'
import { Chip, ConfidenceBadge, ExtLink, ImportancePips } from './ui'
import {
  ACCENT, PRECISION_LABEL, accentFor, extraConnections, formatReleaseDate, hostOf, importanceMeta,
} from '../utils/timelineHelpers'

function Block({ icon: Icon, title, children }) {
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {title}
      </h4>
      {children}
    </section>
  )
}

function CopyLink({ id }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${id}`
    try {
      await navigator.clipboard.writeText(url)
      setDone(true)
      setTimeout(() => setDone(false), 1800)
    } catch {
      window.prompt('Copy this link to the event:', url)
    }
  }
  return (
    <button type="button" onClick={copy} className="btn-ghost !py-1.5 text-xs">
      {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {done ? 'Link copied' : 'Copy link to this event'}
    </button>
  )
}

/** `onOpenEvent` / `onCollapse` / `canOpen` let other pages (Road to Doomsday) show this entry in place. */
export function Details({ event, onOpenEvent, onCollapse, canOpen }) {
  const { index, goToEvent, openCharacter, filterByProject, toggleEvent } = useData()
  const openEvent = onOpenEvent || goToEvent
  const collapse = onCollapse || (() => toggleEvent(event.id))
  const related = event.relatedEvents.map((id) => index.byId.get(id)).filter((r) => r && (!canOpen || canOpen(r.id)))
  const extras = extraConnections(event, index.byId)
  const precision = PRECISION_LABEL[event.datePrecision]

  // Pair every source URL with its record in the `sources` array; fall back to the matching note.
  const sources = event.sourceUrls.map((url, i) => ({
    url,
    record: index.sourceByUrl.get(url),
    note: event.sourceNotes[i],
  }))

  return (
    <div className="space-y-6 border-t border-line px-5 pb-5 pt-5 sm:px-6">
      {event.description ? (
        <p className="max-w-3xl text-[15px] leading-7 text-paper/95">{event.description}</p>
      ) : (
        <p className="text-mute">No full description is recorded for this event.</p>
      )}

      <dl className="grid gap-3 rounded-lg border border-line bg-ink/50 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-mute">Continuity</dt>
          <dd>{event.continuity}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-mute">Date</dt>
          <dd>
            {event.dateDisplay}
            {precision && <span className="text-mute"> &middot; {precision.toLowerCase()}</span>}
            {event.chronologicalDate && event.chronologicalDate !== event.dateDisplay && (
              <span className="block text-xs text-mute">Recorded as: {event.chronologicalDate}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-mute">Event type</dt>
          <dd>{event.eventType}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-mute">Canon confidence</dt>
          <dd>
            <ConfidenceBadge value={event.canonConfidence} long />
          </dd>
        </div>
        {event.timelineNotes && (
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-[0.15em] text-mute">Timeline note</dt>
            <dd className="text-mute">{event.timelineNotes}</dd>
          </div>
        )}
      </dl>

      <div className="grid gap-6 md:grid-cols-2">
        {event.keyCharacters.length > 0 && (
          <Block icon={Users} title="Key characters">
            <ul className="flex flex-wrap gap-2">
              {event.keyCharacters.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => openCharacter(c)}
                    className="rounded-full border border-line bg-navy-3/60 px-3 py-1 text-sm hover:border-gold/60 hover:text-gold-soft"
                    title={`Open ${c} in the character explorer`}
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {event.consequences.length > 0 && (
          <Block icon={Zap} title="Consequences">
            <ul className="list-disc space-y-1 pl-5 marker:text-gold">
              {event.consequences.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Block>
        )}
      </div>

      {(related.length > 0 || extras.length > 0) && (
        <Block icon={GitBranch} title="Related events">
          {related.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {related.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => openEvent(r.id)}
                    className="group flex h-full w-full items-start gap-2 rounded-lg border border-line bg-ink/40 px-3 py-2 text-left hover:border-gold/60"
                  >
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-gold transition group-hover:translate-x-0.5" aria-hidden="true" />
                    <span>
                      <span className="block text-sm text-paper group-hover:text-gold-soft">{r.title}</span>
                      <span className="block text-xs text-mute">{r.dateDisplay}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {extras.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm text-mute marker:text-gold/60">
              {extras.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
        </Block>
      )}

      {event.relatedProjects.length > 0 && (
        <Block icon={Clapperboard} title="Connected projects">
          <ul className="flex flex-wrap gap-2">
            {event.relatedProjects.map((title) => {
              const p = index.projectByTitle.get(title)
              const Icon = p?.type === 'film' ? Film : Tv
              const when = p?.releaseDate ? formatReleaseDate(p.releaseDate.split(' ')[0]) : p?.releaseYear
              return (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => filterByProject(title)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-navy-3/60 px-3 py-1.5 text-sm hover:border-gold/60 hover:text-gold-soft"
                    title={p ? `Show every event connected to ${title}` : title}
                  >
                    <Icon className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {title}
                    {when && <span className="text-xs text-mute">{when}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-xs text-mute">Select a project to list every timeline event connected to it.</p>
        </Block>
      )}

      <Block icon={ScrollText} title="Sources">
        {sources.length ? (
          <ul className="space-y-2">
            {sources.map(({ url, record, note }) => (
              <li key={url} className="rounded-lg border border-line bg-ink/40 px-3 py-2 text-sm">
                <ExtLink href={url} className="break-words">
                  {record ? `${record.publisher}: ${record.title}` : hostOf(url)}
                </ExtLink>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
                  <span>{hostOf(url)}</span>
                  {record && (
                    <Chip className={record.type === 'official' ? '!border-gold/40 !text-gold-soft' : ''}>
                      {record.type === 'official' ? 'Official source' : 'Secondary source'}
                    </Chip>
                  )}
                  {record && (
                    <span>{record.retrievedThisSession ? 'Page was retrieved when the database was compiled' : 'Link not re-verified when compiled'}</span>
                  )}
                </p>
                {!record && note && <p className="mt-1 text-xs text-mute">{note}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">No sources are recorded for this event.</p>
        )}
      </Block>

      <div className="flex flex-wrap gap-2 pt-1">
        <CopyLink id={event.id} />
        <button type="button" onClick={collapse} className="btn-ghost !py-1.5 text-xs">
          <ChevronDown className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
          Collapse
        </button>
      </div>
    </div>
  )
}

function TimelineEvent({ event, showEra, onHover }) {
  const { expandedId, toggleEvent, flashId } = useData()
  const [tapInfo, setTapInfo] = useState(false)
  const open = expandedId === event.id
  const accent = accentFor(event)
  const a = ACCENT[accent]
  const imp = importanceMeta(event.importance)
  const precision = PRECISION_LABEL[event.datePrecision]
  const critical = event.importance === 'critical'
  const detailsId = `${event.id}-details`

  const enter = (e) => {
    if (e.pointerType === 'mouse') onHover(event.id)
  }

  return (
    <li className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] sm:grid-cols-[3rem_minmax(0,1fr)]">
      {/* Connector line. It is part of every row so it is continuous. The marker lives on the card (below)
          so it always lines up with the card, even when an era heading sits above it. */}
      <div className="relative" aria-hidden="true">
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-gold/50 via-gold/30 to-gold/50 shadow-[0_0_8px_1px_rgb(var(--c-gold)/0.35)]" />
      </div>

      <div className="min-w-0 pb-5">
        {showEra && (
          <p className="mb-3 mt-1 flex items-center gap-3 font-display text-sm uppercase tracking-[0.25em] text-gold-soft">
            <span>{event.era}</span>
            <span className="h-px flex-1 bg-gradient-to-r from-gold/40 to-transparent" aria-hidden="true" />
          </p>
        )}
        <article
          id={event.id}
          aria-labelledby={`${event.id}-title`}
          className={`relative scroll-mt-24 rounded-xl border bg-navy-2 shadow-card transition duration-300 md:scroll-mt-44 ${a.border} ${a.hover} ${
            open ? `${a.glow} !bg-navy-3` : a.hoverGlow
          } ${flashId === event.id ? 'flash' : ''} ${critical ? 'border-l-[3px]' : ''}`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-[calc(1.65rem-1px)] z-10 -translate-x-1/2 -translate-y-1/2 ${
              critical ? '-left-[calc(1.125rem+3px)] sm:-left-[calc(1.5rem+3px)]' : '-left-[calc(1.125rem+1px)] sm:-left-[calc(1.5rem+1px)]'
            }`}
          >
            <TimelineMarker importance={event.importance} accent={accent} />
          </span>
          <h3 className="m-0">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? detailsId : undefined}
              onClick={() => toggleEvent(event.id)}
              onPointerEnter={enter}
              onPointerLeave={() => onHover(null)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && onHover(event.id)}
              onBlur={() => onHover(null)}
              aria-describedby={undefined}
              className="block w-full rounded-xl px-5 py-4 pr-14 text-left sm:px-6"
            >
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className={`font-semibold uppercase tracking-[0.14em] ${a.text}`}>{event.dateDisplay}</span>
                {precision && <span className="whitespace-nowrap text-mute">&middot;&nbsp;{precision}</span>}
                {event.nonLinear && (
                  <span className="inline-flex items-center gap-1 text-nova">
                    <GitBranch className="h-3 w-3" aria-hidden="true" /> Outside linear time
                  </span>
                )}
              </span>
              <span id={`${event.id}-title`} className="mt-1 block font-display text-lg font-semibold leading-snug text-paper sm:text-xl">
                {event.title}
              </span>
              {event.subtitle && <span className="mt-1 block text-sm text-mute">{event.subtitle}</span>}
              <span className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mute">
                <Chip>{event.era}</Chip>
                <Chip>
                  {event.saga ? `${event.saga}` : 'No saga'}
                  {event.phase ? ` · ${event.phase}` : ''}
                </Chip>
                <Chip className={a.chip}>{event.category}</Chip>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${critical ? 'border-gold/50 text-gold-soft' : 'border-line'}`}>
                  <ImportancePips value={event.importance} />
                </span>
                {event.canonConfidence !== 'confirmed' && <ConfidenceBadge value={event.canonConfidence} />}
                {event.doomsdaySetup && <Chip className="!border-crimson-soft/50 !text-crimson-soft">Doomsday setup</Chip>}
              </span>
            </button>
          </h3>

          {/* Chevron + touch-friendly info toggle live beside (not inside) the main button. */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-4 top-4 rounded-full border border-line p-1.5 text-gold transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          >
            <ChevronDown className="h-4 w-4" />
          </span>
          {!open && (
            <button
              type="button"
              aria-expanded={tapInfo}
              aria-label={`${tapInfo ? 'Hide' : 'Show'} quick summary of ${event.title}`}
              onClick={() => setTapInfo((v) => !v)}
              className="absolute right-4 top-14 hidden rounded-full border border-line p-1.5 text-mute hover:text-gold [@media(hover:none)]:block"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {!open && tapInfo && (
            <div className="mx-5 mb-4 rounded-lg border border-gold/30 bg-ink/60 p-4 sm:mx-6">
              <EventPreview event={event} />
            </div>
          )}

          <Collapse open={open} id={detailsId}>
            <Details event={event} />
          </Collapse>
        </article>
      </div>
    </li>
  )
}

export default memo(TimelineEvent)
// Silence unused-import lint noise for icons referenced conditionally.

