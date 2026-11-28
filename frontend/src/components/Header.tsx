import type { ReactNode } from 'react'
import { Activity } from 'lucide-react'
import type { ConnectionState } from '../types'
import { liveEndpoint } from '../services/api'

export type Tab = 'all' | 'active' | 'normal' | 'GREEN' | 'YELLOW' | 'AMBER' | 'RED'

interface Props {
  connection: ConnectionState | null
  /** Right-aligned slot (profile menu). */
  children?: ReactNode
}

export function Header({ connection, children }: Props) {
  const feed =
    connection === 'connected'
      ? { dot: 'bg-stable-dot', text: `Live SMS feed${liveEndpoint ? ` · ${liveEndpoint}` : ''}` }
      : connection === 'mock'
        ? { dot: 'bg-review-dot', text: 'Mock demo data, no live feed' }
        : connection === 'disconnected'
          ? { dot: 'bg-crit-dot', text: 'Feed disconnected, reconnecting' }
          : { dot: 'bg-slate-300', text: 'Connecting…' }

  return (
    <header className="border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-3 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-ui bg-primary">
            <Activity className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-semibold">Companion Loop</div>
            <div className="truncate text-xs text-slate-300">
              L&amp;D Postpartum Unit (East Wing) · Post-discharge triage
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden items-center gap-2 text-xs text-slate-200 md:inline-flex" role="status">
            <span aria-hidden className={`h-2 w-2 rounded-full ${feed.dot}`} />
            {feed.text}
          </span>
          {children}
        </div>
      </div>
    </header>
  )
}
