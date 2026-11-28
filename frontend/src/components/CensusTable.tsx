import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Patient } from '../types'
import type { Tab } from './Header'
import { StatusChip } from '../ui/status'

const COLS: { label: string; align?: 'right' }[] = [
  { label: 'MRN' },
  { label: 'Patient' },
  { label: 'Delivery' },
  { label: 'POD', align: 'right' },
  { label: 'Language' },
  { label: 'Last contact' },
  { label: 'Temp', align: 'right' },
  { label: 'Status' },
]

export function CensusTable({
  census,
  allCensus,
  tab,
  onTab,
  flashIds,
  onSelect,
  loading = false,
}: {
  census: Patient[]
  allCensus: Patient[]
  tab: Tab
  onTab: (t: Tab) => void
  flashIds: Set<string>
  onSelect: (id: string) => void
  loading?: boolean
}) {
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle
      ? census.filter((p) => [p.id, p.name, p.language, p.delivery, p.status].some((v) => v.toLowerCase().includes(needle)))
      : census
  }, [census, q])

  return (
    <section aria-labelledby="census-heading" className="rounded-ui border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-3 py-2">
        <div className="flex items-baseline gap-2">
          <h2 id="census-heading" className="text-sm font-semibold text-ink">
            Ward census
          </h2>
          <span className="tabular text-sm text-muted">
            {rows.length} of {allCensus.length} patients · select a row to open the chart
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <span className="sr-only sm:not-sr-only">Show</span>
            <select
              value={tab}
              onChange={(e) => onTab(e.target.value as Tab)}
              className="rounded-ui border border-line bg-surface px-2 py-1.5 text-sm text-ink"
            >
              <option value="all">All discharged ({allCensus.length})</option>
              <option value="active">Active triage ({allCensus.filter((p) => p.status !== 'GREEN').length})</option>
              <option value="normal">Normal baseline ({allCensus.filter((p) => p.status === 'GREEN').length})</option>
              <optgroup label="By status">
                <option value="RED">Critical</option>
                <option value="YELLOW">Review</option>
                <option value="AMBER">Outreach</option>
                <option value="GREEN">Stable</option>
              </optgroup>
            </select>
          </label>
          <label className="relative block">
            <span className="sr-only">Search patients</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search MRN, name, language"
              className="w-72 rounded-ui border border-line bg-surface py-1.5 pr-2 pl-8 text-sm text-ink placeholder:text-slate-500"
            />
          </label>
        </div>
      </div>
      {/* Horizontal scroll only below lg so the sticky header can stick to the viewport. */}
      <div className="overflow-x-auto lg:overflow-visible">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr>
              {COLS.map((c) => (
                <th
                  key={c.label}
                  scope="col"
                  className={`sticky top-0 z-10 border-b border-line bg-slate-100 px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase ${
                    c.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading &&
              rows.length === 0 &&
              Array.from({ length: 4 }, (_, i) => (
                <tr key={`sk-${i}`} className="h-10 border-b border-line-soft" aria-hidden>
                  <td colSpan={COLS.length} className="px-3">
                    <div className="animate-skeleton h-3 w-2/3 rounded-ui bg-slate-200" />
                  </td>
                </tr>
              ))}
            {rows.map((p) => (
              <tr
                key={p.id}
                tabIndex={0}
                aria-label={`Open chart for ${p.name}, ${p.id}`}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(p.id)
                  }
                }}
                className={`h-10 cursor-pointer border-b border-line-soft text-ink-2 focus-visible:-outline-offset-2 ${
                  flashIds.has(p.id) ? 'animate-row-flash' : 'bg-surface even:bg-slate-50 hover:bg-primary-tint'
                }`}
              >
                <td className="px-3 font-mono text-[13px]">{p.id}</td>
                <td className="px-3 font-semibold text-ink">{p.name}</td>
                <td className="px-3">{p.delivery}</td>
                <td className="tabular px-3 text-right">Day {p.postpartumDay}</td>
                <td className="px-3">{p.language}</td>
                <td className="px-3">{p.lastCheckIn}</td>
                <td className="tabular px-3 text-right font-medium text-ink">
                  {p.temp === null ? <span className="text-muted">—</span> : `${p.temp.toFixed(1)}°C`}
                </td>
                <td className="px-3">
                  <StatusChip status={p.status} />
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={COLS.length} className="px-3 py-6 text-center text-sm text-muted">
                  {q.trim() ? (
                    <>
                      No patients match “{q.trim()}”.{' '}
                      <button type="button" onClick={() => setQ('')} className="font-medium text-primary underline underline-offset-2">
                        Clear search
                      </button>
                    </>
                  ) : (
                    'No patients in this view.'
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
