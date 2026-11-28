import { Activity } from 'lucide-react'
import type { ConnectionState, Patient } from '../types'

export function Header({
  connection,
  census,
}: {
  connection: ConnectionState
  census: Patient[]
}) {
  const badge =
    connection === 'connected'
      ? { dot: 'bg-emerald-400', text: '● Live Cellular Telemetry Connected', cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40', pulse: true }
      : connection === 'mock'
        ? { dot: 'bg-amber-400', text: '● Mock Demo Data — No Live Feed', cls: 'bg-amber-500/15 text-amber-300 ring-amber-500/40', pulse: false }
        : { dot: 'bg-red-400', text: '● Telemetry Disconnected — Reconnecting', cls: 'bg-red-500/15 text-red-300 ring-red-500/40', pulse: false }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-6 py-3 text-white">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-slate-950">
          <Activity className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg leading-tight font-bold tracking-tight">
            Companion Loop{' '}
            <span className="font-medium text-slate-400">| Maternity &amp; Perinatal Ward</span>
          </h1>
          <p className="text-xs text-slate-400">
            Post-Discharge Perinatal Surveillance • Maternity &amp; Newborn Unit
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badge.cls} ${badge.pulse ? 'animate-pulse' : ''}`}
        >
          {badge.text}
        </span>
        <span className="text-slate-300">
          Shift A • Active Census:{' '}
          <span className="font-bold text-white">{census.length} Patients</span>
        </span>
      </div>
    </header>
  )
}
