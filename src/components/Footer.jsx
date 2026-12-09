import { useMemo } from 'react'
import { useData } from '../context/DataContext'
import { ExtLink } from './ui'
import { hostOf } from '../utils/timelineHelpers'

export default function Footer() {
  const { index } = useData()
  const { sources } = index

  const grouped = useMemo(
    () => ({
      official: sources.filter((s) => s.type === 'official'),
      secondary: sources.filter((s) => s.type !== 'official'),
    }),
    [sources],
  )

  return (
    <footer className="border-t border-line bg-navy px-5 py-16">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="font-display text-2xl text-gold-soft">About this archive</h2>
        <p className="mx-auto mt-3 max-w-3xl text-mute">
          A chronological history of the Marvel Cinematic Universe in story order, up to the lead-up to Avengers: Doomsday
          (December 18, 2026).
        </p>
        <details className="mt-10 rounded-xl border border-line bg-ink/40 p-4 text-left">
          <summary className="cursor-pointer font-display text-lg text-paper">
            All {sources.length} sources in the database
          </summary>
          {[['Official sources', grouped.official], ['Secondary sources', grouped.secondary]].map(([label, list]) =>
            list.length ? (
              <div key={label} className="mt-5">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                  {label} ({list.length})
                </h3>
                <ul className="grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
                  {list.map((s) => (
                    <li key={s.id} className="min-w-0">
                      <ExtLink href={s.url} className="break-words">
                        {s.publisher}: {s.title}
                      </ExtLink>
                      <span className="block text-xs text-mute">{hostOf(s.url)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </details>

        <div className="mt-12 border-t border-line pt-6 text-xs text-mute">
          <p>An unofficial fan-made reference. Marvel, the Marvel Cinematic Universe and all related names are trademarks of Marvel / Disney. Not affiliated with or endorsed by them.</p>
        </div>
      </div>
    </footer>
  )
}
