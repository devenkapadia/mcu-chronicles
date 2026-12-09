import { useMemo } from 'react'
import { useData } from '../context/DataContext'

const pill = (on) =>
  `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
    on ? 'border-gold bg-gold/15 text-gold-soft' : 'border-line bg-navy-3/60 text-mute hover:border-gold/40 hover:text-paper'
  }`

/** Saga tabs + phase pills. Everything (saga names, phases) comes from the JSON `sagas` array and events. */
export default function SagaNavigation() {
  const { index, filters, setFilters } = useData()

  const tabs = useMemo(() => {
    const sagaTabs = index.sagas.map((s) => ({
      id: `saga:${s.name}`,
      label: s.name,
      patch: { saga: s.name, arc: '' },
      match: (e) => e.saga === s.name,
    }))
    const doom = {
      id: 'arc:doomsday',
      label: 'Road to Doomsday',
      patch: { saga: '', arc: 'doomsday' },
      match: (e) => e.arc === 'doomsday',
    }
    const all = { id: 'all', label: 'All events', patch: { saga: '', arc: '' }, match: () => true }
    return [all, ...sagaTabs, doom].map((t) => ({ ...t, count: index.events.filter(t.match).length }))
  }, [index])

  const activeId = filters.arc === 'doomsday' ? 'arc:doomsday' : filters.saga ? `saga:${filters.saga}` : filters.arc ? null : 'all'
  const active = tabs.find((t) => t.id === activeId)

  const phases = useMemo(() => {
    if (!active || active.id === 'all') return []
    const counts = new Map()
    for (const e of index.events) if (active.match(e) && e.phase) counts.set(e.phase, (counts.get(e.phase) || 0) + 1)
    return [...counts.entries()]
      .sort((a, b) => index.phaseOrder.indexOf(a[0]) - index.phaseOrder.indexOf(b[0]))
      .map(([name, count]) => ({ name, count }))
  }, [active, index])

  const selectTab = (t) => setFilters((f) => ({ ...f, ...t.patch, phase: '' }))
  const selectPhase = (name) => setFilters((f) => ({ ...f, phase: f.phase === name ? '' : name }))

  return (
    <div className="space-y-2">
      <div role="group" aria-label="Saga" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === activeId} onClick={() => selectTab(t)} className={pill(t.id === activeId)}>
            {t.label} <span className="ml-1 text-xs opacity-70">{t.count}</span>
          </button>
        ))}
      </div>
      {phases.length > 0 && (
        <div role="group" aria-label={`Phases in ${active.label}`} className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
          <span className="shrink-0 text-xs uppercase tracking-[0.18em] text-mute">Phase</span>
          <button type="button" aria-pressed={!filters.phase} onClick={() => setFilters((f) => ({ ...f, phase: '' }))} className={`${pill(!filters.phase)} !py-1 text-xs`}>
            All
          </button>
          {phases.map((p) => (
            <button key={p.name} type="button" aria-pressed={filters.phase === p.name} onClick={() => selectPhase(p.name)} className={`${pill(filters.phase === p.name)} !py-1 text-xs`}>
              {p.name} <span className="ml-1 opacity-70">{p.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
