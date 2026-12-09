import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DataContext } from './context/DataContext'
import { buildIndex } from './utils/timelineHelpers'
import { buildRumourIndex } from './utils/rumourHelpers'
import { DEFAULT_FILTERS, applyFilters, buildSearchIndex } from './utils/searchHelpers'
import Header from './components/Header'
import Hero from './components/Hero'
import Timeline from './components/Timeline'
import CharacterExplorer from './components/CharacterExplorer'
import RumoursSection from './components/RumoursSection'
import DoomsdaySection from './components/DoomsdaySection'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'

const PAGES = ['home', 'timeline', 'characters', 'rumours', 'doomsday']

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function scrollToId(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

function Splash({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-6 text-center" role="status">
      <p className="font-display tracking-[0.3em] text-gold">{children}</p>
    </div>
  )
}

function Archive({ data, rumours, rumourError }) {
  const index = useMemo(() => buildIndex(data), [data])
  // Rumours are validated against the timeline's event ids; they never become timeline events.
  const rumourData = useMemo(() => (rumours ? buildRumourIndex(rumours, index) : null), [rumours, index])
  const searchIndex = useMemo(() => buildSearchIndex(index.events), [index])

  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [expandedId, setExpandedIdState] = useState(null)
  const [flashId, setFlashId] = useState(null)
  const [scrollTarget, setScrollTarget] = useState(null)
  const [selectedCharacter, setSelectedCharacter] = useState(index.characters[0]?.name || '')
  const [page, setPage] = useState('home')
  const expandedRef = useRef(null)

  const filtered = useMemo(() => applyFilters(index.events, filters, searchIndex), [index, filters, searchIndex])

  /* Single place that changes the expanded card AND keeps the URL hash (deep link) in sync. */
  const setExpanded = useCallback((id) => {
    expandedRef.current = id
    setExpandedIdState(id)
    const base = window.location.pathname + window.location.search
    window.history.replaceState(null, '', id ? `${base}#${id}` : `${base}#/timeline`)
  }, [])

  const setFilter = useCallback((key, value) => setFilters((f) => ({ ...f, [key]: value })), [])
  const replaceFilters = useCallback((patch) => setFilters({ ...DEFAULT_FILTERS, ...patch }), [])
  const clearFilters = useCallback(() => setFilters(DEFAULT_FILTERS), [])

  const resetView = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setExpanded(null)
    scrollToId('timeline')
  }, [setExpanded])

  /** Show the timeline page (used by every action that targets an event or a filtered list). */
  const showTimeline = useCallback(() => setPage('timeline'), [])

  /** Expand / collapse one card. While another card above collapses, hold the clicked card still on screen. */
  const toggleEvent = useCallback(
    (id) => {
      if (expandedRef.current === id) {
        setExpanded(null)
        return
      }
      const el = document.getElementById(id)
      const prevEl = expandedRef.current && document.getElementById(expandedRef.current)
      const prevIsAbove = el && prevEl && prevEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
      const top0 = el?.getBoundingClientRect().top
      setExpanded(id)
      if (prevIsAbove) {
        const t0 = performance.now()
        const tick = () => {
          const d = el.getBoundingClientRect().top - top0
          if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' })
          if (performance.now() - t0 < 450) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }
    },
    [setExpanded],
  )

  /** Navigate to any event by id: unhide it if filters exclude it, expand it, scroll to it, flash it. */
  const goToEvent = useCallback(
    (id) => {
      const ev = index.byId.get(id)
      if (!ev) return
      setFilters((f) => (applyFilters([ev], f, searchIndex).length ? f : DEFAULT_FILTERS))
      showTimeline()
      setExpanded(id)
      setFlashId(id)
      setScrollTarget({ id, n: Date.now() })
    },
    [index, searchIndex, setExpanded, showTimeline],
  )

  useEffect(() => {
    if (!scrollTarget) return undefined
    // Scroll once after render and again once the expand animation settled.
    const t1 = setTimeout(() => scrollToId(scrollTarget.id), 40)
    const t2 = setTimeout(() => scrollToId(scrollTarget.id), 420)
    const t3 = setTimeout(() => setFlashId(null), 3200)
    return () => [t1, t2, t3].forEach(clearTimeout)
  }, [scrollTarget])

  // Routing by URL hash: #/timeline, #/characters … select a page; #event-042 deep-links to an event.
  useEffect(() => {
    const route = () => {
      const h = decodeURIComponent(window.location.hash.slice(1))
      if (h.startsWith('/')) {
        const p = h.slice(1)
        setPage(PAGES.includes(p) ? p : 'home')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (h && index.byId.has(h)) {
        if (h !== expandedRef.current) goToEvent(h)
      } else if (!h) {
        setPage('home')
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [index, goToEvent])

  const jumpToList = useCallback(() => {
    showTimeline()
    setTimeout(() => scrollToId('timeline-list'), 60)
  }, [showTimeline])

  const filterByCharacter = useCallback(
    (name) => {
      replaceFilters({ character: name })
      setExpanded(null)
      jumpToList()
    },
    [replaceFilters, setExpanded, jumpToList],
  )
  const filterByProject = useCallback(
    (title) => {
      replaceFilters({ project: title })
      setExpanded(null)
      jumpToList()
    },
    [replaceFilters, setExpanded, jumpToList],
  )
  const openCharacter = useCallback((name) => {
    setSelectedCharacter(name)
    setPage('characters')
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/characters`)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const value = useMemo(
    () => ({
      index, filters, filtered, setFilter, setFilters, clearFilters, resetView,
      expandedId, toggleEvent, goToEvent, flashId, filterByCharacter, filterByProject,
      selectedCharacter, setSelectedCharacter, openCharacter, rumourData, rumourError,
    }),
    [
      index, filters, filtered, setFilter, clearFilters, resetView, expandedId, toggleEvent, goToEvent, flashId,
      filterByCharacter, filterByProject, selectedCharacter, openCharacter, rumourData, rumourError,
    ],
  )

  return (
    <DataContext.Provider value={value}>
      <Header page={page} />
      <main>
        {page === 'home' && <Hero />}
        {page === 'timeline' && <Timeline />}
        {page === 'characters' && <CharacterExplorer />}
        {page === 'rumours' && <RumoursSection />}
        {page === 'doomsday' && <DoomsdaySection />}
      </main>
      <Footer />
      <BackToTop />
    </DataContext.Provider>
  )
}

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [rumours, setRumours] = useState(null)
  const [rumourError, setRumourError] = useState(null)

  // Both databases are loaded locally as their own chunks. The timeline is required; the rumours are optional,
  // so a problem in the rumours file can never take the confirmed timeline down.
  useEffect(() => {
    let live = true
    import('./data/mcu-timeline.json')
      .then((m) => live && setData(m.default))
      .catch((e) => live && setError(e))
    import('./data/doomsday-rumours.json')
      .then((m) => live && setRumours(m.default))
      .catch((e) => live && setRumourError(e))
    return () => {
      live = false
    }
  }, [])

  if (error) return <Splash>The timeline database could not be loaded.</Splash>
  if (!data) return <Splash>OPENING THE ARCHIVE…</Splash>
  return <Archive data={data} rumours={rumours} rumourError={rumourError} />
}
