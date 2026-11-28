import type { Patient } from '../types'

export const Dot = ({ c }: { c: string }) => (
  <span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle ${c}`} />
)

export function MetricsStrip({ census }: { census: Patient[] }) {
  const n = (s: Patient['status']) => census.filter((p) => p.status === s).length
  const pct = census.length ? ((n('GREEN') / census.length) * 100).toFixed(1) : '0.0'
  const sep = <span className="text-slate-300">|</span>
  return (
    <section
      aria-label="Ward status summary"
      className="flex flex-wrap items-center justify-between gap-2 border border-slate-300 bg-white px-4 py-2 text-xs shadow-sm"
    >
      <span className="font-semibold">Census: {census.length} Enrolled</span>
      {sep}
      <span><Dot c="bg-emerald-500" />Stable Baseline: <b>{n('GREEN')}</b> ({pct}%)</span>
      {sep}
      <span><Dot c="bg-yellow-400" />Nurse Triage Review: <b>{n('YELLOW')}</b> Cases</span>
      {sep}
      <span><Dot c="bg-orange-500" />Unresponsive Outreach: <b>{n('AMBER')}</b> Case{n('AMBER') === 1 ? '' : 's'}</span>
      {sep}
      <span className={n('RED') > 0 ? 'font-bold text-red-700' : ''}><Dot c="bg-red-600" />Critical 911 Flag: <b>{n('RED')}</b> Cases</span>
    </section>
  )
}
