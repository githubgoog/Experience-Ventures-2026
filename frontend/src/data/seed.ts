import type { Alert, Patient } from '../types'

const DOBS = [
  '1996-04-12',
  '1994-08-23',
  '1992-11-05',
  '1995-02-19',
  '1998-07-14',
  '1993-05-30',
  '1991-09-08',
  '1997-01-27',
  '1995-12-03',
  '1990-06-15',
  '1999-03-22',
  '1993-10-11',
  '1996-08-01',
  '1992-04-18',
  '1997-11-29',
  '1994-02-07',
  '1991-07-25',
  '1998-09-16',
]

const ALT_NAMES = [
  'Dawit T.',
  'Carlos G.',
  'Hassan K.',
  'Mark L.',
  'Omar K.',
  'Daniel M.',
  'Lucas D.',
  'Rohan S.',
  'Kevin L.',
  'Youssef B.',
  'Ryan R.',
  'Tariq H.',
  'Samuel O.',
  'Bereket W.',
  'Mateo V.',
  'Paolo N.',
  'Julien P.',
  'Eric C.',
]

const DEFAULT_RISKS = [
  'G1P1 • Emergency C/S • PROM >18h',
  'G2P2 • SVD • 2nd-degree laceration',
  'G3P3 • Uncomplicated SVD • GBS+',
  'G1P1 • Primary C/S • GDM',
  'G2P2 • Uncomplicated SVD',
  'G1P1 • SVD • OASIS 3rd-degree repair',
  'G2P2 • Scheduled C/S',
  'G1P1 • Uncomplicated SVD',
  'G1P1 • Scheduled C/S',
  'G3P2 • Uncomplicated SVD • GBS+',
  'G2P2 • Scheduled C/S',
  'G2P2 • SVD • OASIS 3rd-degree repair',
  'G1P1 • Uncomplicated SVD',
  'G2P2 • Scheduled C/S',
  'G1P1 • Uncomplicated SVD • GBS+',
  'G2P1 • Scheduled C/S',
  'G1P1 • Uncomplicated SVD',
  'G1P1 • Scheduled C/S',
]

function consentDateForPpd(ppd: number, n: number): string {
  const day = Math.max(15, 29 - ppd)
  const hr = (11 + (n % 6)).toString().padStart(2, '0')
  const min = ((n * 10) % 60).toString().padStart(2, '0')
  return `Verified Nov ${day}, ${hr}:${min} (Revocable via STOP)`
}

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
  extra?: Partial<Patient>,
): Patient => ({
  id: `PT-${1040 + n}`,
  name,
  dob: DOBS[n - 1] ?? '1995-05-15',
  phone: `(519) 555-01${(40 + n).toString().padStart(2, '0')}`,
  delivery,
  postpartumDay,
  language,
  allergies: n === 2 || n === 12 ? 'Penicillin (Rash)' : 'NKDA',
  riskFactors: DEFAULT_RISKS[n - 1] ?? 'G1P1 • Uncomplicated SVD',
  prescribedMed:
    delivery === 'C-Section'
      ? 'Rx: Acetaminophen 500mg PO QID'
      : delivery === 'OASIS 3rd'
        ? 'Rx: Ibuprofen 400mg PO PRN'
        : 'Rx: Acetaminophen 500mg PO PRN',
  callbackPreference:
    status === 'AMBER'
      ? 'Not set (No reply)'
      : status === 'RED'
        ? 'Requested: Call Now'
        : 'Call in 1 Hour',
  smsDeliveryStatus:
    status === 'AMBER'
      ? 'Delivered (2 attempts: 08:00, 12:00) • No reply'
      : `Delivered • Replied ${lastCheckIn}`,
  consentTimestamp: consentDateForPpd(postpartumDay, n),
  alternateContact: {
    name: ALT_NAMES[n - 1] ?? 'Emergency Contact',
    relation: 'Spouse',
    phone: `(519) 555-01${(80 + n).toString().padStart(2, '0')}`,
  },
  lastCheckIn,
  temp,
  tempTrend:
    temp !== null
      ? `PPD ${Math.max(1, postpartumDay - 2)}: 36.6°C → PPD ${postpartumDay}: ${temp.toFixed(1)}°C`
      : undefined,
  status,
  ...extra,
})

const CS = 'C-Section'
const SVD = 'SVD'
const OASIS = 'OASIS 3rd'

// Seed snapshot for initial load: 14 Green, 1 Yellow (Maria G.), 1 Amber (Amina K.), 2 Red (Jessica L., Nadia H.).
export const SEED_PATIENTS: Patient[] = [
  P(1, 'Meron T.', CS, 4, 'Tigrinya', 'Today 08:30 AM', 36.6, 'GREEN', {
    dob: '1996-04-12',
    riskFactors: 'G1P1 • Emergency C/S • PROM >18h',
    callbackPreference: 'Requested: Call Now',
    tempTrend: 'PPD 2: 36.6°C → PPD 4: 36.6°C',
  }),
  P(2, 'Maria G.', SVD, 2, 'Spanish', 'Today 10:14 AM', 38.2, 'YELLOW', {
    allergies: 'Penicillin (Rash)',
    riskFactors: 'G2P2 • SVD • 2nd-degree laceration',
    callbackPreference: 'Call in 1 Hour',
    tempTrend: 'PPD 1: 36.8°C → PPD 2: 38.2°C (+1.4°C)',
  }),
  P(3, 'Amina K.', SVD, 3, 'Somali', 'Yesterday 06:00 PM', null, 'AMBER', {
    riskFactors: 'G3P3 • Uncomplicated SVD • GBS+',
    callbackPreference: 'Not set (No reply)',
    smsDeliveryStatus: 'Delivered (2 attempts: 08:00, 12:00) • No reply',
    alternateContact: { name: 'Hassan K.', relation: 'Spouse', phone: '(519) 555-0199' },
    tempTrend: 'PPD 1: 36.7°C → PPD 3: No reply today',
  }),
  P(4, 'Jessica L.', CS, 7, 'English', 'Today 10:16 AM', 39.4, 'RED', {
    riskFactors: 'G1P1 • Primary C/S • GDM',
    callbackPreference: 'Requested: Call Now',
    prescribedMed: 'Rx: Acetaminophen 500mg PO PRN',
    tempTrend: 'PPD 2: 36.6°C → PPD 7: 39.4°C (+2.8°C)',
  }),
  P(5, 'Fatima K.', SVD, 2, 'Arabic', 'Today 09:02 AM', 36.7),
  P(6, 'Sarah M.', OASIS, 4, 'English', 'Today 08:30 AM', 36.8),
  P(7, 'Chloe D.', CS, 10, 'French', 'Today 10:01 AM', 36.5),
  P(8, 'Priya S.', SVD, 14, 'English', 'Today 09:20 AM', 36.6),
  P(9, 'Mei L.', CS, 2, 'Cantonese', 'Today 08:55 AM', 36.7),
  P(10, 'Aisha B.', SVD, 7, 'Arabic', 'Today 09:38 AM', 36.8),
  P(11, 'Emily R.', CS, 4, 'English', 'Today 10:14 AM', 36.7),
  P(12, 'Nadia H.', OASIS, 7, 'Arabic', 'Today 10:22 AM', 39.2, 'RED', {
    allergies: 'Penicillin (Rash)',
    riskFactors: 'G2P2 • SVD • OASIS 3rd-degree repair',
    callbackPreference: 'Requested: Call Now',
    tempTrend: 'PPD 2: 36.7°C → PPD 7: 39.2°C (+2.5°C)',
  }),
  P(13, 'Grace O.', SVD, 10, 'English', 'Today 09:10 AM', 36.5),
  P(14, 'Hana W.', CS, 14, 'Tigrinya', 'Today 08:30 AM', 36.7),
  P(15, 'Sofia V.', SVD, 4, 'Spanish', 'Today 09:50 AM', 36.8),
  P(16, 'Liza N.', CS, 7, 'Tagalog', 'Today 10:05 AM', 36.6),
  P(17, 'Olivia P.', SVD, 10, 'French', 'Today 09:30 AM', 36.7),
  P(18, 'Rachel C.', CS, 2, 'Cantonese', 'Today 08:40 AM', 36.9),
]

const minsAgo = (m: number) => Date.now() - m * 60_000

export const SEED_ALERTS: Alert[] = [
  {
    id: 'AL-5',
    patientId: 'PT-1044',
    status: 'RED',
    raisedAt: minsAgo(12),
    sla: 'SLA: Immediate',
    tempTrend: 'PPD 2: 36.6°C → PPD 7: 39.4°C (+2.8°C)',
    badges: ['PPD: Day 7 (C-Section)', 'Language: English'],
    telemetry: [
      'Recorded Temp: 39.4°C',
      'Rigors: Shaking Chills Reported',
      'Incision: Redness + Drainage Reported',
    ],
    sbar: {
      situation:
        'PPD 7 (C-Section) reporting temperature 39.4°C with shaking chills and wound redness/drainage.',
      background:
        'Primary C-section. No antipyretic reported in the last 6 hours, so reading is unmasked.',
      assessment:
        'Temperature >= 39.0°C meets critical RED escalation threshold with systemic and wound flags reported. Requires immediate clinician evaluation.',
      recommendation:
        'Automated 911/ED directive issued. RN to call patient immediately via desk phone to confirm 911/ED transit and notify on-call OB.',
    },
    primaryAction: { kind: 'courtesy_call', label: 'Confirm ED / 911 Contact' },
    secondaryActions: ['Notify On-Call OB'],
    acknowledged: false,
  },
  {
    id: 'AL-4',
    patientId: 'PT-1052',
    status: 'RED',
    raisedAt: minsAgo(6),
    sla: 'SLA: Immediate',
    tempTrend: 'PPD 2: 36.7°C → PPD 7: 39.2°C (+2.5°C)',
    badges: ['PPD: Day 7 (OASIS 3rd)', 'Language: Arabic'],
    telemetry: ['Recorded Temp: 39.2°C', 'Threshold: >= 39.0°C (auto-escalation)', 'Reported: Chills'],
    sbar: {
      situation: 'PPD 7 post-OASIS 3rd degree repair reporting 39.2°C with chills.',
      background: 'Spontaneous vaginal delivery with 3rd degree tear. No antipyretic reported in last 6 hours.',
      assessment: 'Temperature at or above the 39.0°C emergency threshold. Needs urgent clinician assessment.',
      recommendation:
        'Automated 911/ED directive issued. RN to call patient immediately via desk phone (Arabic Lingotec OPI required) to confirm 911/ED transit and notify on-call OB.',
    },
    interpreterLanguage: 'Arabic',
    primaryAction: { kind: 'interpreter', label: 'Bridge Arabic Interpreter' },
    acknowledged: false,
  },
  {
    id: 'AL-2',
    patientId: 'PT-1042',
    status: 'YELLOW',
    raisedAt: minsAgo(14),
    sla: 'SLA: Within 2h',
    tempTrend: 'PPD 1: 36.8°C → PPD 2: 38.2°C (+1.4°C)',
    badges: ['PPD: Day 2 (SVD)', 'Language: Spanish'],
    telemetry: ['Isolated Temp: 38.2°C', 'Worsening perineal pain + foul lochia'],
    sbar: {
      situation: 'PPD 2 SVD reporting isolated temperature 38.2°C with worsening perineal pain and foul-smelling lochia.',
      background: 'Spontaneous vaginal delivery. Prescribed Acetaminophen 500mg PO PRN; none reported in past 6 hours.',
      assessment: 'Elevated temperature >= 38.0°C with localized perineal and lochia warning signs reported. Needs clinician assessment.',
      recommendation: 'Nurse telephone triage within 2 hours via desk phone. Medical interpreter required (Spanish).',
    },
    interpreterLanguage: 'Spanish',
    primaryAction: { kind: 'interpreter', label: 'Bridge Spanish Interpreter' },
    acknowledged: false,
  },
  {
    id: 'AL-3',
    patientId: 'PT-1043',
    status: 'AMBER',
    raisedAt: minsAgo(480),
    sla: 'SLA: Hour 8 Outreach',
    badges: ['PPD: Day 3 (SVD)', 'Language: Somali'],
    telemetry: ['Hour 8 no-response flag'],
    summary: 'Check-in sent 08:00; nudge sent 12:00. No patient response after 8 hours (Unit Clerk / Admin outreach).',
    secondaryActions: ['Re-send SMS Prompt'],
    primaryAction: { kind: 'courtesy_call', label: 'Log Courtesy Outreach' },
    acknowledged: false,
  },
]

// Delivered by the mock adapter when "Meron's text" arrives (mirrors a live WebSocket update).
export const MERON_ESCALATION_PATIENT: Patient = {
  ...SEED_PATIENTS[0],
  lastCheckIn: 'Just now',
  smsDeliveryStatus: 'Delivered • Replied Just now',
  temp: 37.6,
  tempTrend: 'PPD 2: 36.6°C → PPD 4: 37.6°C (+1.0°C on Acetaminophen)',
  status: 'YELLOW',
}

export const MERON_ESCALATION_ALERT: Alert = {
  id: 'AL-1',
  patientId: 'PT-1041',
  status: 'YELLOW',
  raisedAt: Date.now(),
  sla: 'SLA: Within 2h',
  tempTrend: 'PPD 2: 36.6°C → PPD 4: 37.6°C (+1.0°C on Acetaminophen)',
  badges: ['PPD: Day 4 (C-Section)', 'Language: Tigrinya'],
  telemetry: [
    'Temp: 37.6°C',
    '⚠️ Flag: Antipyretic Masked Window (Acetaminophen Active)',
    'Incision Pain: Worsening',
  ],
  sbar: {
    situation:
      'PPD 4 Post-C-Section reporting 37.6°C with worsening surgical wound pain and rigors.',
    background:
      'Primary C-Section. Scheduled Acetaminophen 500mg QID chemically suppressing standard >= 38.0°C fever spikes.',
    assessment:
      'Worsening incision pain + rigors + recent antipyretic — possible masked fever. Needs clinician evaluation.',
    recommendation:
      'Nurse telephone triage within 2 hours. Medical telephone interpreter required (Tigrinya).',
  },
  interpreterLanguage: 'Tigrinya',
  primaryAction: { kind: 'interpreter', label: 'Bridge Tigrinya Interpreter' },
  acknowledged: false,
}
