import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './services/api'
import type { Alert, ConnectionState, LiveUpdate, Patient } from './types'
import { Header } from './components/Header'
import { MetricsStrip } from './components/MetricsStrip'
import { TriageCard } from './components/TriageCard'
import { CensusTable } from './components/CensusTable'

const PRIORITY = { RED: 0, YELLOW: 1, AMBER: 2 } as const

export default function App() {
  const [census, setCensus] = useState<Patient[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [connection, setConnection] = useState<ConnectionState>('disconnected')
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set())
  const [newAlertIds, setNewAlertIds] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const applyUpdate = useCallback((u: LiveUpdate) => {
    setCensus((prev) =>
      prev.some((p) => p.id === u.patient.id)
        ? prev.map((p) => (p.id === u.patient.id ? u.patient : p))
        : [...prev, u.patient],
    )
    setFlashIds((s) => new Set(s).add(u.patient.id))
    window.setTimeout(
      () => setFlashIds((s) => { const n = new Set(s); n.delete(u.patient.id); return n }),
      3000,
    )
    const alert = u.alert
    if (alert) {
      setAlerts((prev) => [...prev.filter((a) => a.id !== alert.id), alert])
      setNewAlertIds((s) => new Set(s).add(alert.id))
      window.setTimeout(
        () => setNewAlertIds((s) => { const n = new Set(s); n.delete(alert.id); return n }),
        1500,
      )
    }
  }, [])

  useEffect(() => {
    api.getCensus().then(setCensus).catch((e) => setLoadError(String(e)))
    api.getAlerts().then(setAlerts).catch((e) => setLoadError(String(e)))
    return api.subscribe(applyUpdate, setConnection)
  }, [applyUpdate])

  const acknowledge = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)))
    api.acknowledge(id).catch(() => showToast('Acknowledge failed to sync'))
  }

  const queue = [...alerts].sort(
    (a, b) => PRIORITY[a.status] - PRIORITY[b.status] || b.raisedAt - a.raisedAt,
  )
  const byId = new Map(census.map((p) => [p.id, p]))

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Header connection={connection} census={census} />
      <main className="mx-auto max-w-[1600px] space-y-5 p-5">
        {loadError && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-800">
            Could not load data from the backend: {loadError}
          </div>
        )}
        <MetricsStrip census={census} />

        <section aria-label="Active clinical triage queue" className="space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-600 uppercase">
            Active Clinical Triage Queue
            <span className="ml-2 font-medium tracking-normal text-slate-400 normal-case">
              Only patients requiring nurse action
            </span>
          </h2>
          {queue.map((a) => {
            const p = byId.get(a.patientId)
            return p ? (
              <TriageCard
                key={a.id}
                alert={a}
                patient={p}
                isNew={newAlertIds.has(a.id)}
                onAcknowledge={acknowledge}
                onAction={showToast}
              />
            ) : null
          })}
          {queue.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No patients currently require nurse action.
            </div>
          )}
        </section>

        <CensusTable census={census} flashIds={flashIds} />

        <footer className="pb-16 text-center text-xs font-semibold tracking-wide text-slate-500">
          PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only
        </footer>
      </main>

      {api.mode === 'mock' && api.simulateIncomingText && (
        <button
          type="button"
          onClick={() => api.simulateIncomingText?.()}
          className="fixed right-4 bottom-4 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 shadow-lg hover:bg-slate-800"
        >
          Rehearsal (mock only): simulate Selam's text
        </button>
      )}
      {toast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  )
}
