import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { Alert, Patient } from '../types'
import { Dot } from './MetricsStrip'
import { api, patientSmsPhone } from '../services/api'
import { SmsThreadModal } from './SmsThreadModal'

const TOP = {
  RED: { bar: 'bg-red-50 border-red-300', tag: '[CRITICAL — IMMEDIATE ESCALATION]', dot: 'bg-red-600' },
  YELLOW: { bar: 'bg-amber-50 border-amber-200', tag: '[NURSE REVIEW REQUIRED]', dot: 'bg-yellow-400' },
  AMBER: { bar: 'bg-orange-50 border-orange-200', tag: '[ADMIN OUTREACH]', dot: 'bg-orange-500' },
} as const

const btn = 'rounded-sm border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50'

interface Props {
  alert: Alert
  patient: Patient
  isNew: boolean
  onToggleClaim: (id: string) => void
  onResolve: (id: string) => void
  onOpenChart: (patientId: string) => void
  onAction: (message: string) => void
}

function formatWaitTime(raisedAt: number, now: number, lastCheckIn: string, isLive: boolean): string {
  const clock = isLive
    ? new Date(raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : lastCheckIn.replace(/^Today\s+/, '')
  const mins = Math.max(0, Math.floor((now - raisedAt) / 60_000))
  const wait = mins < 1 ? '<1m' : mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`
  return `${clock} • Waiting ${wait}`
}

export function TriageCard({
  alert,
  patient,
  isNew,
  onToggleClaim,
  onResolve,
  onOpenChart,
  onAction,
}: Props) {
  const t = TOP[alert.status]
  const ppd =
    alert.badges.find((b) => b.startsWith('PPD') || b.startsWith('POD'))?.replace('POD:', 'PPD:') ??
    `PPD: Day ${patient.postpartumDay}`
  const mock = (label: string) => onAction(`${label} — ${patient.name} (mock action)`)
  const isLive = api.mode === 'live' && alert.id.startsWith('sms-')
  const [threadOpen, setThreadOpen] = useState(false)
  const [copiedPhone, setCopiedPhone] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const copyPhone = () => {
    navigator.clipboard?.writeText(patient.phone).catch(() => {})
    setCopiedPhone(true)
    window.setTimeout(() => setCopiedPhone(false), 1800)
  }

  return (
    <article
      className={`border border-slate-300 bg-white shadow-sm ${isNew ? 'animate-slide-in' : ''}`}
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
          <span className="font-mono tabular-nums">MRN: {patient.id}</span>
          {patient.dob && <span>DOB: <span className="font-mono tabular-nums">{patient.dob}</span></span>}
          <span>{ppd}</span>
          {alert.sla && (
            <span className="rounded-sm border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-800">
              {alert.sla}
            </span>
          )}
          {alert.assignedTo && (
            <span className="rounded-sm bg-blue-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              In Progress • Assigned: {alert.assignedTo}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold">
            Language: {patient.language}
            {patient.language !== 'English' ? ' [Lingotec OPI]' : ''}
          </span>
          <span className="font-mono text-[11px] font-medium text-slate-600 tabular-nums">
            {formatWaitTime(alert.raisedAt, now, patient.lastCheckIn, isLive)}
          </span>
        </div>
      </div>

      {/* Desk Phone + Callback Window Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-600">Desk Phone Target:</span>
          <span className="font-mono font-bold text-slate-900 tabular-nums">{patient.phone}</span>
          <button
            type="button"
            onClick={copyPhone}
            className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            {copiedPhone ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
            {copiedPhone ? 'Copied' : 'Copy'}
          </button>
          <span className="rounded-sm border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {patient.callbackPreference}
          </span>
        </div>
        <span className="text-[11px] font-medium text-slate-600">{patient.prescribedMed}</span>
      </div>

      <div className="space-y-2 bg-white p-3 text-xs">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {alert.telemetry.map((v) => (
            <span key={v} className={v.includes('Flag') ? 'font-bold text-amber-800' : 'text-slate-800'}>
              {v}
            </span>
          ))}
          {alert.tempTrend && (
            <span className="font-semibold text-blue-800">
              Trend: <span className="font-mono tabular-nums">{alert.tempTrend}</span>
            </span>
          )}
        </div>

        {alert.sbar ? (
          <div className="space-y-1 border border-slate-200 bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-800">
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
              onClick={() => onToggleClaim(alert.id)}
              className={`rounded-sm border px-3 py-1 text-xs font-semibold ${
                alert.assignedTo
                  ? 'border-blue-700 bg-blue-50 text-blue-900 hover:bg-blue-100'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {alert.assignedTo ? 'In Progress (Unclaim)' : 'Claim / In Progress'}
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
          phone={patientSmsPhone(patient.id)}
          onClose={() => setThreadOpen(false)}
        />
      )}
    </article>
  )
}
