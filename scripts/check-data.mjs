import { readFileSync } from 'node:fs'
import { buildIndex, ARCS, buildDoomsdayThreads, getDoomsdayRelease, buildMultiverseGraph } from '../src/utils/timelineHelpers.js'
import { buildSearchIndex, applyFilters, DEFAULT_FILTERS } from '../src/utils/searchHelpers.js'

const data = JSON.parse(readFileSync(new URL('../src/data/mcu-timeline.json', import.meta.url)))
const idx = buildIndex(data)
console.log('stats', idx.stats)
for (const a of ARCS) {
  const ev = idx.events.filter((e) => e.arc === a.id)
  console.log(a.name.padEnd(18), ev.length, ev.length ? `${ev[0].id}..${ev[ev.length - 1].id}` : '')
}
console.log('arc total', idx.events.length)
console.log('release', getDoomsdayRelease(idx))
const dd = idx.events.filter((e) => e.doomsdaySetup)
const th = buildDoomsdayThreads(dd)
th.forEach((t) => console.log('thread', t.label, t.events.map((e) => e.id.slice(6)).join(',')))
const g = buildMultiverseGraph(idx)
console.log('mv nodes', g.nodes.length, 'edges', g.edges.length, g.lanes.map((l) => `${l.id}:${l.count}`).join(' '))
const si = buildSearchIndex(idx.events)
const q = (s) => applyFilters(idx.events, { ...DEFAULT_FILTERS, query: s }, si).length
console.log('search', { loki: q('loki'), 2018: q('2018'), 'wakanda forever': q('wakanda forever'), 'post-blip': q('post-blip'), none: q('zzzz') })
