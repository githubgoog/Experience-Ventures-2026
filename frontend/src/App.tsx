import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './services/api'
import type { Alert, DispositionOutcome, LiveUpdate, Patient, PhoneMessage, Status } from './types'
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
import { ResolveModal } from './components/ResolveModal'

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

const PRIORITY = { RED: 0, YELLOW: 1, AMBER: 1 } as const

export default function App() {
  const [census, setCensus] = useState<Patient[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set())
  const [newAlertIds, setNewAlertIds] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<{ msg: string; tone?: 'dark' | 'green' } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [resolvingAlertId, setResolvingAlertId] = useState<string | null>(null)
  const [worklistView, setWorklistView] = useState<'clinical' | 'admin'>('clinical')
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
      setAlerts((prev) => [
        ...prev.filter((a) => a.patientId !== alert.patientId && a.id !== alert.id),
        alert,
      ])
      setNewAlertIds((s) => new Set(s).add(alert.id))
      window.setTimeout(
        () => setNewAlertIds((s) => { const n = new Set(s); n.delete(alert.id); return n }),
        1500,
      )
    } else if (u.patient.status === 'GREEN') {
      setAlerts((prev) => prev.filter((a) => a.patientId !== u.patient.id))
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
    let cancelled = false
    api
      .getCensus()
      .then((c) => {
        if (!cancelled) {
          setCensus(c)
          setLoadError(null)
        }
      })
      .catch(() => {
        /* Keep last data on screen and retry on next poll tick */
      })
    api
      .getAlerts()
      .then((a) => {
        if (!cancelled) setAlerts(a)
      })
      .catch(() => {
        /* Keep last data on screen and retry on next poll tick */
      })
    const unsub = api.subscribe(applyUpdate, () => {})
    return () => {
      cancelled = true
      unsub()
    }
  }, [applyUpdate])

  const shortClinicianName = (p: ClinicianProfile | null) => {
    if (!p) return 'S. Jenkins, RN'
    const parts = p.name.replace(/^Dr\.\s+/, '').split(' ')
    const initial = parts[0]?.[0] ?? 'S'
    const last = parts[parts.length - 1] ?? 'Clinician'
    const cred = p.credentials.split(',')[0]
    return `${initial}. ${last}, ${cred}`
  }

  const toggleClaimAlert = (id: string) => {
    const who = shortClinicianName(profile)
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              acknowledged: !a.assignedTo,
              assignedTo: a.assignedTo ? undefined : who,
            }
          : a,
      ),
    )
    api.acknowledge(id).catch(() => showToast('Claim sync failed'))
  }

  const confirmDisposition = (alertId: string, outcome: DispositionOutcome) => {
    const targetAlert = alerts.find((a) => a.id === alertId)
    setResolvingAlertId(null)
    if (!targetAlert) return

    if (outcome === 'Unable to Reach → Move to Admin') {
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alertId
            ? {
                ...a,
                status: 'AMBER',
                sla: 'SLA: Admin Outreach',
                summary: `Moved to Admin / Outreach queue (${shortClinicianName(profile)} unable to reach).`,
                assignedTo: undefined,
                acknowledged: false,
              }
            : a,
        ),
      )
      setCensus((prev) =>
        prev.map((p) =>
          p.id === targetAlert.patientId
            ? { ...p, status: 'AMBER', callbackPreference: 'Not set (No reply)' }
            : p,
        ),
      )
      showToast(`Moved to Admin / Outreach: ${outcome}`)
      return
    }

    setAlerts((prev) => prev.filter((a) => a.id !== alertId))
    showToast(`Resolved (${outcome}) — cleared from active worklist`)
  }

  const reclassifyPatient = (patientId: string, nextStatus: Status) => {
    const target = census.find((p) => p.id === patientId)
    if (!target || target.status === nextStatus) return

    setCensus((prev) =>
      prev.map((p) =>
        p.id === patientId
          ? {
              ...p,
              status: nextStatus,
              callbackPreference:
                nextStatus === 'AMBER'
                  ? 'Not set (No reply)'
                  : nextStatus === 'RED'
                    ? 'Requested: Call Now'
                    : p.callbackPreference === 'Not set (No reply)'
                      ? 'Call in 1 Hour'
                      : p.callbackPreference,
            }
          : p,
      ),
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
          sla: nextStatus === 'RED' ? 'SLA: Immediate' : nextStatus === 'YELLOW' ? 'SLA: Within 2h' : 'SLA: Admin Outreach',
          badges: [
            `PPD: Day ${target.postpartumDay} (${target.delivery})`,
            `Language: ${target.language}`,
            'Manual Clinician Override',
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

  // Sort strictly by Acuity (RED -> YELLOW/AMBER), ties by most recent first (b.raisedAt - a.raisedAt).
  const clinicalQueue = alerts
    .filter((a) => a.status === 'RED' || a.status === 'YELLOW')
    .sort((a, b) => PRIORITY[a.status] - PRIORITY[b.status] || b.raisedAt - a.raisedAt)
  const adminQueue = alerts
    .filter((a) => a.status === 'AMBER')
    .sort((a, b) => b.raisedAt - a.raisedAt)
  const activeQueue = worklistView === 'clinical' ? clinicalQueue : adminQueue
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

  const handleSwitchClinician = (p: ClinicianProfile) => {
    handleLogin(p)
    window.setTimeout(() => {
      showToast(`Badge Tap Verified — ${p.name}, ${p.credentials}`, 'green')
    }, 300)
  }

  const handleHandOffShift = () => {
    showToast(`Shift handoff logged for ${profile?.name ?? 'clinician'} • Maternal-Newborn Unit`)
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
          onChangeProfile={handleSwitchClinician}
          onChangePrefs={setPrefs}
          onHandOffShift={handleHandOffShift}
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1.5">
            <h2 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
              {worklistView === 'clinical'
                ? 'Active Triage Worklist — High Priority (Action Required)'
                : 'Admin / Outreach Queue — Missed Check-Ins (Unit Clerk)'}
              <span className="ml-2 font-medium tracking-normal text-slate-400 normal-case">
                {worklistView === 'clinical' ? 'Exception-only • Sorted by acuity & longest wait' : 'Non-clinical communication outreach'}
              </span>
            </h2>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setWorklistView('clinical')}
                className={`rounded-sm border px-2.5 py-1 text-[11px] font-bold ${
                  worklistView === 'clinical'
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Clinical Triage ({clinicalQueue.length})
              </button>
              <button
                type="button"
                onClick={() => setWorklistView('admin')}
                className={`rounded-sm border px-2.5 py-1 text-[11px] font-bold ${
                  worklistView === 'admin'
                    ? 'border-orange-600 bg-orange-500 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Admin / Outreach ({adminQueue.length})
              </button>
            </div>
          </div>
          {activeQueue.map((a) => {
            const p = byId.get(a.patientId)
            return p ? (
              <TriageCard
                key={a.id}
                alert={a}
                patient={p}
                isNew={newAlertIds.has(a.id)}
                onToggleClaim={toggleClaimAlert}
                onResolve={setResolvingAlertId}
                onOpenChart={setSelectedId}
                onAction={showToast}
              />
            ) : null
          })}
          {activeQueue.length === 0 && (
            <div className="border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
              {worklistView === 'clinical'
                ? 'No patients currently require RN clinical triage.'
                : 'No pending administrative outreach items.'}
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
            2. Simulate Meron&apos;s Masked Fever Text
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
      {resolvingAlertId && (() => {
        const al = alerts.find((a) => a.id === resolvingAlertId)
        const pat = al ? byId.get(al.patientId) : undefined
        return al && pat ? (
          <ResolveModal
            patient={pat}
            onConfirm={(outcome) => confirmDisposition(al.id, outcome)}
            onClose={() => setResolvingAlertId(null)}
          />
        ) : null
      })()}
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
