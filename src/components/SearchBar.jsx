import { Search, X } from 'lucide-react'
import { useData } from '../context/DataContext'

export default function SearchBar() {
  const { filters, setFilter } = useData()
  return (
    <div role="search" className="relative min-w-0 flex-1">
      <label htmlFor="timeline-search" className="sr-only">
        Search the timeline by event, character, film or series, year, era or description
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" aria-hidden="true" />
      <input
        id="timeline-search"
        type="search"
        value={filters.query}
        onChange={(e) => setFilter('query', e.target.value)}
        placeholder="Search events, characters, films, years, eras…"
        autoComplete="off"
        spellCheck="false"
        className="field !rounded-full !py-2.5 pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {filters.query && (
        <button
          type="button"
          onClick={() => setFilter('query', '')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mute hover:text-paper"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
