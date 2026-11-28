import type { Alert, Patient, PhoneMessage } from '../types'

export interface ThreadMsg {
  from: 'system' | 'nurse' | 'patient'
  text: string
  native?: string
  time: string
}

export interface ClinicalDocument {
  title: string
  chiefComplaint: string
  sbar: {
    situation: string
    background: string
    assessment: string
    recommendation: string
  }
  vitals: {
    temp: string
    antipyretic: string
    symptoms: string
    lastContact: string
  }
  communicationPlan: string
}

// MOCK DEMO DATA ONLY. In live mode these come from the backend (GET /patients/:id/thread).
export function getThread(p: Patient): ThreadMsg[] {
  const base: ThreadMsg[] = [
    {
      from: 'system',
      time: 'Day 2 09:00',
      text: `Hello ${p.name.split(' ')[0]}, this is Companion Loop from the hospital. Reply 1 if you feel well, 2 if you have concerns.`,
    },
    { from: 'patient', time: 'Day 2 09:12', text: '1' },
  ]
  if (p.id === 'PT-1041') {
    const t: ThreadMsg[] = [
      ...base,
      {
        from: 'patient',
        time: 'Day 4 08:20',
        native: 'በዚ ፋሻ ገይረ ክሕጸብ ይኽእል ድየ?',
        text: 'Can I shower with my bandage?',
      },
      {
        from: 'system',
        time: 'Day 4 08:20',
        text: 'Yes, if your dressing is waterproof. Do not scrub the incision or soak in a bath. Pat dry gently. (Automated discharge FAQ)',
      },
      {
        from: 'system',
        time: 'Day 4 08:30',
        text: 'Scheduled check-in. What is your temperature in °C?',
      },
    ]
    if (p.status === 'GREEN') return t
    return [
      ...t,
      { from: 'patient', time: 'Day 4 08:31', text: '37.6' },
      {
        from: 'system',
        time: 'Day 4 08:31',
        text: 'Have you taken Tylenol (acetaminophen) in the last 6 hours? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'Day 4 08:32', text: '1' },
      {
        from: 'system',
        time: 'Day 4 08:32',
        text: 'Is your incision pain worsening? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'Day 4 08:32', text: '1' },
      {
        from: 'patient',
        time: 'Day 4 08:34',
        native: 'ኣካላተይ የንቀጥቅጥ ኣሎ',
        text: 'I have shaking chills.',
      },
      {
        from: 'system',
        time: 'Day 4 08:34',
        text: 'Thank you. A nurse will call you within 2 hours with an interpreter.',
      },
    ]
  }
  if (p.id === 'PT-1052')
    return [
      ...base,
      {
        from: 'system',
        time: 'Day 7 10:15',
        text: 'Scheduled check-in. What is your temperature in °C?',
      },
      { from: 'patient', time: 'Day 7 10:19', text: '39.2' },
      {
        from: 'system',
        time: 'Day 7 10:19',
        text: 'Do you have chills or shaking? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'Day 7 10:20', text: '1' },
      {
        from: 'system',
        time: 'Day 7 10:20',
        text: 'Your temperature needs urgent attention. Call 911 or go to the nearest emergency department now. A nurse is also being alerted.',
      },
    ]
  if (p.id === 'PT-1044')
    return [
      ...base,
      {
        from: 'system',
        time: 'Day 7 10:12',
        text: 'Scheduled check-in. What is your temperature in °C?',
      },
      { from: 'patient', time: 'Day 7 10:20', text: '39.4' },
      {
        from: 'system',
        time: 'Day 7 10:20',
        text: 'Your temperature needs urgent attention. Call 911 or go to the nearest emergency department now. A nurse is also being alerted.',
      },
    ]
  if (p.id === 'PT-1042')
    return [
      ...base,
      {
        from: 'system',
        time: 'Day 2 10:10',
        text: 'Scheduled check-in. Do you have a blood pressure reading? Reply with the top number.',
      },
      { from: 'patient', time: 'Day 2 10:14', text: '142' },
      {
        from: 'system',
        time: 'Day 2 10:14',
        text: 'Thank you. A nurse will review your reading and contact you.',
      },
    ]
  if (p.id === 'PT-1043')
    return [
      {
        from: 'system',
        time: 'Day 3 08:00',
        text: 'Hello Amina, this is Companion Loop. Reply 1 if you feel well, 2 if you have concerns.',
      },
      {
        from: 'system',
        time: 'Day 3 12:00',
        text: 'Gentle reminder: please reply to your check-in when you can.',
      },
    ]
  return [
    ...base,
    {
      from: 'system',
      time: p.lastCheckIn,
      text: 'Scheduled check-in. What is your temperature in °C?',
    },
    {
      from: 'patient',
      time: p.lastCheckIn,
      text: p.temp === null ? '—' : p.temp.toFixed(1),
    },
    {
      from: 'system',
      time: p.lastCheckIn,
      text: 'Thank you. Your care team has your update.',
    },
  ]
}

// Mock stand-in for structured clinical summary document. Descriptive only — no diagnoses.
export function getClinicalDocument(p: Patient): ClinicalDocument {
  if (p.id === 'PT-1052' || p.id === 'PT-1044') {
    const tempStr = p.temp !== null ? `${p.temp.toFixed(1)}°C` : '—'
    return {
      title: 'POSTPARTUM TELEMETRY & TRIAGE CLINICAL SUMMARY',
      chiefComplaint: `Temperature ${tempStr} (>= 39.0°C emergency threshold) reported via SMS check-in.`,
      sbar: {
        situation: `Postpartum Day ${p.postpartumDay} (${p.delivery}) reporting temperature ${tempStr}.`,
        background: `Discharged with standard post-op surveillance. No antipyretic intake reported in the last 6 hours.`,
        assessment: `Meets >= 39.0°C critical escalation criteria. Requires immediate clinician evaluation.`,
        recommendation: `Automated 911/ED directive issued to patient. RN to confirm emergency contact immediately (${p.language} interpreter if needed).`,
      },
      vitals: {
        temp: `${tempStr} (Critical >= 39.0°C)`,
        antipyretic: 'None reported in last 6h',
        symptoms: p.id === 'PT-1052' ? 'Chills / rigors reported' : 'High fever reported',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: `Primary language: ${p.language}. Connect hospital medical interpreter prior to outbound confirmation call.`,
    }
  }

  if (p.id === 'PT-1041' && p.status !== 'GREEN') {
    return {
      title: 'POSTPARTUM TELEMETRY & TRIAGE CLINICAL SUMMARY',
      chiefComplaint: 'Low-grade temperature (37.6°C) on recent acetaminophen with worsening pain and chills.',
      sbar: {
        situation: 'Day 4 Post-C-Section reporting 37.6°C, worsening surgical wound pain, and shaking chills.',
        background: 'Active on regular Acetaminophen 500mg QID (antipyretic may mask a >= 38.0°C fever spike).',
        assessment: 'Worsening incision pain + chills + recent antipyretic — possible masked fever. Needs clinician assessment.',
        recommendation: 'Nurse telephone triage within 2 hours. Medical telephone interpreter required (Tigrinya).',
      },
      vitals: {
        temp: '37.6°C (Antipyretic Window)',
        antipyretic: 'Acetaminophen within < 6h',
        symptoms: 'Worsening incision pain, shaking chills',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: 'Primary language: Tigrinya. Connect WRHN Lingotec / hospital interpreter before dialing.',
    }
  }

  if (p.id === 'PT-1042') {
    return {
      title: 'POSTPARTUM TELEMETRY & TRIAGE CLINICAL SUMMARY',
      chiefComplaint: 'Elevated home blood pressure reading (142/92) reported during Day 2 check-in.',
      sbar: {
        situation: 'Day 2 Spontaneous Vaginal Delivery reporting home BP 142/92.',
        background: 'Enrolled in postpartum SMS surveillance. No fever or wound concerns reported.',
        assessment: 'Elevated postpartum blood pressure reading requiring RN protocol review.',
        recommendation: 'Review postpartum hypertension protocol and follow up via telephone (Spanish interpreter).',
      },
      vitals: {
        temp: p.temp !== null ? `${p.temp.toFixed(1)}°C` : '—',
        antipyretic: 'Not reported',
        symptoms: 'Home BP 142/92',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: 'Primary language: Spanish. Connect medical interpreter for BP symptom screening.',
    }
  }

  if (p.id === 'PT-1043') {
    return {
      title: 'POSTPARTUM TELEMETRY & OUTREACH SUMMARY',
      chiefComplaint: 'No patient response to scheduled Day 3 SMS check-in (8-hour outreach flag).',
      sbar: {
        situation: 'Day 3 Spontaneous Vaginal Delivery with no SMS reply after initial prompt (08:00) and nudge (12:00).',
        background: 'Enrolled in automated SMS surveillance. No clinical warning signs reported prior.',
        assessment: 'Administrative outreach gap — not a clinical escalation.',
        recommendation: 'Trigger courtesy outreach call or re-send SMS prompt in Somali.',
      },
      vitals: {
        temp: 'Not recorded',
        antipyretic: 'Unknown',
        symptoms: 'No response',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: 'Primary language: Somali. Confirm phone connectivity and preferred check-in channel.',
    }
  }

  return {
    title: 'POSTPARTUM TELEMETRY & TRIAGE CLINICAL SUMMARY',
    chiefComplaint: 'Routine scheduled post-discharge SMS check-in.',
    sbar: {
      situation: `Postpartum Day ${p.postpartumDay} (${p.delivery}) completed scheduled check-in.`,
      background: 'Enrolled in automated post-discharge surveillance.',
      assessment: 'No warning signs reported in this check.',
      recommendation: 'Continue routine automated SMS check-ins per schedule. No nurse action required.',
    },
    vitals: {
      temp: p.temp !== null ? `${p.temp.toFixed(1)}°C` : '—',
      antipyretic: 'None reported',
      symptoms: 'None reported',
      lastContact: p.lastCheckIn,
    },
    communicationPlan: `Primary language: ${p.language}. Automated multilingual SMS active.`,
  }
}

/**
 * Seed history in the nurse phone's message shape. For the live patient the baseline
 * (pre-escalation) history is used so mock fever messages don't mix with live texts.
 */
export function getPhoneSeed(p: Patient, live = false): PhoneMessage[] {
  const src = getThread(live ? { ...p, status: 'GREEN' } : p)
  return src.map((m, i) => ({
    id: `seed-${p.id}-${i}`,
    sender: m.from === 'system' ? 'care-team' : m.from,
    text: m.text,
    native: m.native,
    timeLabel: m.time,
  }))
}

/** Clinical document built from the newest live SMS alert (replaces seed data for live patients). */
export function getLiveClinicalDocument(p: Patient, a: Alert): ClinicalDocument {
  const temp = a.reportedTemp ?? null
  const antipyretic = a.telemetry.some((t) => /antipyretic/i.test(t))
  const symptoms = a.telemetry.filter((t) => !/temp|antipyretic/i.test(t))
  const received = new Date(a.raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return {
    title: 'POSTPARTUM TELEMETRY & TRIAGE CLINICAL SUMMARY',
    chiefComplaint: a.reason ?? a.sbar?.assessment ?? a.summary ?? 'Live SMS alert',
    sbar: a.sbar ?? {
      situation: a.message ? `Patient reported via SMS: "${a.message}"` : (a.summary ?? '—'),
      background: '—',
      assessment: a.reason ?? '—',
      recommendation: '—',
    },
    vitals: {
      temp: temp !== null ? `${temp.toFixed(1)}°C (patient-reported)` : 'Not reported',
      antipyretic: antipyretic ? 'Antipyretic reported' : 'None reported',
      symptoms: symptoms.length ? symptoms.join('; ') : 'None reported',
      lastContact: `Today ${received} (live SMS)`,
    },
    communicationPlan: `Primary language: ${p.language}. ${
      a.interpreterLanguage ? `Connect a ${a.interpreterLanguage} medical interpreter before the callback. ` : ''
    }Live SMS thread active; nurse replies are delivered to the patient's phone.`,
  }
}

export function getNextCallSchedule(p: Patient): string {
  if (p.status === 'RED') return 'STAT — Immediate confirmation call required'
  if (p.status === 'YELLOW') return 'Within 2 hours (Priority RN callback)'
  if (p.status === 'AMBER') return 'Today 04:00 PM (Courtesy outreach)'
  return `Day ${p.postpartumDay + 2} at 09:00 AM (Routine check)`
}

export function answerPatientQuestion(p: Patient, rawQuestion: string): string {
  const q = rawQuestion.toLowerCase()
  const doc = getClinicalDocument(p)

  if (q.includes('temp') || q.includes('fever') || q.includes('hot') || q.includes('37') || q.includes('39')) {
    return `Recorded temperature: ${doc.vitals.temp}. Antipyretic status: ${doc.vitals.antipyretic}. ${doc.sbar.assessment}`
  }
  if (q.includes('med') || q.includes('tylenol') || q.includes('acetaminophen') || q.includes('pain') || q.includes('chill') || q.includes('symptom')) {
    return `Symptoms: ${doc.vitals.symptoms}. Antipyretic window: ${doc.vitals.antipyretic}. Background: ${doc.sbar.background}`
  }
  if (q.includes('lang') || q.includes('interp') || q.includes('speak') || q.includes('translate')) {
    return doc.communicationPlan
  }
  if (q.includes('why') || q.includes('flag') || q.includes('status') || q.includes('alert') || q.includes('risk')) {
    return `Status is ${p.status}. ${doc.chiefComplaint} Assessment: ${doc.sbar.assessment}`
  }
  if (q.includes('next') || q.includes('do') || q.includes('recommend') || q.includes('call') || q.includes('plan')) {
    return `Next scheduled call: ${getNextCallSchedule(p)}. Recommendation: ${doc.sbar.recommendation}`
  }
  if (q.includes('deliver') || q.includes('day') || q.includes('pod') || q.includes('birth')) {
    return `${p.name} (${p.id}) is Postpartum Day ${p.postpartumDay} following ${p.delivery}. Last contact: ${p.lastCheckIn}.`
  }
  return `${p.name} (POD Day ${p.postpartumDay}, ${p.delivery}): ${doc.chiefComplaint} Vitals: ${doc.vitals.temp} | Symptoms: ${doc.vitals.symptoms}. Recommendation: ${doc.sbar.recommendation}`
}
