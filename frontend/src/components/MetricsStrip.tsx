import type { Patient, Status } from '../types'
import type { Tab } from './Header'
import { STATUS, StatusDot } from '../ui/status'

export function MetricsStrip({
  census,
  tab,
  onTab,
}: {
  census: Patient[]
  tab: Tab
  onTab: (t: Tab) => void
}) {
  const n = (s: Status) => census.filter((p) => p.status === s).length
  const pct = census.length ? ((n('GREEN') / census.length) * 100).toFixed(1) : '0.0'
  const items: { key: Tab; status?: Status; label: string; count: number; note?: string }[] = [
    { key: 'all', label: 'All enrolled', count: census.length },
    { key: 'RED', status: 'RED', label: STATUS.RED.label, count: n('RED') },
    { key: 'YELLOW', status: 'YELLOW', label: STATUS.YELLOW.label, count: n('YELLOW') },
    { key: 'AMBER', status: 'AMBER', label: STATUS.AMBER.label, count: n('AMBER') },
    { key: 'GREEN', status: 'GREEN', label: STATUS.GREEN.label, count: n('GREEN'), note: `${pct}%` },
  ]
  return (
    <nav
      aria-label="Census by triage status"
      className="grid grid-cols-5 overflow-hidden rounded-ui border border-line bg-surface"
    >
      {items.map((it) => {
        const active = tab === it.key
        const urgent = it.status === 'RED' && it.count > 0
        return (
          <button
            key={it.key}
            type="button"
            aria-pressed={active}
            onClick={() => onTab(it.key)}
            className={`flex items-center justify-center gap-2 border-r border-b-2 border-r-line-soft px-3 py-2 text-sm last:border-r-0 focus-visible:-outline-offset-2 ${
              active ? 'border-b-primary bg-primary-tint text-ink' : 'border-b-transparent text-ink-2 hover:bg-subtle'
            }`}
          >
            {it.status && <StatusDot status={it.status} />}
            <span className={active ? 'font-semibold' : 'font-medium'}>{it.label}</span>
            <span className={`tabular text-lg leading-none font-bold ${urgent ? 'text-crit-solid' : 'text-ink'}`}>
              {it.count}
            </span>
            {it.note && <span className="tabular text-xs text-muted">{it.note}</span>}
          </button>
        )
      })}
    </nav>
  )
}
