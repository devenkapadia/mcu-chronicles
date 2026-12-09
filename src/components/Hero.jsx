import { useEffect, useRef } from 'react'
import { ArrowDown, Route } from 'lucide-react'
import { useData } from '../context/DataContext'
import { getDoomsdayRelease } from '../utils/timelineHelpers'
import Countdown from './Countdown'

/** Lightweight canvas starfield: drifting, twinkling particles. Pauses off-screen; static if reduced motion. */
function Starfield() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let stars = []
    let raf = 0
    let visible = true

    const resize = () => {
      const r = canvas.parentElement.getBoundingClientRect()
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.min(160, Math.round((w * h) / 9000))
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.2 + 0.25,
        p: Math.random() * Math.PI * 2,
        v: Math.random() * 0.12 + 0.02,
        gold: Math.random() < 0.2,
      }))
    }

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)
      for (const s of stars) {
        if (!reduce) {
          s.y -= s.v
          if (s.y < -2) {
            s.y = h + 2
            s.x = Math.random() * w
          }
        }
        const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.0006 + s.p))
        ctx.beginPath()
        ctx.fillStyle = s.gold ? `rgba(216,181,106,${a})` : `rgba(243,241,236,${a * 0.8})`
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const loop = (t) => {
      if (visible) draw(t)
      raf = requestAnimationFrame(loop)
    }

    resize()
    draw(0)
    if (!reduce) raf = requestAnimationFrame(loop)

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}

const STONES = ['#9B78E8', '#4f86da', '#D65A62', '#d98c3c', '#4fa477', '#D8B56A']

/** Decorative Infinity-inspired emblem: a glowing lemniscate inside two slow-rotating rings with six stones. */
function InfinityEmblem() {
  return (
    <div className="relative mx-auto aspect-square w-40 animate-floaty sm:w-56" aria-hidden="true">
      <div className="absolute inset-0 animate-spin-slow">
        <svg viewBox="0 0 400 400" className="h-full w-full">
          <circle cx="200" cy="200" r="186" fill="none" stroke="rgba(216,181,106,0.28)" strokeWidth="1" />
          {STONES.map((c, i) => {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2
            const x = 200 + 186 * Math.cos(a)
            const y = 200 + 186 * Math.sin(a)
            return (
              <g key={c}>
                <circle cx={x} cy={y} r="13" fill={c} opacity="0.22" />
                <circle cx={x} cy={y} r="6.5" fill={c} />
                <circle cx={x - 1.8} cy={y - 2} r="1.8" fill="#fff" opacity="0.75" />
              </g>
            )
          })}
        </svg>
      </div>
      <div className="absolute inset-0 animate-spin-slower">
        <svg viewBox="0 0 400 400" className="h-full w-full">
          <circle cx="200" cy="200" r="158" fill="none" stroke="rgba(155,120,232,0.35)" strokeWidth="1" strokeDasharray="2 9" />
        </svg>
      </div>
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="infGold" x1="0" x2="1">
            <stop offset="0" stopColor="#9C8248" />
            <stop offset="0.5" stopColor="#EBD6A4" />
            <stop offset="1" stopColor="#D8B56A" />
          </linearGradient>
          <filter id="infGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <radialGradient id="infCore" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="rgba(216,181,106,0.35)" />
            <stop offset="1" stopColor="rgba(216,181,106,0)" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="120" fill="url(#infCore)" />
        <path
          id="infPath"
          d="M200 200C250 126 336 126 336 200C336 274 250 274 200 200C150 126 64 126 64 200C64 274 150 274 200 200Z"
          fill="none"
          stroke="url(#infGold)"
          strokeWidth="9"
          strokeLinecap="round"
          filter="url(#infGlow)"
          opacity="0.75"
        />
        <path
          d="M200 200C250 126 336 126 336 200C336 274 250 274 200 200C150 126 64 126 64 200C64 274 150 274 200 200Z"
          fill="none"
          stroke="url(#infGold)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M200 200C250 126 336 126 336 200C336 274 250 274 200 200C150 126 64 126 64 200C64 274 150 274 200 200Z"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="6 94"
          className="inf-flow"
        />
      </svg>
    </div>
  )
}

export default function Hero() {
  const { index } = useData()
  const release = getDoomsdayRelease(index)

  return (
    <section id="top" className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden px-5 pb-12 pt-20">
      {/* Nebulae */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-10 h-[34rem] w-[34rem] rounded-full bg-nova/20 blur-[120px]" />
        <div className="absolute -right-32 top-1/3 h-[30rem] w-[30rem] rounded-full bg-crimson/20 blur-[120px]" />
        <div className="absolute bottom-[-12rem] left-1/3 h-[26rem] w-[40rem] rounded-full bg-gold/10 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#080B14_85%)]" />
      </div>
      <Starfield />

      <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
        <InfinityEmblem />
        <h1 className="mt-6 animate-fade-up font-display text-4xl font-bold leading-tight tracking-[0.06em] sm:text-5xl md:text-6xl">
          <span className="text-gold-gradient">THE MARVEL CINEMATIC UNIVERSE</span>
        </h1>
        <p className="mt-5 animate-fade-up text-sm font-semibold uppercase tracking-[0.4em] text-paper [animation-delay:200ms] sm:text-base">
          Every Event. Every Hero. Every Timeline.
        </p>
        <p className="mt-5 max-w-2xl animate-fade-up text-base text-mute [animation-delay:350ms] sm:text-lg">
          Explore the complete history of the Marvel Cinematic Universe, from the beginning of time to the events leading
          into Avengers: Doomsday.
        </p>

        <div className="mt-7 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:500ms]">
          <a href="#/timeline" className="btn-gold">
            Explore the Timeline
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href="#/doomsday" className="btn-ghost">
            <Route className="h-4 w-4" aria-hidden="true" />
            The Road to Doomsday
          </a>
        </div>

        <div className="mt-9 animate-fade-up [animation-delay:650ms]">
          <Countdown iso={release.iso} display={release.display} title={release.title} />
        </div>
      </div>
    </section>
  )
}
