import { useMemo } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import type { Alert, Patient, PhoneMessage, Status } from '../types'
import { getClinicalDocument, getLiveClinicalDocument, getPhoneSeed } from '../data/threads'
import { api, LIVE_PATIENT_ID, LIVE_PATIENT_PHONE } from '../services/api'
import { NursePhone } from './NursePhone'

interface Props {
  patient: Patient
  /** Newest live SMS alert for this patient, if any (overrides seed chart content). */
  liveAlert?: Alert
  /** Mock rehearsal messages pushed into this patient's thread. */
  extraMessages?: PhoneMessage[]
  clinicianLabel: string
  onReclassify: (patientId: string, status: Status) => void
  onBack: () => void
}

const STATUS_OPTIONS: { status: Status; label: string; activeCls: string }[] = [
  {
    status: 'GREEN',
    label: 'Green • Stable',
    activeCls: 'border-emerald-600 bg-emerald-600 text-white',
  },
  {
    status: 'YELLOW',
    label: 'Yellow • Review',
    activeCls: 'border-amber-500 bg-amber-400 text-slate-950',
  },
  {
    status: 'AMBER',
    label: 'Amber • Outreach',
    activeCls: 'border-orange-600 bg-orange-500 text-white',
  },
  {
    status: 'RED',
    label: 'Red • Critical',
    activeCls: 'border-red-700 bg-red-600 text-white',
  },
]

export function PatientDetail({
  patient,
  liveAlert,
  extraMessages,
  clinicianLabel,
  onReclassify,
  onBack,
}: Props) {
  const isLive = api.mode === 'live' && patient.id === LIVE_PATIENT_ID
  const seedMessages = useMemo(
    () => [...getPhoneSeed(patient, isLive), ...(extraMessages ?? [])],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patient.id, patient.status, patient.temp, isLive, extraMessages],
  )

  const doc = liveAlert ? getLiveClinicalDocument(patient, liveAlert) : getClinicalDocument(patient)

  const tone =
    patient.status === 'RED'
      ? 'border-red-300 bg-red-50 text-red-900'
      : patient.status === 'YELLOW'
        ? 'border-amber-300 bg-amber-50 text-amber-900'
        : patient.status === 'AMBER'
          ? 'border-orange-300 bg-orange-50 text-orange-900'
          : 'border-emerald-300 bg-emerald-50 text-emerald-900'

  const statusDotClass =
    patient.status === 'RED'
      ? 'bg-red-600'
      : patient.status === 'YELLOW'
        ? 'bg-yellow-400'
        : patient.status === 'AMBER'
          ? 'bg-orange-500'
          : 'bg-emerald-500'

  return (
    <div className="space-y-3">
      {/* Top Patient Context & Manual Reclassification Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-300 bg-white px-3 py-2 text-xs shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-sm border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Worklist
          </button>
          <b className="flex items-center gap-1.5 text-sm">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${statusDotClass}`} />
            {patient.name}
          </b>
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

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            Designate Status:
          </span>
          {STATUS_OPTIONS.map((opt) => {
            const active = patient.status === opt.status
            return (
              <button
                key={opt.status}
                type="button"
                onClick={() => onReclassify(patient.id, opt.status)}
                className={`rounded-sm border px-2 py-1 text-[11px] font-bold transition ${
                  active
                    ? opt.activeCls
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* LEFT COLUMN: Nurse phone (live SMS thread for the live patient, seed thread otherwise) */}
        <section
          aria-label={`SMS thread with ${patient.name}`}
          className="flex flex-col items-center border border-slate-300 bg-white p-3 shadow-sm"
        >
          <NursePhone
            patient={patient}
            seedMessages={seedMessages}
            livePhone={isLive ? LIVE_PATIENT_PHONE : undefined}
          />
        </section>

        {/* MIDDLE COLUMN: Clinical Summary Document */}
        <section
          aria-label="Clinical summary document"
          className="border border-slate-300 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-4 py-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
              <FileText className="h-4 w-4 text-blue-700" />
              {doc.title}
              {liveAlert && (
                <span className="rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white normal-case">
                  ● Live SMS alert
                </span>
              )}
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
                <div className="font-bold text-slate-900">{clinicianLabel}</div>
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
              deterministic; clinical judgement remains with the attending team.
              PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only.
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
