import { BadgeCheck, ExternalLink, ShieldCheck, TriangleAlert } from 'lucide-react'
import { confidenceMeta, importanceMeta } from '../utils/timelineHelpers'

export function SectionHeading({ eyebrow, title, children, align = 'left' }) {
  return (
    <header className={`mb-10 max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="font-display text-3xl font-semibold tracking-wide text-paper sm:text-4xl">{title}</h2>
      <span
        aria-hidden="true"
        className={`mt-4 block h-px w-24 bg-gradient-to-r from-gold to-transparent ${align === 'center' ? 'mx-auto' : ''}`}
      />
      {children && <div className="mt-4 text-mute">{children}</div>}
    </header>
  )
}

export function ImportancePips({ value }) {
  const { label, level } = importanceMeta(value)
  return (
    <span className="inline-flex items-center gap-1.5" title={`Importance: ${label}`}>
      <span aria-hidden="true" className="flex items-end gap-0.5">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-1.5 rounded-sm ${i <= level ? 'bg-gold' : 'bg-line'}`}
            style={{ height: 4 + i * 2 }}
          />
        ))}
      </span>
      <span>
        {label}
        <span className="sr-only"> importance</span>
      </span>
    </span>
  )
}

const CONF_STYLE = {
  confirmed: { cls: 'border-line bg-navy-3/60 text-mute', Icon: BadgeCheck },
  'strongly-supported': { cls: 'border-gold/40 bg-gold/10 text-gold-soft', Icon: ShieldCheck },
  uncertain: { cls: 'border-crimson-soft/60 bg-crimson/15 text-crimson-soft', Icon: TriangleAlert },
}

export function ConfidenceBadge({ value, long = false }) {
  const meta = confidenceMeta(value)
  const { cls, Icon } = CONF_STYLE[value] || CONF_STYLE.uncertain
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}
      title={meta.desc}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">Canon confidence: </span>
      {long ? meta.label : meta.short}
    </span>
  )
}

export function Chip({ children, className = '', ...rest }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-line bg-navy-3/60 px-2.5 py-0.5 text-xs text-mute ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}

export function ExtLink({ href, children, className = '' }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-gold-soft underline decoration-gold/30 underline-offset-4 hover:text-gold hover:decoration-gold ${className}`}
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}
