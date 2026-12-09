import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'

const LINKS = [
  ['home', 'Home'],
  ['timeline', 'Timeline'],
  ['characters', 'Characters'],
  ['rumours', 'Rumours & Theories'],
  ['doomsday', 'Road to Doomsday'],
]

export default function Header({ page }) {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const active = page

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid || open ? 'border-b border-line bg-ink/90 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <a
        href="#/timeline"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to the timeline
      </a>
      <nav aria-label="Primary" className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <a href="#/home" className="font-display text-sm font-semibold tracking-[0.2em] text-gold-soft">
          MCU CHRONICLES
        </a>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#/${id}`}
                aria-current={active === id ? 'true' : undefined}
                className={`rounded-lg px-2.5 py-1.5 text-sm transition ${
                  active === id ? 'bg-gold/15 text-gold-soft shadow-[inset_0_-2px_0_rgb(var(--c-gold))]' : 'text-mute hover:bg-navy-3 hover:text-paper'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="rounded-md p-2 text-paper lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <ul id="mobile-nav" className="mx-auto max-w-6xl space-y-1 px-5 pb-4 lg:hidden">
          {LINKS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#/${id}`}
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-3 py-2.5 ${active === id ? 'bg-gold/15 text-gold-soft' : 'text-paper'}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
