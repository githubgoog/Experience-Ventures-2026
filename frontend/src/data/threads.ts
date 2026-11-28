import type { Patient } from '../types'

export interface ThreadMsg {
  from: 'system' | 'patient'
  text: string
  native?: string
  time: string
}

export interface Summary {
  headline: string
  points: string[]
}

// MOCK DEMO DATA ONLY. In live mode these come from the backend (GET /patients/:id/thread).
export function getThread(p: Patient): ThreadMsg[] {
  const base: ThreadMsg[] = [
    { from: 'system', time: 'Day 2 09:00', text: `Hello ${p.name.split(' ')[0]}, this is Companion Loop from the hospital. Reply 1 if you feel well, 2 if you have concerns.` },
    { from: 'patient', time: 'Day 2 09:12', text: '1' },
  ]
  if (p.id === 'PT-1041') {
    const t: ThreadMsg[] = [
      ...base,
      { from: 'patient', time: 'Day 4 08:20', native: 'በዚ ፋሻ ገይረ ክሕጸብ ይኽእል ድየ?', text: 'Can I shower with my bandage?' },
      { from: 'system', time: 'Day 4 08:20', text: 'Yes, if your dressing is waterproof. Do not scrub the incision or soak in a bath. Pat dry gently. (Automated discharge FAQ)' },
      { from: 'system', time: 'Day 4 08:30', text: 'Scheduled check-in. What is your temperature in °C?' },
    ]
    if (p.status === 'GREEN') return t
    return [
      ...t,
      { from: 'patient', time: 'Day 4 08:31', text: '37.6' },
      { from: 'system', time: 'Day 4 08:31', text: 'Have you taken Tylenol (acetaminophen) in the last 6 hours? 1 = Yes, 2 = No' },
      { from: 'patient', time: 'Day 4 08:32', text: '1' },
      { from: 'system', time: 'Day 4 08:32', text: 'Is your incision pain worsening? 1 = Yes, 2 = No' },
      { from: 'patient', time: 'Day 4 08:32', text: '1' },
      { from: 'patient', time: 'Day 4 08:34', native: 'ኣካላተይ የንቀጥቅጥ ኣሎ', text: 'I have shaking chills.' },
      { from: 'system', time: 'Day 4 08:34', text: 'Thank you. A nurse will call you within 2 hours with an interpreter.' },
    ]
  }
  if (p.id === 'PT-1052')
    return [
      ...base,
      { from: 'system', time: 'Day 7 10:15', text: 'Scheduled check-in. What is your temperature in °C?' },
      { from: 'patient', time: 'Day 7 10:19', text: '39.2' },
      { from: 'system', time: 'Day 7 10:19', text: 'Do you have chills or shaking? 1 = Yes, 2 = No' },
      { from: 'patient', time: 'Day 7 10:20', text: '1' },
      { from: 'system', time: 'Day 7 10:20', text: 'Your temperature needs urgent attention. Call 911 or go to the nearest emergency department now. A nurse is also being alerted.' },
    ]
  if (p.id === 'PT-1042')
    return [
      ...base,
      { from: 'system', time: 'Day 2 10:10', text: 'Scheduled check-in. Do you have a blood pressure reading? Reply with the top number.' },
      { from: 'patient', time: 'Day 2 10:14', text: '142' },
      { from: 'system', time: 'Day 2 10:14', text: 'Thank you. A nurse will review your reading and contact you.' },
    ]
  if (p.id === 'PT-1043')
    return [
      { from: 'system', time: 'Day 3 08:00', text: 'Hello Amina, this is Companion Loop. Reply 1 if you feel well, 2 if you have concerns.' },
      { from: 'system', time: 'Day 3 12:00', text: 'Gentle reminder: please reply to your check-in when you can.' },
    ]
  return [
    ...base,
    { from: 'system', time: p.lastCheckIn, text: 'Scheduled check-in. What is your temperature in °C?' },
    { from: 'patient', time: p.lastCheckIn, text: p.temp === null ? '—' : p.temp.toFixed(1) },
    { from: 'system', time: p.lastCheckIn, text: 'Thank you. Your care team has your update.' },
  ]
}

// Mock stand-in for the LLM that formats summaries. Descriptive only — no diagnoses.
export function getSummary(p: Patient): Summary {
  const who = `${p.name}, postpartum day ${p.postpartumDay} (${p.delivery}), preferred language ${p.language}.`
  if (p.id === 'PT-1052')
    return {
      headline: 'Reported temperature at the emergency threshold.',
      points: [who, 'Reported 39.2°C and chills in today\'s check-in.', 'No antipyretic reported in the last 6 hours.', 'Auto-escalated per the 39.0°C rule; patient was told to call 911 / go to ER.', 'Arabic interpreter needed for nurse contact.'],
    }
  if (p.id === 'PT-1041' && p.status !== 'GREEN')
    return {
      headline: 'Low-grade temperature on acetaminophen with worsening pain and chills.',
      points: [who, 'Reported 37.6°C, which is below the usual 38.0°C flag.', 'Took acetaminophen within the last 6 hours, which can hide a fever.', 'Reported worsening incision pain and shaking chills in free text.', 'Needs nurse phone contact within 2 hours with a Tigrinya interpreter.'],
    }
  if (p.id === 'PT-1042')
    return { headline: 'Home blood pressure reading needs nurse review.', points: [who, 'Reported 142 systolic on a home cuff.', 'No other concerns reported in this check.'] }
  if (p.id === 'PT-1043')
    return { headline: 'No response to check-in (administrative outreach).', points: [who, 'Check-in sent 08:00 and a reminder at 12:00.', 'No reply after 8 hours. This is a communication gap, not a clinical report.'] }
  return {
    headline: 'No warning signs reported in this check.',
    points: [who, `Last contact: ${p.lastCheckIn}.`, p.temp === null ? 'No temperature recorded.' : `Recorded temperature ${p.temp.toFixed(1)}°C.`, 'No action required from the nurse team.'],
  }
}
