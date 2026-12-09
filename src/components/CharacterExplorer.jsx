import { useMemo, useState } from 'react'
import { ArrowRight, Clapperboard, Film, Network, Search, Sparkles, Tv, User } from 'lucide-react'
import { useData } from '../context/DataContext'
import { getCharacterProfile } from '../utils/timelineHelpers'
import { ConfidenceBadge, SectionHeading } from './ui'

const fold = (s) => s.toLowerCase()

function CharacterList() {
  const { index, selectedCharacter, setSelectedCharacter } = useData()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const term = fold(q.trim())
    return index.characters.filter((c) => !term || fold(c.name).includes(term))
  }, [index, q])

  return (
    <div className="glass rounded-xl p-3">
      <label htmlFor="char-search" className="sr-only">
        Find a character
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" aria-hidden="true" />
        <input
          id="char-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Find among ${index.characters.length} characters…`}
          autoComplete="off"
          className="field pl-9"
        />
      </div>
      <p className="mt-2 px-1 text-xs text-mute" role="status" aria-live="polite">
        {list.length} {list.length === 1 ? 'character' : 'characters'}, most-featured first
      </p>
      <ul className="mt-1 max-h-[26rem] space-y-1 overflow-y-auto pr-1" aria-label="Characters">
        {list.map((c) => (
          <li key={c.name}>
            <button
              type="button"
              aria-pressed={c.name === selectedCharacter}
              onClick={() => setSelectedCharacter(c.name)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                c.name === selectedCharacter ? 'bg-gold/15 text-gold-soft' : 'text-paper hover:bg-navy-3'
              }`}
            >
              <span className="truncate">{c.name}</span>
              <span className="shrink-0 text-xs text-mute">
                {c.eventIds.length} {c.eventIds.length === 1 ? 'event' : 'events'}
              </span>
            </button>
          </li>
        ))}
        {!list.length && <li className="px-3 py-4 text-sm text-mute">No character matches “{q}”.</li>}
      </ul>
    </div>
  )
}

function Profile({ profile }) {
  const { index, goToEvent, filterByCharacter, filterByProject, setSelectedCharacter } = useData()
  const { name, events, projects, coStars, linkedEvents, variants, turningPoints, first, last } = profile
  const multi = events.length > 1

  return (
    <div className="space-y-8" aria-live="polite">
      <header className="glass rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-1 flex items-center gap-2">
              <User className="h-3.5 w-3.5" aria-hidden="true" /> Character file
            </p>
            <h3 className="font-display text-3xl text-paper">{name}</h3>
            <p className="mt-2 text-mute">
              {events.length} {events.length === 1 ? 'event' : 'events'} &middot; {projects.length}{' '}
              {projects.length === 1 ? 'project' : 'projects'}
              {multi && (
                <>
                  {' '}&middot; from <span className="text-paper">{first.dateDisplay}</span> to{' '}
                  <span className="text-paper">{last.dateDisplay}</span>
                </>
              )}
            </p>
          </div>
          <button type="button" onClick={() => filterByCharacter(name)} className="btn-ghost">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Show only these events on the main timeline
          </button>
        </div>
        {variants.length > 0 && (
          <p className="mt-4 text-sm text-mute">
            Related entries for the same name:{' '}
            {variants.map((v, i) => (
              <span key={v}>
                {i > 0 && ', '}
                <button type="button" onClick={() => setSelectedCharacter(v)} className="text-gold-soft underline underline-offset-4 hover:text-gold">
                  {v}
                </button>
              </span>
            ))}
          </p>
        )}
      </header>

      <section aria-labelledby="char-transform">
        <h4 id="char-transform" className="mb-3 flex items-center gap-2 font-display text-xl">
          <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" /> Major transformations
        </h4>
        {turningPoints.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {turningPoints.map((e) => (
              <li key={e.id} className="rounded-xl border border-gold/25 bg-gold/[0.04] p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-gold">
                  {e.eventType} &middot; {e.dateDisplay}
                </p>
                <button type="button" onClick={() => goToEvent(e.id)} className="mt-1 text-left font-medium text-paper hover:text-gold-soft">
                  {e.title}
                </button>
                {e.consequences[0] && <p className="mt-2 text-sm text-mute">Result: {e.consequences[0]}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">
            None of this character&apos;s recorded events are classed as an origin, transformation, death, return or
            similar turning point. The full chronology is below.
          </p>
        )}
        <p className="mt-2 text-xs text-mute">
          Selected from this character&apos;s events whose database event type marks a turning point (Origin,
          Transformation, Succession, Death, Return and similar).
        </p>
      </section>

      <section aria-labelledby="char-chrono">
        <h4 id="char-chrono" className="mb-4 font-display text-xl">
          Chronological history
        </h4>
        <ol className="relative ml-2 space-y-4 border-l border-gold/40 pl-6 shadow-[-4px_0_12px_-8px_rgb(var(--c-gold)/0.6)]">
          {events.map((e) => (
            <li key={e.id} className="relative">
              <span aria-hidden="true" className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border border-gold bg-ink" />
              <p className="text-xs uppercase tracking-[0.15em] text-gold">{e.dateDisplay}</p>
              <button type="button" onClick={() => goToEvent(e.id)} className="text-left font-medium text-paper hover:text-gold-soft">
                {e.title}
              </button>
              <p className="mt-1 text-sm text-mute">{e.hoverSummary}</p>
              {e.canonConfidence !== 'confirmed' && (
                <div className="mt-1">
                  <ConfidenceBadge value={e.canonConfidence} long />
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="char-projects">
          <h4 id="char-projects" className="mb-3 flex items-center gap-2 font-display text-xl">
            <Clapperboard className="h-4 w-4 text-gold" aria-hidden="true" /> Appears in
          </h4>
          <ul className="flex flex-wrap gap-2">
            {projects.map((p) => (
              <li key={p.title}>
                <button
                  type="button"
                  onClick={() => filterByProject(p.title)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-navy-3/60 px-3 py-1.5 text-sm hover:border-gold/60 hover:text-gold-soft"
                >
                  {p.type === 'film' ? <Film className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> : <Tv className="h-3.5 w-3.5 text-gold" aria-hidden="true" />}
                  {p.title}
                  {p.releaseYear && <span className="text-xs text-mute">{p.releaseYear}</span>}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mute">
            Projects listed on this character&apos;s events. Select one to see all its events on the timeline.
          </p>
        </section>

        <section aria-labelledby="char-rel">
          <h4 id="char-rel" className="mb-3 flex items-center gap-2 font-display text-xl">
            <Network className="h-4 w-4 text-gold" aria-hidden="true" /> Relationships &amp; connections
          </h4>
          {coStars.length ? (
            <ul className="flex flex-wrap gap-2">
              {coStars.slice(0, 14).map((c) => (
                <li key={c.name}>
                  <button
                    type="button"
                    onClick={() => setSelectedCharacter(c.name)}
                    className="rounded-full border border-line bg-navy-3/60 px-3 py-1 text-sm hover:border-gold/60 hover:text-gold-soft"
                    title={`${c.count} shared ${c.count === 1 ? 'event' : 'events'}`}
                  >
                    {c.name} <span className="text-xs text-mute">&times;{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mute">No other characters share this character&apos;s recorded events.</p>
          )}
          <p className="mt-2 text-xs text-mute">Characters who appear alongside {name} in the same events; &times; is the number of shared events.</p>
          {linkedEvents.length > 0 && (
            <>
              <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Linked events</p>
              <ul className="space-y-1.5 text-sm">
                {linkedEvents.slice(0, 8).map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => goToEvent(e.id)} className="text-left text-mute hover:text-gold-soft">
                      <span className="text-paper">{e.title}</span> &middot; {e.dateDisplay}
                    </button>
                  </li>
                ))}
              </ul>
              {linkedEvents.length > 8 && <p className="mt-1 text-xs text-mute">+{linkedEvents.length - 8} more linked events</p>}
              <p className="mt-2 text-xs text-mute">Events connected to this character&apos;s events through the database&apos;s related-event links.</p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export default function CharacterExplorer() {
  const { index, selectedCharacter } = useData()
  const profile = useMemo(() => getCharacterProfile(selectedCharacter, index), [selectedCharacter, index])

  return (
    <section id="characters" className="relative mx-auto max-w-6xl px-5 py-24">
      <SectionHeading eyebrow="Character connections" title="Follow a hero through time">
        <p>
          Pick any of the {index.stats.characters} characters named in the database to read their chronology, the projects
          they appear in, their turning points and who they share events with.
        </p>
      </SectionHeading>
      <div className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <CharacterList />
        </div>
        {profile ? <Profile profile={profile} /> : <p className="text-mute">Select a character to begin.</p>}
      </div>
    </section>
  )
}
