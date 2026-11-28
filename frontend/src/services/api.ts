import type { Alert, ConnectionState, LiveUpdate, Patient } from '../types'
import {
  SEED_ALERTS,
  SEED_PATIENTS,
  SELAM_ESCALATION_ALERT,
  SELAM_ESCALATION_PATIENT,
} from '../data/seed'

/**
 * Single data boundary for the UI. Components never fetch directly.
 * Configure via .env:
 *   VITE_API_URL=http://host:port     (REST: GET /census, GET /alerts, POST /alerts/:id/acknowledge)
 *   VITE_WS_URL=ws://host:port/ws     (messages: LiveUpdate JSON { patient, alert? })
 *   VITE_USE_MOCK=true|false          (defaults to true when VITE_API_URL is unset)
 *
 * NOTE: the live endpoint shapes below are ASSUMED until the backend contract is confirmed.
 * Adjust only this file when it arrives.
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
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined
const WS_URL = import.meta.env.VITE_WS_URL as string | undefined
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

function createLiveApi(): CompanionApi {
  const base = (API_URL ?? '').replace(/\/$/, '')
  const get = async <T,>(path: string): Promise<T> => {
    const res = await fetch(`${base}${path}`)
    if (!res.ok) throw new Error(`${path} -> ${res.status}`)
    return res.json() as Promise<T>
  }
  return {
    mode: 'live',
    getCensus: () => get<Patient[]>('/census'),
    getAlerts: () => get<Alert[]>('/alerts'),
    acknowledge: async (id) => {
      await fetch(`${base}/alerts/${id}/acknowledge`, { method: 'POST' })
    },
    subscribe(onUpdate, onConnection) {
      if (!WS_URL) {
        onConnection('disconnected')
        return () => {}
      }
      let ws: WebSocket | null = null
      let closed = false
      let retry: number | undefined
      const connect = () => {
        ws = new WebSocket(WS_URL)
        ws.onopen = () => onConnection('connected')
        ws.onmessage = (e) => {
          try {
            onUpdate(JSON.parse(e.data) as LiveUpdate)
          } catch {
            /* ignore malformed frame */
          }
        }
        ws.onclose = () => {
          onConnection('disconnected')
          if (!closed) retry = window.setTimeout(connect, 2000)
        }
      }
      connect()
      return () => {
        closed = true
        window.clearTimeout(retry)
        ws?.close()
      }
    },
  }
}

export const api: CompanionApi = USE_MOCK ? createMockApi() : createLiveApi()

/** host:port of the live feed, for display only (empty in mock mode). */
export const liveEndpoint: string = (() => {
  if (USE_MOCK || !WS_URL) return ''
  try {
    return new URL(WS_URL).host
  } catch {
    return ''
  }
})()
