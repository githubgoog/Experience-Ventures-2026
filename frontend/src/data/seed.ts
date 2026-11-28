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
const SVD = 'Spontaneous Vaginal Delivery'
const OASIS = 'OASIS 3rd Degree'

// Selam starts GREEN (16 green / 1 yellow / 1 amber) and flips to YELLOW when the
// live text arrives -> 15 green / 2 yellow / 1 amber.
export const SEED_PATIENTS: Patient[] = [
  P(1, 'Selam T.', CS, 4, 'Tigrinya', '08:30 AM Today', 36.8),
  P(2, 'Maria G.', SVD, 2, 'Spanish', '10:14 AM Today', 36.9, 'YELLOW'),
  P(3, 'Amina K.', SVD, 3, 'Somali', 'Yesterday 06:00 PM', null, 'AMBER'),
  P(4, 'Jessica L.', CS, 7, 'English', '09:45 AM Today', 36.6),
  P(5, 'Fatima K.', SVD, 2, 'Arabic', '09:02 AM Today', 36.7),
  P(6, 'Sarah M.', OASIS, 4, 'English', '08:30 AM Today', 36.8),
  P(7, 'Chloe D.', CS, 10, 'French', '10:01 AM Today', 36.5),
  P(8, 'Priya S.', SVD, 14, 'English', '09:20 AM Today', 36.6),
  P(9, 'Mei L.', CS, 2, 'Cantonese', '08:55 AM Today', 36.7),
  P(10, 'Aisha B.', SVD, 7, 'Arabic', '09:38 AM Today', 36.8),
  P(11, 'Emily R.', CS, 4, 'English', '10:14 AM Today', 36.7),
  P(12, 'Nadia H.', OASIS, 7, 'Arabic', '08:47 AM Today', 36.6),
  P(13, 'Grace O.', SVD, 10, 'English', '09:10 AM Today', 36.5),
  P(14, 'Hana W.', CS, 14, 'Tigrinya', '08:30 AM Today', 36.7),
  P(15, 'Sofia V.', SVD, 4, 'Spanish', '09:50 AM Today', 36.8),
  P(16, 'Liza N.', CS, 7, 'Tagalog', '10:05 AM Today', 36.6),
  P(17, 'Olivia P.', SVD, 10, 'French', '09:30 AM Today', 36.7),
  P(18, 'Rachel C.', CS, 2, 'Cantonese', '08:40 AM Today', 36.9),
]

export const SEED_ALERTS: Alert[] = [
  {
    id: 'AL-2',
    patientId: 'PT-1042',
    status: 'YELLOW',
    raisedAt: 1,
    badges: ['Day 2 SVD', 'Language: Spanish'],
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
    badges: ['Day 3 SVD', 'Language: Somali'],
    telemetry: ['Hour 8 no-response flag'],
    summary: 'No response to scheduled check-in (non-clinical outreach).',
    primaryAction: { kind: 'courtesy_call', label: 'Trigger Courtesy Call' },
    acknowledged: false,
  },
]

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
  badges: ['Day 4 C-Section', 'Language: Tigrinya', '⚠️ Masked Fever Risk'],
  telemetry: [
    'Temp: 37.6°C (Analgesic Suppressed)',
    'Pain: Worsening',
    'Rigors: Shaking Chills',
  ],
  sbar: {
    situation:
      'Day 4 C-Section reporting 37.6°C with worsening surgical incision pain and chills.',
    background:
      'Active on regular Acetaminophen 500mg QID (antipyretic may suppress a typical 38.0°C spike).',
    assessment:
      'Worsening incision pain + chills + recent antipyretic — possible masked fever. Needs clinician assessment.',
    recommendation:
      'Nurse telephone triage within 2 hours. Medical interpreter required (Tigrinya).',
  },
  interpreterLanguage: 'Tigrinya',
  primaryAction: { kind: 'interpreter', label: 'Launch Tigrinya Interpreter' },
  acknowledged: false,
}
