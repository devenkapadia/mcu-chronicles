// Robustness check: events with almost every optional field removed must not crash any data helper.
import { readFileSync } from 'node:fs'
import { buildIndex, buildMultiverseGraph, buildDoomsdayThreads, getCharacterProfile, getDoomsdayRelease, extraConnections } from '../src/utils/timelineHelpers.js'
import { buildSearchIndex, applyFilters, DEFAULT_FILTERS, FACETS, facetOptions } from '../src/utils/searchHelpers.js'

const data = JSON.parse(readFileSync(new URL('../src/data/mcu-timeline.json', import.meta.url)))
const broken = structuredClone(data)
broken.events.push({ id: 'event-bare', title: 'Bare event with no optional fields' })
broken.events.push({ id: 'event-partial', title: 'Partial', sortYear: 2020, relatedEvents: ['event-does-not-exist'], keyCharacters: ['Nobody'] })
delete broken.projects
delete broken.sources
delete broken.sagas
delete broken.metadata
delete broken.categories

const idx = buildIndex(broken)
const si = buildSearchIndex(idx.events)
const out = applyFilters(idx.events, { ...DEFAULT_FILTERS, query: 'bare' }, si)
FACETS.forEach((f) => facetOptions(f, idx.events, idx))
idx.events.forEach((e) => extraConnections(e, idx.byId))
buildMultiverseGraph(idx)
buildDoomsdayThreads(idx.events.filter((e) => e.doomsdaySetup))
getCharacterProfile('Nobody', idx)
const rel = getDoomsdayRelease(idx)
console.log('events', idx.events.length, '| bare found by search:', out.length, '| bare sorted last:', idx.events.at(-1).id, '| release without projects:', JSON.stringify(rel))
console.log('OK: no exceptions with missing events fields, projects, sources, sagas and metadata')
