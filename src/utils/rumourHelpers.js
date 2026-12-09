/**
 * Data layer for the "Rumours & Theories" section. Everything shown there is derived from
 * `doomsday-rumours.json`. Historical events are NEVER copied from it: links to the confirmed
 * timeline are event IDs from `mcu-timeline.json`, validated at load time.
 */

const arr = (v) => (Array.isArray(v) ? v : [])
const str = (v) => (typeof v === 'string' ? v : '')

/* ------------------------------------------------------------------ */
/* Links to the confirmed timeline                                     */
/* ------------------------------------------------------------------ */

/**
 * The rumours file describes related MCU events in prose ("The Time Heist"). This table resolves each
 * phrase to event IDs in `mcu-timeline.json`. Every ID is validated against the timeline at load time; a
 * phrase that is not listed stays visible as plain, unlinked text. Nothing here is a new event record.
 */
export const RUMOUR_EVENT_LINKS = {
  "Fantastic Four: First Steps introduces the MCU's Fantastic Four.": ['event-094', 'event-095'],
  "The Avengers' time-heist in Avengers: Endgame": ['event-053', 'event-054'],
  'The Time Heist': ['event-053', 'event-054'],
  'Steve Rogers returning the Infinity Stones': ['event-058'],
  'Steve remaining in the past with Peggy': ['event-058'],
  "Steve Rogers' ending in Avengers: Endgame": ['event-058'],
  'Loki season 2 finale': ['event-062'],
  'Doctor Strange in the Multiverse of Madness': ['event-073', 'event-074', 'event-075'],
  "Wanda's apparent fate at the end of Doctor Strange in the Multiverse of Madness": ['event-074'],
  "Wanda's apparent fate in Doctor Strange in the Multiverse of Madness": ['event-074'],
  'The incursion explanation in Multiverse of Madness': ['event-075'],
  'The multiverse storyline across the MCU': ['event-061', 'event-070'],
  'The multiverse storyline': ['event-061', 'event-070'],
  'The multiverse and incursions': ['event-070', 'event-075'],
  'The MCU multiverse saga': ['event-061', 'event-070', 'event-073'],
  "Marvel Studios' integration of legacy Marvel film continuities": ['event-089', 'event-107'],
  "Deadpool & Wolverine's multiverse storyline": ['event-089'],
  'The TVA and branching timelines': ['event-059', 'event-060'],
  "Marvel's shift away from the planned Kang-led Avengers film": ['event-085'],
}

/** Predictions in the `predictions` array carry no event references, so each is tied to the confirmed events its reasoning rests on. */
export const PREDICTION_EVENT_LINKS = {
  'prediction-001': ['event-061', 'event-075'],
  'prediction-002': ['event-094', 'event-095', 'event-096'],
  'prediction-003': ['event-061', 'event-075'],
  'prediction-004': ['event-089', 'event-107'],
}

/* ------------------------------------------------------------------ */
/* Visual language                                                      */
/* ------------------------------------------------------------------ */

export const STATUS = {
  official: { label: 'OFFICIAL', desc: 'Stated or confirmed by Marvel Studios / Disney.' },
  reported: { label: 'REPORTED', desc: 'Reported by a named outlet. Not confirmed by Marvel.' },
  unverified: { label: 'UNVERIFIED', desc: 'Not confirmed by Marvel and not independently verified.' },
  'alleged-leak': { label: 'ALLEGED LEAK', desc: 'Claimed to come from inside the production. Not authenticated.' },
  'fan-theory': { label: 'FAN THEORY', desc: 'Speculation by fans or commentators. No inside information.' },
  prediction: { label: 'PREDICTION', desc: 'An analytical forecast from public information. Not leaked.' },
  debunked: { label: 'DEBUNKED', desc: 'Investigated and found to be false or misattributed.' },
}

const TYPE_LABEL = {
  'officially-confirmed': 'Officially confirmed',
  'reported-rumour': 'Reported rumour',
  'alleged-leak': 'Alleged leak',
  'fan-theory': 'Fan theory',
  prediction: 'Prediction',
  debunked: 'Debunked claim',
}
const humanise = (s) => str(s).replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase())
export const typeLabel = (t) => TYPE_LABEL[t] || humanise(t) || 'Unclassified'

export const CONFIDENCE = {
  high: { label: 'High', rank: 4 },
  medium: { label: 'Medium', rank: 3 },
  low: { label: 'Low', rank: 2 },
  'very-low': { label: 'Very low', rank: 1 },
}
export const confidenceOf = (v) => CONFIDENCE[v] || { label: humanise(v) || 'Not rated', rank: 0 }

export const SPOILER = {
  low: { label: 'Low', rank: 1 },
  medium: { label: 'Medium', rank: 2 },
  high: { label: 'High', rank: 3 },
  extreme: { label: 'Extreme', rank: 4 },
}
export const spoilerOf = (v) => SPOILER[v] || SPOILER.medium

/** Spoiler modes: 'hide' (default) hides High + Extreme, 'high' reveals High only, 'all' reveals everything. */
export function isSpoilerHidden(entry, mode, revealed) {
  if (entry.spoilerRank < 3) return false
  if (revealed?.has(entry.id)) return false
  if (mode === 'all') return false
  if (mode === 'high') return entry.spoilerRank >= 4
  return true
}

/* ------------------------------------------------------------------ */
/* Normalisation                                                        */
/* ------------------------------------------------------------------ */

const HTTP = /^https?:\/\//i

function statusKeyOf(raw, kind) {
  if (kind === 'debunked') return 'debunked'
  const t = raw.type
  const s = raw.status
  if (t === 'alleged-leak') return 'alleged-leak'
  if (t === 'fan-theory') return 'fan-theory'
  if (t === 'prediction') return 'prediction'
  if (t === 'officially-confirmed') return 'official'
  if (t === 'reported-rumour') return s === 'reported' ? 'reported' : 'unverified'
  return 'unverified' // unknown / missing: never overstate
}

function normaliseSources(list, ownerId, issues) {
  return arr(list).map((s) => {
    const url = str(s?.url)
    const valid = HTTP.test(url)
    if (!valid) issues.push(`${ownerId}: source "${s?.publisher || '?'}" has no valid http(s) URL`)
    return {
      publisher: str(s?.publisher) || 'Unknown publisher',
      author: str(s?.author),
      publishedDate: str(s?.publishedDate),
      url: valid ? url : '',
      sourceType: str(s?.sourceType),
      isOriginalSource: s?.isOriginalSource === true,
    }
  })
}

export function buildRumourIndex(data, timeline) {
  const issues = []
  const unlinked = []
  const categoriesRaw = arr(data.categories)
  const catName = new Map(categoriesRaw.map((c) => [c.id, c.name]))
  const titleToId = new Map(timeline.events.map((e) => [e.title, e.id]))

  const resolveRefs = (refs, ownerId, table) => {
    const ids = []
    const text = []
    for (const ref of arr(refs)) {
      let found = null
      if (timeline.byId.has(ref)) found = [ref]
      else if (titleToId.has(ref)) found = [titleToId.get(ref)]
      else if (table[ref]) found = table[ref]
      if (!found) {
        text.push(ref)
        unlinked.push(`${ownerId}: "${ref}"`)
        continue
      }
      for (const id of found) {
        if (!timeline.byId.has(id)) issues.push(`${ownerId}: related event ${id} does not exist in the timeline`)
        else if (!ids.includes(id)) ids.push(id)
      }
    }
    return { ids, text }
  }

  const base = (raw, kind) => {
    const category = str(raw.category)
    const confidence = str(raw.confidence)
    return {
      id: str(raw.id),
      kind,
      title: str(raw.title) || 'Untitled entry',
      shortTitle: str(raw.shortTitle),
      category,
      categoryName: catName.get(category) || humanise(category) || 'Uncategorised',
      spoilerLevel: str(raw.spoilerLevel) || 'medium',
      spoilerRank: spoilerOf(raw.spoilerLevel).rank,
      firstReportedDate: str(raw.firstReportedDate),
      lastUpdatedDate: str(raw.lastUpdatedDate),
      claim: str(raw.claim),
      evidence: arr(raw.evidence),
      counterEvidence: arr(raw.counterEvidence),
      characters: arr(raw.relatedCharacters),
      projects: arr(raw.relatedProjects),
      credibility: Number.isFinite(raw.sourceCredibility) ? raw.sourceCredibility : null,
      confidence,
      confidenceRank: confidenceOf(confidence).rank,
      confidenceExplanation: str(raw.confidenceExplanation),
      editorialNotes: str(raw.editorialNotes),
      sources: normaliseSources(raw.sources, str(raw.id), issues),
      connectedRaw: [...arr(raw.connectedRumours), ...arr(raw.relatedRumours)],
    }
  }

  const entries = []

  for (const raw of arr(data.rumours)) {
    const isPrediction = raw.type === 'prediction'
    const e = base(raw, isPrediction ? 'prediction' : 'rumour')
    const links = resolveRefs(raw.relatedMcuEvents, e.id, RUMOUR_EVENT_LINKS)
    entries.push({
      ...e,
      type: str(raw.type),
      typeLabel: typeLabel(raw.type),
      statusKey: statusKeyOf(raw, e.kind),
      statusNote: raw.status === 'confirmed-as-of-interview' ? 'Confirmed as of the cited interview; may change.' : '',
      explanation: str(raw.detailedExplanation),
      explanationLabel: 'Detailed explanation',
      reasoning: [],
      eventIds: links.ids,
      unlinkedRefs: links.text,
    })
  }

  for (const raw of arr(data.predictions)) {
    const e = base(raw, 'prediction')
    const links = resolveRefs(PREDICTION_EVENT_LINKS[e.id] || [], e.id, {})
    entries.push({
      ...e,
      type: 'prediction',
      typeLabel: typeLabel('prediction'),
      statusKey: 'prediction',
      statusNote: '',
      explanation: '',
      explanationLabel: 'Reasoning',
      reasoning: arr(raw.reasoning),
      counterEvidence: arr(raw.counterArguments),
      eventIds: links.ids,
      unlinkedRefs: [],
    })
  }

  const byId = new Map(entries.map((e) => [e.id, e]))
  for (const raw of arr(data.debunkedClaims)) {
    const e = base(raw, 'debunked')
    // A debunked claim has no category or spoiler level of its own: it inherits both from the rumour it concerns.
    const parents = e.connectedRaw.map((id) => byId.get(id)).filter(Boolean)
    const parent = parents[0]
    entries.push({
      ...e,
      category: e.category || parent?.category || '',
      categoryName: parent ? parent.categoryName : e.categoryName,
      spoilerLevel: raw.spoilerLevel ? e.spoilerLevel : parent?.spoilerLevel || 'medium',
      spoilerRank: raw.spoilerLevel ? e.spoilerRank : parent?.spoilerRank || 2,
      characters: e.characters.length ? e.characters : parent?.characters || [],
      type: 'debunked',
      typeLabel: typeLabel('debunked'),
      statusKey: 'debunked',
      statusNote: '',
      explanation: str(raw.whyDebunked),
      explanationLabel: 'Why this was debunked',
      reasoning: [],
      eventIds: [],
      unlinkedRefs: [],
    })
  }

  // Connected entries: validate both directions and make links symmetric.
  const all = new Map(entries.map((e) => [e.id, e]))
  const connected = new Map(entries.map((e) => [e.id, new Set()]))
  for (const e of entries) {
    for (const id of e.connectedRaw) {
      if (!all.has(id)) {
        issues.push(`${e.id}: connected entry ${id} does not exist`)
        continue
      }
      connected.get(e.id).add(id)
      connected.get(id).add(e.id)
    }
  }
  for (const e of entries) {
    e.connected = [...connected.get(e.id)]
    delete e.connectedRaw
    e.searchText = [e.title, e.shortTitle, e.claim, ...e.characters, ...e.projects].join(' ').toLowerCase()
  }

  // Dynamic categories: JSON order first, then any category an entry uses that the JSON did not declare.
  const catIds = [...categoriesRaw.map((c) => c.id), ...entries.map((e) => e.category)].filter(Boolean)
  const categories = [...new Set(catIds)]
    .map((id) => ({
      id,
      name: catName.get(id) || humanise(id),
      description: categoriesRaw.find((c) => c.id === id)?.description || '',
      count: entries.filter((e) => e.category === id).length,
    }))
    .filter((c) => c.count > 0)

  const official = arr(data.officiallyConfirmedInformation).map((o) => ({
    id: str(o.id),
    title: str(o.title),
    date: str(o.date),
    details: str(o.details),
    url: HTTP.test(str(o.source)) ? o.source : '',
  }))

  const rumours = entries.filter((e) => e.kind !== 'prediction')
  const predictions = entries.filter((e) => e.kind === 'prediction')
  const types = [...new Set(entries.map((e) => e.type).filter(Boolean))].map((t) => ({
    value: t,
    label: typeLabel(t),
    count: entries.filter((e) => e.type === t).length,
  }))

  return {
    meta: data.metadata || {},
    categories,
    entries,
    rumours,
    predictions,
    byId: all,
    official,
    types,
    issues,
    unlinked,
    counts: {
      rumours: rumours.filter((e) => e.kind === 'rumour').length,
      predictions: predictions.length,
      debunked: rumours.filter((e) => e.kind === 'debunked').length,
      official: official.length,
      sources: new Set(entries.flatMap((e) => e.sources.map((s) => s.url)).filter(Boolean)).size,
    },
  }
}

/* ------------------------------------------------------------------ */
/* Filtering + sorting                                                  */
/* ------------------------------------------------------------------ */

export const DEFAULT_RUMOUR_FILTERS = { query: '', category: '', type: '', confidence: '', spoiler: '', sort: 'latest' }

export function filterEntries(list, f) {
  const tokens = f.query.toLowerCase().split(/\s+/).filter(Boolean)
  return list.filter(
    (e) =>
      (!f.category || e.category === f.category) &&
      (!f.type || e.type === f.type) &&
      (!f.confidence || e.confidence === f.confidence) &&
      (!f.spoiler || e.spoilerLevel === f.spoiler) &&
      tokens.every((t) => e.searchText.includes(t)),
  )
}

export function sortEntries(list, sort) {
  const date = (e) => e.firstReportedDate || ''
  const byDate = (a, b) => date(b).localeCompare(date(a))
  return [...list].sort(
    sort === 'confidence' ? (a, b) => b.confidenceRank - a.confidenceRank || byDate(a, b) : (a, b) => byDate(a, b) || b.confidenceRank - a.confidenceRank,
  )
}
