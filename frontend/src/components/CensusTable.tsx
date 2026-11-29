import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { Patient } from '../types'
import type { Tab } from './Header'

const PILL = {
  GREEN: { text: 'STABLE', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  YELLOW: { text: 'REVIEW REQUIRED', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  AMBER: { text: 'OUTREACH', cls: 'bg-orange-100 text-orange-800 border-orange-300' },
  RED: { text: 'CRITICAL', cls: 'bg-red-100 text-red-800 border-red-300' },
} as const

export function CensusTable({
  census,
  allCensus,
  tab,
  onTab,
  flashIds,
  onSelect,
  onOpenEnroll,
}: {
  census: Patient[]
  allCensus: Patient[]
  tab: Tab
  onTab: (t: Tab) => void
  flashIds: Set<string>
  onSelect: (id: string) => void
  onOpenEnroll: () => void
}) {
  const [q, setQ] = useState('')
  const [stableExpanded, setStableExpanded] = useState(false)

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle
      ? census.filter((p) =>
          [p.id, p.name, p.language, p.delivery, p.status, p.phone].some((v) =>
            v.toLowerCase().includes(needle),
          ),
        )
      : census
  }, [census, q])

  const activeRows = rows.filter((p) => p.status !== 'GREEN')
  const stableRows = rows.filter((p) => p.status === 'GREEN')
  const showStableRows = stableExpanded || q.trim().length > 0

  const renderRow = (p: Patient, i: number) => (
    <tr
      key={p.id}
      onClick={() => onSelect(p.id)}
      className={`h-9 cursor-pointer border-b border-slate-200 transition-colors ${
        flashIds.has(p.id)
          ? 'animate-pulse bg-amber-100'
          : `${i % 2 ? 'bg-slate-50/40' : 'bg-white'} hover:bg-blue-50/50`
      }`}
    >
      <td className="px-3 font-mono tabular-nums">{p.id}</td>
      <td className="px-3 font-bold">{p.name}</td>
      <td className="px-3">{p.delivery}</td>
      <td className="px-3">PPD {p.postpartumDay}</td>
      <td className="px-3">{p.language}</td>
      <td className="px-3 font-mono tabular-nums">{p.lastCheckIn}</td>
      <td className="px-3 font-mono tabular-nums">{p.temp === null ? '—' : `${p.temp.toFixed(1)}°C`}</td>
      <td className="px-3">
        <span className={`rounded-sm border px-2 py-0.5 text-[10px] font-semibold ${PILL[p.status].cls}`}>
          {PILL[p.status].text}
        </span>
      </td>
    </tr>
  )

  return (
    <section aria-label="Post-discharge roster" className="border border-slate-300 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 px-3 py-1.5">
        <h2 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
          Post-Discharge Roster ({rows.length} of {allCensus.length})
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenEnroll}
            className="rounded-sm bg-blue-700 px-3 py-1 text-xs font-bold text-white hover:bg-blue-800"
          >
            + Enroll Patient
          </button>
          <select
            value={tab}
            onChange={(e) => onTab(e.target.value as Tab)}
            className="rounded-sm border border-blue-700 bg-blue-700 px-3 py-1 text-xs font-semibold text-white focus:outline-none"
          >
            <option value="all">All Discharged ({allCensus.length})</option>
            <option value="active">Active Triage ({allCensus.filter((p) => p.status !== 'GREEN').length})</option>
            <option value="normal">Normal Baseline ({allCensus.filter((p) => p.status === 'GREEN').length})</option>
            <optgroup label="By Status">
              <option value="GREEN">Stable Baseline</option>
              <option value="YELLOW">Nurse Triage Review</option>
              <option value="AMBER">Unresponsive Outreach</option>
              <option value="RED">Critical 911 Flag</option>
            </optgroup>
          </select>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search MRN, name, language… (click a row to open chart)"
          className="w-80 rounded-sm border border-slate-300 bg-white px-2 py-1 text-xs focus:border-blue-600 focus:outline-none"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-y border-slate-300 bg-slate-100 text-[11px] text-slate-600 uppercase">
            <tr>
              {['MRN', 'Patient Name', 'Delivery / Acuity', 'PPD', 'Language', 'Last Contact', 'Vitals', 'Triage Status'].map((h) => (
                <th key={h} className="px-3 py-1.5 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeRows.map((p, i) => renderRow(p, i))}
            {stableRows.length > 0 && (
              <tr className="border-b border-slate-200 bg-emerald-50/50">
                <td colSpan={8} className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setStableExpanded((v) => !v)}
                    className="flex w-full items-center justify-between text-left text-xs font-semibold text-emerald-900 hover:text-emerald-700"
                  >
                    <span className="flex items-center gap-1.5">
                      {showStableRows ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      {stableRows.length} Mother{stableRows.length === 1 ? '' : 's'} Recovering Normally — 0 Actions Required
                    </span>
                    <span className="rounded-sm border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {showStableRows ? 'Collapse Stable Rows' : 'Expand Stable Cohort'}
                    </span>
                  </button>
                </td>
              </tr>
            )}
            {showStableRows && stableRows.map((p, i) => renderRow(p, i))}
            {rows.length === 0 && (
              <tr><td colSpan={8} className="px-3 py-4 text-center text-slate-400">No matching patients</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
