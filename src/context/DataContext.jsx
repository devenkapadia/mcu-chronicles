import { createContext, useContext } from 'react'

export const DataContext = createContext(null)

/** Access the indexed timeline database (events, projects, sources, characters, stats…). */
export function useData() {
  const value = useContext(DataContext)
  if (!value) throw new Error('useData must be used inside <DataContext.Provider>')
  return value
}
