import { ArrowLeft } from 'lucide-react'
import type { Patient } from '../types'
import { getSummary, getThread } from '../data/threads'

export function PatientDetail({ patient, onBack }: { patient: Patient; onBack: () => void }) {
  const thread = getThread(patient)
  const summary = getSummary(patient)
  const tone =
    patient.status === 'RED' ? 'border-red-300 bg-red-50'
    : patient.status === 'YELLOW' ? 'border-amber-300 bg-amber-50'
    : patient.status === 'AMBER' ? 'border-orange-300 bg-orange-50'
    : 'border-emerald-300 bg-emerald-50'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 border border-slate-300 bg-white px-3 py-2 text-xs shadow-sm">
        <button type="button" onClick={onBack} className="flex items-center gap-1 rounded-sm border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Worklist
        </button>
        <b className="text-sm">{patient.name}</b>
        <span className="font-mono">MRN: {patient.id}</span>
        {patient.dob && <span className="font-mono">DOB: {patient.dob}</span>}
        <span>POD: Day {patient.postpartumDay} ({patient.delivery})</span>
        <span>Language: {patient.language}</span>
        <span className="font-mono">{patient.temp === null ? 'Temp: —' : `Temp: ${patient.temp.toFixed(1)}°C`}</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[400px_1fr]">
        {/* Phone mockup with the real text record */}
        <section aria-label="Text message record" className="flex justify-center border border-slate-300 bg-white p-4 shadow-sm">
          <div className="flex h-[640px] w-[320px] flex-col overflow-hidden rounded-[2rem] border-[6px] border-slate-800 bg-white">
            <div className="bg-slate-100 px-4 pt-3 pb-2 text-center text-xs">
              <div className="mx-auto mb-1 h-1.5 w-16 rounded-full bg-slate-800" />
              <div className="font-bold">Companion Loop</div>
              <div className="text-[10px] text-slate-500">Text Message • {patient.name}</div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-white px-3 py-3">
              {thread.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.from === 'patient' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-[12px] leading-snug ${m.from === 'patient' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-900'}`}>
                    {m.native && <div className="mb-1 border-b border-white/30 pb-1 font-medium">{m.native}</div>}
                    {m.text}
                  </div>
                  <span className="mt-0.5 px-1 text-[9px] text-slate-400">{m.time}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI-generated summary */}
        <section aria-label="Summary" className="self-start border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-bold tracking-wider text-slate-600 uppercase">
            AI-Generated Summary
          </div>
          <div className="space-y-3 p-4 text-sm">
            <div className={`border px-3 py-2 font-semibold ${tone}`}>{summary.headline}</div>
            <ul className="list-disc space-y-1.5 pl-5 text-slate-800">
              {summary.points.map((pt) => <li key={pt}>{pt}</li>)}
            </ul>
            <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
              Auto-formatted from the text record for nurse convenience. Descriptive only — not a diagnosis. Triage status is set by the rules engine and clinical judgement stays with the nurse. Mock Demo Data Only.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
