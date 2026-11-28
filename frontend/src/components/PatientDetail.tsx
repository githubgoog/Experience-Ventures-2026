import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  CalendarClock,
  FileText,
  Globe,
  Grid3X3,
  MessageSquareText,
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { Patient } from '../types'
import {
  answerPatientQuestion,
  getClinicalDocument,
  getNextCallSchedule,
  getThread,
  type ThreadMsg,
} from '../data/threads'

interface Props {
  patient: Patient
  clinicianLabel: string
  interpreterNetwork: string
  onBack: () => void
  onCallEnded: (msg: string) => void
}

interface QaMsg {
  from: 'nurse' | 'bot'
  text: string
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
const QUICK_QUESTIONS = [
  'Why is she flagged?',
  'What meds / symptoms?',
  'Interpreter need?',
  'Recommended next step?',
]

export function PatientDetail({
  patient,
  clinicianLabel,
  interpreterNetwork,
  onBack,
  onCallEnded,
}: Props) {
  // SMS Thread state
  const [messages, setMessages] = useState<ThreadMsg[]>(() => getThread(patient))
  const [draft, setDraft] = useState('')
  const [senderMode, setSenderMode] = useState<'nurse' | 'patient'>('nurse')
  const smsBottomRef = useRef<HTMLDivElement>(null)

  // Permanent Call Panel state
  const [inCall, setInCall] = useState(false)
  const [callPhase, setCallPhase] = useState<'dialing' | 'connected'>('dialing')
  const [callSeconds, setCallSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [onHold, setOnHold] = useState(false)
  const [speaker, setSpeaker] = useState(true)
  const [interpreterOn, setInterpreterOn] = useState(
    patient.language !== 'English',
  )
  const [keypadOpen, setKeypadOpen] = useState(false)
  const [dtmf, setDtmf] = useState('')

  // Patient Record Q&A Chatbot state
  const [qaMessages, setQaMessages] = useState<QaMsg[]>(() => [
    {
      from: 'bot',
      text: `Ready to answer questions from ${patient.name}'s telemetry & SMS record (non-diagnostic).`,
    },
  ])
  const [qaDraft, setQaDraft] = useState('')
  const qaBottomRef = useRef<HTMLDivElement>(null)

  // Reset per-patient state when switching patients
  useEffect(() => {
    setMessages(getThread(patient))
    setDraft('')
    setInCall(false)
    setCallSeconds(0)
    setInterpreterOn(patient.language !== 'English')
    setQaMessages([
      {
        from: 'bot',
        text: `Ready to answer questions from ${patient.name}'s telemetry & SMS record (non-diagnostic).`,
      },
    ])
    setQaDraft('')
  }, [patient.id, patient.status, patient.name, patient.language])

  useEffect(() => {
    smsBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    qaBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [qaMessages])

  useEffect(() => {
    if (!inCall) return
    setCallPhase('dialing')
    const t = window.setTimeout(() => setCallPhase('connected'), 1000)
    return () => window.clearTimeout(t)
  }, [inCall])

  useEffect(() => {
    if (!inCall || callPhase !== 'connected' || onHold) return
    const interval = window.setInterval(() => {
      setCallSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [inCall, callPhase, onHold])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, '0')
    const r = (s % 60).toString().padStart(2, '0')
    return `${m}:${r}`
  }

  const startCall = () => {
    setCallSeconds(0)
    setMuted(false)
    setOnHold(false)
    setKeypadOpen(false)
    setDtmf('')
    setInCall(true)
  }

  const hangUp = () => {
    const dur = formatTime(callSeconds)
    setInCall(false)
    onCallEnded(`Voice encounter ended — ${patient.name} (${dur})`)
  }

  const doc = getClinicalDocument(patient)
  const nextCall = getNextCallSchedule(patient)

  const tone =
    patient.status === 'RED'
      ? 'border-red-300 bg-red-50 text-red-900'
      : patient.status === 'YELLOW'
        ? 'border-amber-300 bg-amber-50 text-amber-900'
        : patient.status === 'AMBER'
          ? 'border-orange-300 bg-orange-50 text-orange-900'
          : 'border-emerald-300 bg-emerald-50 text-emerald-900'

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    setMessages((prev) => [
      ...prev,
      {
        from: senderMode,
        text,
        time: `Today ${now}${senderMode === 'nurse' ? ' • You (Nurse)' : ' • Incoming'}`,
      },
    ])
    setDraft('')
  }

  const askQuestion = (text: string) => {
    const q = text.trim()
    if (!q) return
    const reply = answerPatientQuestion(patient, q)
    setQaMessages((prev) => [
      ...prev,
      { from: 'nurse', text: q },
      { from: 'bot', text: reply },
    ])
    setQaDraft('')
  }

  const patientBubbleClass =
    patient.status === 'RED'
      ? 'bg-slate-200 text-slate-900 border-2 border-red-600'
      : patient.status === 'YELLOW'
        ? 'bg-slate-200 text-slate-900 border-2 border-amber-400'
        : patient.status === 'AMBER'
          ? 'bg-slate-200 text-slate-900 border-2 border-orange-500'
          : 'bg-slate-200 text-slate-900 border-2 border-emerald-500'

  return (
    <div className="space-y-3">
      {/* Top Patient Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-300 bg-white px-3 py-2 text-xs shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-sm border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Worklist
          </button>
          <b className="text-sm">{patient.name}</b>
          <span className="font-mono">MRN: {patient.id}</span>
          {patient.dob && <span className="font-mono">DOB: {patient.dob}</span>}
          <span>
            POD: Day {patient.postpartumDay} ({patient.delivery})
          </span>
          <span>Language: {patient.language}</span>
          <span className="font-mono">
            {patient.temp === null
              ? 'Temp: —'
              : `Temp: ${patient.temp.toFixed(1)}°C`}
          </span>
        </div>
        <span
          className={`rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase ${tone}`}
        >
          Status: {patient.status}
        </span>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[380px_minmax(0,1fr)_340px]">
        {/* LEFT COLUMN: Permanent Call Menu above Text Phone */}
        <div className="space-y-3">
          {/* Permanent Call Menu (pushes text menu down) */}
          <section
            aria-label="Voice encounter and call schedule"
            className="w-full border border-slate-300 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
              <span className="flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5 text-blue-700" />
                Voice Encounter &amp; Call Menu
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {patient.language}
              </span>
            </div>

            {!inCall ? (
              <div className="space-y-2.5 p-3 text-xs">
                <div className="flex items-start gap-2 border border-slate-200 bg-slate-50 p-2">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                      Next Scheduled Call
                    </div>
                    <div className="font-semibold text-slate-900">
                      {nextCall}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startCall}
                  className="flex w-full items-center justify-center gap-2 rounded-sm bg-blue-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-800"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call {patient.name} Now
                  {patient.language !== 'English' && (
                    <span className="rounded-sm bg-blue-900/60 px-1.5 py-0.5 text-[10px]">
                      + {patient.language} Interpreter
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 bg-slate-50 px-3 py-2 font-mono">
                  {callPhase === 'dialing' ? (
                    <span className="flex items-center gap-1.5 font-semibold text-amber-800">
                      <span className="h-2 w-2 animate-ping rounded-full bg-amber-500" />
                      Dialing {patient.name}...
                    </span>
                  ) : onHold ? (
                    <span className="font-semibold text-amber-800">
                      ON HOLD • {formatTime(callSeconds)}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-800">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      CONNECTED • {formatTime(callSeconds)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setInterpreterOn((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-bold ${
                      interpreterOn
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    <Globe className="h-3 w-3" />
                    {interpreterOn ? `${interpreterNetwork}: ON` : 'Interpreter OFF'}
                  </button>
                </div>

                {keypadOpen && (
                  <div className="border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2 border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800">
                      <span className="truncate">{dtmf || 'Enter digits...'}</span>
                      {dtmf && (
                        <button
                          type="button"
                          onClick={() => setDtmf('')}
                          className="text-[10px] font-semibold text-slate-500 hover:text-slate-800"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {KEYPAD.map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setDtmf((d) => (d + k).slice(-16))}
                          className="rounded-sm border border-slate-300 bg-white py-2 font-mono text-sm font-bold text-slate-800 hover:bg-slate-100 active:bg-slate-200"
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setMuted((v) => !v)}
                    className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold ${
                      muted
                        ? 'border-red-300 bg-red-50 text-red-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {muted ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                    {muted ? 'Muted' : 'Mute'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOnHold((v) => !v)}
                    className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold ${
                      onHold
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {onHold ? (
                      <Play className="h-4 w-4" />
                    ) : (
                      <Pause className="h-4 w-4" />
                    )}
                    {onHold ? 'Resume' : 'Hold'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSpeaker((v) => !v)}
                    className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold ${
                      speaker
                        ? 'border-blue-300 bg-blue-50 text-blue-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {speaker ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4" />
                    )}
                    Speaker
                  </button>

                  <button
                    type="button"
                    onClick={() => setKeypadOpen((v) => !v)}
                    className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold ${
                      keypadOpen
                        ? 'border-blue-300 bg-blue-50 text-blue-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Grid3X3 className="h-4 w-4" />
                    Keypad
                  </button>
                </div>

                <button
                  type="button"
                  onClick={hangUp}
                  className="flex w-full items-center justify-center gap-2 rounded-sm bg-red-600 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700"
                >
                  <PhoneOff className="h-4 w-4" />
                  Hang Up / End Call
                </button>
              </div>
            )}
          </section>

          {/* Direct SMS Console (pushed down below Call Menu) */}
          <section
            aria-label="Direct patient SMS console"
            className="flex flex-col items-center border border-slate-300 bg-white p-3 shadow-sm"
          >
            <div className="mb-2 flex w-full items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>DIRECT SMS CONSOLE</span>
              <div className="flex rounded-sm border border-slate-300 bg-slate-50 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setSenderMode('nurse')}
                  className={`rounded-sm px-2 py-0.5 font-semibold ${
                    senderMode === 'nurse'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Send as Nurse
                </button>
                <button
                  type="button"
                  onClick={() => setSenderMode('patient')}
                  className={`rounded-sm px-2 py-0.5 font-semibold ${
                    senderMode === 'patient'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Simulate Patient
                </button>
              </div>
            </div>

            <div className="flex h-[520px] w-full max-w-[330px] flex-col overflow-hidden rounded-[2rem] border-[6px] border-slate-800 bg-white shadow-md">
              <div className="border-b border-slate-200 bg-slate-100 px-4 pt-3 pb-2 text-center text-xs">
                <div className="mx-auto mb-1 h-1.5 w-16 rounded-full bg-slate-800" />
                <div className="font-bold text-slate-900">Companion Loop</div>
                <div className="text-[10px] text-slate-500">
                  SMS • {patient.name} ({patient.language})
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto bg-white px-3 py-3">
                {messages.map((m, i) => {
                  const isPatient = m.from === 'patient'
                  const isNurse = m.from === 'nurse'
                  return (
                    <div
                      key={i}
                      className={`flex flex-col ${
                        isNurse ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] px-3 py-1.5 text-[12px] leading-snug ${
                          isNurse
                            ? 'rounded-2xl rounded-br-sm bg-blue-700 text-white'
                            : isPatient
                              ? `rounded-2xl rounded-bl-sm ${patientBubbleClass}`
                              : 'rounded-sm border border-slate-300 bg-[#F8F6F0] text-black'
                        }`}
                      >
                        {m.native && (
                          <div className="mb-1 border-b border-current/25 pb-1 font-medium">
                            {m.native}
                          </div>
                        )}
                        {m.text}
                      </div>
                      <span className="mt-0.5 px-1 text-[9px] text-slate-400">
                        {m.time}
                      </span>
                    </div>
                  )
                })}
                <div ref={smsBottomRef} />
              </div>

              <form
                onSubmit={handleSendSms}
                className="flex items-center gap-2 border-t-2 border-slate-300 bg-slate-100 p-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    senderMode === 'nurse'
                      ? `Type SMS to ${patient.name}...`
                      : `Reply as ${patient.name}...`
                  }
                  className="min-w-0 flex-1 rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-95 disabled:bg-slate-300 disabled:text-slate-500"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </div>
          </section>
        </div>

        {/* MIDDLE COLUMN: Clinical Summary Document */}
        <section
          aria-label="Clinical summary document"
          className="border border-slate-300 bg-white shadow-sm"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-4 py-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
                <FileText className="h-4 w-4 text-blue-700" />
                {doc.title}
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                MRN: {patient.id} • POD {patient.postpartumDay}
              </span>
            </div>

            <div className="space-y-4 p-4 text-xs">
              <div className="grid grid-cols-2 gap-2 border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] sm:grid-cols-4">
                <div>
                  <div className="text-slate-500">PATIENT</div>
                  <div className="font-bold text-slate-900">{patient.name}</div>
                </div>
                <div>
                  <div className="text-slate-500">DELIVERY</div>
                  <div className="font-bold text-slate-900">
                    {patient.delivery}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">LANGUAGE</div>
                  <div className="font-bold text-slate-900">
                    {patient.language}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">REVIEWING CLINICIAN</div>
                  <div className="font-bold text-slate-900">
                    {clinicianLabel}
                  </div>
                </div>
              </div>

              <div className={`border px-3 py-2 ${tone}`}>
                <div className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                  Reason for Review / Chief Complaint
                </div>
                <div className="mt-0.5 text-sm font-semibold">
                  {doc.chiefComplaint}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                  1. Pertinent Telemetry &amp; Vitals
                </h3>
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-4">
                  <div className="border border-slate-200 p-2">
                    <div className="text-slate-500">TEMPERATURE</div>
                    <div className="font-bold text-slate-900">
                      {doc.vitals.temp}
                    </div>
                  </div>
                  <div className="border border-slate-200 p-2">
                    <div className="text-slate-500">ANTIPYRETIC</div>
                    <div className="font-bold text-slate-900">
                      {doc.vitals.antipyretic}
                    </div>
                  </div>
                  <div className="border border-slate-200 p-2">
                    <div className="text-slate-500">SYMPTOMS</div>
                    <div className="font-bold text-slate-900">
                      {doc.vitals.symptoms}
                    </div>
                  </div>
                  <div className="border border-slate-200 p-2">
                    <div className="text-slate-500">LAST CONTACT</div>
                    <div className="font-bold text-slate-900">
                      {doc.vitals.lastContact}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                  2. SBAR Clinical Handoff
                </h3>
                <div className="space-y-1.5 border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                  <div>
                    <b>S (Situation):</b> {doc.sbar.situation}
                  </div>
                  <div>
                    <b>B (Background):</b> {doc.sbar.background}
                  </div>
                  <div>
                    <b>A (Assessment):</b> {doc.sbar.assessment}
                  </div>
                  <div>
                    <b>R (Recommendation):</b> {doc.sbar.recommendation}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-1 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                  3. Communication &amp; Equity Plan
                </h3>
                <p className="text-slate-800">{doc.communicationPlan}</p>
              </div>

              <div className="border-t border-slate-200 pt-2 text-[10px] text-slate-500">
                Auto-formatted from SMS telemetry for nurse review. Descriptive
                only — not a medical diagnosis. Triage classification is
                deterministic; clinical judgement remains with the attending
                team. PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only.
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Patient Record Q&A Chatbot */}
          <section
            aria-label="Patient record assistant"
            className="flex h-[720px] flex-col border border-slate-300 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-3 py-2">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
                <MessageSquareText className="h-4 w-4 text-blue-700" />
                Record Q&amp;A
              </div>
              <span className="text-[10px] font-semibold text-slate-500">
                Non-Diagnostic
              </span>
            </div>

            <div className="flex flex-1 flex-col space-y-2.5 overflow-hidden bg-[#FDF9EE] p-3 text-xs">
              <div className="flex-1 space-y-2 overflow-y-auto border border-amber-200 bg-[#FAF4E4] p-3 shadow-inner">
                {qaMessages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${
                      m.from === 'nurse' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] px-3 py-2 ${
                        m.from === 'nurse'
                          ? 'rounded-2xl rounded-br-sm bg-blue-700 font-medium text-white'
                          : 'rounded-none border border-slate-300 bg-[#F8F6F0] text-black shadow-xs'
                      }`}
                    >
                      {m.from === 'bot' && (
                        <div className="mb-0.5 text-[9px] font-bold tracking-wider text-slate-600 uppercase">
                          Record Assistant
                        </div>
                      )}
                      {m.text}
                    </div>
                  </div>
                ))}
                <div ref={qaBottomRef} />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="rounded-sm border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-amber-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  askQuestion(qaDraft)
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={qaDraft}
                  onChange={(e) => setQaDraft(e.target.value)}
                  placeholder={`Ask about ${patient.name}...`}
                  className="min-w-0 flex-1 rounded-sm border border-amber-300 bg-white px-2.5 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!qaDraft.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-slate-300"
                >
                  <Send className="h-3.5 w-3.5" />
                  Ask
                </button>
              </form>
            </div>
          </section>
      </div>
    </div>
  )
}
