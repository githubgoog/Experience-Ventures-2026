export type Status = 'GREEN' | 'YELLOW' | 'AMBER' | 'RED'

export interface Patient {
  id: string
  name: string
  delivery: string
  postpartumDay: number
  language: string
  lastCheckIn: string
  temp: number | null
  dob?: string
  status: Status
}

export interface Sbar {
  situation: string
  background: string
  assessment: string
  recommendation: string
}

export type PrimaryActionKind = 'interpreter' | 'protocol' | 'courtesy_call'

export interface Alert {
  id: string
  patientId: string
  status: Exclude<Status, 'GREEN'>
  raisedAt: number
  badges: string[]
  telemetry: string[]
  sbar?: Sbar
  summary?: string
  interpreterLanguage?: string
  primaryAction: { kind: PrimaryActionKind; label: string }
  acknowledged: boolean
  secondaryActions?: string[]
}

export interface LiveUpdate {
  patient: Patient
  alert?: Alert
}

export type ConnectionState = 'connected' | 'disconnected' | 'mock'
