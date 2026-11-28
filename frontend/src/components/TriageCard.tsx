import { useState } from 'react'
import type { Alert, Patient } from '../types'
import { Dot } from './MetricsStrip'
import { LIVE_PATIENT_PHONE } from '../services/api'
import { SmsThreadModal } from './SmsThreadModal'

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
  onResolve: (id: string) => void
  onOpenChart: (patientId: string) => void
  onAction: (message: string) => void
}

export function TriageCard({
  alert,
  patient,
  isNew,
  onAcknowledge,
  onResolve,
  onOpenChart,
  onAction,
}: Props) {
  const t = TOP[alert.status]
  const pod = alert.badges.find((b) => b.startsWith('POD')) ?? `POD: Day ${patient.postpartumDay}`
  const mock = (label: string) => onAction(`${label} — ${patient.name} (mock action)`)
  const isLive = alert.id.startsWith('sms-')
  const [threadOpen, setThreadOpen] = useState(false)

  return (
    <article
      className={`border border-slate-300 bg-white shadow-sm ${isNew ? 'animate-slide-in' : ''} ${alert.acknowledged ? 'opacity-60' : ''}`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs ${t.bar}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {isLive && (
            <span className="rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              ● LIVE
            </span>
          )}
          <span className="font-bold"><Dot c={t.dot} />{t.tag}</span>
          <b className="text-sm">{patient.name}</b>
          <span className="font-mono">MRN: {patient.id}</span>
          {patient.dob && <span className="font-mono">DOB: {patient.dob}</span>}
          <span>{pod}</span>
          {alert.sla && (
            <span className="rounded-sm border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800">
              {alert.sla}
            </span>
          )}
          {alert.acknowledged && (
            <span className="rounded-sm bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Assigned: {alert.assignedTo ?? 'Self'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">
            Language: {patient.language}
            {alert.interpreterLanguage && alert.status !== 'AMBER' ? ' [Interpreter Flagged]' : ''}
          </span>
          <span className="text-slate-500">
            Received:{' '}
            {isNew
              ? 'just now'
              : isLive
                ? new Date(alert.raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'recently'}
          </span>
        </div>
      </div>

      <div className="space-y-2 bg-white p-3 text-xs">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {alert.telemetry.map((v) => (
            <span key={v} className={`font-mono ${v.includes('Flag') ? 'font-bold text-amber-800' : ''}`}>
              {v}
            </span>
          ))}
          {alert.tempTrend && (
            <span className="font-mono font-semibold text-blue-800">
              Trend: {alert.tempTrend}
            </span>
          )}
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
              onClick={() => (isLive ? setThreadOpen(true) : onOpenChart(patient.id))}
              className="rounded-sm bg-blue-700 px-3 py-1 text-xs font-medium text-white shadow-sm hover:bg-blue-800"
            >
              {isLive ? '💬 SMS Thread (Live)' : <>📋 Chart Review &amp; SMS Thread</>}
            </button>
            {isLive && (
              <button type="button" onClick={() => onOpenChart(patient.id)} className={btn}>
                📋 Chart Review
              </button>
            )}
            {alert.secondaryActions?.map((a) => (
              <button key={a} type="button" onClick={() => mock(a)} className={btn}>{a}</button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={alert.acknowledged}
              onClick={() => onAcknowledge(alert.id)}
              className={`${btn} disabled:opacity-50`}
            >
              ✓ Acknowledge &amp; Assign to Self
            </button>
            <button
              type="button"
              onClick={() => onResolve(alert.id)}
              className="rounded-sm border border-emerald-600 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Resolve / Close
            </button>
          </div>
        </div>
      </div>
      {threadOpen && (
        <SmsThreadModal
          patient={patient}
          phone={LIVE_PATIENT_PHONE}
          onClose={() => setThreadOpen(false)}
        />
      )}
    </article>
  )
}
