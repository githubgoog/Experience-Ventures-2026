import type { Alert, Patient } from '../types'

// MOCK DEMO DATA ONLY — no real patients. Replaced by the backend census when live.
const P = (
  n: number,
  name: string,
  delivery: string,
  postpartumDay: number,
  language: string,
  lastCheckIn: string,
  temp: number | null,
  status: Patient['status'] = 'GREEN',
): Patient => ({
  id: `PT-${1040 + n}`,
  name,
  delivery,
  postpartumDay,
  language,
  lastCheckIn,
  temp,
  status,
})

const CS = 'C-Section'
const SVD = 'SVD'
const OASIS = 'OASIS 3rd'

// Selam starts GREEN (16 green / 1 yellow / 1 amber) and flips to YELLOW when the
// live text arrives -> 15 green / 2 yellow / 1 amber.
export const SEED_PATIENTS: Patient[] = [
  { ...P(1, 'Selam T.', CS, 4, 'Tigrinya', 'Today 08:30 AM', 36.6), dob: '1996-04-12' },
  P(2, 'Maria G.', SVD, 2, 'Spanish', 'Today 10:14 AM', 36.9, 'YELLOW'),
  P(3, 'Amina K.', SVD, 3, 'Somali', 'Yesterday 06:00 PM', null, 'AMBER'),
  P(4, 'Jessica L.', CS, 7, 'English', 'Today 10:20 AM', 39.4, 'RED'),
  P(5, 'Fatima K.', SVD, 2, 'Arabic', 'Today 09:02 AM', 36.7),
  P(6, 'Sarah M.', OASIS, 4, 'English', 'Today 08:30 AM', 36.8),
  P(7, 'Chloe D.', CS, 10, 'French', 'Today 10:01 AM', 36.5),
  P(8, 'Priya S.', SVD, 14, 'English', 'Today 09:20 AM', 36.6),
  P(9, 'Mei L.', CS, 2, 'Cantonese', 'Today 08:55 AM', 36.7),
  P(10, 'Aisha B.', SVD, 7, 'Arabic', 'Today 09:38 AM', 36.8),
  P(11, 'Emily R.', CS, 4, 'English', 'Today 10:14 AM', 36.7),
  P(12, 'Nadia H.', OASIS, 7, 'Arabic', 'Today 10:22 AM', 39.2, 'RED'),
  P(13, 'Grace O.', SVD, 10, 'English', 'Today 09:10 AM', 36.5),
  P(14, 'Hana W.', CS, 14, 'Tigrinya', 'Today 08:30 AM', 36.7),
  P(15, 'Sofia V.', SVD, 4, 'Spanish', 'Today 09:50 AM', 36.8),
  P(16, 'Liza N.', CS, 7, 'Tagalog', 'Today 10:05 AM', 36.6),
  P(17, 'Olivia P.', SVD, 10, 'French', 'Today 09:30 AM', 36.7),
  P(18, 'Rachel C.', CS, 2, 'Cantonese', 'Today 08:40 AM', 36.9),
]

export const SEED_ALERTS: Alert[] = [
  // (RED example exported separately as SEED_RED_ALERT, merged in adapter)
  {
    id: 'AL-4',
    patientId: 'PT-1052',
    status: 'RED',
    raisedAt: 3,
    sla: 'SLA: Immediate',
    tempTrend: 'Day 2: 36.7°C → Day 7: 39.2°C (+2.5°C)',
    badges: ['POD: Day 7 (OASIS 3rd)', 'Language: Arabic'],
    telemetry: ['Recorded Temp: 39.2°C', 'Threshold: >= 39.0°C (auto-escalation)', 'Reported: Chills'],
    sbar: {
      situation: 'Day 7 post-OASIS 3rd degree repair reporting 39.2°C with chills.',
      background: 'Spontaneous vaginal delivery with 3rd degree tear. No antipyretic reported in last 6 hours.',
      assessment: 'Temperature at or above the 39.0°C emergency threshold. Needs urgent clinician assessment.',
      recommendation: 'Patient instructed per protocol to call 911 / go to ER. Nurse to confirm contact immediately. Interpreter required (Arabic).',
    },
    interpreterLanguage: 'Arabic',
    primaryAction: { kind: 'interpreter', label: 'Launch Arabic Phone Encounter' },
    acknowledged: false,
  },
  {
    id: 'AL-2',
    patientId: 'PT-1042',
    status: 'YELLOW',
    raisedAt: 1,
    sla: 'SLA: Within 2h',
    badges: ['POD: Day 2 (SVD)', 'Language: Spanish'],
    telemetry: ['BP: 142/92 reported'],
    summary: 'Reported BP 142/92 on home cuff.',
    interpreterLanguage: 'Spanish',
    primaryAction: { kind: 'protocol', label: 'Review BP Protocol' },
    acknowledged: false,
  },
  {
    id: 'AL-3',
    patientId: 'PT-1043',
    status: 'AMBER',
    raisedAt: 0,
    sla: 'SLA: Hour 8 Outreach',
    badges: ['POD: Day 3 (SVD)', 'Language: Somali'],
    telemetry: ['Hour 8 no-response flag'],
    summary: 'Check-in sent 08:00; nudge sent 12:00. No patient response after 8 hours.',
    secondaryActions: ['Re-send SMS Prompt'],
    primaryAction: { kind: 'courtesy_call', label: 'Trigger Courtesy Protocol Call' },
    acknowledged: false,
  },
]

export const SEED_RED_ALERT: Alert = {
  id: 'AL-4',
  patientId: 'PT-1044',
  status: 'RED',
  raisedAt: 3,
  badges: ['POD: Day 7 (C-Section)', 'Language: English'],
  telemetry: [
    'Recorded Temp: 39.4°C',
    'Rigors: Shaking Chills Reported',
    'Incision: Redness + Drainage Reported',
  ],
  sbar: {
    situation:
      'Day 7 C-Section reporting 39.4°C with shaking chills and incision redness with drainage.',
    background:
      'Primary C-section. No antipyretic reported in the last 6 hours, so the reading is unmasked.',
    assessment:
      'Temperature at or above 39.0°C meets the RED escalation threshold, with systemic and wound symptoms reported. Needs immediate clinician assessment.',
    recommendation:
      'Immediate nurse call. Direct patient to the nearest Emergency Department or 911 per protocol. Notify on-call OB.',
  },
  primaryAction: { kind: 'courtesy_call', label: 'Call Patient Now — ED Directive' },
  secondaryActions: ['Notify On-Call OB'],
  acknowledged: false,
}

// Delivered by the mock adapter when "Selam's text" arrives (mirrors a live WebSocket update).
export const SELAM_ESCALATION_PATIENT: Patient = {
  ...SEED_PATIENTS[0],
  lastCheckIn: 'Just now',
  temp: 37.6,
  status: 'YELLOW',
}

export const SELAM_ESCALATION_ALERT: Alert = {
  id: 'AL-1',
  patientId: 'PT-1041',
  status: 'YELLOW',
  raisedAt: 2,
  sla: 'SLA: Within 2h',
  tempTrend: 'Day 2: 36.6°C → Day 4: 37.6°C (+1.0°C on Acetaminophen)',
  badges: ['POD: Day 4 (C-Section)', 'Language: Tigrinya'],
  telemetry: [
    'Temp: 37.6°C',
    '⚠️ Flag: Antipyretic Masked Window (Acetaminophen Active)',
    'Incision Pain: Worsening',
  ],
  sbar: {
    situation:
      'Day 4 Post-C-Section reporting 37.6°C with worsening surgical wound pain and rigors.',
    background:
      'Primary C-Section. Scheduled Acetaminophen 500mg QID chemically suppressing standard ≥38.0°C fever spikes.',
    assessment:
      'Worsening incision pain + rigors + recent antipyretic — possible masked fever. Needs clinician evaluation.',
    recommendation:
      'Nurse telephone triage within 2 hours. Medical telephone interpreter required (Tigrinya).',
  },
  interpreterLanguage: 'Tigrinya',
  primaryAction: { kind: 'interpreter', label: 'Launch Tigrinya Phone Encounter' },
  acknowledged: false,
}
