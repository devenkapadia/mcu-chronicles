# The MCU Chronicles

An interactive, fully static archive of the Marvel Cinematic Universe timeline leading into **Avengers: Doomsday**.
React + Vite + Tailwind CSS + Lucide icons. No backend, no database, no external API calls at runtime (fonts are bundled).

## Run it

```bash
npm install
npm run dev        # local development
npm run build      # static site in ./dist
npm run preview    # serve ./dist locally
```

`dist/` is plain static files with relative asset paths (`base: './'`), so it can be dropped onto GitHub Pages
(including project sub-paths), Netlify, Vercel or any static host. Routing uses the URL hash, so no server rewrite
rules are needed:

| URL hash | Page |
| --- | --- |
| `#/home` (or no hash) | Hero, countdown and entry points |
| `#/timeline` | The Main Timeline (search, filters, saga tabs, event cards) |
| `#/characters` | Character explorer |
| `#/rumours` | Rumours & Theories, and Predictions |
| `#/doomsday` | The Road to Doomsday |
| `#event-094` | Deep link: opens the timeline, expands and scrolls to that event |

### Other scripts

```bash
npm run check:data     # prints derived stats / groups from the JSON
npm run check:robust   # proves missing optional fields are tolerated
npm run validate       # build + end-to-end browser test (needs Chrome and puppeteer-core)
```

## The JSON is the single source of truth

Everything shown comes from [`src/data/mcu-timeline.json`](src/data/mcu-timeline.json), which is loaded with a dynamic
`import()` (it ships as its own chunk). **To update the site, edit that file and rebuild. No component changes are needed.**

| JSON key | Used for |
| --- | --- |
| `events` | Timeline cards, search, filters, character files, Doomsday section, all statistics |
| `events[].relatedEvents` | "Related events" links, Doomsday "Connects to" links |
| `events[].keyCharacters` | Character explorer, character filter, hover panel |
| `events[].relatedProjects` + `projects` | "Connected projects", project filter, project count, the Doomsday release date |
| `events[].sourceUrls` + `sources` | Clickable source list per event (publisher, title, official/secondary) and the footer |
| `events[].doomsdaySetup` | The Road to Doomsday section and tab |
| `events[].canonConfidence` | Visible confidence badges; badges in the tooltips and cards |
| `sagas` | Saga tabs and phase pills |
| `metadata` | Footer: description, cut-off, methodology, known limitations |

Missing or empty optional fields are tolerated (`npm run check:robust` proves this against a deliberately broken copy).

### What is *derived* (presentation rules, not content)

* **Chronological order:** `sortYear`, then `sortOrder`. Dates are displayed exactly as recorded in `dateDisplay`;
  `datePrecision` adds an "Approximate date" / "Date not established" label. No date is ever invented or converted.
* **The seven era groups** (Ancient History, Pre-Avengers, Infinity Saga, The Blip, Post-Endgame, Multiverse Saga,
  Road to Doomsday) are assigned per event in `getArc()` in [`timelineHelpers.js`](src/utils/timelineHelpers.js). Each event is in exactly one group so counts add up to the total. The thresholds (story year 2012, the Snap at 2018.2, the Blip ending at 2023) are named constants at the top of that section. An event's group is searchable and can be used as a filter (`arc`).
* **Stats:** events, projects, characters (unique `keyCharacters`), sagas (entries with phases) and phases are all counted from the JSON.
* **Multiverse events:** `isMultiverseEvent()` flags events outside the main Earth-616 continuity (or in the Multiverse / Alternate Universes / Legacy Universes categories). They get the violet accent on the timeline and feed the Multiverse Saga group. `LANES`, `laneOf()` and `buildMultiverseGraph()` in `timelineHelpers.js` group them by continuity, but no page renders that graph at the moment.
* **Rumours & Theories (`#/rumours`):** powered by `src/data/doomsday-rumours.json` (loaded as its own chunk, kept separate from the confirmed timeline; if it fails to load, the timeline still works). `src/utils/rumourHelpers.js` normalises it, derives categories and counts, validates every reference, and holds `RUMOUR_EVENT_LINKS` (maps the prose `relatedMcuEvents` strings to real event ids; unmapped strings stay unlinked) and a table that ties each entry in `predictions` to the confirmed events its reasoning rests on. Predictions are shown in their own list and labelled as analysis, not leaks.
* **Spoiler protection:** High and Extreme spoiler entries are hidden by default. The reader can switch to "Show High" or "Show all spoilers" (with a confirmation) or reveal single entries. Search skips the text of hidden entries so it cannot leak spoilers.
* **Importance** is shown by marker shape/size *and* a text label; colour accents (gold / violet / red) are secondary.
* **Countdown:** targets `projects["Avengers: Doomsday"].releaseDate`. If that field is absent, no countdown or date is shown.

## Features

* **Home:** hero with canvas starfield, Infinity emblem, and a countdown to Avengers: Doomsday.
* **Timeline:** vertical story-order timeline with a hover panel (also on keyboard focus; tap-to-reveal on touch
  devices); click-to-expand cards (one at a time) with description, characters, consequences, related-event links,
  projects and sources; saga tabs and phase pills; a "How to read the timeline" legend.
* **Search and filters:** instant search (events, characters, films, year, era, description; `"quoted phrases"`
  supported); ten filters (saga, phase, timeline era, category, continuity, importance, event type, canon confidence,
  character, film / series) plus the era group; active-filter chips, clear-all and "Reset view".
* **Characters:** character explorer with chronology, projects, co-stars and related events.
* **Rumours & Theories:** reported claims and predictions with type / confidence / spoiler filters and spoiler protection.
* **Road to Doomsday:** confirmed setup events grouped into themed threads.
* Deep links, back-to-top, reduced-motion support.

## Project layout

```
src/
  App.jsx                      data loading, hash routing, filter / expansion state, deep links
  main.jsx, index.css
  context/DataContext.jsx
  data/mcu-timeline.json       confirmed timeline (source of truth)
  data/doomsday-rumours.json   rumours, theories and predictions (separate chunk)
  utils/timelineHelpers.js     indexing, sorting, era groups, characters, Doomsday grouping
  utils/searchHelpers.js       filter model + search index
  utils/rumourHelpers.js       rumours normalisation, validation, spoiler rules
  utils/useCollapse.js
  components/                  Header, Hero, Countdown, Timeline, TimelineEvent, TimelineMarker, HoverPanel,
                               TimelineFilters, SearchBar, SagaNavigation, CharacterExplorer, RumoursSection,
                               DoomsdaySection, Footer, BackToTop, Collapse, ui
scripts/
  check-data.mjs               prints derived stats / groups from the JSON
  check-robustness.mjs         missing-field tolerance
  validate.mjs                 end-to-end browser test (needs Chrome; `npm run validate`)
  screens.mjs                  screenshot helper (writes scripts/shot-*.png; needs Chrome)
```

## Notes on the data

The database itself states its limits (a first-pass database, approximate post-2023 story years, some uncertain entries).
The site surfaces those limits instead of hiding them: the footer lists them, uncertain events carry a badge, and
unverified source links are labelled as such. Every source URL is preserved and linked as given.

