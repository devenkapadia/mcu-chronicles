import { useCallback, useMemo, useState } from 'react'
import {
  Ban, BadgeCheck, ChevronDown, CircleHelp, Eye, EyeOff, FileWarning, Lightbulb, Link2, Newspaper, RotateCcw, Search, ShieldAlert,
  Telescope, TriangleAlert,
} from 'lucide-react'
import { useData } from '../context/DataContext'
import { formatReleaseDate } from '../utils/timelineHelpers'
import {
  DEFAULT_RUMOUR_FILTERS, STATUS, confidenceOf, filterEntries, isSpoilerHidden, sortEntries, spoilerOf,
} from '../utils/rumourHelpers'
import Collapse from './Collapse'
import { ExtLink, SectionHeading } from './ui'

const DISCLAIMER = 'These are reported claims and fan speculation, not necessarily confirmed Marvel Studios information.'

/* ------------------------------------------------------------------ */
/* Status / confidence / spoiler indicators                             */
/* ------------------------------------------------------------------ */

const STATUS_STYLE = {
  official: { cls: 'border-gold bg-gold/15 text-gold-soft', Icon: BadgeCheck },
  reported: { cls: 'border-mute/60 bg-navy-3 text-paper', Icon: Newspaper },
  unverified: { cls: 'border-dashed border-mute/70 bg-transparent text-mute', Icon: CircleHelp },
  'alleged-leak': { cls: 'border-crimson/70 bg-crimson/10 text-crimson-soft', Icon: FileWarning },
  'fan-theory': { cls: 'border-nova/60 bg-nova/10 text-nova-soft', Icon: Lightbulb },
  prediction: { cls: 'border-dashed border-nova/60 bg-nova/10 text-nova-soft', Icon: Telescope },
  debunked: { cls: 'border-crimson bg-crimson/15 text-crimson-soft line-through decoration-crimson-soft/70', Icon: Ban },
}

export function StatusBadge({ status, className = '' }) {
  const meta = STATUS[status] || STATUS.unverified
  const { cls, Icon } = STATUS_STYLE[status] || STATUS_STYLE.unverified
  return (
    <span
      data-status={status}
      title={meta.desc}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] ${cls} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0 no-underline" aria-hidden="true" />
      {meta.label}
    </span>
  )
}

function Confidence({ value }) {
  const { label, rank } = confidenceOf(value)
  return (
    <span className="inline-flex items-center gap-1.5" title={`Confidence: ${label}`}>
      <span aria-hidden="true" className="flex gap-0.5">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 w-3 rounded-sm ${i <= rank ? 'bg-gold' : 'bg-line'}`} />
        ))}
      </span>
      <span>
        {label}
        <span className="sr-only"> confidence</span>
      </span>
    </span>
  )
}

const SPOILER_CLS = {
  low: 'border-line text-mute',
  medium: 'border-gold/40 text-gold-soft',
  high: 'border-crimson/60 text-crimson-soft',
  extreme: 'border-crimson bg-crimson/15 text-crimson-soft',
}
function SpoilerTag({ level }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] uppercase tracking-[0.1em] ${SPOILER_CLS[level] || SPOILER_CLS.medium}`}>
      <EyeOff className="h-3 w-3" aria-hidden="true" />
      {spoilerOf(level).label}
      <span className="sr-only"> spoiler level</span>
    </span>
  )
}

const dateText = (d) => (d ? formatReleaseDate(d) : 'Date not recorded')

/* ------------------------------------------------------------------ */
/* Card                                                                 */
/* ------------------------------------------------------------------ */

function Block({ title, children }) {
  return (
    <section>
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-nova-soft">{title}</h4>
      {children}
    </section>
  )
}
const Bullets = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5 text-sm text-paper/95 marker:text-nova">
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
)

function Details({ entry, byId, onJump }) {
  const { index, goToEvent } = useData()
  const prediction = entry.kind === 'prediction'
  return (
    <div className="space-y-6 border-t border-line px-5 pb-5 pt-5 sm:px-6">
      {entry.statusNote && <p className="text-xs text-gold-soft">{entry.statusNote}</p>}
      {prediction && (
        <p className="flex gap-2 rounded-lg border border-dashed border-nova/50 bg-nova/10 p-3 text-xs text-nova-soft">
          <Telescope className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          An analytical prediction built from public information. It is not leaked or confirmed information.
        </p>
      )}

      <Block title={entry.kind === 'debunked' ? 'The claim' : 'Full claim'}>
        <p className="max-w-3xl text-[15px] leading-7">{entry.claim || 'No claim text recorded.'}</p>
      </Block>

      {entry.explanation && (
        <Block title={entry.explanationLabel}>
          <p className="max-w-3xl text-sm leading-7 text-paper/95">{entry.explanation}</p>
        </Block>
      )}
      {entry.reasoning.length > 0 && (
        <Block title="Reasoning">
          <Bullets items={entry.reasoning} />
        </Block>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {entry.evidence.length > 0 && (
          <Block title={prediction ? 'Supporting evidence' : 'Supporting evidence'}>
            <Bullets items={entry.evidence} />
          </Block>
        )}
        {entry.counterEvidence.length > 0 && (
          <Block title={prediction ? 'Counter-arguments' : 'Counter-evidence'}>
            <Bullets items={entry.counterEvidence} />
          </Block>
        )}
      </div>

      {(entry.eventIds.length > 0 || entry.unlinkedRefs.length > 0) && (
        <Block title={prediction ? 'Supporting MCU developments' : 'Related MCU events'}>
          {entry.eventIds.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {entry.eventIds.map((id) => {
                const ev = index.byId.get(id)
                return (
                  <li key={id}>
                    <button type="button" onClick={() => goToEvent(id)} className="pill !rounded-lg text-left text-xs" title="Open this confirmed event on the main timeline">
                      {ev.title}
                      <span className="ml-1.5 text-mute">{ev.dateDisplay}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {entry.unlinkedRefs.length > 0 && <p className="mt-2 text-xs text-mute">Also referenced (no matching timeline entry): {entry.unlinkedRefs.join('; ')}</p>}
          <p className="mt-2 text-xs text-mute">These are confirmed events from the main timeline. The rumour is not part of them.</p>
        </Block>
      )}

      {entry.characters.length > 0 && (
        <Block title="Related characters">
          <ul className="flex flex-wrap gap-2">
            {entry.characters.map((c) => (
              <li key={c} className="rounded-full border border-line bg-navy-3/60 px-3 py-1 text-xs text-paper">{c}</li>
            ))}
          </ul>
        </Block>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Block title="Confidence">
          <p className="mb-1 text-sm"><Confidence value={entry.confidence} /></p>
          {entry.credibility != null && <p className="text-xs text-mute">Source credibility: {entry.credibility} of 5</p>}
          {entry.confidenceExplanation && <p className="mt-2 text-sm text-mute">{entry.confidenceExplanation}</p>}
          {entry.editorialNotes && <p className="mt-2 text-xs italic text-mute">Editorial note: {entry.editorialNotes}</p>}
        </Block>

        <Block title="Sources">
          {entry.sources.length ? (
            <ul className="space-y-2">
              {entry.sources.map((s) => (
                <li key={`${s.publisher}-${s.url}-${s.publishedDate}`} className="rounded-lg border border-line bg-ink/40 px-3 py-2 text-sm">
                  <p className="text-paper">
                    {s.publisher}
                    {s.author && <span className="text-mute"> &middot; {s.author}</span>}
                  </p>
                  <p className="text-xs text-mute">
                    {s.publishedDate ? dateText(s.publishedDate) : 'Date not recorded'}
                    {s.sourceType && <> &middot; {s.sourceType.replace(/-/g, ' ')}</>}
                    {s.isOriginalSource ? ' · original source' : ''}
                  </p>
                  {s.url ? (
                    <ExtLink href={s.url} className="mt-1 break-all text-xs">{s.url.replace(/^https?:\/\/(www\.)?/, '')}</ExtLink>
                  ) : (
                    <p className="mt-1 text-xs text-mute">No link available.</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mute">No sources recorded.</p>
          )}
        </Block>
      </div>

      {entry.connected.length > 0 && (
        <Block title="Connected rumours">
          <ul className="flex flex-wrap gap-2">
            {entry.connected.map((id) => {
              const c = byId.get(id)
              return (
                <li key={id}>
                  <button type="button" onClick={() => onJump(id)} className="pill !rounded-lg text-left text-xs">
                    <Link2 className="mr-1.5 inline h-3 w-3 text-nova" aria-hidden="true" />
                    <span className="mr-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-mute">{STATUS[c.statusKey]?.label}</span>
                    {c.shortTitle || c.title}
                  </button>
                </li>
              )
            })}
          </ul>
        </Block>
      )}
    </div>
  )
}

function RumourCard({ entry, open, hidden, onToggle, onReveal, byId, onJump }) {
  const official = entry.statusKey === 'official'
  const detailsId = `${entry.id}-details`
  const source = entry.sources[0]
  const more = entry.sources.length - 1
  return (
    <li>
      <article
        id={entry.id}
        data-status={entry.statusKey}
        data-spoiler-hidden={hidden ? 'true' : 'false'}
        className={`relative scroll-mt-28 overflow-hidden rounded-xl border transition duration-300 ${
          official ? 'border-gold/50 bg-navy-2' : 'rumour-hatch border-dashed border-nova/40 bg-navy-2'
        } ${open ? '!bg-navy-3 shadow-[0_0_34px_-10px_rgb(var(--c-violet)/0.55)]' : 'hover:border-nova/70'} ${entry.statusKey === 'debunked' ? '!border-crimson/60' : ''} shadow-card`}
      >
        <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${official ? 'bg-gold' : entry.statusKey === 'debunked' || entry.statusKey === 'alleged-leak' ? 'bg-crimson' : 'bg-nova/70'}`} />
        <h3 className="m-0">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? detailsId : undefined}
            onClick={() => onToggle(entry.id)}
            className="block w-full rounded-xl py-4 pl-6 pr-14 text-left sm:pl-7"
          >
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={entry.statusKey} />
              <span className="rounded-full border border-line bg-navy-3/60 px-2.5 py-0.5 text-xs text-mute">{entry.categoryName}</span>
              <span className="text-xs text-mute">{entry.typeLabel}</span>
            </span>
            <span className="mt-2 block font-display text-lg font-semibold leading-snug text-paper sm:text-xl">
              {hidden ? <span className="text-mute">Spoiler hidden</span> : entry.title}
            </span>
            <span className="mt-1.5 block max-w-3xl text-sm text-mute">
              {hidden ? `This ${spoilerOf(entry.spoilerLevel).label.toLowerCase()}-spoiler entry is hidden. Open it to reveal.` : <span className="line-clamp-2">{entry.claim}</span>}
            </span>
            <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-mute">
              <span>
                {entry.firstReportedDate
                  ? `First reported ${dateText(entry.firstReportedDate)}`
                  : entry.kind === 'prediction'
                    ? 'Analytical prediction (not a report)'
                    : 'First report date not recorded'}
              </span>
              {source && (
                <span>
                  Source: {source.publisher}
                  {more > 0 && ` +${more}`}
                </span>
              )}
              <Confidence value={entry.confidence} />
              <SpoilerTag level={entry.spoilerLevel} />
            </span>
          </button>
        </h3>
        <span aria-hidden="true" className={`pointer-events-none absolute right-4 top-4 rounded-full border border-line p-1.5 text-gold transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
          <ChevronDown className="h-4 w-4" />
        </span>
        <Collapse open={open} id={detailsId}>
          {hidden ? (
            <div className="border-t border-line px-5 pb-5 pt-5 sm:px-6">
              <div className="flex gap-3 rounded-lg border border-crimson/50 bg-crimson/10 p-4">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-crimson-soft" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-crimson-soft">{spoilerOf(entry.spoilerLevel).label} spoiler warning</p>
                  <p className="mt-1 text-sm text-mute">
                    This entry may reveal plot, cameo or ending details about Avengers: Doomsday. It is an unconfirmed claim, but it could still
                    spoil the film for you.
                  </p>
                  <button type="button" onClick={() => onReveal(entry.id)} className="btn-ghost mt-3 !border-crimson/60 !py-1.5 text-xs">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Reveal this entry
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Details entry={entry} byId={byId} onJump={onJump} />
          )}
        </Collapse>
      </article>
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* Controls                                                             */
/* ------------------------------------------------------------------ */

function Select({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs uppercase tracking-[0.15em] text-mute">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`field ${value ? '!border-nova/70' : ''}`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

const SPOILER_MODES = [
  ['hide', 'Hide High & Extreme', 'Default. Detailed text of High and Extreme entries is hidden.'],
  ['high', 'Show High', 'Reveals High-spoiler entries. Extreme stays hidden.'],
  ['all', 'Show all spoilers', 'Reveals every entry, including Extreme.'],
]

/* ------------------------------------------------------------------ */
/* Section                                                              */
/* ------------------------------------------------------------------ */

export default function RumoursSection() {
  const { rumourData, rumourError } = useData()
  const [filters, setFilters] = useState(DEFAULT_RUMOUR_FILTERS)
  const [openId, setOpenId] = useState(null)
  const [mode, setMode] = useState('hide')
  const [pending, setPending] = useState(null)
  const [revealed, setRevealed] = useState(() => new Set())

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }))
  const hiddenOf = useCallback((e) => isSpoilerHidden(e, mode, revealed), [mode, revealed])

  const view = useMemo(() => {
    if (!rumourData) return null
    // Search never looks inside entries whose text is hidden, so it cannot be used to leak spoilers.
    const run = (list) => {
      const masked = list.map((e) => (hiddenOf(e) ? { ...e, searchText: e.categoryName.toLowerCase() } : e))
      const ids = new Set(filterEntries(masked, filters).map((e) => e.id))
      return sortEntries(list.filter((e) => ids.has(e.id)), filters.sort)
    }
    return { rumours: run(rumourData.rumours), predictions: run(rumourData.predictions.map((e) => e)) }
  }, [rumourData, filters, hiddenOf])

  const jump = useCallback(
    (id) => {
      setFilters(DEFAULT_RUMOUR_FILTERS)
      setOpenId(id)
      for (const t of [60, 450]) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), t)
    },
    [],
  )
  const reveal = useCallback((id) => setRevealed((s) => new Set(s).add(id)), [])
  const toggle = useCallback((id) => setOpenId((cur) => (cur === id ? null : id)), [])

  if (rumourError) {
    return (
      <section id="rumours" className="px-5 py-24">
        <div className="mx-auto max-w-3xl rounded-xl border border-crimson/50 bg-crimson/10 p-6 text-center">
          <p className="font-display text-xl">The rumours database could not be loaded.</p>
          <p className="mt-1 text-sm text-mute">The confirmed timeline above is unaffected.</p>
        </div>
      </section>
    )
  }
  if (!rumourData || !view) {
    return (
      <section id="rumours" className="px-5 py-24" aria-busy="true">
        <p className="text-center font-display tracking-[0.3em] text-nova-soft">LOADING THE RUMOUR ARCHIVE…</p>
      </section>
    )
  }

  const { categories, types, counts, byId, official, meta } = rumourData
  const active = Object.entries(filters).some(([k, v]) => k !== 'sort' && v)
  const hiddenCount = rumourData.entries.filter(hiddenOf).length

  const chooseMode = (m) => {
    if (m === mode) return
    if (m === 'hide') {
      setMode('hide')
      setRevealed(new Set())
      setPending(null)
    } else setPending(m)
  }

  const optionList = (first, list) => [{ value: '', label: first }, ...list.map((o) => ({ value: o.value ?? o.id, label: o.label ?? `${o.name} (${o.count})` }))]

  return (
    <section id="rumours" className="relative isolate overflow-hidden px-5 py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_0%,rgb(var(--c-violet)/0.14),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgb(var(--c-violet)/0.08),transparent_50%)]" />
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Rumours & theories" title="BEYOND THE KNOWN UNIVERSE">
          <p className="font-display text-lg italic text-nova-soft">
            &ldquo;Not everything is confirmed. Explore the rumours, theories and predictions surrounding Avengers: Doomsday.&rdquo;
          </p>
        </SectionHeading>

        <div role="note" className="mb-6 flex gap-3 rounded-xl border border-nova/50 bg-nova/10 p-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-nova-soft" aria-hidden="true" />
          <div>
            <p className="font-semibold text-paper">{DISCLAIMER}</p>
            <p className="mt-1 text-sm text-mute">
              This section is separate from the confirmed timeline above. {counts.rumours + counts.debunked} reported claims and {counts.predictions}{' '}
              predictions, plus {counts.official} officially confirmed facts, from {counts.sources} sources. Research cut-off: {meta.researchCutoff || meta.lastUpdated || 'not stated'}.
            </p>
          </div>
        </div>

        {/* Spoiler control */}
        <div className="surface-elev mb-4 rounded-2xl p-4" role="group" aria-label="Spoiler protection">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              {mode === 'hide' ? <EyeOff className="h-4 w-4 text-gold" aria-hidden="true" /> : <Eye className="h-4 w-4 text-crimson-soft" aria-hidden="true" />}
              Spoiler protection
              <span className="font-normal text-mute">&middot; {hiddenCount} {hiddenCount === 1 ? 'entry' : 'entries'} currently hidden</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {SPOILER_MODES.map(([m, label, desc]) => (
                <button key={m} type="button" title={desc} aria-pressed={mode === m} onClick={() => chooseMode(m)} className={`btn-ghost !py-1.5 text-xs ${mode === m ? 'is-active' : ''}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {pending && (
            <div role="alertdialog" aria-label="Spoiler warning" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-crimson/50 bg-crimson/10 p-3">
              <p className="flex items-start gap-2 text-sm">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-crimson-soft" aria-hidden="true" />
                <span>
                  <strong className="text-crimson-soft">Spoiler warning.</strong> {pending === 'all' ? 'High and Extreme' : 'High'} entries may reveal plot, cameo
                  or ending claims about Avengers: Doomsday. Reveal them?
                </span>
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setMode(pending); setPending(null) }} className="btn-ghost !border-crimson/60 !py-1.5 text-xs">Reveal spoilers</button>
                <button type="button" onClick={() => setPending(null)} className="btn-ghost !py-1.5 text-xs">Keep hidden</button>
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="surface-elev mb-8 space-y-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rumour categories">
            <button type="button" aria-pressed={!filters.category} onClick={() => setFilter('category', '')} className={`btn-ghost !py-1.5 text-xs ${!filters.category ? 'is-active' : ''}`}>All ({rumourData.entries.length})</button>
            {categories.map((c) => (
              <button key={c.id} type="button" title={c.description} aria-pressed={filters.category === c.id} onClick={() => setFilter('category', filters.category === c.id ? '' : c.id)} className={`btn-ghost !py-1.5 text-xs ${filters.category === c.id ? 'is-active' : ''}`}>
                {c.name} <span className="text-mute">{c.count}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div role="search" className="sm:col-span-2">
              <label htmlFor="rumour-search" className="mb-1 block text-xs uppercase tracking-[0.15em] text-mute">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nova-soft" aria-hidden="true" />
                <input id="rumour-search" type="search" value={filters.query} onChange={(e) => setFilter('query', e.target.value)} placeholder="Character, title or claim…" autoComplete="off" className="field pl-9 [&::-webkit-search-cancel-button]:hidden" />
              </div>
            </div>
            <Select id="rumour-type" label="Rumour type" value={filters.type} onChange={(v) => setFilter('type', v)} options={optionList('All types', types.map((t) => ({ value: t.value, label: `${t.label} (${t.count})` })))} />
            <Select id="rumour-conf" label="Confidence" value={filters.confidence} onChange={(v) => setFilter('confidence', v)} options={[{ value: '', label: 'Any confidence' }, { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }, { value: 'very-low', label: 'Very low' }]} />
            <Select id="rumour-spoiler" label="Spoiler level" value={filters.spoiler} onChange={(v) => setFilter('spoiler', v)} options={[{ value: '', label: 'Any level' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'extreme', label: 'Extreme' }]} />
            <Select id="rumour-sort" label="Sort by" value={filters.sort} onChange={(v) => setFilter('sort', v)} options={[{ value: 'latest', label: 'Latest reported' }, { value: 'confidence', label: 'Confidence' }]} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mute" role="status" aria-live="polite">
            <p>
              Showing <strong className="text-paper">{view.rumours.length}</strong> of {rumourData.rumours.length} reported claims and{' '}
              <strong className="text-paper">{view.predictions.length}</strong> of {rumourData.predictions.length} predictions.
              {hiddenCount > 0 && ' Search does not look inside hidden spoiler entries.'}
            </p>
            {active && (
              <button type="button" onClick={() => setFilters((f) => ({ ...DEFAULT_RUMOUR_FILTERS, sort: f.sort }))} className="btn-ghost !py-1 text-xs">
                <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Status key */}
        <ul className="mb-8 flex flex-wrap gap-x-5 gap-y-2" aria-label="Status labels">
          {Object.keys(STATUS).map((k) => (
            <li key={k} className="flex items-center gap-2 text-xs text-mute">
              <StatusBadge status={k} />
            </li>
          ))}
        </ul>

        {/* Reported claims */}
        <section aria-labelledby="rumour-list-title">
          <h3 id="rumour-list-title" className="mb-1 font-display text-2xl text-paper">Reported claims &amp; theories</h3>
          <p className="mb-4 text-sm text-mute">What outlets, insiders and fans are reporting. Dashed purple cards are not confirmed by Marvel. Gold cards are officially confirmed.</p>
          {view.rumours.length ? (
            <ul className="space-y-3">
              {view.rumours.map((e) => (
                <RumourCard key={e.id} entry={e} open={openId === e.id} hidden={hiddenOf(e)} onToggle={toggle} onReveal={reveal} byId={byId} onJump={jump} />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-line bg-navy-2 p-8 text-center text-mute">No reported claims match these filters.</p>
          )}
        </section>

        {/* Predictions */}
        <section aria-labelledby="prediction-list-title" className="mt-16" id="predictions">
          <h3 id="prediction-list-title" className="mb-1 flex items-center gap-2 font-display text-2xl text-paper">
            <Telescope className="h-6 w-6 text-nova" aria-hidden="true" /> Predictions
          </h3>
          <p className="mb-4 max-w-3xl rounded-lg border border-dashed border-nova/50 bg-nova/10 p-3 text-sm text-nova-soft">
            Predictions are analytical forecasts built from public information and earlier MCU developments. They are not leaked information and
            they are not reported rumours.
          </p>
          {view.predictions.length ? (
            <ul className="space-y-3">
              {view.predictions.map((e) => (
                <RumourCard key={e.id} entry={e} open={openId === e.id} hidden={hiddenOf(e)} onToggle={toggle} onReveal={reveal} byId={byId} onJump={jump} />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-line bg-navy-2 p-8 text-center text-mute">No predictions match these filters.</p>
          )}
        </section>

        {/* Officially confirmed */}
        {official.length > 0 && (
          <details className="mt-16 rounded-xl border border-gold/40 bg-navy-2 p-4">
            <summary className="cursor-pointer font-display text-lg text-gold-soft">Officially confirmed so far ({official.length})</summary>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {official.map((o) => (
                <li key={o.id} className="rounded-lg border border-line bg-ink/40 p-3 text-sm">
                  <StatusBadge status="official" />
                  <p className="mt-2 font-medium text-paper">{o.title}</p>
                  <p className="text-xs text-mute">{dateText(o.date)}</p>
                  {o.details && <p className="mt-1 text-mute">{o.details}</p>}
                  {o.url && <ExtLink href={o.url} className="mt-1 text-xs">Official source</ExtLink>}
                </li>
              ))}
            </ul>
          </details>
        )}

        {rumourData.issues.length > 0 && (
          <p className="mt-6 text-xs text-crimson-soft" role="alert">Data warnings: {rumourData.issues.join(' | ')}</p>
        )}
      </div>
    </section>
  )
}
