import { useCollapse } from '../utils/useCollapse'

/** Smooth height animation (grid 0fr -> 1fr). Children are unmounted once fully closed. */
export default function Collapse({ open, id, children }) {
  const { mounted, shown } = useCollapse(open)
  if (!mounted) return null
  return (
    <div
      id={id}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
        shown ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}
