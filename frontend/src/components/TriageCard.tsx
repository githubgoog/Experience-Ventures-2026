import { Check, FileText, Globe, PhoneCall } from 'lucide-react'
import type { Alert, Patient } from '../types'

const STYLE = {
  RED: { border: 'border-red-500', head: 'bg-red-600 text-white', pill: 'bg-white text-red-700' },
  YELLOW: { border: 'border-yellow-400', head: 'bg-yellow-50 text-slate-900', pill: 'bg-yellow-400 text-yellow-950' },
  AMBER: { border: 'border-orange-300', head: 'bg-orange-50 text-slate-900', pill: 'bg-orange-400 text-orange-950' },
} as const

interface Props {
  alert: Alert
  patient: Patient
  isNew: boolean
  onAcknowledge: (id: string) => void
  onAction: (message: string) => void
}

export function TriageCard({ alert, patient, isNew, onAcknowledge, onAction }: Props) {
  const s = STYLE[alert.status]
  const label = alert.status === 'AMBER' ? 'AMBER • OUTREACH' : `${alert.status} • NURSE REVIEW`
  const hero = !!alert.sbar

  return (
    <article
      className={`overflow-hidden rounded-2xl border-2 bg-white shadow-md ${s.border} ${isNew ? 'animate-slide-in' : ''} ${alert.acknowledged ? 'opacity-70' : ''}`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 ${s.head}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${s.pill}`}>
            {label}
          </span>
          <h3 className={`font-extrabold ${hero ? 'text-lg' : 'text-base'}`}>{patient.name}</h3>
          <span className="text-xs font-semibold opacity-70">{patient.id}</span>
          {alert.acknowledged && (
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-white">
              Acknowledged
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex flex-wrap gap-1.5">
          {alert.badges.map((b) => (
            <span
              key={b}
              className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                b.includes('Masked')
                  ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                  : b.startsWith('Language')
                    ? 'bg-indigo-100 text-indigo-900'
                    : 'bg-slate-100 text-slate-800'
              }`}
            >
              {b}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {alert.telemetry.map((t) => (
            <span key={t} className="rounded-full border border-slate-300 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {t}
            </span>
          ))}
        </div>

        {alert.sbar ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                ['S', 'Situation', alert.sbar.situation],
                ['B', 'Background', alert.sbar.background],
                ['A', 'Assessment', alert.sbar.assessment],
                ['R', 'Recommendation', alert.sbar.recommendation],
              ] as const
            ).map(([k, name, text]) => (
              <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-slate-600 uppercase">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-800 text-[11px] text-white">
                    {k}
                  </span>
                  {name}
                </div>
                <p className="text-sm leading-snug font-medium text-slate-900">{text}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-700">{alert.summary}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onAction(`${alert.primaryAction.label} — ${patient.name} (mock action)`)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 active:scale-95"
          >
            {alert.primaryAction.kind === 'interpreter' ? <Globe className="h-4 w-4" /> : <PhoneCall className="h-4 w-4" />}
            {alert.primaryAction.label}
          </button>
          <button
            type="button"
            disabled={alert.acknowledged}
            onClick={() => onAcknowledge(alert.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Acknowledge
          </button>
          <button
            type="button"
            onClick={() => onAction(`Patient Chart — ${patient.name} (mock action)`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <FileText className="h-4 w-4" />
            Patient Chart
          </button>
        </div>
      </div>
    </article>
  )
}
