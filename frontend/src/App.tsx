import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './services/api'
import type { Alert, LiveUpdate, Patient, PhoneMessage, Status } from './types'
import {
  CLINICIAN_PROFILES,
  DEFAULT_PREFS,
  type ClinicianProfile,
  type ProfilePreferences,
} from './data/auth'
import type { Tab } from './components/Header'
import { LoginScreen } from './components/LoginScreen'
import { ProfileMenu } from './components/ProfileMenu'
import { MetricsStrip } from './components/MetricsStrip'
import { TriageCard } from './components/TriageCard'
import { PatientDetail } from './components/PatientDetail'
import { CensusTable } from './components/CensusTable'
import { EnrollModal } from './components/EnrollModal'

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    ;[880, 1174.66].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = f
      o.connect(g)
      g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.18
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      o.start(t)
      o.stop(t + 0.55)
    })
  } catch {
    /* audio blocked until the page has had a click */
  }
}

const PRIORITY = { RED: 0, YELLOW: 1, AMBER: 2 } as const

export default function App() {
  const [census, setCensus] = useState<Patient[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set())
  const [newAlertIds, setNewAlertIds] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<{ msg: string; tone?: 'dark' | 'green' } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [enrollOpen, setEnrollOpen] = useState(false)
  // Mock rehearsal messages pushed into a patient's SMS thread (keyed by patient id).
  const [simThreads, setSimThreads] = useState<Record<string, PhoneMessage[]>>({})
  const [tab, setTab] = useState<Tab>('all')
  const [profile, setProfile] = useState<ClinicianProfile | null>(() => {
    try {
      const saved = sessionStorage.getItem('cl_profile_id')
      return saved ? (CLINICIAN_PROFILES.find((p) => p.id === saved) ?? null) : null
    } catch {
      return null
    }
  })
  const [lockedProfile, setLockedProfile] = useState<ClinicianProfile | null>(null)
  const [prefs, setPrefs] = useState<ProfilePreferences>(DEFAULT_PREFS)
  const chimeRef = useRef(prefs.chimeEnabled)
  chimeRef.current = prefs.chimeEnabled
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((msg: string, tone: 'dark' | 'green' = 'dark') => {
    setToast({ msg, tone })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const applyUpdate = useCallback((u: LiveUpdate) => {
    const pushed = u.messages
    if (pushed?.length) {
      setSimThreads((t) => ({ ...t, [u.patient.id]: [...(t[u.patient.id] ?? []), ...pushed] }))
    }
    if (u.faqDeflectedToast) {
      showToast(u.faqDeflectedToast, 'green')
      return
    }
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
      if (alert.status !== 'AMBER' && chimeRef.current) chime()
      setAlerts((prev) => [...prev.filter((a) => a.id !== alert.id), alert])
      setNewAlertIds((s) => new Set(s).add(alert.id))
      window.setTimeout(
        () => setNewAlertIds((s) => { const n = new Set(s); n.delete(alert.id); return n }),
        1500,
      )
    }
  }, [])

  const resetSimulation = useCallback(() => {
    api.getCensus().then(setCensus)
    api.getAlerts().then(setAlerts)
    setFlashIds(new Set())
    setNewAlertIds(new Set())
    setSimThreads({})
    showToast('Simulation reset to baseline')
  }, [showToast])

  useEffect(() => {
    const load = () => {
      api.getCensus().then((c) => { setCensus(c); setLoadError(null) }).catch((e) => setLoadError(String(e)))
      api.getAlerts().then(setAlerts).catch((e) => setLoadError(String(e)))
    }
    load()
    const poll = api.mode === 'live' ? window.setInterval(load, 15000) : undefined
    const unsub = api.subscribe(applyUpdate, () => {})
    return () => { window.clearInterval(poll); unsub() }
  }, [applyUpdate])

  const acknowledge = (id: string) => {
    const who = profile ? `${profile.name}, ${profile.credentials}` : 'Self'
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true, assignedTo: who } : a)),
    )
    api.acknowledge(id).catch(() => showToast('Acknowledge failed to sync'))
  }

  const resolveAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id))
    showToast('Triage case resolved and cleared from active queue')
  }

  const reclassifyPatient = (patientId: string, nextStatus: Status) => {
    const target = census.find((p) => p.id === patientId)
    if (!target || target.status === nextStatus) return

    setCensus((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, status: nextStatus } : p)),
    )

    if (nextStatus === 'GREEN') {
      setAlerts((prev) => prev.filter((a) => a.patientId !== patientId))
    } else {
      setAlerts((prev) => {
        const existing = prev.find((a) => a.patientId === patientId)
        if (existing) {
          return prev.map((a) =>
            a.patientId === patientId
              ? { ...a, status: nextStatus, raisedAt: Date.now(), acknowledged: false }
              : a,
          )
        }
        const manualAlert: Alert = {
          id: `AL-MAN-${patientId}`,
          patientId,
          status: nextStatus,
          raisedAt: Date.now(),
          badges: [
            `POD: Day ${target.postpartumDay} (${target.delivery})`,
            `Language: ${target.language}`,
            'Manual Clinician Designation',
          ],
          telemetry: [
            target.temp !== null ? `Recorded Temp: ${target.temp.toFixed(1)}°C` : 'Temp: —',
            `Designated ${nextStatus} by ${profile?.name ?? 'Clinician'}`,
          ],
          summary: `Manually designated as ${nextStatus} by ${profile?.name ?? 'clinician'}.`,
          interpreterLanguage: target.language !== 'English' ? target.language : undefined,
          primaryAction: {
            kind: target.language !== 'English' ? 'interpreter' : 'protocol',
            label:
              target.language !== 'English'
                ? `Launch ${target.language} Phone Encounter`
                : 'Review Clinical Protocol',
          },
          acknowledged: false,
        }
        return [manualAlert, ...prev]
      })
    }

    showToast(`${target.name} reclassified to ${nextStatus}`)
  }

  const queue = [...alerts].sort(
    (a, b) => PRIORITY[a.status] - PRIORITY[b.status] || b.raisedAt - a.raisedAt,
  )
  const byId = new Map(census.map((p) => [p.id, p]))

  const handleLogin = (p: ClinicianProfile) => {
    setProfile(p)
    setLockedProfile(null)
    try {
      sessionStorage.setItem('cl_profile_id', p.id)
    } catch {
      /* ignore storage errors */
    }
  }

  const handleLock = () => {
    setLockedProfile(profile)
    setProfile(null)
  }

  const handleLogout = () => {
    setLockedProfile(null)
    setProfile(null)
    try {
      sessionStorage.removeItem('cl_profile_id')
    } catch {
      /* ignore storage errors */
    }
  }

  if (!profile) {
    return <LoginScreen lockedProfile={lockedProfile} onLogin={handleLogin} />
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 p-3 pb-0">
        <div className="min-w-0 flex-1">
          <MetricsStrip census={census} tab={tab} onTab={(t) => { setTab(t); setSelectedId(null) }} />
        </div>
        <ProfileMenu
          profile={profile}
          prefs={prefs}
          onChangeProfile={handleLogin}
          onChangePrefs={setPrefs}
          onLock={handleLock}
          onLogout={handleLogout}
        />
      </div>
      <main className="mx-auto max-w-[1600px] space-y-3 p-3">
        {selectedId && byId.get(selectedId) ? (
          <PatientDetail
            patient={byId.get(selectedId)!}
            liveAlert={alerts
              .filter((a) => a.patientId === selectedId && a.id.startsWith('sms-'))
              .reduce<Alert | undefined>((n, a) => (!n || a.raisedAt > n.raisedAt ? a : n), undefined)}
            extraMessages={simThreads[selectedId]}
            clinicianLabel={`${profile.name}, ${profile.credentials}`}
            onReclassify={reclassifyPatient}
            onBack={() => setSelectedId(null)}
          />
        ) : (
          <>
        {loadError && (
          <div className="border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            Could not load data from the backend: {loadError}
          </div>
        )}

        <section aria-label="Active clinical triage queue" className="space-y-2">
          <h2 className="border-b border-slate-300 pb-1 text-xs font-bold tracking-wider text-slate-600 uppercase">
            Active Triage Worklist — High Priority (Action Required)
            <span className="ml-2 font-medium tracking-normal text-slate-400 normal-case">
              Exception-only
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
                onResolve={resolveAlert}
                onOpenChart={setSelectedId}
                onAction={showToast}
              />
            ) : null
          })}
          {queue.length === 0 && (
            <div className="border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
              No patients currently require nurse action.
            </div>
          )}
        </section>

        <CensusTable
          census={census.filter((p) =>
            tab === 'all' ? true : tab === 'active' ? p.status !== 'GREEN' : tab === 'normal' ? p.status === 'GREEN' : p.status === tab,
          )}
          allCensus={census}
          tab={tab}
          onTab={setTab}
          flashIds={flashIds}
          onSelect={setSelectedId}
          onOpenEnroll={() => setEnrollOpen(true)}
        />
          </>
        )}

        <footer className="pb-16 text-center text-xs font-semibold tracking-wide text-slate-500">
          PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only
        </footer>
      </main>

      {api.mode === 'mock' && api.simulateIncomingText && (
        <div className="fixed right-4 bottom-4 z-30 flex flex-wrap items-center gap-2">
          {api.simulateFaqDeflection && (
            <button
              type="button"
              onClick={() => api.simulateFaqDeflection?.()}
              className="rounded-sm border border-emerald-700 bg-emerald-900 px-3 py-2 text-xs font-semibold text-emerald-100 shadow-lg hover:bg-emerald-800"
            >
              1. Simulate FAQ (&quot;Can I shower?&quot;)
            </button>
          )}
          <button
            type="button"
            onClick={() => api.simulateIncomingText?.()}
            className="rounded-sm border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 shadow-lg hover:bg-slate-800"
          >
            2. Simulate Selam&apos;s Masked Fever Text
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            className="rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-lg hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      )}
      {enrollOpen && (
        <EnrollModal
          nextMrnNumber={1041 + census.length}
          onEnroll={(newPatient) => {
            setCensus((prev) => [...prev, newPatient])
            setEnrollOpen(false)
            showToast(`Enrolled ${newPatient.name} (${newPatient.id}) in ${newPatient.language}`)
          }}
          onClose={() => setEnrollOpen(false)}
        />
      )}
      {toast && (
        <div
          className={`fixed bottom-16 left-4 z-40 rounded-sm px-4 py-2 text-xs font-semibold shadow-xl sm:bottom-4 ${
            toast.tone === 'green'
              ? 'border border-emerald-400 bg-emerald-50 text-emerald-900'
              : 'bg-slate-900 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}
