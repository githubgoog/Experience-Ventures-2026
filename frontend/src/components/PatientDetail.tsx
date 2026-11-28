import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, FileText, PhoneCall, Send } from 'lucide-react'
import type { Patient } from '../types'
import { getClinicalDocument, getThread, type ThreadMsg } from '../data/threads'

interface Props {
  patient: Patient
  clinicianLabel: string
  onCall: (patient: Patient) => void
  onBack: () => void
}

export function PatientDetail({ patient, clinicianLabel, onCall, onBack }: Props) {
  const [messages, setMessages] = useState<ThreadMsg[]>(() => getThread(patient))
  const [draft, setDraft] = useState('')
  const [senderMode, setSenderMode] = useState<'system' | 'patient'>('system')
  const bottomRef = useRef<HTMLDivElement>(null)

  // Reset thread if switching to a different patient
  useEffect(() => {
    setMessages(getThread(patient))
    setDraft('')
  }, [patient.id, patient.status])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const doc = getClinicalDocument(patient)

  const tone =
    patient.status === 'RED'
      ? 'border-red-300 bg-red-50 text-red-900'
      : patient.status === 'YELLOW'
        ? 'border-amber-300 bg-amber-50 text-amber-900'
        : patient.status === 'AMBER'
          ? 'border-orange-300 bg-orange-50 text-orange-900'
          : 'border-emerald-300 bg-emerald-50 text-emerald-900'

  const handleSend = (e: React.FormEvent) => {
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
        time: `Today ${now}${senderMode === 'system' ? ' • Sent' : ' • Incoming'}`,
      },
    ])
    setDraft('')
  }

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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onCall(patient)}
            className="inline-flex items-center gap-1.5 rounded-sm bg-blue-700 px-3 py-1 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Call {patient.name}
          </button>
          <span
            className={`rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase ${tone}`}
          >
            Status: {patient.status}
          </span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[380px_1fr]">
        {/* Left: Interactive Mock Phone & Direct SMS Composer */}
        <section
          aria-label="Direct patient SMS console"
          className="flex flex-col items-center border border-slate-300 bg-white p-3 shadow-sm"
        >
          <div className="mb-2 flex w-full items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>DIRECT SMS CONSOLE</span>
            <div className="flex rounded-sm border border-slate-300 bg-slate-50 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setSenderMode('system')}
                className={`rounded-sm px-2 py-0.5 font-semibold ${
                  senderMode === 'system'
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

          <div className="flex h-[620px] w-full max-w-[330px] flex-col overflow-hidden rounded-[2rem] border-[6px] border-slate-800 bg-white shadow-md">
            {/* Phone Notch & Header */}
            <div className="border-b border-slate-200 bg-slate-100 px-4 pt-3 pb-2 text-center text-xs">
              <div className="mx-auto mb-1 h-1.5 w-16 rounded-full bg-slate-800" />
              <div className="font-bold text-slate-900">Companion Loop</div>
              <div className="text-[10px] text-slate-500">
                SMS • {patient.name} ({patient.language})
              </div>
            </div>

            {/* Scrollable Messages */}
            <div className="flex-1 space-y-2 overflow-y-auto bg-white px-3 py-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    m.from === 'patient' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-[12px] leading-snug ${
                      m.from === 'patient'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-900'
                    }`}
                  >
                    {m.native && (
                      <div className="mb-1 border-b border-white/30 pb-1 font-medium">
                        {m.native}
                      </div>
                    )}
                    {m.text}
                  </div>
                  <span className="mt-0.5 px-1 text-[9px] text-slate-400">
                    {m.time}
                  </span>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Working SMS Input Bar */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-1.5 border-t border-slate-200 bg-slate-50 p-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  senderMode === 'system'
                    ? `Message ${patient.name}...`
                    : `Reply as ${patient.name}...`
                }
                className="flex-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-700 text-white transition hover:bg-blue-800 disabled:bg-slate-300"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </section>

        {/* Right: Structured Clinical Summary Document */}
        <section
          aria-label="Clinical summary document"
          className="self-start border border-slate-300 bg-white shadow-sm"
        >
          {/* Document Header */}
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
            {/* Demographics / Document Metadata Grid */}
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
                <div className="font-bold text-slate-900">{clinicianLabel}</div>
              </div>
            </div>

            {/* Chief Complaint Banner */}
            <div className={`border px-3 py-2 ${tone}`}>
              <div className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                Reason for Review / Chief Complaint
              </div>
              <div className="mt-0.5 text-sm font-semibold">
                {doc.chiefComplaint}
              </div>
            </div>

            {/* Vitals & Telemetry Summary */}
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

            {/* Formal SBAR Clinical Note */}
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

            {/* Communication & Equity Plan */}
            <div>
              <h3 className="mb-1 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                3. Communication &amp; Equity Plan
              </h3>
              <p className="text-slate-800">{doc.communicationPlan}</p>
            </div>

            {/* Formal Clinical Footer */}
            <div className="border-t border-slate-200 pt-2 text-[10px] text-slate-500">
              Auto-formatted from SMS telemetry for nurse review. Descriptive only — not a medical diagnosis. Triage classification is deterministic; clinical judgement remains with the attending team. PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only.
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
