import type { Patient } from '../types'
import type { Tab } from './Header'

export const Dot = ({ c }: { c: string }) => (
  <span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle ${c}`} />
)

export function MetricsStrip({
  census,
  tab,
  onTab,
}: {
  census: Patient[]
  tab: Tab
  onTab: (t: Tab) => void
}) {
  const n = (s: Patient['status']) => census.filter((p) => p.status === s).length
  const pct = census.length ? ((n('GREEN') / census.length) * 100).toFixed(1) : '0.0'
  const plural = (v: number) => (v === 1 ? 'Case' : 'Cases')
  const items: { key: Tab; dot?: string; body: React.ReactNode; alert?: boolean }[] = [
    { key: 'all', body: <>All: <b>{census.length}</b> Enrolled</> },
    { key: 'GREEN', dot: 'bg-emerald-500', body: <>Stable Baseline: <b>{n('GREEN')}</b> ({pct}%)</> },
    { key: 'YELLOW', dot: 'bg-yellow-400', body: <>Nurse Triage Review: <b>{n('YELLOW')}</b> {plural(n('YELLOW'))}</> },
    { key: 'AMBER', dot: 'bg-orange-500', body: <>Unresponsive Outreach: <b>{n('AMBER')}</b> {plural(n('AMBER'))}</> },
    { key: 'RED', dot: 'bg-red-600', alert: n('RED') > 0, body: <>Critical 911 Flag: <b>{n('RED')}</b> {plural(n('RED'))}</> },
  ]
  return (
    <section
      aria-label="Ward status tabs"
      className="grid grid-cols-2 border border-slate-300 bg-white text-xs shadow-sm sm:grid-cols-5"
    >
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onTab(it.key)}
          className={`border-r border-slate-200 px-4 py-2.5 text-center last:border-r-0 ${
            tab === it.key ? 'border-b-2 border-b-blue-700 bg-blue-50 font-semibold' : 'hover:bg-slate-50'
          } ${it.alert ? 'text-red-700' : ''}`}
        >
          {it.dot && <Dot c={it.dot} />}
          {it.body}
        </button>
      ))}
    </section>
  )
}
