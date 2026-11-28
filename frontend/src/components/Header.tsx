import type { ConnectionState } from '../types'
import { liveEndpoint } from '../services/api'

export type Tab = 'all' | 'active' | 'normal' | 'GREEN' | 'YELLOW' | 'AMBER' | 'RED'

interface Props {
  connection: ConnectionState
  lastRefresh: Date
  autoRefresh: boolean
}

export function Header({ connection, lastRefresh, autoRefresh }: Props) {
  const feed =
    connection === 'connected'
      ? { dot: 'text-emerald-400', text: `Live Feed Active${liveEndpoint ? ` (${liveEndpoint})` : ''}` }
      : connection === 'mock'
        ? { dot: 'text-amber-400', text: 'Mock Demo Data — No Live Feed' }
        : { dot: 'text-red-400', text: 'Feed Disconnected — Reconnecting' }

  return (
    <header className="bg-slate-900 text-white">
      <div className="grid grid-cols-1 items-center gap-2 px-4 py-2 text-xs lg:grid-cols-[1fr_auto]">
        <div>
          <div className="font-bold">
            MaternaTrack <span className="font-normal text-slate-400">| MEDITECH Expanse • L&amp;D Postpartum Unit</span>
          </div>
          <div className="text-[11px] text-slate-400">Worklists &gt; Post-Discharge Triage &amp; Outreach</div>
        </div>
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
