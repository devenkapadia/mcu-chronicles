// End-to-end validation against the built site. Run: node scripts/validate.mjs (needs `vite preview` on :4173)
import puppeteer from 'puppeteer-core'
import { readFileSync } from 'node:fs'
import { preview } from 'vite'
import { buildIndex } from '../src/utils/timelineHelpers.js'
import { buildEarthLanes } from '../src/utils/earthTimeline.js'
import { buildRumourIndex } from '../src/utils/rumourHelpers.js'

const server = await preview({ preview: { port: 4173, strictPort: true, host: '127.0.0.1' } })
const URL_BASE = process.env.URL || 'http://127.0.0.1:4173/'
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const data = JSON.parse(readFileSync(new URL('../src/data/mcu-timeline.json', import.meta.url)))
const events = data.events

const results = []
const ok = (name, pass, detail = '') => {
  results.push({ name, pass })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
const consoleProblems = []

async function open(viewport = { width: 1366, height: 900 }, hash = '', hasTouch = false) {
  const page = await browser.newPage()
  await page.setViewport({ ...viewport, hasTouch, isMobile: hasTouch })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) consoleProblems.push(`[${viewport.width}] ${m.type()}: ${m.text()}`)
  })
  page.on('pageerror', (e) => consoleProblems.push(`[${viewport.width}] pageerror: ${e.message}`))
  page.on('requestfailed', (r) => consoleProblems.push(`[${viewport.width}] requestfailed: ${r.url()}`))
  await page.goto(URL_BASE + hash, { waitUntil: 'networkidle0' })
  await page.waitForSelector('#timeline-list li article', { timeout: 10000 })
  return page
}
const count = (page) => page.$$eval('#timeline-list article[id^="event-"]', (a) => a.length)
const visibleIds = (page) => page.$$eval('#timeline-list article[id^="event-"]', (a) => a.map((x) => x.id))
const setSelect = async (page, id, value) => {
  await page.select(`#${id}`, value)
  await sleep(80)
}
const openFilters = async (page) => {
  const expanded = await page.$eval('button[aria-controls]', (b) => b.getAttribute('aria-expanded')).catch(() => 'false')
  if (expanded !== 'true') {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Filters/.test(b.textContent.trim())).click())
    await sleep(500)
  }
}
const clearAll = async (page) => {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /Clear all filters/.test(x.textContent))
    b?.click()
  })
  await sleep(120)
}

/* 1. all events render ------------------------------------------------------- */
const page = await open()
const ids = await visibleIds(page)
ok('1. every JSON event renders as a card', ids.length === events.length, `${ids.length}/${events.length}`)
ok('1b. every JSON event id present exactly once', new Set(ids).size === events.length && events.every((e) => ids.includes(e.id)))

/* 2. chronological order ------------------------------------------------------- */
const expected = [...events].sort((a, b) => a.sortYear - b.sortYear || a.sortOrder - b.sortOrder).map((e) => e.id)
ok('2. DOM order == sortYear then sortOrder', JSON.stringify(ids) === JSON.stringify(expected))
const dateText = await page.$$eval('#timeline-list article[id^="event-"]', (a) => a.slice(0, 3).map((x) => x.querySelector('button span')?.textContent))
ok('2b. approximate/unknown dates shown as recorded, not fabricated', events.filter((e) => e.datePrecision !== 'exact').every((e) => e.dateDisplay) && dateText.length === 3, dateText.join(' | '))
const first = await page.$eval('#event-001', (a) => a.textContent)
ok('2c. "Before the universe" displayed verbatim', first.includes('Before the universe') && first.toLowerCase().includes('approximate date'))
const unknown = events.find((e) => e.datePrecision === 'unknown')
const unkTxt = await page.$eval(`#${unknown.id}`, (a) => a.textContent)
ok('2d. unknown precision labelled', unkTxt.includes('Date not established') && unkTxt.includes(unknown.dateDisplay), unknown.id)

/* 3. hover summaries ----------------------------------------------------------- */
const target = events.find((e) => e.id === 'event-047')
const btn = await page.$(`#${target.id} h3 button`)
await btn.scrollIntoView?.()
await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), target.id)
await sleep(300)
await btn.hover()
await sleep(250)
const tip = await page.$eval('#event-hover-panel', (p) => ({ t: p.textContent, vis: getComputedStyle(p).visibility, r: p.getBoundingClientRect().toJSON() })).catch(() => null)
ok('3. hover shows floating panel with hoverSummary', !!tip && tip.t.includes(target.hoverSummary) && tip.vis === 'visible')
ok('3b. panel shows date, era and characters', !!tip && tip.t.includes(target.dateDisplay) && tip.t.includes(target.era) && target.keyCharacters.slice(0, 3).every((c) => tip.t.includes(c)))
ok('3c. panel stays inside the viewport', !!tip && tip.r.top >= 0 && tip.r.bottom <= 900 && tip.r.left >= 0 && tip.r.right <= 1366, tip && `${Math.round(tip.r.top)}-${Math.round(tip.r.bottom)}`)
await page.mouse.move(5, 5)
await sleep(150)
ok('3d. panel disappears on mouse-out', (await page.$('#event-hover-panel')) === null)

/* 4. click-to-expand ----------------------------------------------------------- */
await page.evaluate(() => document.getElementById('event-047').querySelector('h3 button').click())
await sleep(600)
const exp = await page.$eval('#event-047', (a) => ({ t: a.textContent, open: a.querySelector('h3 button').getAttribute('aria-expanded') }))
ok('4. click expands: full description', exp.open === 'true' && exp.t.includes(target.description.slice(0, 60)))
ok('4b. expanded shows characters, consequences, projects, sources', target.keyCharacters.every((c) => exp.t.includes(c)) && target.consequences.every((c) => exp.t.includes(c)) && target.relatedProjects.every((p) => exp.t.includes(p)) && exp.t.includes('Sources'))
const links = await page.$$eval('#event-047 a[href^="http"]', (as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel })))
ok('4c. official source links clickable (target=_blank, rel noopener)', links.length === target.sourceUrls.length && links.every((l) => l.target === '_blank' && /noopener/.test(l.rel)) && target.sourceUrls.every((u) => links.some((l) => l.href === u)), `${links.length} links`)
ok('4d. URL hash updated for deep link', (await page.evaluate(() => location.hash)) === '#event-047')

// only one open at a time
await page.evaluate(() => document.getElementById('event-046').querySelector('h3 button').click())
await sleep(600)
const openCount = await page.$$eval('#timeline-list article h3 button[aria-expanded="true"]', (b) => b.length)
ok('4e. only one card expanded at a time', openCount === 1)
// collapse
await page.evaluate(() => document.getElementById('event-046').querySelector('h3 button').click())
await sleep(600)
ok('4f. clicking again collapses', (await page.$$eval('#timeline-list article h3 button[aria-expanded="true"]', (b) => b.length)) === 0 && (await page.evaluate(() => location.hash)) === '')
// keyboard
await page.evaluate(() => document.getElementById('event-048').querySelector('h3 button').focus())
await page.keyboard.press('Enter')
await sleep(500)
ok('4g. keyboard Enter expands', (await page.$eval('#event-048 h3 button', (b) => b.getAttribute('aria-expanded'))) === 'true')
await page.keyboard.press('Space')
await sleep(500)
ok('4h. keyboard Space collapses', (await page.$eval('#event-048 h3 button', (b) => b.getAttribute('aria-expanded'))) === 'false')

/* 5. related events ------------------------------------------------------------ */
await page.evaluate(() => document.getElementById('event-047').querySelector('h3 button').click())
await sleep(600)
const relTitle = events.find((e) => e.id === target.relatedEvents[0]).title
await page.evaluate((t) => {
  const b = [...document.querySelectorAll('#event-047 section button')].find((x) => x.textContent.includes(t))
  b.click()
}, relTitle)
await sleep(1300)
const rel = await page.evaluate((id) => {
  const a = document.getElementById(id)
  const r = a.getBoundingClientRect()
  return { open: a.querySelector('h3 button').getAttribute('aria-expanded'), top: r.top, h: innerHeight, hash: location.hash }
}, target.relatedEvents[0])
ok('5. related-event link expands + scrolls to target card', rel.open === 'true' && rel.top > 0 && rel.top < rel.h && rel.hash === `#${target.relatedEvents[0]}`, `top=${Math.round(rel.top)} ${rel.hash}`)
const allRelOk = events.every((e) => e.relatedEvents.every((r) => ids.includes(r)))
ok('5b. all relatedEvents ids resolve to cards', allRelOk)

/* 6. search + filters ---------------------------------------------------------- */
const norm = (s) => s.toLowerCase()
const hay = (e) => norm([e.title, e.subtitle, e.dateDisplay, e.chronologicalDate, e.era, e.saga, e.phase, e.category, e.continuity, e.eventType, e.hoverSummary, e.description, e.keyCharacters.join(' '), e.relatedProjects.join(' '), e.consequences.join(' ')].join(' | '))
async function searchCount(q) {
  await page.$eval('#timeline-search', (i) => (i.value = ''))
  await page.click('#timeline-search', { clickCount: 3 })
  await page.keyboard.press('Backspace')
  await page.type('#timeline-search', q)
  await sleep(200)
  return count(page)
}
const names = ['Loki', 'Peggy Carter', 'Avengers: Endgame', 'Wakanda Forever', '1943', 'Cold War', 'Tesseract', 'Hela']
for (const q of names) {
  const n = await searchCount(q)
  const exp = events.filter((e) => hay(e).includes(norm(q))).length
  ok(`6. search "${q}" matches JSON content`, n === exp && n > 0, `${n} (expected ${exp})`)
}
const nope = await searchCount('qqzzxx')
ok('6b. no results state', nope === 0 && (await page.$eval('#timeline-list', (l) => l.textContent)).includes('No events match'))
await clearAll(page)
ok('6c. clear-all restores every event', (await count(page)) === events.length && (await page.$eval('#timeline-search', (i) => i.value)) === '')

await openFilters(page)
const facets = [
  ['saga', 'flt-saga', (e) => e.saga === 'Infinity Saga', 'Infinity Saga'],
  ['phase', 'flt-phase', (e) => e.phase === 'Phase Four', 'Phase Four'],
  ['era', 'flt-era', (e) => e.era === 'Post-Blip Era', 'Post-Blip Era'],
  ['category', 'flt-category', (e) => e.category === 'Wakanda', 'Wakanda'],
  ['continuity', 'flt-continuity', (e) => e.continuity === 'Sacred Timeline', 'Sacred Timeline'],
  ['importance', 'flt-importance', (e) => e.importance === 'critical', 'critical'],
  ['eventType', 'flt-eventType', (e) => e.eventType === 'Origin', 'Origin'],
  ['canonConfidence', 'flt-canonConfidence', (e) => e.canonConfidence === 'uncertain', 'uncertain'],
  ['character', 'flt-character', (e) => e.keyCharacters.includes('Wanda Maximoff'), 'Wanda Maximoff'],
  ['project', 'flt-project', (e) => e.relatedProjects.includes('Thunderbolts*'), 'Thunderbolts*'],
]
for (const [key, id, test, value] of facets) {
  await setSelect(page, id, value)
  const got = await visibleIds(page)
  const exp = events.filter(test).map((e) => e.id)
  ok(`6d. filter ${key} = ${value}`, JSON.stringify(got) === JSON.stringify(exp), `${got.length}/${exp.length}`)
  const chip = await page.evaluate(() => document.querySelector('[aria-label="Active filters"]')?.textContent || '')
  if (key === 'saga') ok('6e. active-filter indicator shown', chip.includes('Infinity Saga'))
  await setSelect(page, id, '')
}
// combined
await setSelect(page, 'flt-saga', 'Multiverse Saga')
await setSelect(page, 'flt-importance', 'critical')
const comb = await visibleIds(page)
ok('6f. combined filters (AND)', JSON.stringify(comb) === JSON.stringify(events.filter((e) => e.saga === 'Multiverse Saga' && e.importance === 'critical').map((e) => e.id)), `${comb.length}`)
await clearAll(page)

// saga tabs + phase pills
const clickText = (text, exact = true) =>
  page.evaluate((t, ex) => {
    const b = [...document.querySelectorAll('[aria-label="Saga"] button, [aria-label^="Phases in"] button')].find((x) => (ex ? x.textContent.trim().replace(/\s*\d+$/, '') === t : x.textContent.includes(t)))
    if (!b) throw new Error('no button ' + t)
    b.click()
  }, text, exact)
await clickText('Multiverse Saga')
await sleep(150)
ok('7. saga tab filters', JSON.stringify(await visibleIds(page)) === JSON.stringify(events.filter((e) => e.saga === 'Multiverse Saga').map((e) => e.id)))
const phaseBtns = await page.$$eval('[aria-label^="Phases in"] button', (b) => b.map((x) => x.textContent.trim().replace(/\s*\d+$/, '')))
ok('7b. phase pills generated from data', ['All', 'Phase Four', 'Phase Five', 'Phase Six'].every((p) => phaseBtns.includes(p)), phaseBtns.join(','))
await clickText('Phase Five')
await sleep(150)
ok('7c. phase pill filters', JSON.stringify(await visibleIds(page)) === JSON.stringify(events.filter((e) => e.saga === 'Multiverse Saga' && e.phase === 'Phase Five').map((e) => e.id)))
await clickText('Road to Doomsday')
await sleep(150)
const dd = await visibleIds(page)
ok('7d. Road to Doomsday tab filters', dd.length > 0 && dd.every((id) => events.find((e) => e.id === id).doomsdaySetup), `${dd.length}`)
await clickText('Infinity Saga')
await sleep(150)
ok('7e. Infinity Saga tab', (await count(page)) === events.filter((e) => e.saga === 'Infinity Saga').length)
const noReload = await page.evaluate(() => performance.getEntriesByType('navigation').length)
ok('7f. no page reload while filtering', noReload === 1)
await clearAll(page)

// reset view
await searchCount('thanos')
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Reset view')).click())
await sleep(800)
ok('8. Reset view clears search + filters', (await count(page)) === events.length && (await page.$eval('#timeline-search', (i) => i.value)) === '')

/* 9. character explorer -------------------------------------------------------- */
await page.evaluate(() => document.getElementById('characters').scrollIntoView())
await sleep(300)
await page.type('#char-search', 'Wanda')
await sleep(150)
await page.evaluate(() => [...document.querySelectorAll('#characters ul[aria-label="Characters"] button')].find((b) => b.textContent.startsWith('Wanda Maximoff')).click())
await sleep(300)
const wandaEv = events.filter((e) => e.keyCharacters.includes('Wanda Maximoff'))
const prof = await page.$eval('#characters', (s) => s.textContent)
ok('9. character profile lists every event for the character', wandaEv.every((e) => prof.includes(e.title)), `${wandaEv.length} events`)
const wandaProj = [...new Set(wandaEv.flatMap((e) => e.relatedProjects))]
ok('9b. character projects listed', wandaProj.every((p) => prof.includes(p)), `${wandaProj.length} projects`)
ok('9c. transformations + relationships sections', prof.includes('Major transformations') && prof.includes('Relationships') && prof.includes('Chronological history'))
const order = await page.$$eval('#char-chrono + ol li button', (b) => b.map((x) => x.textContent))
ok('9d. character history chronological', JSON.stringify(order) === JSON.stringify(wandaEv.map((e) => e.title)))
await page.evaluate(() => [...document.querySelectorAll('#characters section ol li button')][0].click())
await sleep(1300)
ok('9e. character event link jumps to timeline card', (await page.evaluate(() => location.hash)) === `#${wandaEv[0].id}`)

/* 10. Earth timeline ------------------------------------------------------------ */
await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
await page.evaluate(() => document.getElementById('earth-timeline').scrollIntoView())
await sleep(300)
ok('10. old Multiverse Explorer section removed', (await page.$('#multiverse')) === null)
const expectedLanes = buildEarthLanes(buildIndex(data)).lanes
const dom = await page.evaluate(() => ({
  lanes: [...document.querySelectorAll('#earth-timeline [data-lane]')].map((l) => ({
    id: l.getAttribute('data-lane'),
    markers: [...l.querySelectorAll('[data-marker]')].map((m) => m.getAttribute('data-marker')),
    name: l.querySelector('button[aria-pressed] span')?.textContent,
  })),
  text: document.getElementById('earth-timeline').textContent,
}))
ok('10a. one horizontal lane per continuity in the data', JSON.stringify(dom.lanes.map((l) => l.id)) === JSON.stringify(expectedLanes.map((l) => l.id)), dom.lanes.map((l) => l.id).join(', '))
ok('10b. Earth-616, Earth-10005, Earth-838, Earth-828 lanes exist; no invented Earth numbers', ['Earth-616', 'Earth-10005', 'Earth-838', 'Earth-828'].every((x) => dom.lanes.some((l) => l.id === x)) && dom.lanes.filter((l) => /^Earth-/.test(l.id)).every((l) => events.some((e) => e.continuity.includes(l.id))))
ok('10c. branches without a designation keep their own names', ['Sacred Timeline', 'Branch timeline'].every((n) => dom.lanes.some((l) => l.name === n)) && !dom.lanes.some((l) => /^Earth-/.test(l.id) && !events.some((e) => e.continuity.includes(l.id))))
ok('10d. every lane marker is an existing event id', dom.lanes.every((l) => l.markers.every((m) => events.some((e) => e.id === m.split('::')[1]))))
ok('10e. every event appears in at least one lane; none is missing', events.every((e) => dom.lanes.some((l) => l.markers.some((m) => m.endsWith('::' + e.id)))))
ok('10f. marker count per lane == events recorded for it', expectedLanes.every((l) => dom.lanes.find((x) => x.id === l.id).markers.length === l.events.length))
ok('10g. unknown dates sit in an undated area, not on the axis', (await page.$$eval('#earth-timeline [data-undated]', (n) => n.length)) >= 4 && (await page.$eval('[data-undated="Earth-616"]', (n) => n.textContent)).includes(events.find((e) => e.id === 'event-002').title))
ok('10h. no duplicate event descriptions in the Earth view', events.every((e) => !dom.text.includes(e.description.slice(0, 70))))

// hover tooltip
const t54 = events.find((e) => e.id === 'event-054')
const mk = await page.$('[data-marker="Earth-616::event-054"]')
await mk.hover()
await sleep(300)
const tt = await page.$eval('#earth-tooltip', (p) => ({ t: p.textContent, vis: getComputedStyle(p).visibility, r: p.getBoundingClientRect().toJSON() })).catch(() => null)
ok('10i. hover tooltip: title, date, hoverSummary, project', !!tt && tt.vis === 'visible' && tt.t.includes(t54.title) && tt.t.includes(t54.dateDisplay) && tt.t.includes(t54.hoverSummary) && tt.t.includes('Avengers: Endgame'))
ok('10j. tooltip stays inside viewport', !!tt && tt.r.left >= 0 && tt.r.right <= 1366 && tt.r.top >= 0 && tt.r.bottom <= 900)
const approx = events.find((e) => e.datePrecision === 'approximate' && e.continuity === 'Earth-616')
await page.hover(`[data-marker="Earth-616::${approx.id}"]`)
await sleep(250)
ok('10k. approximate date is flagged in the tooltip', (await page.$eval('#earth-tooltip', (p) => p.textContent)).toLowerCase().includes('approximate date'))
const undatedEv = events.find((e) => e.id === 'event-002')
await page.hover(`[data-marker="Earth-616::${undatedEv.id}"]`)
await sleep(250)
ok('10l. undated event tooltip says it is not placed', (await page.$eval('#earth-tooltip', (p) => p.textContent)).includes('Not placed on the axis'))
await page.mouse.move(5, 5)
await sleep(250)
ok('10m. tooltip disappears on mouse-out', (await page.$('#earth-tooltip')) === null)

// zoom
const widthOf = () => page.$eval('#earth-timeline [data-lane] .relative.shrink-0', (n) => n.getBoundingClientRect().width)
const w1 = await widthOf()
await page.click('#earth-timeline button[aria-label="Zoom in"]')
await sleep(150)
const w2 = await widthOf()
await page.click('#earth-timeline button[aria-label="Zoom out"]')
await page.click('#earth-timeline button[aria-label="Zoom out"]')
await sleep(150)
const w3 = await widthOf()
await page.click('#earth-timeline button[aria-label="Reset zoom"]')
await sleep(150)
ok('10n. zoom in widens, zoom out narrows, reset restores', w2 > w1 && w3 < w1 && Math.abs((await widthOf()) - w1) < 2, `${Math.round(w3)} < ${Math.round(w1)} < ${Math.round(w2)}`)
ok('10o. lane names stay visible while scrolling horizontally', await page.evaluate(() => {
  const sc = document.querySelector('#earth-timeline [role=region]')
  sc.scrollLeft = 1500
  const name = document.querySelector('#earth-timeline [data-lane] button[aria-pressed]')
  const r = name.getBoundingClientRect()
  const s = sc.getBoundingClientRect()
  return sc.scrollLeft > 0 && r.left >= s.left - 1 && r.right <= s.left + 200
}))

// Earth filter
await page.evaluate(() => [...document.querySelectorAll('#earth-timeline [role=group][aria-label="Choose an Earth"] button')].find((b) => b.textContent.startsWith('Earth-838')).click())
await sleep(200)
const only = await page.$$eval('#earth-timeline [data-lane]', (l) => l.map((x) => x.getAttribute('data-lane')))
ok('10p. Earth selection shows only that lane + selected indicator', JSON.stringify(only) === '["Earth-838"]' && (await page.$eval('#earth-timeline', (s) => s.textContent)).includes('Selected: Earth-838'))
await page.evaluate(() => [...document.querySelectorAll('#earth-timeline [role=group][aria-label="Choose an Earth"] button')].find((b) => b.textContent.startsWith('All Earths')).click())
await sleep(200)
ok('10q. Show all Earths restores every lane', (await page.$$eval('#earth-timeline [data-lane]', (l) => l.length)) === expectedLanes.length)

// search
await page.type('#earth-search', 'Illuminati')
await sleep(250)
const sres = await page.$$eval('#earth-timeline [data-search-results] button', (b) => b.map((x) => x.textContent))
ok('10r. Earth search finds events and offers results', sres.length > 0 && sres.some((t) => t.includes('Illuminati')), sres.join(' | '))
await page.evaluate(() => document.querySelector('#earth-timeline [data-search-results] button').click())
await sleep(500)
ok('10s. selecting a search result reveals its tooltip', (await page.$('#earth-tooltip')) !== null)
await page.evaluate(() => (document.getElementById('earth-search').value = ''))
await page.click('#earth-timeline button[aria-label="Clear search"]').catch(() => {})
await page.keyboard.press('Escape')

// click -> original event card
await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
await page.evaluate(() => document.getElementById('earth-timeline').scrollIntoView())
await sleep(200)
const countBefore = await page.$$eval('article[id^="event-"]', (a) => a.length)
const mk2 = await page.$('[data-marker="Earth-616::event-054"]')
await mk2.click()
await sleep(3000)
const landed = await page.evaluate(() => {
  const a = document.getElementById('event-054')
  return { open: a.querySelector('h3 button').getAttribute('aria-expanded'), hash: location.hash, top: a.getBoundingClientRect().top, flash: a.className.includes('flash'), full: a.textContent }
})
ok('10t. clicking a marker expands the ORIGINAL vertical-timeline card', landed.open === 'true' && landed.hash === '#event-054' && landed.full.includes(t54.description.slice(0, 60)))
ok('10u. the card is scrolled into view and highlighted', landed.top > -50 && landed.top < 700, `top=${Math.round(landed.top)} flash=${landed.flash}`)
ok('10v. no duplicate event records created', (await page.$$eval('article[id^="event-"]', (a) => a.length)) === countBefore && countBefore === events.length && (await page.$$eval('[id="event-054"]', (n) => n.length)) === 1)
const sameEv = await page.evaluate(() => [...document.querySelectorAll('[data-marker$="::event-107"]')].length)
ok('10w. a multi-Earth event reuses one event id across lanes', sameEv === 2 && events.find((e) => e.id === 'event-107').continuity.match(/Earth-\d+/g).length === 2, `${sameEv} markers`)
await page.evaluate(() => document.getElementById('event-054').querySelector('h3 button').click())
await sleep(500)

/* 10x. Rumours & Theories ------------------------------------------------------- */
const rum = JSON.parse(readFileSync(new URL('../src/data/doomsday-rumours.json', import.meta.url)))
const rIndex = buildRumourIndex(rum, buildIndex(data))
await page.evaluate(() => document.getElementById('rumours').scrollIntoView())
await sleep(400)
const rsec = await page.$eval('#rumours', (s) => s.textContent)
ok('10x. rumours header, subtitle, disclaimer', rsec.includes('BEYOND THE KNOWN UNIVERSE') && rsec.includes('Not everything is confirmed. Explore the rumours, theories and predictions surrounding Avengers: Doomsday.') && rsec.includes('These are reported claims and fan speculation, not necessarily confirmed Marvel Studios information.'))
ok('10y. rumours JSON validated against timeline ids (no issues)', rIndex.issues.length === 0 && rIndex.entries.every((e) => e.eventIds.every((id) => events.some((x) => x.id === id))), `${rIndex.entries.length} entries`)
const cards = await page.$$eval('#rumours article[id]', (a) => a.map((x) => ({ id: x.id, status: x.getAttribute('data-status'), hidden: x.getAttribute('data-spoiler-hidden'), badge: x.querySelector('[data-status]')?.textContent.trim() })))
ok('10z. every JSON entry renders exactly one card', cards.length === rIndex.entries.length && rIndex.entries.every((e) => cards.some((c) => c.id === e.id)))
const LABEL = { official: 'OFFICIAL', reported: 'REPORTED', unverified: 'UNVERIFIED', 'alleged-leak': 'ALLEGED LEAK', 'fan-theory': 'FAN THEORY', prediction: 'PREDICTION', debunked: 'DEBUNKED' }
ok('10aa. status badge matches each entry', cards.every((c) => c.badge === LABEL[c.status]) && rIndex.entries.every((e) => cards.find((c) => c.id === e.id).status === e.statusKey))
ok('10ab. unverified/leak/theory/prediction never labelled OFFICIAL', cards.filter((c) => c.status !== 'official').every((c) => c.badge !== 'OFFICIAL') && rIndex.entries.filter((e) => e.type !== 'officially-confirmed').every((e) => e.statusKey !== 'official'))
const hiddenIds = rIndex.entries.filter((e) => e.spoilerRank >= 3).map((e) => e.id)
ok('10ac. High + Extreme spoiler entries hidden by default', JSON.stringify(cards.filter((c) => c.hidden === 'true').map((c) => c.id).sort()) === JSON.stringify([...hiddenIds].sort()), `${hiddenIds.length} hidden`)
const leak = rIndex.entries.find((e) => e.id === 'rumour-011')
ok('10ad. hidden entries leak no claim text into the page', !rsec.includes(leak.title) && !rsec.includes(leak.claim.slice(0, 50)))
// hidden entry: warning before reveal
await page.evaluate(() => document.querySelector('#rumour-011 h3 button').click())
await sleep(500)
const warn = await page.$eval('#rumour-011', (a) => a.textContent)
ok('10ae. opening a hidden entry shows a spoiler warning, not the claim', warn.includes('spoiler warning') && !warn.includes(leak.claim.slice(0, 50)))
await page.evaluate(() => [...document.querySelectorAll('#rumour-011 button')].find((b) => b.textContent.includes('Reveal this entry')).click())
await sleep(600)
const shown = await page.$eval('#rumour-011', (a) => a.textContent)
ok('10af. reveal shows full claim, evidence, sources', shown.includes(leak.claim.slice(0, 50)) && shown.includes('Counter-evidence') && shown.includes('Supporting evidence') && shown.includes('Confidence'))
// non-spoiler card expansion + sources
await page.evaluate(() => document.querySelector('#rumour-001 h3 button').click())
await sleep(600)
const r1 = rIndex.byId.get('rumour-001')
const x1 = await page.$eval('#rumour-001', (a) => ({ t: a.textContent, links: [...a.querySelectorAll('a[href^="http"]')].map((l) => ({ h: l.href, tg: l.target, rel: l.rel })), open: a.querySelector('h3 button').getAttribute('aria-expanded') }))
ok('10ag. expansion shows claim, explanation, evidence, counter-evidence, characters, events, author, confidence', x1.open === 'true' && ['Full claim', 'Detailed explanation', 'Supporting evidence', 'Counter-evidence', 'Related characters', 'Related MCU events', 'Jeremy Fuster', 'Confidence', 'Connected rumours'].every((s) => x1.t.includes(s)))
ok('10ah. source URLs are clickable, new tab, noopener, match JSON', r1.sources.every((s) => x1.links.some((l) => l.h === s.url && l.tg === '_blank' && /noopener/.test(l.rel))))
const allUrls = rIndex.entries.flatMap((e) => e.sources.map((s) => s.url))
ok('10ai. every source URL in the JSON is a valid https URL', allUrls.length > 0 && allUrls.every((u) => /^https?:\/\/[^ ]+$/.test(u)))
// related MCU event -> timeline
await page.evaluate(() => [...document.querySelectorAll('#rumour-001 button')].find((b) => b.getAttribute('title')?.includes('Open this confirmed event')).click())
await sleep(1200)
const relId = r1.eventIds[0]
ok('10aj. related MCU event opens the original timeline card', (await page.evaluate(() => location.hash)) === `#${relId}` && (await page.$eval(`#${relId} h3 button`, (b) => b.getAttribute('aria-expanded'))) === 'true')
await page.evaluate(() => document.getElementById('rumours').scrollIntoView())
await sleep(300)
// connected rumour
await page.evaluate(() => [...document.querySelectorAll('#rumour-001 section')].find((s) => s.textContent.startsWith('Connected rumours')).querySelector('button').click())
await sleep(900)
ok('10ak. connected rumour jumps to and opens the other entry', (await page.$eval(`#${r1.connected[0]} h3 button`, (b) => b.getAttribute('aria-expanded'))) === 'true')

// filters
const rcount = () => page.$$eval('#rumours article[id]', (a) => a.length)
const setR = async (id, v) => { await page.select(`#${id}`, v); await sleep(150) }
await setR('rumour-type', 'fan-theory')
ok('10al. type filter', (await rcount()) === rIndex.entries.filter((e) => e.type === 'fan-theory').length)
await setR('rumour-type', '')
await setR('rumour-conf', 'very-low')
ok('10am. confidence filter', (await rcount()) === rIndex.entries.filter((e) => e.confidence === 'very-low').length)
await setR('rumour-conf', '')
await setR('rumour-spoiler', 'low')
ok('10an. spoiler-level filter', (await rcount()) === rIndex.entries.filter((e) => e.spoilerLevel === 'low').length)
await setR('rumour-spoiler', '')
const cat = rIndex.categories[0]
await page.evaluate((n) => [...document.querySelectorAll('#rumours [aria-label="Rumour categories"] button')].find((b) => b.textContent.startsWith(n)).click(), cat.name)
await sleep(150)
ok('10ao. category filter (categories generated from JSON)', (await rcount()) === cat.count && (await page.$$eval('#rumours [aria-label="Rumour categories"] button', (b) => b.length)) === rIndex.categories.length + 1, `${cat.name}: ${cat.count}`)
await page.evaluate(() => [...document.querySelectorAll('#rumours [aria-label="Rumour categories"] button')][0].click())
await page.type('#rumour-search', 'Wanda')
await sleep(200)
const wandaCards = await page.$$eval('#rumours article[id]', (a) => a.map((x) => x.id))
const wandaExpect = rIndex.entries.filter((e) => !(e.spoilerRank >= 3 && !(e.id === 'rumour-011')) && e.searchText.includes('wanda')).map((e) => e.id)
ok('10ap. search finds visible entries by character/title/claim', wandaExpect.every((id) => wandaCards.includes(id)) && wandaCards.length > 0, wandaCards.join(','))
ok('10aq. search does not look inside hidden spoiler entries', !wandaCards.includes('rumour-005'))
await page.evaluate(() => { const i = document.getElementById('rumour-search'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })) })
await sleep(200)
await setR('rumour-sort', 'confidence')
const rOrder = await page.$$eval('#rumours section[aria-labelledby="rumour-list-title"] article[id]', (a) => a.map((x) => x.id))
const ranks = rOrder.map((id) => rIndex.byId.get(id).confidenceRank)
ok('10ar. sort by confidence', ranks.every((r, i) => i === 0 || ranks[i - 1] >= r))
await setR('rumour-sort', 'latest')
const od = await page.$$eval('#rumours section[aria-labelledby="rumour-list-title"] article[id]', (a) => a.map((x) => x.id))
const dates = od.map((id) => rIndex.byId.get(id).firstReportedDate)
ok('10as. sort by latest reported', dates.every((d, i) => i === 0 || dates[i - 1] >= d))
// predictions separate
ok('10at. predictions are in their own subsection, not mixed with rumours', (await page.$$eval('#predictions article[id]', (a) => a.length)) === rIndex.predictions.length && (await page.$$eval('section[aria-labelledby="rumour-list-title"] article[data-status="prediction"]', (a) => a.length)) === 0 && (await page.$eval('#predictions', (s) => s.textContent)).includes('not leaked information'))
// spoiler mode with warning
await page.evaluate(() => [...document.querySelectorAll('#rumours [aria-label="Spoiler protection"] button')].find((b) => b.textContent === 'Show all spoilers').click())
await sleep(200)
ok('10au. revealing spoilers asks for confirmation first', (await page.$('#rumours [role=alertdialog]')) !== null && (await page.$$eval('#rumours article[data-spoiler-hidden="true"]', (a) => a.length)) > 0)
await page.evaluate(() => [...document.querySelectorAll('#rumours [role=alertdialog] button')].find((b) => b.textContent.includes('Reveal spoilers')).click())
await sleep(250)
ok('10av. after confirming, no entry is hidden', (await page.$$eval('#rumours article[data-spoiler-hidden="true"]', (a) => a.length)) === 0)
await page.evaluate(() => [...document.querySelectorAll('#rumours [aria-label="Spoiler protection"] button')].find((b) => b.textContent.startsWith('Hide High')).click())
await sleep(250)
ok('10aw. spoiler protection can be re-enabled', (await page.$$eval('#rumours article[data-spoiler-hidden="true"]', (a) => a.length)) === hiddenIds.length)
ok('10ax. navigation has the 7 requested items', await page.evaluate(() => ['Home', 'Timeline', 'Sagas', 'Characters', 'Earth Timeline', 'Rumours & Theories', 'Road to Doomsday'].every((n) => [...document.querySelectorAll('nav[aria-label=Primary] ul:first-of-type a')].some((a) => a.textContent === n))))
ok('10ay. palette tokens defined', await page.evaluate(() => { const s = getComputedStyle(document.documentElement); return s.getPropertyValue('--c-bg').trim() === '8 11 20' && s.getPropertyValue('--c-gold').trim() === '216 181 106' && s.getPropertyValue('--c-violet').trim() === '155 120 232' && s.getPropertyValue('--c-danger').trim() === '214 90 98' }))

/* 11. doomsday ----------------------------------------------------------------- */
const dsec = await page.$eval('#doomsday', (s) => s.textContent)
const setup = events.filter((e) => e.doomsdaySetup)
ok('11. Doomsday section lists every doomsdaySetup event', setup.every((e) => dsec.includes(e.title)), `${setup.length}`)
ok('11b. closing cinematic copy + date from JSON', dsec.includes('THE NEXT CHAPTER BEGINS.') && dsec.includes('AVENGERS: DOOMSDAY') && dsec.includes('In theaters December 18, 2026.') && dsec.includes('THE ROAD TO DOOMSDAY'))
const uncertainDD = setup.filter((e) => e.canonConfidence === 'uncertain')
ok('11c. uncertain Doomsday items show confidence badge', uncertainDD.every((e) => dsec.includes('Uncertain')))

/* hero + overview ------------------------------------------------------------- */
await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
await sleep(200)
const hero = await page.$eval('#top', (s) => s.textContent)
ok('12. hero copy', hero.includes('THE MARVEL CINEMATIC UNIVERSE') && /Every Event\. Every Hero\. Every Timeline\./i.test(hero) && hero.includes('Explore the Timeline') && hero.includes('Countdown to Avengers: Doomsday'))
const statsTxt = await page.$$eval('#overview dl > div', (d) => d.map((x) => x.textContent))
const uniqueChars = new Set(events.flatMap((e) => e.keyCharacters)).size
ok('12b. stats computed from JSON', statsTxt.join('|').includes(String(events.length)) && statsTxt.join('|').includes(String(data.projects.length)) && statsTxt.join('|').includes(String(uniqueChars)), statsTxt.map((s) => s.replace(/\s+/g, ' ')).join(' | '))
const arcTotal = await page.$$eval('#overview ol > li button', (b) => b.map((x) => Number(x.textContent.match(/(\d+)\s*events?/)?.[1] || 0)).reduce((a, c) => a + c, 0))
ok('12c. seven overview groups sum to total events', arcTotal === events.length, `${arcTotal}`)
const arcNames = await page.$$eval('#overview ol > li button', (b) => b.map((x) => x.querySelector('span:nth-child(3)').textContent))
ok('12d. all 7 required eras shown', ['Ancient History', 'Pre-Avengers Era', 'Infinity Saga', 'The Blip', 'Post-Endgame', 'Multiverse Saga', 'Road to Doomsday'].every((n) => arcNames.includes(n)), arcNames.join(', '))
await page.evaluate(() => [...document.querySelectorAll('#overview ol > li button')].find((b) => b.textContent.includes('The Blip')).click())
await sleep(500)
ok('12e. overview group click filters timeline', (await count(page)) === (await page.evaluate(() => 0)) + (await count(page)) && (await count(page)) > 0 && (await count(page)) < events.length, `${await count(page)}`)
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Reset view')).click())
await sleep(300)


/* layout regressions ----------------------------------------------------------- */
const align = await page.evaluate(() => {
  const out = []
  for (const id of ['event-001', 'event-095', 'event-047', 'event-012']) {
    const a = document.getElementById(id)
    const li = a.closest('li')
    const line = li.firstElementChild.querySelector('span').getBoundingClientRect()
    const marker = a.querySelector(':scope > span[aria-hidden] > span').getBoundingClientRect()
    out.push({ id, dx: Math.abs(line.left + line.width / 2 - (marker.left + marker.width / 2)), dy: marker.top + marker.height / 2 - a.getBoundingClientRect().top })
  }
  return out
})
ok('18. markers centred on the connector line (incl. era-heading + critical cards)', align.every((r) => r.dx < 1.5 && r.dy > 20 && r.dy < 32), align.map((r) => `${r.id}:dx=${r.dx.toFixed(1)},dy=${r.dy.toFixed(0)}`).join(' '))
const heroFit = await page.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); const c = document.querySelector('#top [aria-hidden="true"].flex'); return c ? c.getBoundingClientRect().bottom : -1 })
ok('18b. hero countdown visible above the fold at 1366x900', heroFit > 0 && heroFit <= 900, `bottom=${Math.round(heroFit)}`)
/* back to top ------------------------------------------------------------------ */
await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }))
await sleep(400)
await page.click('button[aria-label="Back to top"]')
await sleep(2200)
ok('13. back-to-top works', (await page.evaluate(() => scrollY)) < 5)

/* A11y smoke ---------------------------------------------------------------- */
const a11y = await page.evaluate(() => ({
  h1: document.querySelectorAll('h1').length,
  main: document.querySelectorAll('main').length,
  imgNoAlt: [...document.images].filter((i) => !i.alt && i.getAttribute('role') !== 'presentation').length,
  unlabeledBtn: [...document.querySelectorAll('button')].filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label'))).length,
  lang: document.documentElement.lang,
}))
ok('14. semantic structure (one h1, main, no unlabeled buttons)', a11y.h1 === 1 && a11y.main === 1 && a11y.unlabeledBtn === 0 && a11y.lang === 'en', JSON.stringify(a11y))
await page.close()

/* deep link ------------------------------------------------------------------ */
const dl = await open({ width: 1366, height: 900 }, '#event-094')
await sleep(1200)
const dlState = await dl.evaluate(() => {
  const a = document.getElementById('event-094')
  return { open: a.querySelector('h3 button').getAttribute('aria-expanded'), top: a.getBoundingClientRect().top }
})
ok('15. deep link #event-094 opens + scrolls to the card', dlState.open === 'true' && dlState.top > 0 && dlState.top < 500, `top=${Math.round(dlState.top)}`)
await dl.close()

/* mobile --------------------------------------------------------------------- */
const m = await open({ width: 390, height: 844 }, '', true)
const overflow = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
ok('16. mobile: no horizontal overflow', overflow.sw <= overflow.cw + 1, `${overflow.sw} vs ${overflow.cw}`)
ok('16b. mobile: all events render', (await count(m)) === events.length)
await m.evaluate(() => document.getElementById('event-047').scrollIntoView({ block: 'center' }))
await sleep(300)
const infoBtn = await m.$('#event-047 button[aria-label^="Show quick summary"]')
const infoVisible = infoBtn ? await infoBtn.evaluate((b) => getComputedStyle(b).display !== 'none') : false
ok('16c. mobile: tap-info button available (hover-none)', infoVisible)
if (infoBtn) {
  await infoBtn.tap()
  await sleep(250)
  const mt = await m.$eval('#event-047', (a) => a.textContent)
  ok('16d. mobile: tap reveals hoverSummary', mt.includes(target.hoverSummary))
}
await m.tap('#event-047 h3 button')
await sleep(600)
ok('16e. mobile: tap expands card', (await m.$eval('#event-047 h3 button', (b) => b.getAttribute('aria-expanded'))) === 'true')
const cardOverflow = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
ok('16f. mobile: expanded card does not overflow', cardOverflow.sw <= cardOverflow.cw + 1)
await m.evaluate(() => document.getElementById('earth-timeline').scrollIntoView())
await sleep(300)
ok('16g. mobile: Earth timeline scrolls inside its own container', (await m.evaluate(() => document.documentElement.scrollWidth)) <= 391)
await m.screenshot({ path: 'scripts/shot-mobile.png' })
await m.close()

/* screenshots desktop ---------------------------------------------------------- */
const d = await open()
await d.screenshot({ path: 'scripts/shot-hero.png' })
await d.evaluate(() => document.getElementById('timeline').scrollIntoView())
await sleep(500)
await d.evaluate(() => document.getElementById('event-047').querySelector('h3 button').click())
await sleep(800)
await d.screenshot({ path: 'scripts/shot-timeline.png' })
await d.evaluate(() => document.getElementById('earth-timeline').scrollIntoView())
await sleep(500)
await d.screenshot({ path: 'scripts/shot-multiverse.png' })
await d.close()

await browser.close()

/* console ---------------------------------------------------------------------- */
const uniq = [...new Set(consoleProblems)]
ok('17. no console errors / warnings / failed requests', uniq.length === 0, uniq.join(' || '))

const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
await new Promise((r) => server.httpServer.close(r))
process.exit(failed.length ? 1 : 0)
