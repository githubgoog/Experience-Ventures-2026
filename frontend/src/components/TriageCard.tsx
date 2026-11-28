import type { Alert, Patient } from '../types'
import { Dot } from './MetricsStrip'

const TOP = {
  RED: { bar: 'bg-red-50 border-red-300', tag: '[CRITICAL — IMMEDIATE ESCALATION]', dot: 'bg-red-600' },
  YELLOW: { bar: 'bg-amber-50 border-amber-200', tag: '[NURSE REVIEW REQUIRED]', dot: 'bg-yellow-400' },
  AMBER: { bar: 'bg-orange-50 border-orange-200', tag: '[OUTREACH]', dot: 'bg-orange-500' },
} as const

const btn = 'rounded-sm border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50'

interface Props {
  alert: Alert
  patient: Patient
  isNew: boolean
  onAcknowledge: (id: string) => void
  onCall: (patient: Patient, withInterpreter: boolean) => void
  onOpenChart: (patientId: string) => void
  onAction: (message: string) => void
}

export function TriageCard({
  alert,
  patient,
  isNew,
  onAcknowledge,
  onCall,
  onOpenChart,
  onAction,
}: Props) {
  const t = TOP[alert.status]
  const pod = alert.badges.find((b) => b.startsWith('POD')) ?? `POD: Day ${patient.postpartumDay}`
  const mock = (label: string) => onAction(`${label} — ${patient.name} (mock action)`)

  return (
    <article
      className={`border border-slate-300 bg-white shadow-sm ${isNew ? 'animate-slide-in' : ''} ${alert.acknowledged ? 'opacity-60' : ''}`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs ${t.bar}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-bold"><Dot c={t.dot} />{t.tag}</span>
          <b className="text-sm">{patient.name}</b>
          <span className="font-mono">MRN: {patient.id}</span>
          {patient.dob && <span className="font-mono">DOB: {patient.dob}</span>}
          <span>{pod}</span>
          {alert.acknowledged && <span className="rounded-sm bg-slate-700 px-1.5 text-white">Acknowledged</span>}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">
            Language: {patient.language}
            {alert.interpreterLanguage && alert.status !== 'AMBER' ? ' [Interpreter Flagged]' : ''}
          </span>
          <span className="text-slate-500">Received: {isNew ? 'just now' : 'recently'}</span>
        </div>
      </div>

      <div className="space-y-2 bg-white p-3 text-xs">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {alert.telemetry.map((v) => (
            <span key={v} className={`font-mono ${v.includes('Flag') ? 'font-bold text-amber-800' : ''}`}>
              {v}
            </span>
          ))}
        </div>

        {alert.sbar ? (
          <div className="space-y-0.5 border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-800">
            <div><b>S:</b> {alert.sbar.situation}</div>
            <div><b>B:</b> {alert.sbar.background}</div>
            <div><b>A:</b> {alert.sbar.assessment}</div>
            <div><b>R:</b> {alert.sbar.recommendation}</div>
          </div>
        ) : (
          <p className="text-slate-700">{alert.summary}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onCall(
                  patient,
                  alert.primaryAction.kind === 'interpreter' ||
                    !!alert.interpreterLanguage,
                )
              }
              className="rounded-sm bg-blue-700 px-3 py-1 text-xs font-medium text-white shadow-sm hover:bg-blue-800"
            >
              📞 {alert.primaryAction.label}
            </button>
            {alert.secondaryActions?.map((a) => (
              <button key={a} type="button" onClick={() => mock(a)} className={btn}>{a}</button>
            ))}
            {alert.sbar && (
              <button type="button" onClick={() => onOpenChart(patient.id)} className={btn}>
                📋 Chart Review / Vitals Flowsheet
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={alert.acknowledged}
            onClick={() => onAcknowledge(alert.id)}
            className={`${btn} disabled:opacity-50`}
          >
            ✓ Acknowledge &amp; Assign to Self
          </button>
        </div>
      </div>
    </article>
  )
}
