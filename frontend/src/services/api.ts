import type { Alert, ConnectionState, LiveUpdate, Patient, PatientIntake } from '../types'
import {
  SEED_ALERTS,
  SEED_PATIENTS,
  MERON_ESCALATION_ALERT,
  MERON_ESCALATION_PATIENT,
} from '../data/seed'

/**
 * Single data boundary for the UI. Components never fetch directly.
 * Configure via .env.local:
 *   VITE_API_URL=http://host:port     (Flask: /api/sms/queue, /api/patient/reply, /api/patient/messages)
 *   VITE_USE_MOCK=true|false          (defaults to true when VITE_API_URL is unset)
 *
 * Live mode is HYBRID: seed census/alerts plus live SMS triage overlaid on Meron T. (PT-1041).
 */
export interface CompanionApi {
  mode: 'mock' | 'live'
  getCensus(): Promise<Patient[]>
  getAlerts(): Promise<Alert[]>
  acknowledge(alertId: string): Promise<void>
  subscribe(
    onUpdate: (u: LiveUpdate) => void,
    onConnection: (s: ConnectionState) => void,
  ): () => void
  /** Mock mode only: rehearse the live-text triggers without the backend. */
  simulateFaqDeflection?: () => void
  simulateIncomingText?: () => void
  /** Hybrid live mode only: nurse SMS reply + full thread + patient intake. */
  sendNurseReply?: (phone: string, text: string) => Promise<void>
  fetchThread?: (phone: string) => Promise<ThreadEntry[]>
  fetchIntake?: (patientId: string) => Promise<PatientIntake>
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined
const USE_MOCK =
  import.meta.env.VITE_USE_MOCK !== undefined
    ? import.meta.env.VITE_USE_MOCK === 'true'
    : !API_URL

function createMockApi(): CompanionApi {
  const listeners = new Set<(u: LiveUpdate) => void>()
  return {
    mode: 'mock',
    getCensus: async () => structuredClone(SEED_PATIENTS),
    getAlerts: async () => structuredClone(SEED_ALERTS),
    acknowledge: async () => {},
    subscribe(onUpdate, onConnection) {
      listeners.add(onUpdate)
      onConnection('mock')
      return () => listeners.delete(onUpdate)
    },
    simulateFaqDeflection() {
      const now = Date.now()
      const update: LiveUpdate = {
        patient: structuredClone(SEED_PATIENTS[0]),
        faqDeflectedToast:
          '[Auto-Deflected FAQ: Incision & Wound Care — Tigrinya]',
        messages: [
          {
            id: `sim-faq-p-${now}`,
            sender: 'patient',
            level: 'GREEN',
            native: 'በዚ ፋሻ ገይረ ክሕጸብ ይኽእል ድየ?',
            text: 'Can I shower with my bandage on?',
            time: new Date(now).toISOString(),
          },
          {
            id: `sim-faq-a-${now}`,
            sender: 'care-team',
            native:
              'እወ! ቁስልኺ ብማይ ዘይኣትዎ ፕላስቲክ ተሸፊኑ እንተሃልዩ ድሕሪ 48 ሰዓት ብህድኣት ሻወር ክትወስዲ ትኽእሊ ኢኺ። ብጽሩይ ፎጣ ኣንቅጽዮ።',
            text: 'Automated protocol reply sent: Patient advised gentle shower permitted 48h post-op; pat dry.',
            time: new Date(now + 1000).toISOString(),
          },
        ],
      }
      listeners.forEach((l) => l(update))
    },
    simulateIncomingText() {
      const update: LiveUpdate = {
        patient: structuredClone(MERON_ESCALATION_PATIENT),
        alert: { ...structuredClone(MERON_ESCALATION_ALERT), raisedAt: Date.now() },
      }
      listeners.forEach((l) => l(update))
    },
  }
}

// ---------------------------------------------------------------------------
// HYBRID LIVE MODE
// Seed census + seed alerts stay in place; any patient with live SMS entries
// from the backend is overlaid with their live triage status & alert.
// ---------------------------------------------------------------------------

/** Server phone rule: +1555000 + last 4 digits of patient id, except PT-1041 (+15551234567). */
export function patientSmsPhone(patientId: string): string {
  if (patientId === 'PT-1041') return '+15551234567'
  return `+1555000${patientId.slice(-4)}`
}

/** One message from GET /api/patient/thread (already sorted oldest first). */
export interface ThreadEntry {
  id: string
  sender: 'patient' | 'care-team' | 'nurse'
  text: string
  time: string
  level?: 'RED' | 'YELLOW' | 'GREEN'
}

interface QueueResult {
  id?: string
  from: string
  level: 'RED' | 'YELLOW' | 'GREEN'
  message: string
  reason: string
  time: string
  patient_id?: string
}

interface ServerPatient {
  id: string
  day?: number
  postpartumDay?: number
  language_pref?: string
}

const SEVERITY: Record<'RED' | 'YELLOW' | 'GREEN', number> = {
  RED: 3,
  YELLOW: 2,
  GREEN: 1,
}

function resolvePatient(r: QueueResult): Patient | undefined {
  if (r.patient_id) {
    const byId = SEED_PATIENTS.find((p) => p.id === r.patient_id)
    if (byId) return byId
  }
  return SEED_PATIENTS.find((p) => patientSmsPhone(p.id) === r.from)
}

/**
 * Backend sends ISO timestamps in UTC (with a +00:00 offset, microsecond precision).
 * Trim to ms so every browser parses it, and treat any offset-less value as UTC rather
 * than browser-local time.
 */
export function parseTime(t: string): number {
  let iso = t.trim().replace(/(\.\d{3})\d+/, '$1')
  if (/T\d{2}:\d{2}/.test(iso) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(iso)) iso += 'Z'
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? Date.now() : ms
}

function parseTemp(text: string): number | null {
  const re = /(\d{2}(?:[.,]\d+)?)/g
  for (const m of text.matchAll(re)) {
    const n = parseFloat(m[1].replace(',', '.'))
    if (n >= 34 && n <= 42) return Math.round(n * 10) / 10
  }
  return null
}

function buildLiveUpdate(
  seed: Patient,
  entries: QueueResult[],
  latestEntry: QueueResult | undefined,
  meta?: { postpartumDay?: number; language_pref?: string },
): LiveUpdate {
  const day = meta?.postpartumDay ?? seed.postpartumDay
  const langPref = meta?.language_pref ?? seed.language_pref

  if (!latestEntry || entries.length === 0) {
    return {
      patient: {
        ...structuredClone(seed),
        postpartumDay: day,
        language_pref: langPref,
      },
    }
  }

  let highest: 'RED' | 'YELLOW' | 'GREEN' = 'GREEN'
  let latestTemp: number | null = null
  let alertEntry: QueueResult | null = null

  for (const e of entries) {
    if (SEVERITY[e.level] > SEVERITY[highest]) {
      highest = e.level
      alertEntry = e
    } else if (SEVERITY[e.level] === SEVERITY[highest] && e.level !== 'GREEN') {
      alertEntry = e
    }
    const t = parseTemp(e.message)
    if (t !== null) latestTemp = t
  }

  const latestTime = parseTime(latestEntry.time)
  const clock = new Date(latestTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const patient: Patient = {
    ...structuredClone(seed),
    postpartumDay: day,
    language_pref: langPref,
    status: highest,
    temp: latestTemp ?? seed.temp,
    lastCheckIn: `Today ${clock}`,
    smsDeliveryStatus: `Delivered • Replied Today ${clock}`,
  }
  if (highest === 'GREEN' || !alertEntry) return { patient }

  const lower = alertEntry.message.toLowerCase()
  const parsedAlertTemp = parseTemp(alertEntry.message)
  const telemetry: string[] = []
  if (parsedAlertTemp !== null) telemetry.push(`Reported temp: ${parsedAlertTemp.toFixed(1)}°C`)
  if (/tylenol|advil|acetaminophen|ibuprofen|paracetamol/.test(lower))
    telemetry.push('⚠️ Flag: Antipyretic reported')
  if (/pain/.test(lower) && /wors|more|bad|increas|sharp/.test(lower))
    telemetry.push('Worsening pain')
  if (telemetry.length === 0) telemetry.push('Free-text SMS check-in')

  const entryKey = alertEntry.id ?? alertEntry.time
  const alert: Alert = {
    id: `sms-${seed.id}-${entryKey}`,
    patientId: seed.id,
    status: highest,
    raisedAt: parseTime(alertEntry.time),
    sla: highest === 'RED' ? 'SLA: Immediate' : 'SLA: Within 2h',
    badges: [
      `PPD: Day ${day} (${seed.delivery})`,
      `Language: ${seed.language}`,
      alertEntry.reason,
    ],
    telemetry,
    sbar: {
      situation: `PPD ${day} (${seed.delivery}) reported via SMS: "${alertEntry.message}"`,
      background: `${seed.delivery}, PPD ${day}, ${seed.language}-speaking, ${seed.prescribedMed}`,
      assessment: alertEntry.reason,
      recommendation:
        highest === 'RED'
          ? `Automated 911/ED directive issued. RN to call patient immediately via desk phone${seed.language !== 'English' ? ` (${seed.language} Lingotec OPI required)` : ''} to confirm 911/ED transit.`
          : `Nurse callback required.${seed.language !== 'English' ? ` Interpreter required (${seed.language}).` : ''}`,
    },
    interpreterLanguage: seed.language !== 'English' ? seed.language : undefined,
    primaryAction: {
      kind: seed.language !== 'English' ? 'interpreter' : 'protocol',
      label:
        seed.language !== 'English'
          ? `Bridge ${seed.language} Interpreter`
          : 'Confirm ED / Protocol',
    },
    acknowledged: false,
    reason: alertEntry.reason,
    message: alertEntry.message,
    reportedTemp: parsedAlertTemp,
  }
  return { patient, alert }
}

function createHybridApi(): CompanionApi {
  const base = (API_URL ?? '').replace(/\/$/, '')

  // Module-level live store (survives StrictMode remounts and component switches).
  const store = {
    patients: new Map<string, Patient>(),
    alerts: new Map<string, Alert>(),
    entriesByPatient: new Map<string, QueueResult[]>(),
    meta: new Map<string, { postpartumDay: number; language_pref?: string }>(),
    seen: new Set<string>(),
  }

  const listeners = new Set<(u: LiveUpdate) => void>()
  const connListeners = new Set<(s: ConnectionState) => void>()
  let lastConnection: ConnectionState = 'disconnected'
  let intervalId: number | undefined
  let inFlight = false

  const setConn = (next: ConnectionState) => {
    if (lastConnection === next) return
    lastConnection = next
    connListeners.forEach((cb) => cb(next))
  }

  const fetchQueue = async (): Promise<QueueResult[]> => {
    const res = await fetch(`${base}/api/sms/queue`)
    if (!res.ok) throw new Error(`/api/sms/queue -> ${res.status}`)
    const body = (await res.json()) as { results?: QueueResult[] }
    return body.results ?? []
  }

  const fetchPatients = async (): Promise<ServerPatient[]> => {
    const res = await fetch(`${base}/api/patients`)
    if (!res.ok) throw new Error(`/api/patients -> ${res.status}`)
    const body = (await res.json()) as { patients?: ServerPatient[] }
    return body.patients ?? []
  }

  /** Ingest new queue results & patient metadata; returns updated LiveUpdates. */
  const ingest = (results: QueueResult[], serverPatients: ServerPatient[]): LiveUpdate[] => {
    const touched = new Map<string, Patient>()

    for (const sp of serverPatients) {
      const seed = SEED_PATIENTS.find((p) => p.id === sp.id)
      if (!seed) continue
      const nextDay = sp.day ?? sp.postpartumDay ?? seed.postpartumDay
      const nextPref = sp.language_pref
      const prev = store.meta.get(seed.id)
      const prevDay = prev?.postpartumDay ?? seed.postpartumDay
      const prevPref = prev?.language_pref
      if (prevDay !== nextDay || prevPref !== nextPref) {
        store.meta.set(seed.id, { postpartumDay: nextDay, language_pref: nextPref })
        touched.set(seed.id, seed)
      }
    }

    for (const r of [...results].reverse()) {
      const seed = resolvePatient(r)
      if (!seed) continue
      const key = r.id ? `${seed.id}|${r.id}` : `${seed.id}|${r.time}|${r.from}`
      if (store.seen.has(key)) continue
      store.seen.add(key)
      const list = store.entriesByPatient.get(seed.id) ?? []
      list.push(r)
      store.entriesByPatient.set(seed.id, list)
      touched.set(seed.id, seed)
    }

    const fresh: LiveUpdate[] = []
    for (const [patientId, seed] of touched.entries()) {
      const entries = store.entriesByPatient.get(patientId) ?? []
      const latest = entries[entries.length - 1]
      const meta = store.meta.get(patientId)
      const u = buildLiveUpdate(seed, entries, latest, meta)
      const prevAlert = store.alerts.get(patientId)
      if (u.alert && prevAlert && prevAlert.id === u.alert.id && prevAlert.acknowledged) {
        u.alert.acknowledged = true
        u.alert.assignedTo = prevAlert.assignedTo
      }
      store.patients.set(patientId, u.patient)
      if (u.alert) {
        store.alerts.set(patientId, u.alert)
      } else {
        store.alerts.delete(patientId)
      }
      fresh.push(u)
    }
    return fresh
  }

  const pollOnce = async (notify: boolean) => {
    if (inFlight) return
    inFlight = true
    try {
      const [results, serverPatients] = await Promise.all([
        fetchQueue(),
        fetchPatients().catch(() => [] as ServerPatient[]),
      ])
      setConn('connected')
      const fresh = ingest(results, serverPatients)
      if (notify && fresh.length > 0) {
        fresh.forEach((u) => {
          listeners.forEach((cb) =>
            cb({
              patient: structuredClone(u.patient),
              alert: u.alert ? structuredClone(u.alert) : undefined,
            }),
          )
        })
      }
    } catch {
      // Keep last data on screen and retry on next tick with no error flash.
      setConn('disconnected')
    } finally {
      inFlight = false
    }
  }

  // First poll primes the store silently. getCensus/getAlerts wait on it (bounded)
  // so the initial render already includes whatever arrived before page load.
  let primed: Promise<void> | null = null
  const prime = () => {
    primed ??= pollOnce(false).then(() => {
      if (store.seen.size === 0 && lastConnection === 'disconnected') {
        primed = null
      }
    })
    return Promise.race([primed, new Promise<void>((r) => setTimeout(r, 2500))])
  }

  const ensurePolling = () => {
    if (intervalId !== undefined || listeners.size === 0) return
    void pollOnce(true)
    intervalId = window.setInterval(() => void pollOnce(true), 3000)
  }

  const stopPollingIfIdle = () => {
    if (listeners.size > 0 || intervalId === undefined) return
    window.clearInterval(intervalId)
    intervalId = undefined
  }

  const merged = {
    census: (): Patient[] =>
      structuredClone(SEED_PATIENTS).map((p) => {
        const live = store.patients.get(p.id)
        return live ? structuredClone(live) : p
      }),
    alerts: (): Alert[] => [
      ...structuredClone(SEED_ALERTS).filter((a) => !store.patients.has(a.patientId)),
      ...[...store.alerts.values()].map((a) => structuredClone(a)),
    ],
  }

  return {
    mode: 'live',
    getCensus: async () => {
      await prime()
      return merged.census()
    },
    getAlerts: async () => {
      await prime()
      return merged.alerts()
    },
    acknowledge: async (id) => {
      const a = store.alerts.get(id)
      if (a) a.acknowledged = true
    },
    subscribe(onUpdate, onConnection) {
      listeners.add(onUpdate)
      connListeners.add(onConnection)
      onConnection(lastConnection)
      ensurePolling()
      return () => {
        listeners.delete(onUpdate)
        connListeners.delete(onConnection)
        stopPollingIfIdle()
      }
    },
    async sendNurseReply(phone, text) {
      const res = await fetch(`${base}/api/patient/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, text }),
      })
      if (!res.ok) throw new Error(`/api/patient/reply -> ${res.status}`)
    },
    async fetchThread(phone) {
      const res = await fetch(`${base}/api/patient/thread?from=${encodeURIComponent(phone)}`)
      if (!res.ok) throw new Error(`/api/patient/thread -> ${res.status}`)
      const body = (await res.json()) as { messages?: ThreadEntry[] }
      return body.messages ?? []
    },
    async fetchIntake(patientId) {
      const res = await fetch(`${base}/api/patients/${encodeURIComponent(patientId)}/intake`)
      if (!res.ok) throw new Error(`/api/patients/${patientId}/intake -> ${res.status}`)
      return (await res.json()) as PatientIntake
    },
  }
}

export const api: CompanionApi = USE_MOCK ? createMockApi() : createHybridApi()

/** host:port of the live feed, for display only (empty in mock mode). */
export const liveEndpoint: string = (() => {
  if (USE_MOCK || !API_URL) return ''
  try {
    return new URL(API_URL).host
  } catch {
    return ''
  }
})()
