import type { Patient } from '../types'

export function MetricsStrip({ census }: { census: Patient[] }) {
  const count = (s: Patient['status']) => census.filter((p) => p.status === s).length
  const cards = [
    { label: 'Total Discharged Cohort', value: census.length, unit: 'Patients', pill: null, cls: 'border-slate-200 bg-white', num: 'text-slate-900', pillCls: '' },
    { label: 'Stable Baseline (Normal)', value: count('GREEN'), unit: 'Green', pill: 'Automated Surveillance Active', cls: 'border-emerald-200 bg-emerald-50', num: 'text-emerald-700', pillCls: 'bg-emerald-100 text-emerald-800' },
    { label: 'Attention Required', value: count('YELLOW'), unit: 'Yellow', pill: 'Nurse Triage Review', cls: 'border-yellow-300 bg-yellow-50', num: 'text-yellow-800', pillCls: 'bg-yellow-200 text-yellow-900' },
    { label: 'Missed Check-in / Outreach', value: count('AMBER'), unit: 'Amber', pill: 'Hour 8 Outreach', cls: 'border-orange-200 bg-orange-50', num: 'text-orange-700', pillCls: 'bg-orange-100 text-orange-800' },
    {
      label: 'Critical Emergency',
      value: count('RED'),
      unit: 'Red',
      pill: count('RED') > 0 ? 'Immediate Escalation' : 'None Active',
      cls: count('RED') > 0 ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-white',
      num: count('RED') > 0 ? 'text-red-700' : 'text-slate-900',
      pillCls: count('RED') > 0 ? 'bg-red-200 text-red-900' : 'bg-slate-100 text-slate-600',
    },
  ]
  return (
    <section aria-label="Ward metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className={`rounded-xl border p-3.5 ${c.cls}`}>
          <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            {c.label}
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className={`text-3xl font-extrabold tabular-nums ${c.num}`}>{c.value}</span>
            <span className="text-sm font-medium text-slate-500">{c.unit}</span>
          </div>
          {c.pill && (
            <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.pillCls}`}>
              {c.pill}
            </span>
          )}
        </div>
      ))}
    </section>
  )
}
