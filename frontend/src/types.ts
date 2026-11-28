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
  sla?: string
  tempTrend?: string
  badges: string[]
  telemetry: string[]
  sbar?: Sbar
  summary?: string
  interpreterLanguage?: string
  primaryAction: { kind: PrimaryActionKind; label: string }
  acknowledged: boolean
  assignedTo?: string
  secondaryActions?: string[]
}

export interface LiveUpdate {
  patient: Patient
  alert?: Alert
  faqDeflectedToast?: string
}

export type ConnectionState = 'connected' | 'disconnected' | 'mock'

export interface ChatMessage {
  id: string
  from: 'patient' | 'system'
  text: string
  /** English subtitle shown under native-language text */
  translation?: string
  time: string
}

export interface MedicalSummary {
  generatedAt: string
  reasonForReview: string
  interval: string[]
  vitals: { day: string; temp: string; analgesic: string; note?: string }[]
  symptoms: string[]
  flags: string[]
  followUp: string
}
