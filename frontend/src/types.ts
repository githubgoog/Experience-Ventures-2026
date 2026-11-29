export type Status = 'GREEN' | 'YELLOW' | 'AMBER' | 'RED'

export interface AlternateContact {
  name: string
  relation: string
  phone: string
}

export interface Patient {
  id: string
  name: string
  dob: string
  phone: string
  delivery: string
  postpartumDay: number
  language: string
  language_pref?: string
  allergies: string
  riskFactors: string
  prescribedMed: string
  callbackPreference: 'Requested: Call Now' | 'Call in 1 Hour' | 'Not set (No reply)'
  smsDeliveryStatus: string
  consentTimestamp: string
  alternateContact: AlternateContact
  lastCheckIn: string
  temp: number | null
  tempTrend?: string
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
  /** Live SMS alerts only: triage reason, original text, and parsed temperature. */
  reason?: string
  message?: string
  reportedTemp?: number | null
}

export type DispositionOutcome =
  | 'Confirmed ED / 911'
  | 'Clinic F/U Booked'
  | 'Reassured / Monitoring'
  | 'Unable to Reach → Move to Admin'

export interface LiveUpdate {
  patient: Patient
  alert?: Alert
  faqDeflectedToast?: string
  /** Mock rehearsal: messages to append to this patient's SMS thread. */
  messages?: PhoneMessage[]
}

export type TriageLevel = 'RED' | 'YELLOW' | 'GREEN'

/** One bubble in the nurse-facing phone (seed history, live thread, or local nurse send). */
export interface PhoneMessage {
  id: string
  sender: 'patient' | 'care-team' | 'nurse'
  text: string
  /** Native-language original shown above the English subtitle. */
  native?: string
  /** ISO timestamp; rendered as local HH:MM. */
  time?: string
  /** Pre-formatted label for seed history ("PPD 4 08:20") when there is no ISO time. */
  timeLabel?: string
  level?: TriageLevel
  status?: 'sending' | 'sent' | 'failed'
}

export type ConnectionState = 'connected' | 'disconnected' | 'mock'

export interface IntakeEntry {
  day: number
  time: string
  text: string
  level: 'GREEN' | 'YELLOW' | 'RED'
  temp: number | null
  antipyretic: boolean
  flags: string[]
}

export interface IntakeTempPoint {
  day: number
  temp: number
}

export interface PatientIntake {
  patient_id: string
  entries: IntakeEntry[]
  latest: IntakeEntry | null
  temp_trend: IntakeTempPoint[]
}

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
