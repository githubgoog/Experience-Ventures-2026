import type { Alert, Patient, PatientIntake, PhoneMessage } from '../types'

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

export interface VerifiedTemplate {
  id: string
  label: string
  english: string
  translations: Record<string, string>
}

export const VERIFIED_TEMPLATES: VerifiedTemplate[] = [
  {
    id: 'callback-window',
    label: 'Send Callback Window Prompt',
    english:
      'A hospital nurse is reviewing your update. Would you like a call now or in 1 hour? Reply 1 for Now, 2 for 1 Hour.',
    translations: {
      Tigrinya:
        'ናይ ሆስፒታል ነርስ መልእኽትኺ ትምርምሮ ኣላ። ሕጂ ክንድውለልኪ ዶ ወይስ ድሕሪ 1 ሰዓት? ንሕጂ 1፡ ን1 ሰዓት 2 ጸሓፊ።',
      Arabic:
        'تقوم ممرضة المستشفى بمراجعة تحديثك. هل تفضلين الاتصال الآن أم بعد ساعة؟ أرسلي 1 للآن، 2 بعد ساعة.',
      Spanish:
        'Una enfermera del hospital está revisando su mensaje. ¿Prefiere una llamada ahora o en 1 hora? Responda 1 para Ahora, 2 para 1 Hora.',
      Somali:
        'Kalkaalisada isbitaalka ayaa dib u eegaysa fariintaada. Ma rabtaa in lagugu soo waco hadda mise 1 saac kadib? Ku jawaab 1 Hadda, 2 Saac kadib.',
    },
  },
  {
    id: 'ed-directive',
    label: 'Send 911/ED Directive',
    english:
      'Your update needs urgent medical care today. Please call 911 or go to the nearest Emergency Department now.',
    translations: {
      Tigrinya:
        'መልእኽትኺ ሎሚ ህጹጽ ሕክምናዊ ክንክን የድልዮ። በጃኺ ሕጂ ናብ 911 ደውሊ ወይ ናብ ዝቐረበ ህጹጽ ክፍሊ (ER) ኪዲ።',
      Arabic:
        'يتطلب تحديثك رعاية طبية عاجلة اليوم. يرجى الاتصال بـ 911 أو التوجه إلى أقرب قسم طوارئ الآن.',
      Spanish:
        'Su actualización requiere atención médica urgente hoy. Por favor llame al 911 o vaya a la sala de emergencias más cercana ahora.',
      Somali:
        'Fariintaadu waxay u baahan tahay daryeel caafimaad oo degdeg ah maanta. Fadlan wac 911 ama tag qeybta gurmadka degdegga ah hadda.',
    },
  },
]

export function getTranslatedTemplate(t: VerifiedTemplate, language: string): { text: string; native?: string } {
  const native = t.translations[language]
  return native ? { text: t.english, native } : { text: t.english }
}

// MOCK DEMO DATA ONLY. In live mode these come from the backend (GET /patients/:id/thread).
export function getThread(p: Patient): ThreadMsg[] {
  const greetingNative: Record<string, string> = {
    Tigrinya:
      'Companion Loop ናይ ሆስፒታል ምርመራ። ጽቡቕ እንተሃሊኺ 1፡ ስክፍታ እንተሃልዩኪ 2፡ ሕቶ ንምሕታት 4 ጸሓፊ። ንህጹጽ ኩነታት ናብ 911 ደውሊ። ንምቁራጽ STOP ጸሓፊ።',
    Arabic:
      'متابعة Companion Loop من المستشفى. أرسلي 1 إذا كنتِ بخير، 2 إذا كان لديكِ قلق، أو 4 لطرح سؤال. للحالات الطارئة اتصلي بـ 911. لإلغاء الاشتراك أرسلي STOP.',
    Spanish:
      'Chequeo hospitalario de Companion Loop. Responda 1 si se siente bien, 2 si tiene molestias o 4 para hacer una pregunta. Para emergencias, llame al 911. Responda STOP para cancelar.',
    Somali:
      'Hubinta isbitaalka ee Companion Loop. Ku jawaab 1 haddii aad fiican tahay, 2 haddii aad qabto walaac, ama 4 si aad su’aal u weydiiso. Xaaladaha degdegga ah wac 911. Ku jawaab STOP si aad uga baxdo.',
  }

  const base: ThreadMsg[] = [
    {
      from: 'system',
      time: 'PPD 2 09:00',
      native: greetingNative[p.language],
      text: 'Companion Loop hospital check-in. Reply 1 if you feel well, 2 if you have concerns, or 4 to ask a question. For emergencies, call 911. Reply STOP to opt out.',
    },
    { from: 'patient', time: 'PPD 2 09:12', text: '1' },
  ]
  if (p.id === 'PT-1041') {
    const t: ThreadMsg[] = [
      ...base,
      {
        from: 'patient',
        time: 'PPD 1 08:20',
        native: 'በዚ ፋሻ ገይረ ክሕጸብ ይኽእል ድየ?',
        text: 'Can I shower with my bandage?',
      },
      {
        from: 'system',
        time: 'PPD 1 08:20',
        native:
          'እወ! መሸፈኒኺ ማይ ዘይኣትዎ እንተኾይኑ ድሕሪ 48 ሰዓት ብህድኣት ሻወር ክትወስዲ ትኽእሊ ኢኺ። ብጽሩይ ፎጣ ኣንቅጽዮ።',
        text: 'Automated protocol reply sent: Advised gentle shower permitted 48h after discharge; pat dry.',
      },
      {
        from: 'system',
        time: 'PPD 1 08:30',
        native: 'መደበኛ ምርመራ፡ ሙቐት ኣካላትኪ ብ °C ክንደይ እዩ? (ኣብነት፡ 37.2)',
        text: 'Scheduled check-in: What is your temperature in °C? (Example: 37.2)',
      },
    ]
    if (p.status === 'GREEN') return t
    return [
      ...t,
      { from: 'patient', time: 'PPD 1 08:31', text: '37.6' },
      {
        from: 'system',
        time: 'PPD 1 08:31',
        native: 'ኣብ ዝሓለፈ 6 ሰዓታት ታይለኖል (Acetaminophen) ወይ ኣይቡፕሮፌን (Advil) ወሲድኪ ዶ? 1 = እወ, 2 = ኣይፋል',
        text: 'Have you taken Tylenol (acetaminophen) or Ibuprofen (Advil) in the last 6 hours? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'PPD 1 08:32', text: '1' },
      {
        from: 'system',
        time: 'PPD 1 08:32',
        native: 'ስፍየትኪ/ቁስልኺ ዝያዳ ቃንዛ፡ ምቅላሕ፡ ሕበጥ ወይ ፈሳሲ ምውጻእ ኣሎ ዶ? 1 = እወ, 2 = ኣይፋል',
        text: 'Is your incision more painful, red, swollen, or leaking? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'PPD 1 08:32', text: '1' },
      {
        from: 'patient',
        time: 'PPD 1 08:34',
        native: 'ኣካላተይ የንቀጥቅጥ ኣሎ',
        text: 'I have shaking chills.',
      },
      {
        from: 'system',
        time: 'PPD 1 08:34',
        native: 'የቐንየልና። ናይ ሆስፒታል ነርስ ኣብ ውሽጢ 2 ሰዓት ብቋንቋ ትግርኛ ተርጓሚ ሒዛ ክትድውል እያ።',
        text: 'Thank you. A hospital nurse will call within 2 hours with a Tigrinya interpreter.',
      },
    ]
  }
  if (p.id === 'PT-1052')
    return [
      ...base,
      {
        from: 'system',
        time: 'PPD 7 10:15',
        native: 'المتابعة المجدولة: ما هي درجة حرارتك بالدرجة المئوية؟ (مثال: 37.2)',
        text: 'Scheduled check-in: What is your temperature in °C? (Example: 37.2)',
      },
      { from: 'patient', time: 'PPD 7 10:19', text: '39.2' },
      {
        from: 'system',
        time: 'PPD 7 10:19',
        native: 'هل لديكِ قشعريرة أو رجفة؟ 1 = نعم، 2 = لا',
        text: 'Do you have chills or shaking? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'PPD 7 10:20', text: '1' },
      {
        from: 'system',
        time: 'PPD 7 10:20',
        native: 'يتطلب تحديثك رعاية طبية عاجلة اليوم. يرجى الاتصال بـ 911 أو التوجه إلى أقرب قسم طوارئ الآن.',
        text: 'Your update needs urgent medical care today. Please call 911 or go to the nearest Emergency Department now.',
      },
    ]
  if (p.id === 'PT-1044')
    return [
      ...base,
      {
        from: 'system',
        time: 'PPD 7 10:12',
        text: 'Scheduled check-in: What is your temperature in °C? (Example: 37.2)',
      },
      { from: 'patient', time: 'PPD 7 10:15', text: '39.4' },
      {
        from: 'system',
        time: 'PPD 7 10:16',
        text: 'Your update needs urgent medical care today. Please call 911 or go to the nearest Emergency Department now.',
      },
    ]
  if (p.id === 'PT-1042')
    return [
      ...base,
      {
        from: 'system',
        time: 'PPD 2 10:10',
        native: 'Chequeo programado: ¿Cuál es su temperatura en °C? (Ejemplo: 37.2)',
        text: 'Scheduled check-in: What is your temperature in °C? (Example: 37.2)',
      },
      { from: 'patient', time: 'PPD 2 10:12', text: '38.2' },
      {
        from: 'system',
        time: 'PPD 2 10:13',
        native: '¿Tiene dolor que empeora en los puntos/parte baja o flujo con mal olor? 1 = Sí, 2 = No',
        text: 'Do you have worsening stitches/bottom pain or bad-smelling discharge? 1 = Yes, 2 = No',
      },
      { from: 'patient', time: 'PPD 2 10:14', text: '1' },
      {
        from: 'system',
        time: 'PPD 2 10:14',
        native: 'Gracias. Una enfermera del hospital revisará su actualización y se comunicará con un intérprete de español.',
        text: 'Thank you. A hospital nurse will review your update and contact you with a Spanish interpreter.',
      },
    ]
  if (p.id === 'PT-1043')
    return [
      {
        from: 'system',
        time: 'PPD 3 08:00',
        native:
          'Hubinta isbitaalka ee Companion Loop. Ku jawaab 1 haddii aad fiican tahay, 2 haddii aad qabto walaac, ama 4 si aad su’aal u weydiiso. Xaaladaha degdegga ah wac 911. Ku jawaab STOP si aad uga baxdo.',
        text: 'Companion Loop hospital check-in. Reply 1 if you feel well, 2 if you have concerns, or 4 to ask a question. For emergencies, call 911. Reply STOP to opt out.',
      },
      {
        from: 'system',
        time: 'PPD 3 12:00',
        native: 'Xusuusin: fadlan ka jawaab hubintaada isbitaalka marka aad awooddo.',
        text: 'Gentle reminder: please reply to your hospital check-in when you can.',
      },
    ]
  return [
    ...base,
    {
      from: 'system',
      time: p.lastCheckIn,
      text: 'Scheduled check-in: What is your temperature in °C? (Example: 37.2)',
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
    const isJessica = p.id === 'PT-1044'
    return {
      title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
      chiefComplaint: `Temperature ${tempStr} (>= 39.0°C emergency threshold) reported via SMS check-in.`,
      sbar: {
        situation: isJessica
          ? `PPD ${p.postpartumDay} (${p.delivery}) reporting temperature ${tempStr} with shaking chills and wound redness/drainage.`
          : `PPD ${p.postpartumDay} (${p.delivery}) reporting temperature ${tempStr} with chills.`,
        background: `Discharged with standard post-discharge surveillance (${p.prescribedMed}). No antipyretic intake reported in the last 6 hours.`,
        assessment: `Meets >= 39.0°C critical escalation criteria. Requires immediate clinician evaluation.`,
        recommendation: isJessica
          ? 'Automated 911/ED directive issued. RN to call patient immediately via desk phone to confirm 911/ED transit and notify on-call OB.'
          : 'Automated 911/ED directive issued. RN to call patient immediately via desk phone (Arabic Lingotec OPI required) to confirm 911/ED transit and notify on-call OB.',
      },
      vitals: {
        temp: `${tempStr} (Critical >= 39.0°C)`,
        antipyretic: 'None reported in last 6h',
        symptoms: isJessica ? 'Chills + wound redness/drainage' : 'Chills / rigors reported',
        lastContact: p.lastCheckIn,
      },
      communicationPlan:
        p.language !== 'English'
          ? `Primary language: ${p.language}. Bridge Lingotec OPI via desk phone before dialing.`
          : 'Primary language: English. Direct RN desk phone outreach.',
    }
  }

  if (p.id === 'PT-1041' && p.status !== 'GREEN') {
    return {
      title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
      chiefComplaint: 'Low-grade temperature (37.6°C) on recent acetaminophen with worsening pain and chills.',
      sbar: {
        situation: `PPD ${p.postpartumDay} Post-C-Section reporting 37.6°C, worsening surgical wound pain, and shaking chills.`,
        background: `Active on ${p.prescribedMed} (antipyretic may suppress >= 38.0°C fever spike).`,
        assessment: 'Worsening incision pain + chills + recent antipyretic — possible masked fever. Needs clinician assessment.',
        recommendation: 'Nurse telephone triage within 2 hours via desk phone. Medical telephone interpreter required (Tigrinya).',
      },
      vitals: {
        temp: '37.6°C (Antipyretic Window)',
        antipyretic: 'Acetaminophen within < 6h',
        symptoms: 'Worsening incision pain, shaking chills',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: 'Primary language: Tigrinya. Bridge Lingotec OPI via desk phone before dialing.',
    }
  }

  if (p.id === 'PT-1042') {
    return {
      title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
      chiefComplaint: 'Isolated temperature 38.2°C with worsening perineal pain and foul lochia reported on PPD 2.',
      sbar: {
        situation: 'PPD 2 Spontaneous Vaginal Delivery reporting 38.2°C, worsening perineal pain, and foul-smelling lochia.',
        background: `Enrolled in postpartum SMS surveillance (${p.prescribedMed}). No antipyretic reported in past 6 hours.`,
        assessment: 'Elevated temperature >= 38.0°C with localized perineal and lochia warning signs reported. Needs clinician assessment.',
        recommendation: 'Nurse telephone triage within 2 hours via desk phone. Spanish Lingotec OPI required.',
      },
      vitals: {
        temp: p.temp !== null ? `${p.temp.toFixed(1)}°C (>= 38.0°C)` : '—',
        antipyretic: 'None reported in last 6h',
        symptoms: 'Worsening perineal pain, foul lochia',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: 'Primary language: Spanish. Bridge Lingotec OPI via desk phone before dialing.',
    }
  }

  if (p.id === 'PT-1043' || p.status === 'AMBER') {
    return {
      title: 'POST-DISCHARGE OUTREACH SUMMARY',
      chiefComplaint: `No patient response to scheduled PPD ${p.postpartumDay} SMS check-in (8-hour Admin outreach flag).`,
      sbar: {
        situation: `PPD ${p.postpartumDay} (${p.delivery}) with no SMS reply after initial prompt (08:00) and nudge (12:00).`,
        background: 'Enrolled in automated SMS surveillance. No clinical warning signs reported prior.',
        assessment: 'Administrative outreach gap — not a clinical escalation.',
        recommendation: `Unit Clerk / Admin courtesy outreach or re-send SMS prompt in ${p.language}.`,
      },
      vitals: {
        temp: 'Not recorded today',
        antipyretic: 'Unknown (No reply today)',
        symptoms: 'No response',
        lastContact: p.lastCheckIn,
      },
      communicationPlan: `Primary language: ${p.language}. Bridge Lingotec OPI if placing courtesy outreach call.`,
    }
  }

  return {
    title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
    chiefComplaint: 'Routine scheduled post-discharge SMS check-in.',
    sbar: {
      situation: `PPD ${p.postpartumDay} (${p.delivery}) completed scheduled check-in.`,
      background: `Enrolled in automated post-discharge surveillance (${p.prescribedMed}).`,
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

const FLAG_LABELS: Record<string, string> = {
  fever: 'Fever',
  bleeding: 'Bleeding',
  headache: 'Headache',
  incision: 'Incision',
  pain: 'Pain',
  mood: 'Mood',
}

export interface LiveIntakeSummary {
  doc: ClinicalDocument
  flags: Set<string>
  incisionText: string
  lochiaText: string
  systemicText: string
  tempTrendText: string
}

/** Build the Clinical Summary purely from live /intake data (never falls back to seed text). */
export function buildLiveIntakeSummary(
  p: Patient,
  intake: PatientIntake | null,
  liveAlert?: Alert,
): LiveIntakeSummary {
  const entries = intake?.entries ?? []
  const latest = intake?.latest ?? (entries.length ? entries[entries.length - 1] : null)

  let latestTemp: number | null = null
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i].temp !== null) {
      latestTemp = entries[i].temp
      break
    }
  }
  const hasAntipyretic = entries.some((e) => e.antipyretic)
  const flagSet = new Set<string>()
  for (const e of entries) {
    for (const f of e.flags ?? []) flagSet.add(f.toLowerCase())
  }
  const readableFlags = [...flagSet].map((f) => FLAG_LABELS[f] ?? f)
  const symptomsText = readableFlags.length ? readableFlags.join(', ') : 'Not reported'

  const reason =
    liveAlert?.reason ??
    (latest ? `Triage level: ${latest.level}` : 'No SMS check-ins reported yet')

  const chiefComplaint = latest
    ? `${reason} — "${latest.text}"`
    : 'Not reported'

  const lastContact = liveAlert
    ? `Today ${new Date(liveAlert.raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (live SMS)`
    : latest
      ? `Today ${new Date(Date.parse(latest.time)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (live SMS)`
      : 'Not reported'

  const tempTrendPoints = intake?.temp_trend ?? []
  const tempTrendText = tempTrendPoints.length
    ? tempTrendPoints.map((pt) => `PPD ${pt.day}: ${pt.temp.toFixed(1)}°C`).join(' → ')
    : 'No temperatures reported yet'

  const doc: ClinicalDocument = {
    title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
    chiefComplaint,
    sbar: {
      situation: latest ? `${reason}: "${latest.text}"` : 'Not reported',
      background: `PPD ${p.postpartumDay} • ${p.delivery}`,
      assessment: latest
        ? `${latest.level} • ${readableFlags.length ? readableFlags.join(', ') : 'No flags reported'}`
        : 'Not reported',
      recommendation: 'Nurse review and callback',
    },
    vitals: {
      temp: latestTemp !== null ? `${latestTemp.toFixed(1)}°C` : 'Not reported',
      antipyretic: hasAntipyretic ? 'Reported' : 'Not reported',
      symptoms: symptomsText,
      lastContact,
    },
    communicationPlan: `Primary language: ${p.language}. Live SMS thread active.`,
  }

  return {
    doc,
    flags: flagSet,
    incisionText: flagSet.has('incision') ? 'Reported (incision flag)' : 'Not reported',
    lochiaText: flagSet.has('bleeding') ? 'Reported (bleeding flag)' : 'Not reported',
    systemicText: flagSet.has('fever') ? 'Reported (fever flag)' : 'Not reported',
    tempTrendText,
  }
}
export function getLiveClinicalDocument(p: Patient, a: Alert): ClinicalDocument {
  const temp = a.reportedTemp ?? null
  const antipyretic = a.telemetry.some((t) => /antipyretic/i.test(t))
  const symptoms = a.telemetry.filter((t) => !/temp|antipyretic/i.test(t))
  const received = new Date(a.raisedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return {
    title: 'POST-DISCHARGE TRIAGE CLINICAL SUMMARY',
    chiefComplaint: a.reason ?? a.sbar?.assessment ?? a.summary ?? 'Live SMS alert',
    sbar: a.sbar ?? {
      situation: a.message ? `Patient reported via SMS: "${a.message}"` : (a.summary ?? '—'),
      background: p.prescribedMed,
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
      a.interpreterLanguage ? `Bridge Lingotec OPI (${a.interpreterLanguage}) via desk phone before dialing. ` : ''
    }Live SMS thread active.`,
  }
}
