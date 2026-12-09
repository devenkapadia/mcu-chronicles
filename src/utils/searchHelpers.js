import { arcName, confidenceMeta, importanceMeta } from './timelineHelpers.js'

/* ------------------------------------------------------------------ */
/* Filter model                                                        */
/* ------------------------------------------------------------------ */

export const DEFAULT_FILTERS = {
  query: '',
  saga: '',
  phase: '',
  era: '',
  category: '',
  continuity: '',
  importance: '',
  eventType: '',
  canonConfidence: '',
  character: '',
  project: '',
  arc: '',
}

/** Single-value facets generated from the data. */
export const FACETS = [
  { key: 'saga', label: 'Saga', get: (e) => e.saga },
  { key: 'phase', label: 'Phase', get: (e) => e.phase },
  { key: 'era', label: 'Timeline era', get: (e) => e.era },
  { key: 'category', label: 'Category', get: (e) => e.category },
  { key: 'continuity', label: 'Continuity', get: (e) => e.continuity },
  { key: 'importance', label: 'Importance', get: (e) => e.importance },
  { key: 'eventType', label: 'Event type', get: (e) => e.eventType },
  { key: 'canonConfidence', label: 'Canon confidence', get: (e) => e.canonConfidence },
]

const IMPORTANCE_ORDER = ['critical', 'high', 'medium', 'low']
const CONFIDENCE_ORDER = ['confirmed', 'strongly-supported', 'uncertain']

export function facetOptions(facet, events, index) {
  const counts = new Map()
  for (const e of events) {
    const v = facet.get(e)
    if (v) counts.set(v, (counts.get(v) || 0) + 1)
  }
  let values = [...counts.keys()]
  if (facet.key === 'importance') values.sort((a, b) => IMPORTANCE_ORDER.indexOf(a) - IMPORTANCE_ORDER.indexOf(b))
  else if (facet.key === 'canonConfidence') values.sort((a, b) => CONFIDENCE_ORDER.indexOf(a) - CONFIDENCE_ORDER.indexOf(b))
  else if (facet.key === 'phase') values.sort((a, b) => index.phaseOrder.indexOf(a) - index.phaseOrder.indexOf(b))
  else if (facet.key === 'era') {
    // Eras are listed in the order they first appear on the timeline.
    const first = new Map()
    index.events.forEach((e, i) => first.has(e.era) || first.set(e.era, i))
    values.sort((a, b) => first.get(a) - first.get(b))
  }
  else if (facet.key === 'saga') {
    const order = index.sagas.map((s) => s.name)
    values.sort((a, b) => order.indexOf(a) - order.indexOf(b))
  } else values.sort((a, b) => a.localeCompare(b))
  return values.map((value) => ({
    value,
    count: counts.get(value),
    label:
      facet.key === 'importance'
        ? importanceMeta(value).label
        : facet.key === 'canonConfidence'
          ? confidenceMeta(value).label
          : value,
  }))
}

export const FILTER_LABELS = {
  ...Object.fromEntries(FACETS.map((f) => [f.key, f.label])),
  character: 'Character',
  project: 'Project',
  arc: 'Era group',
  query: 'Search',
}

export function displayFilterValue(key, value) {
  if (key === 'arc') return arcName(value)
  if (key === 'importance') return importanceMeta(value).label
  if (key === 'canonConfidence') return confidenceMeta(value).label
  return value
}

export const activeFilterKeys = (filters) => Object.keys(DEFAULT_FILTERS).filter((k) => filters[k] !== DEFAULT_FILTERS[k])

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

const fold = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Every year an event covers, read from its displayed/chronological date text ("2018–2023" => 2018…2023). */
function yearsIn(text) {
  const years = new Set()
  const t = String(text || '')
  for (const m of t.matchAll(/(\d{3,4})\s*[–—-]\s*(\d{4})/g)) {
    const a = Number(m[1])
    const b = Number(m[2])
    if (b >= a && b - a < 400) for (let y = a; y <= b; y++) years.add(y)
  }
  for (const m of t.matchAll(/\b\d{3,4}\b/g)) years.add(Number(m[0]))
  return [...years]
}

/** One lowercase haystack per event, built once. Keyed by event id. */
export function buildSearchIndex(events) {
  const map = new Map()
  for (const e of events) {
    const years = yearsIn(`${e.dateDisplay} ${e.chronologicalDate}`)
    map.set(
      e.id,
      fold(
        [
          e.title, e.subtitle, e.dateDisplay, e.chronologicalDate, years.join(' '), e.era, e.saga, e.phase,
          e.category, e.continuity, e.eventType, e.hoverSummary, e.description, e.keyCharacters.join(' '),
          e.relatedProjects.join(' '), e.consequences.join(' '), e.timelineNotes || '', arcName(e.arc),
        ].join(' | '),
      ),
    )
  }
  return map
}

/** `"exact phrase"` and bare words; every term must match (AND). */
export function parseQuery(query) {
  const terms = []
  for (const m of fold(query).matchAll(/"([^"]+)"|(\S+)/g)) terms.push((m[1] || m[2]).trim())
  return terms.filter(Boolean)
}

export function matchesQuery(haystack, terms) {
  return terms.every((t) => haystack.includes(t))
}

export function applyFilters(events, filters, searchIndex) {
  const terms = parseQuery(filters.query)
  return events.filter((e) => {
    for (const f of FACETS) if (filters[f.key] && f.get(e) !== filters[f.key]) return false
    if (filters.character && !e.keyCharacters.includes(filters.character)) return false
    if (filters.project && !e.relatedProjects.includes(filters.project)) return false
    if (filters.arc && e.arc !== filters.arc) return false
    if (terms.length && !matchesQuery(searchIndex.get(e.id) || '', terms)) return false
    return true
  })
}
