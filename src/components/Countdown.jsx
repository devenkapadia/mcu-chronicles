import { useEffect, useState } from 'react'

const pad = (n) => String(n).padStart(2, '0')

function remaining(target) {
  const ms = Math.max(0, target - Date.now())
  const s = Math.floor(ms / 1000)
  return { ms, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

/**
 * Countdown to the release date supplied by the JSON (`projects[Avengers: Doomsday].releaseDate`).
 * If the JSON has no ISO date the component renders nothing, so no date is ever invented.
 */
export default function Countdown({ iso, display, title }) {
  const target = iso ? new Date(`${iso}T00:00:00`).getTime() : null
  const [t, setT] = useState(() => (target ? remaining(target) : null))

  useEffect(() => {
    if (!target) return undefined
    setT(remaining(target))
    const id = setInterval(() => setT(remaining(target)), 1000)
    return () => clearInterval(id)
  }, [target])

  if (!target || !t) return null

  if (t.ms === 0) {
    return (
      <p className="font-display text-xl tracking-widest text-gold" role="status">
        {title}: release day has arrived ({display})
      </p>
    )
  }

  const cells = [
    ['Days', t.d],
    ['Hours', t.h],
    ['Minutes', t.m],
    ['Seconds', t.s],
  ]
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="eyebrow !tracking-[0.28em]">Countdown to {title}</p>
      {/* The ticking digits are decorative; the static sentence below carries the information. */}
      <div className="flex gap-2 sm:gap-3" aria-hidden="true">
        {cells.map(([label, value]) => (
          <div
            key={label}
            className="glass flex w-16 flex-col items-center rounded-lg border-gold/25 py-2 shadow-[0_0_30px_-10px_rgb(var(--c-gold)/0.6)] sm:w-20 sm:py-3"
          >
            <span className="font-display text-2xl tabular-nums text-gold-soft sm:text-3xl">{pad(value)}</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-mute">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-mute">
        In theaters {display}. Counting to the start of that day in your local time.
      </p>
    </div>
  )
}
