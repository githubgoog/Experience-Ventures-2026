import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Patient } from '../types'

const PILL = {
  GREEN: { text: 'Stable', cls: 'bg-emerald-100 text-emerald-800' },
  YELLOW: { text: 'Review', cls: 'bg-yellow-200 text-yellow-900' },
  AMBER: { text: 'Outreach', cls: 'bg-orange-200 text-orange-900' },
  RED: { text: 'Critical', cls: 'bg-red-600 text-white' },
} as const

export function CensusTable({
  census,
  flashIds,
}: {
  census: Patient[]
  flashIds: Set<string>
}) {
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return census
    return census.filter((p) =>
      [p.id, p.name, p.language, p.delivery, p.status].some((v) => v.toLowerCase().includes(needle)),
    )
  }, [census, q])

  return (
    <section aria-label="Full ward census" className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
        <h2 className="text-sm font-bold tracking-wider text-slate-600 uppercase">
          Full Ward Census ({census.length} Patients)
        </h2>
        <label className="relative">
          <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ID, name, language…"
            className="w-64 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-3 pl-8 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] tracking-wider text-slate-500 uppercase">
            <tr>
              {['Patient ID', 'Patient Name', 'Delivery Type', 'Postpartum Day', 'Language', 'Last Check-in', 'Recorded Temp', 'Status'].map((h) => (
                <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} className={flashIds.has(p.id) ? 'animate-row-flash' : 'hover:bg-slate-50'}>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{p.id}</td>
                <td className="px-4 py-2 font-semibold text-slate-900">{p.name}</td>
                <td className="px-4 py-2 text-slate-700">{p.delivery}</td>
                <td className="px-4 py-2 text-slate-700">Day {p.postpartumDay}</td>
                <td className="px-4 py-2 text-slate-700">{p.language}</td>
                <td className="px-4 py-2 text-slate-700">{p.lastCheckIn}</td>
                <td className="px-4 py-2 tabular-nums text-slate-700">
                  {p.temp === null ? '—' : `${p.temp.toFixed(1)}°C`}
                </td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${PILL[p.status].cls}`}>
                    {PILL[p.status].text}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-400">No matching patients</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
