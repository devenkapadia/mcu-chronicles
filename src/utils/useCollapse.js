import { useEffect, useState } from 'react'

/**
 * Keeps content mounted while it animates closed.
 * `mounted` -> render the content; `shown` -> apply the "open" styles.
 */
export function useCollapse(open, ms = 320) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(open)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = setTimeout(() => setMounted(false), ms)
    return () => clearTimeout(t)
  }, [open, ms])

  return { mounted, shown }
}
