import type { Alert, ConnectionState, LiveUpdate, Patient } from '../types'
import {
  SEED_ALERTS,
  SEED_PATIENTS,
  SELAM_ESCALATION_ALERT,
  SELAM_ESCALATION_PATIENT,
} from '../data/seed'

/**
 * Single data boundary for the UI. Components never fetch directly.
 * Configure via .env.local:
 *   VITE_API_URL=http://host:port     (Flask: /api/sms/queue, /api/patient/reply, /api/patient/messages)
 *   VITE_USE_MOCK=true|false          (defaults to true when VITE_API_URL is unset)
 *
 * Live mode is HYBRID: seed census/alerts plus live SMS triage overlaid on Selam T. (PT-1041).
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
  /** Hybrid live mode only: nurse SMS reply + combined thread for a phone number. */
  sendNurseReply?: (phone: string, text: string) => Promise<void>
  fetchThread?: (phone: string) => Promise<ThreadEntry[]>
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
      const update: LiveUpdate = {
        patient: structuredClone(SEED_PATIENTS[0]),
        faqDeflectedToast:
          '[Auto-Deflected FAQ: Incision & Wound Care — Tigrinya]',
      }
      listeners.forEach((l) => l(update))
    },
    simulateIncomingText() {
      const update: LiveUpdate = {
        patient: structuredClone(SELAM_ESCALATION_PATIENT),
        alert: { ...structuredClone(SELAM_ESCALATION_ALERT), raisedAt: Date.now() },
      }
      listeners.forEach((l) => l(update))
    },
  }
}

// ---------------------------------------------------------------------------
// HYBRID LIVE MODE
// Seed census + seed alerts stay in place; Selam T. (PT-1041) is overlaid with
// live SMS triage results from the Flask backend.
// ---------------------------------------------------------------------------

export const LIVE_PATIENT_ID = 'PT-1041'
export const LIVE_PATIENT_PHONE = '+15551234567'

export interface ThreadEntry {
  sender: 'patient' | 'nurse'
  text: string
  time: string
}

interface QueueResult {
  from: string
  level: 'RED' | 'YELLOW' | 'GREEN'
  message: string
  reason: string
  time: string
}

const SELAM_BACKGROUND =
  'C-Section, postpartum day 4, Tigrinya-speaking, on acetaminophen 500mg QID'

/** Backend sends naive ISO with microseconds; trim to ms so every browser parses it. */
function parseTime(t: string): number {
  const ms = Date.parse(t.replace(/(\.\d{3})\d+/, '$1'))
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

function buildLiveUpdate(r: QueueResult): LiveUpdate {
  const seed = SEED_PATIENTS.find((p) => p.id === LIVE_PATIENT_ID)!
  const temp = parseTemp(r.message)
  const patient: Patient = {
    ...structuredClone(seed),
    status: r.level,
    temp,
    lastCheckIn: 'Just now',
  }
  if (r.level === 'GREEN') return { patient }

  const lower = r.message.toLowerCase()
  const telemetry: string[] = []
  if (temp !== null) telemetry.push(`Reported temp: ${temp.toFixed(1)}°C`)
  if (/tylenol|advil|acetaminophen|ibuprofen|paracetamol/.test(lower))
    telemetry.push('⚠️ Flag: Antipyretic reported')
  if (/pain/.test(lower) && /wors|more|bad|increas|sharp/.test(lower))
    telemetry.push('Worsening pain')
  if (telemetry.length === 0) telemetry.push('Free-text SMS check-in')

  const alert: Alert = {
    id: `sms-${r.time}`,
    patientId: LIVE_PATIENT_ID,
    status: r.level,
    raisedAt: parseTime(r.time),
    badges: [
      `POD: Day ${seed.postpartumDay} (${seed.delivery})`,
      `Language: ${seed.language}`,
      r.reason,
    ],
    telemetry,
    sbar: {
      situation: `Patient reported via SMS: "${r.message}"`,
      background: SELAM_BACKGROUND,
      assessment: r.reason,
      recommendation:
        r.level === 'RED'
          ? 'Patient instructed to call 911 / go to ER. Nurse to confirm contact immediately. Interpreter required (Tigrinya).'
          : 'Nurse callback required. Interpreter required (Tigrinya).',
    },
    interpreterLanguage: 'Tigrinya',
    primaryAction: { kind: 'interpreter', label: 'Launch Tigrinya Phone Encounter' },
    acknowledged: false,
  }
  return { patient, alert }
}

function createHybridApi(): CompanionApi {
  const base = (API_URL ?? '').replace(/\/$/, '')

  // Module-level live store (survives the 15s getCensus/getAlerts refresh).
  const store = {
    patient: null as Patient | null,
    alerts: new Map<string, Alert>(),
    seen: new Set<string>(),
  }

  const fetchQueue = async (): Promise<QueueResult[]> => {
    const res = await fetch(`${base}/api/sms/queue`)
    if (!res.ok) throw new Error(`/api/sms/queue -> ${res.status}`)
    const body = (await res.json()) as { results?: QueueResult[] }
    return body.results ?? []
  }

  /** Ingest new results (oldest first) into the store; returns the new updates. */
  const ingest = (results: QueueResult[]): LiveUpdate[] => {
    const fresh: LiveUpdate[] = []
    for (const r of [...results].reverse()) {
      if (r.from !== LIVE_PATIENT_PHONE) continue
      const key = `${r.time}|${r.from}`
      if (store.seen.has(key)) continue
      store.seen.add(key)
      const u = buildLiveUpdate(r)
      store.patient = u.patient
      if (u.alert) store.alerts.set(u.alert.id, u.alert)
      fresh.push(u)
    }
    return fresh
  }

  // First poll primes the store silently. getCensus/getAlerts wait on it (bounded)
  // so the initial render already includes whatever arrived before page load.
  let primed: Promise<void> | null = null
  const prime = () => {
    primed ??= fetchQueue()
      .then((r) => void ingest(r))
      .catch(() => {
        primed = null // retry on the next call/poll
      })
    return Promise.race([primed, new Promise<void>((r) => setTimeout(r, 2500))])
  }

  const merged = {
    census: (): Patient[] =>
      structuredClone(SEED_PATIENTS).map((p) =>
        p.id === LIVE_PATIENT_ID && store.patient ? structuredClone(store.patient) : p,
      ),
    alerts: (): Alert[] => [
      ...structuredClone(SEED_ALERTS),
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
      let stopped = false
      let busy = false
      const tick = async () => {
        if (busy || stopped) return
        busy = true
        try {
          const results = await fetchQueue()
          if (stopped) return
          onConnection('connected')
          if (primed === null) {
            // first successful poll: load into store without chiming
            primed = Promise.resolve()
            ingest(results)
          } else {
            await primed
            ingest(results).forEach((u) => onUpdate(u))
          }
        } catch {
          if (!stopped) onConnection('disconnected')
        } finally {
          busy = false
        }
      }
      void tick()
      const id = window.setInterval(() => void tick(), 3000)
      return () => {
        stopped = true
        window.clearInterval(id)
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
      const [queue, nurse] = await Promise.all([
        fetchQueue(),
        fetch(`${base}/api/patient/messages?from=${encodeURIComponent(phone)}`)
          .then((r) => (r.ok ? r.json() : { messages: [] }))
          .then((b: { messages?: { id: string; text: string; time: string }[] }) => b.messages ?? [])
          .catch(() => []),
      ])
      const entries: ThreadEntry[] = [
        ...queue
          .filter((r) => r.from === phone)
          .map((r) => ({ sender: 'patient' as const, text: r.message, time: r.time })),
        ...nurse.map((m) => ({ sender: 'nurse' as const, text: m.text, time: m.time })),
      ]
      return entries.sort((a, b) => parseTime(a.time) - parseTime(b.time))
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
