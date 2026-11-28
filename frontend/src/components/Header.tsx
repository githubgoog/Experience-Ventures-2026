import type { ConnectionState, Patient } from '../types'
import { liveEndpoint } from '../services/api'

export type Tab = 'all' | 'active' | 'normal'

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
        <nav className="flex gap-1" aria-label="Census filter">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => onTab(k)}
              className={`rounded-sm border px-3 py-1 font-semibold ${
                tab === k
                  ? 'border-blue-400 bg-blue-700 text-white'
                  : 'border-slate-600 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              [ {label} ]
            </button>
          ))}
        </nav>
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
