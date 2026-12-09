import { useMemo } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { FACETS, FILTER_LABELS, activeFilterKeys, displayFilterValue, facetOptions } from '../utils/searchHelpers'
import Collapse from './Collapse'

function Select({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs uppercase tracking-[0.15em] text-mute">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`field ${value ? '!border-gold/60' : ''}`}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label} ({o.count})
          </option>
        ))}
      </select>
    </div>
  )
}

export function ActiveFilters() {
  const { filters, setFilter, clearFilters } = useData()
  const keys = activeFilterKeys(filters)
  if (!keys.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => setFilter(k, '')}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-gold/50 bg-gold/10 px-3 py-1 text-xs text-gold-soft hover:bg-gold/20"
        >
          <span className="text-mute">{FILTER_LABELS[k]}:</span>
          <span className="truncate">{displayFilterValue(k, filters[k])}</span>
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-mute underline underline-offset-4 hover:text-paper">
        <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear all filters
      </button>
    </div>
  )
}

export default function TimelineFilters({ open, id }) {
  const { index, filters, setFilter, clearFilters } = useData()

  const facets = useMemo(
    () => FACETS.map((f) => ({ ...f, options: facetOptions(f, index.events, index) })),
    [index],
  )
  const characters = useMemo(
    () => [...index.characters].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.name, label: c.name, count: c.eventIds.length })),
    [index],
  )
  const projects = useMemo(
    () =>
      [...index.projects]
        .filter((p) => p.relatedEvents?.length)
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((p) => ({ value: p.title, label: p.title, count: p.relatedEvents.length })),
    [index],
  )

  return (
    <Collapse open={open} id={id}>
      <div className="glass mt-3 rounded-xl p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {facets.map((f) => (
            <Select key={f.key} id={`flt-${f.key}`} label={f.label} value={filters[f.key]} onChange={(v) => setFilter(f.key, v)} options={f.options} />
          ))}
          <Select id="flt-character" label="Character" value={filters.character} onChange={(v) => setFilter('character', v)} options={characters} />
          <Select id="flt-project" label="Film / series" value={filters.project} onChange={(v) => setFilter('project', v)} options={projects} />
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={clearFilters} className="btn-ghost !py-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Clear all filters
          </button>
        </div>
      </div>
    </Collapse>
  )
}
