/**
 * Data helpers. Everything the UI shows about the MCU is derived from
 * `mcu-timeline.json`. The only things defined here are *presentation rules*
 * (how to group / lane / style records that already exist in the JSON).
 */

/* ------------------------------------------------------------------ */
/* Sorting + index                                                     */
/* ------------------------------------------------------------------ */

/** Chronological order: story-time `sortYear`, then the database `sortOrder`. */
export function sortEvents(events) {
  return [...events].sort(
    (a, b) =>
      (a.sortYear ?? Number.MAX_SAFE_INTEGER) - (b.sortYear ?? Number.MAX_SAFE_INTEGER) ||
      (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  )
}

const arr = (v) => (Array.isArray(v) ? v : [])

/** Normalise one event so optional / missing fields never crash the UI. */
function normaliseEvent(e) {
  return {
    ...e,
    subtitle: e.subtitle || '',
    hoverSummary: e.hoverSummary || '',
    description: e.description || '',
    dateDisplay: e.dateDisplay || e.chronologicalDate || 'Date not recorded',
    datePrecision: e.datePrecision || 'unknown',
    era: e.era || 'Unplaced',
    saga: e.saga || '',
    phase: e.phase || '',
    category: e.category || 'Uncategorised',
    continuity: e.continuity || 'Not stated',
    eventType: e.eventType || 'Event',
    importance: e.importance || 'medium',
    canonConfidence: e.canonConfidence || 'uncertain',
    keyCharacters: arr(e.keyCharacters),
    relatedProjects: arr(e.relatedProjects),
    relatedEvents: arr(e.relatedEvents),
    consequences: arr(e.consequences),
    connections: arr(e.connections),
    sourceUrls: arr(e.sourceUrls),
    sourceNotes: arr(e.sourceNotes),
  }
}

export function buildIndex(data) {
  const sagas = arr(data.sagas)
  // Phases of the final saga after its first one (Phase Five / Six). Read from the JSON, not hardcoded.
  const phased = sagas.filter((s) => arr(s.phases).length)
  const laterPhases = phased.length ? arr(phased[phased.length - 1].phases).slice(1) : []
  const events = sortEvents(arr(data.events).map(normaliseEvent)).map((e) => ({ ...e, arc: getArc(e, laterPhases) }))
  const byId = new Map(events.map((e) => [e.id, e]))
  const position = new Map(events.map((e, i) => [e.id, i]))
  const projects = arr(data.projects)
  const projectByTitle = new Map(projects.map((p) => [p.title, p]))
  const sources = arr(data.sources)
  const sourceByUrl = new Map(sources.map((s) => [s.url, s]))

  // Characters --------------------------------------------------------
  const charMap = new Map()
  for (const e of events) {
    for (const name of e.keyCharacters) {
      if (!charMap.has(name)) charMap.set(name, { name, eventIds: [] })
      charMap.get(name).eventIds.push(e.id)
    }
  }
  const characters = [...charMap.values()].sort(
    (a, b) => b.eventIds.length - a.eventIds.length || a.name.localeCompare(b.name),
  )

  // Phase order: as declared by sagas, then anything else in appearance order.
  const phaseOrder = []
  for (const s of sagas) for (const p of arr(s.phases)) if (!phaseOrder.includes(p)) phaseOrder.push(p)
  for (const e of events) if (e.phase && !phaseOrder.includes(e.phase)) phaseOrder.push(e.phase)

  const projectCount = new Set(projects.map((p) => p.title)).size
  const declaredPhases = new Set(sagas.flatMap((s) => arr(s.phases)))
  const stats = {
    events: events.length,
    projects: projectCount,
    characters: characters.length,
    // "Sagas" = entries that declare phases; the pre-saga backstory entry has none.
    sagas: sagas.filter((s) => arr(s.phases).length).length || sagas.length,
    phases: declaredPhases.size,
    sources: sources.length,
  }

  return {
    meta: data.metadata || {},
    categories: arr(data.categories),
    sagas,
    events,
    byId,
    position,
    projects,
    projectByTitle,
    sources,
    sourceByUrl,
    characters,
    charMap,
    phaseOrder,
    stats,
  }
}

/* ------------------------------------------------------------------ */
/* Era groups ("arcs") for the overview + saga navigation               */
/* ------------------------------------------------------------------ */

export const ARCS = [
  { id: 'ancient', name: 'Ancient History' },
  { id: 'pre-avengers', name: 'Pre-Avengers Era' },
  { id: 'infinity', name: 'Infinity Saga' },
  { id: 'blip', name: 'The Blip' },
  { id: 'post-endgame', name: 'Post-Endgame' },
  { id: 'multiverse', name: 'Multiverse Saga' },
  { id: 'doomsday', name: 'Road to Doomsday' },
]

const AVENGERS_ASSEMBLE = 2012 // story year (sortYear) the Avengers first assemble; earlier modern events are "Pre-Avengers"
const BLIP_START = 2018.2 // the Snap (sortYear) …
const BLIP_END = 2023 // … until the Blip is reversed

const MULTIVERSE_CATEGORIES = ['Multiverse', 'Alternate Universes', 'Legacy Universes']
const MAIN_CONTINUITY = /^Earth-616( \(canon status assessed\))?$/

export function isMultiverseEvent(e) {
  return (
    MULTIVERSE_CATEGORIES.includes(e.category) ||
    e.era === 'Multiversal' ||
    e.era === 'Alternate Earth' ||
    e.nonLinear === true ||
    /multiverse/i.test(e.title) ||
    !MAIN_CONTINUITY.test(e.continuity)
  )
}

/**
 * Each event belongs to exactly one arc (first matching rule wins), so the
 * overview counts always add up to the total number of events.
 */
export function getArc(e, laterPhases = []) {
  if (e.saga === 'Pre-Saga Backstory') return 'ancient'
  if (e.sortYear < AVENGERS_ASSEMBLE) return 'pre-avengers'
  if (e.doomsdaySetup) return 'doomsday'
  if (e.saga === 'Infinity Saga') return e.sortYear >= BLIP_START && e.sortYear < BLIP_END ? 'blip' : 'infinity'
  if (isMultiverseEvent(e) || laterPhases.includes(e.phase)) return 'multiverse'
  return 'post-endgame'
}

export const arcName = (id) => ARCS.find((a) => a.id === id)?.name || id

/* ------------------------------------------------------------------ */
/* Visual language: importance, confidence, accents                    */
/* ------------------------------------------------------------------ */

export const IMPORTANCE = {
  critical: { label: 'Critical', level: 4 },
  high: { label: 'High', level: 3 },
  medium: { label: 'Medium', level: 2 },
  low: { label: 'Low', level: 1 },
}
export const importanceMeta = (v) => IMPORTANCE[v] || { label: v || 'Unrated', level: 1 }

export const CONFIDENCE = {
  confirmed: { label: 'Confirmed', short: 'Confirmed', rank: 3, desc: 'Confirmed on screen or in official material.' },
  'strongly-supported': {
    label: 'Strongly supported',
    short: 'Supported',
    rank: 2,
    desc: 'Strongly supported by official material, but not stated outright.',
  },
  uncertain: { label: 'Uncertain', short: 'Uncertain', rank: 1, desc: 'Reported or inferred. Not officially confirmed.' },
}
export const confidenceMeta = (v) =>
  CONFIDENCE[v] || { label: v || 'Unrated', short: v || 'Unrated', rank: 1, desc: 'Confidence not recorded.' }

const CONFLICT_TYPE = /battle|war|conflict|conquest|catastrophe|assassination|fracture|collapse|abduction|death/i

/** Colour is a secondary cue only; shape / icon / label carry the meaning too. */
export function accentFor(e) {
  const high = e.importance === 'critical' || e.importance === 'high'
  if (high && CONFLICT_TYPE.test(e.eventType)) return 'crimson'
  if (isMultiverseEvent(e) && e.category !== 'Wakanda') return 'nova'
  if (high && e.saga === 'Infinity Saga') return 'gold'
  return 'plain'
}

/** `hex` is for SVG / inline-style use (Earth timeline); the Tailwind strings mirror the CSS tokens in index.css. */
export const ACCENT = {
  gold: {
    name: 'Infinity Saga',
    hex: '#D8B56A',
    text: 'text-gold',
    border: 'border-gold/45',
    hover: 'hover:border-gold/80',
    marker: 'bg-gold border-gold-soft shadow-[0_0_14px_2px_rgb(var(--c-gold)/0.5)]',
    chip: 'border-gold/40 bg-gold/10 text-gold-soft',
    glow: 'shadow-[0_0_34px_-6px_rgb(var(--c-gold)/0.55)]',
    hoverGlow: 'hover:shadow-[0_0_34px_-6px_rgb(var(--c-gold)/0.55)]',
  },
  nova: {
    name: 'Multiverse',
    hex: '#9B78E8',
    text: 'text-nova',
    border: 'border-nova/45',
    hover: 'hover:border-nova/80',
    marker: 'bg-nova border-nova-soft shadow-[0_0_14px_2px_rgb(var(--c-violet)/0.5)]',
    chip: 'border-nova/40 bg-nova/10 text-nova-soft',
    glow: 'shadow-[0_0_34px_-6px_rgb(var(--c-violet)/0.6)]',
    hoverGlow: 'hover:shadow-[0_0_34px_-6px_rgb(var(--c-violet)/0.6)]',
  },
  crimson: {
    name: 'Major conflict',
    hex: '#D65A62',
    text: 'text-crimson-soft',
    border: 'border-crimson/55',
    hover: 'hover:border-crimson-soft/80',
    marker: 'bg-crimson border-crimson-soft shadow-[0_0_14px_2px_rgb(var(--c-danger)/0.55)]',
    chip: 'border-crimson/50 bg-crimson/10 text-crimson-soft',
    glow: 'shadow-[0_0_34px_-6px_rgb(var(--c-danger)/0.6)]',
    hoverGlow: 'hover:shadow-[0_0_34px_-6px_rgb(var(--c-danger)/0.6)]',
  },
  plain: {
    name: 'Standard',
    hex: '#A7AFBD',
    text: 'text-mute',
    border: 'border-line',
    hover: 'hover:border-mute/50',
    marker: 'bg-navy-3 border-mute/60',
    chip: 'border-line bg-navy-3/60 text-mute',
    glow: 'shadow-[0_0_28px_-8px_rgb(var(--c-text2)/0.4)]',
    hoverGlow: 'hover:shadow-[0_0_28px_-8px_rgb(var(--c-text2)/0.4)]',
  },
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "2026-12-18" -> "December 18, 2026". Anything else is returned untouched. */
export function formatReleaseDate(value) {
  const m = ISO_DAY.exec(value || '')
  if (!m) return value || ''
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`
}

export const PRECISION_LABEL = {
  exact: null,
  approximate: 'Approximate date',
  unknown: 'Date not established',
}

export const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Connection strings are "Related: <title>". Keep only those that are NOT already shown as related-event links. */
export function extraConnections(event, byId) {
  const linked = new Set(event.relatedEvents.map((id) => byId.get(id)?.title).filter(Boolean))
  return event.connections.filter((c) => !linked.has(c.replace(/^Related:\s*/, '')))
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

const TURNING_POINT_TYPES = new Set([
  'Origin', 'Transformation', 'Identity event', 'Succession', 'Death', 'Presumed death', 'Sacrifice',
  'Resurrection', 'Return', 'Departure', 'Exile', 'Loss', 'Abduction', 'Rescue', 'Detainment', 'Team formation',
])

const baseName = (n) => n.replace(/\s*\(.*\)\s*$/, '').trim()

export function getCharacterProfile(name, index) {
  const entry = index.charMap.get(name)
  if (!entry) return null
  const events = entry.eventIds.map((id) => index.byId.get(id)).filter(Boolean)
  const eventSet = new Set(entry.eventIds)

  const projects = []
  const seen = new Set()
  for (const e of events) {
    for (const t of e.relatedProjects) {
      if (!seen.has(t)) {
        seen.add(t)
        projects.push(index.projectByTitle.get(t) || { title: t })
      }
    }
  }

  const together = new Map()
  for (const e of events) {
    for (const c of e.keyCharacters) if (c !== name) together.set(c, (together.get(c) || 0) + 1)
  }
  const coStars = [...together.entries()]
    .map(([n, count]) => ({ name: n, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  const linkedIds = new Set()
  for (const e of events) for (const r of e.relatedEvents) if (!eventSet.has(r)) linkedIds.add(r)
  const linkedEvents = [...linkedIds]
    .map((id) => index.byId.get(id))
    .filter(Boolean)
    .sort((a, b) => index.position.get(a.id) - index.position.get(b.id))

  const base = baseName(name)
  const variants = index.characters.map((c) => c.name).filter((n) => n !== name && baseName(n) === base)

  return {
    name,
    events,
    projects,
    coStars,
    linkedEvents,
    variants,
    turningPoints: events.filter((e) => TURNING_POINT_TYPES.has(e.eventType)),
    first: events[0],
    last: events[events.length - 1],
  }
}

/* ------------------------------------------------------------------ */
/* Multiverse                                                          */
/* ------------------------------------------------------------------ */

export const LANES = [
  { id: 'main', label: 'Main MCU continuity', note: 'Earth-616 and events that touch it', test: (e) => /^Earth-616/.test(e.continuity) },
  { id: 'sacred', label: 'Sacred Timeline & the TVA', note: 'Timeline managed from outside time', test: (e) => /Sacred Timeline/i.test(e.continuity) },
  { id: 'branch', label: 'Branching timelines', note: 'Realities split from the main flow of time', test: (e) => /branch timeline/i.test(e.continuity) },
  { id: 'alternate', label: 'Alternate universes', note: 'Parallel realities that are not Earth-616', test: (e) => e.category === 'Alternate Universes' || /zombie|alternate realities|separate universes/i.test(e.continuity) },
  { id: 'legacy', label: 'Legacy Marvel universes', note: 'Earlier franchises acknowledged by the MCU', test: (e) => e.category === 'Legacy Universes' || /^Earth-(10005|838)/.test(e.continuity) },
  { id: 'e828', label: 'Earth-828', note: 'Home reality of the Fantastic Four', test: (e) => /^Earth-828/.test(e.continuity) },
]

// Order in which lanes are tested (specific before general).
const LANE_TEST_ORDER = ['sacred', 'branch', 'e828', 'legacy', 'alternate', 'main']

export function laneOf(e) {
  for (const id of LANE_TEST_ORDER) {
    const lane = LANES.find((l) => l.id === id)
    if (lane.test(e)) return id
  }
  return 'alternate'
}

/**
 * Edge strength is bounded by the weaker endpoint's canon confidence:
 * 3 = confirmed, 2 = strongly supported, 1 = uncertain.
 */
export function buildMultiverseGraph(index) {
  const nodes = index.events.filter(isMultiverseEvent).map((e) => ({ event: e, lane: laneOf(e) }))
  const ids = new Set(nodes.map((n) => n.event.id))
  const edgeKeys = new Set()
  const edges = []
  for (const { event } of nodes) {
    for (const rid of event.relatedEvents) {
      if (!ids.has(rid)) continue
      const key = [event.id, rid].sort().join('|')
      if (edgeKeys.has(key)) continue
      edgeKeys.add(key)
      const other = index.byId.get(rid)
      const strength = Math.min(confidenceMeta(event.canonConfidence).rank, confidenceMeta(other.canonConfidence).rank)
      edges.push({ from: event.id, to: rid, strength })
    }
  }
  const lanes = LANES.map((l) => ({ ...l, count: nodes.filter((n) => n.lane === l.id).length })).filter((l) => l.count)
  return { nodes, edges, lanes }
}

/* ------------------------------------------------------------------ */
/* Road to Doomsday                                                    */
/* ------------------------------------------------------------------ */

const hay = (e) => `${e.title} ${e.subtitle} ${e.category} ${e.keyCharacters.join(' ')}`
export const DOOMSDAY_THREADS = [
  { id: 'loki', label: 'Loki, the TVA & the Sacred Timeline', test: (e) => /\bTVA\b|Sacred Timeline|Loki/i.test(hay(e)) || /\bTVA\b/.test(e.description) },
  { id: 'strange', label: 'Doctor Strange, Wanda & the incursions', test: (e) => /Strange|Maximoff|Darkhold|incursion/i.test(hay(e) + e.description) && !/Doom\b/.test(e.title) },
  { id: 'fantastic', label: 'The Fantastic Four & Doctor Doom', test: (e) => /Fantastic Four|Reed Richards|Doom\b|Doctor Doom|Von Doom/i.test(hay(e)) },
  { id: 'wakanda', label: 'Wakanda & Talokan', test: (e) => /Wakanda|Talokan/i.test(`${e.category} ${e.title}`) },
  { id: 'thunderbolts', label: 'Thunderbolts* & the Avengers', test: (e) => /Thunderbolts|Avengers/i.test(`${e.category} ${e.title}`) },
  { id: 'xmen', label: 'The X-Men & legacy universes', test: (e) => /Legacy|X-Men|Xavier|Cyclops|Wolverine/i.test(hay(e)) },
]

/** Group doomsday-setup events into themes. An event can sit in several. Leftovers go to "other". */
export function buildDoomsdayThreads(events) {
  const placed = new Set()
  const threads = DOOMSDAY_THREADS.map((t) => {
    const items = events.filter((e) => t.test(e))
    items.forEach((e) => placed.add(e.id))
    return { ...t, events: items }
  }).filter((t) => t.events.length)
  const rest = events.filter((e) => !placed.has(e.id))
  if (rest.length) threads.push({ id: 'other', label: 'Other confirmed developments', events: rest })
  return threads
}

/** The release record for the film this archive leads into (read from the `projects` array). */
export function getDoomsdayRelease(index) {
  const project = index.projects.find((p) => /Avengers:\s*Doomsday/i.test(p.title))
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(project?.releaseDate || '') ? project.releaseDate : null
  if (!project || !iso) return { title: project?.title || 'Avengers: Doomsday', iso: null, display: '', notes: project?.releaseNotes || '' }
  return { title: project.title, iso, display: formatReleaseDate(iso), notes: project.releaseNotes || '' }
}
