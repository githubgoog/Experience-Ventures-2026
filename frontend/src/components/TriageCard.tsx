import { useState } from 'react'
import { AlertTriangle, Check, FileText, Languages, MessageSquare, Send } from 'lucide-react'
import type { Alert, Patient } from '../types'
import { LIVE_PATIENT_PHONE } from '../services/api'
import { SmsThreadModal } from './SmsThreadModal'
import { BTN, LABEL, STATUS, StatusChip } from '../ui/status'

interface Props {
  alert: Alert
  patient: Patient
  isNew: boolean
  onAcknowledge: (id: string) => void
  onOpenChart: (patientId: string) => void
  onAction: (message: string) => void
}

const clean = (t: string) => t.replace(/⚠️\s*/g, '').trim()

/** The one reading a nurse should see first: reported temp, else the first telemetry line. */
function keyVital(a: Alert): { label: string; value: string; rest: string[] } {
  if (a.reportedTemp != null) {
    return {
      label: 'Reported temp',
      value: `${a.reportedTemp.toFixed(1)}°C`,
      rest: a.telemetry.filter((t) => !/reported temp/i.test(t)),
    }
  }
  const [first = '', ...rest] = a.telemetry
  const m = clean(first).match(/^([^:]+):\s*(.+?)(\s+reported)?$/i)
  if (m) return { label: m[3] ? `${m[1]} (reported)` : m[1], value: m[2], rest }
  return { label: 'Signal', value: clean(first) || '—', rest }
}

export function TriageCard({ alert, patient, isNew, onAcknowledge, onOpenChart, onAction }: Props) {
  const s = STATUS[alert.status]
  const pod = (alert.badges.find((b) => b.startsWith('POD')) ?? `POD: Day ${patient.postpartumDay}`).replace(
    /^POD:\s*/,
    'POD ',
  )
  const mock = (label: string) => onAction(`${label} — ${patient.name} (mock action)`)
  const isLive = alert.id.startsWith('sms-')
  const [threadOpen, setThreadOpen] = useState(false)
  const vital = keyVital(alert)
  const interpreter = !!alert.interpreterLanguage && alert.status !== 'AMBER'
  const received = isNew
    ? 'Just now'
    : isLive
      ? new Date(alert.raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'recently'

  return (
    <article
      aria-label={`${s.label}: ${patient.name}`}
      className={`overflow-hidden rounded-ui border bg-surface ${s.border} ${isNew ? 'animate-slide-in' : ''} ${
        alert.acknowledged ? 'opacity-60' : ''
      }`}
    >
      {/* Header: status, who, where */}
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-3 py-2 ${s.band}`}>
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <StatusChip status={alert.status} variant="solid" />
          <h3 className="text-lg leading-tight font-semibold text-ink">{patient.name}</h3>
          <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-2">
            <span className="font-mono text-[13px]">{patient.id}</span>
            <span>{pod}</span>
            <span className="inline-flex items-center gap-1">
              {patient.language}
              {interpreter && (
                <span className="inline-flex items-center gap-1 rounded-ui border border-line bg-surface px-1.5 py-px text-xs font-medium text-ink-2">
                  <Languages className="h-3 w-3" aria-hidden />
                  Interpreter
                </span>
              )}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {isLive && (
            <span className="inline-flex items-center gap-1 rounded-ui bg-live px-1.5 py-0.5 text-xs font-bold tracking-wider text-white">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
              LIVE
            </span>
          )}
          {alert.acknowledged && (
            <span className="rounded-ui bg-slate-700 px-1.5 py-0.5 text-xs font-semibold text-white">Acknowledged</span>
          )}
          <span className={`font-medium ${s.fg}`}>{s.action}</span>
          <span className="text-muted">
            Received <span className="tabular">{received}</span>
          </span>
        </div>
      </div>

      {/* Body: key vital | handoff */}
      <div className="grid gap-x-5 gap-y-2 px-3 py-2.5 md:grid-cols-[minmax(170px,230px)_minmax(0,1fr)]">
        <div>
          <div className={LABEL}>{vital.label}</div>
          <div
            className={`tabular mt-0.5 leading-tight font-bold text-ink ${
              /\d/.test(vital.value) && vital.value.length <= 12 ? 'text-xl' : 'text-base'
            }`}
          >
            {vital.value}
          </div>
          {vital.rest.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 text-sm text-ink-2">
              {vital.rest.map((v) => {
                const flag = /flag/i.test(v)
                return (
                  <li key={v} className={`flex items-start gap-1 ${flag ? 'font-semibold text-review-fg' : ''}`}>
                    {flag && <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />}
                    {clean(v).replace(/^Flag:\s*/i, '')}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {alert.sbar ? (
          <dl className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 gap-y-1 border-line-soft text-sm leading-snug text-ink md:border-l md:pl-5">
            {(
              [
                ['S', 'Situation', alert.sbar.situation],
                ['B', 'Background', alert.sbar.background],
                ['A', 'Assessment', alert.sbar.assessment],
                ['R', 'Recommendation', alert.sbar.recommendation],
              ] as const
            ).map(([k, title, v]) => (
              <div key={k} className="contents">
                <dt className="font-bold text-muted" title={title}>
                  {k}
                  <span className="sr-only"> ({title})</span>
                </dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-ink md:border-l md:border-line-soft md:pl-5">{alert.summary}</p>
        )}
      </div>

      {/* Actions: one primary, quieter secondaries */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft bg-subtle px-3 py-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => (isLive ? setThreadOpen(true) : onOpenChart(patient.id))}
            className={BTN.primary}
          >
            {isLive ? (
              <>
                <MessageSquare className="h-4 w-4" aria-hidden /> SMS thread (live)
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" aria-hidden /> Chart review &amp; SMS thread
              </>
            )}
          </button>
          {isLive && (
            <button type="button" onClick={() => onOpenChart(patient.id)} className={BTN.secondary}>
              <FileText className="h-4 w-4" aria-hidden /> Chart review
            </button>
          )}
          {alert.secondaryActions?.map((a) => (
            <button key={a} type="button" onClick={() => mock(a)} className={BTN.secondary}>
              <Send className="h-4 w-4" aria-hidden /> {a}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={alert.acknowledged}
          onClick={() => onAcknowledge(alert.id)}
          className={BTN.secondary}
        >
          <Check className="h-4 w-4" aria-hidden />
          {alert.acknowledged ? 'Acknowledged' : 'Acknowledge & assign to self'}
        </button>
      </div>
      {threadOpen && (
        <SmsThreadModal patient={patient} phone={LIVE_PATIENT_PHONE} onClose={() => setThreadOpen(false)} />
      )}
    </article>
  )
}
