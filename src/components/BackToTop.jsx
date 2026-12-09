import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

export default function BackToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0 })}
      tabIndex={show ? 0 : -1}
      className={`fixed bottom-5 right-5 z-40 rounded-full border border-gold/50 bg-ink/90 p-3 text-gold shadow-[0_0_24px_-6px_rgb(var(--c-gold)/0.7)] backdrop-blur transition duration-300 hover:bg-gold hover:text-ink ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  )
}
