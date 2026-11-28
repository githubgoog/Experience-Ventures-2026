import type { ConnectionState, Patient } from '../types'
import { liveEndpoint } from '../services/api'

export type Tab = 'all' | 'active' | 'normal' | 'GREEN' | 'YELLOW' | 'AMBER' | 'RED'

interface Props {
  connection: ConnectionState
  census: Patient[]
  tab: Tab
  onTab: (t: Tab) => void
  lastRefresh: Date
  autoRefresh: boolean
}

export function Header({ connection, census, tab, onTab, lastRefresh, autoRefresh }: Props) {
  const active = census.filter((p) => p.status !== 'GREEN').length
  const tabs: [Tab, string][] = [
    ['all', `All Discharged (${census.length})`],
    ['active', `Active Triage (${active})`],
    ['normal', `Normal Baseline (${census.length - active})`],
  ]
  const feed =
    connection === 'connected'
      ? { dot: 'text-emerald-400', text: `Live Feed Active${liveEndpoint ? ` (${liveEndpoint})` : ''}` }
      : connection === 'mock'
        ? { dot: 'text-amber-400', text: 'Mock Demo Data — No Live Feed' }
        : { dot: 'text-red-400', text: 'Feed Disconnected — Reconnecting' }

  return (
    <header className="bg-slate-900 text-white">
      <div className="grid grid-cols-1 items-center gap-2 px-4 py-2 text-xs lg:grid-cols-[1fr_auto_1fr]">
        <div>
          <div className="font-bold">
            Companion Loop <span className="font-normal text-slate-400">| L&amp;D Postpartum Unit (East Wing)</span>
          </div>
          <div className="text-[11px] text-slate-400">Worklists &gt; Post-Discharge Triage &amp; Outreach</div>
        </div>
        <label className="flex items-center justify-center gap-2">
          <span className="text-[11px] text-slate-400">Patient List:</span>
          <select
            value={tab}
            onChange={(e) => onTab(e.target.value as Tab)}
            className="rounded-sm border border-blue-400 bg-blue-700 px-3 py-1 text-xs font-semibold text-white focus:outline-none"
          >
            {tabs.map(([k, label]) => (
              <option key={k} value={k} className="bg-white text-slate-900">{label}</option>
            ))}
            <optgroup label="By Status" className="bg-white text-slate-900">
              <option value="GREEN">Stable Baseline</option>
              <option value="YELLOW">Nurse Triage Review</option>
              <option value="AMBER">Unresponsive Outreach</option>
              <option value="RED">Critical 911 Flag</option>
            </optgroup>
          </select>
        </label>
        <div className="text-left lg:text-right">
          <div className="font-mono text-[11px]">
            <span className={feed.dot}>●</span> {feed.text}
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Last Refresh: {lastRefresh.toLocaleTimeString([], { hour12: false })} | Auto-Refresh:{' '}
            {autoRefresh ? '15s' : 'off (mock)'}
          </div>
        </div>
      </div>
    </header>
  )
}
