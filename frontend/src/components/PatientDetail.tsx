import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Copy, FileText, Globe } from 'lucide-react'
import type { Alert, Patient, PatientIntake, PhoneMessage, Status } from '../types'
import { buildLiveIntakeSummary, getClinicalDocument, getLiveClinicalDocument, getPhoneSeed } from '../data/threads'
import { api, patientSmsPhone } from '../services/api'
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

const READONLY_STATUS_LABEL: Record<Status, { label: string; cls: string }> = {
  RED: { label: 'CRITICAL (RED)', cls: 'border-red-300 bg-red-50 text-red-900' },
  YELLOW: { label: 'NURSE REVIEW (YELLOW)', cls: 'border-amber-300 bg-amber-50 text-amber-900' },
  AMBER: { label: 'ADMIN OUTREACH (AMBER)', cls: 'border-orange-300 bg-orange-50 text-orange-900' },
  GREEN: { label: 'STABLE (GREEN)', cls: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
}

export function PatientDetail({
  patient,
  liveAlert,
  extraMessages,
  clinicianLabel,
  onReclassify,
  onBack,
}: Props) {
  const isLive = api.mode === 'live'
  const seedMessages = useMemo(
    () => (isLive ? [...(extraMessages ?? [])] : [...getPhoneSeed(patient, false), ...(extraMessages ?? [])]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patient.id, patient.status, patient.temp, isLive, extraMessages],
  )

  const [copiedSbar, setCopiedSbar] = useState(false)
  const [copiedPhone, setCopiedPhone] = useState(false)
  const [copiedAltPhone, setCopiedAltPhone] = useState(false)
  const [notes, setNotes] = useState<{ author: string; time: string; text: string }[]>([])
  const [noteDraft, setNoteDraft] = useState('')
  const [intake, setIntake] = useState<PatientIntake | null>(null)

  useEffect(() => {
    setNotes([])
    setNoteDraft('')
    setCopiedSbar(false)
    setCopiedPhone(false)
    setCopiedAltPhone(false)
    setIntake(null)
  }, [patient.id])

  useEffect(() => {
    if (!isLive || !api.fetchIntake) return
    let cancelled = false
    let inFlight = false
    const load = async () => {
      if (inFlight || cancelled) return
      inFlight = true
      try {
        const res = await api.fetchIntake!(patient.id)
        if (!cancelled) setIntake(res)
      } catch {
        // Silent retry on next tick; live mode renders "Not reported" when intake is null.
      } finally {
        inFlight = false
      }
    }
    void load()
    const timer = window.setInterval(load, 3000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isLive, patient.id])

  const liveSummary = isLive ? buildLiveIntakeSummary(patient, intake, liveAlert) : null
  const doc = liveSummary
    ? liveSummary.doc
    : liveAlert
      ? getLiveClinicalDocument(patient, liveAlert)
      : getClinicalDocument(patient)
  const isOutreachNoReply = patient.id === 'PT-1043' || patient.status === 'AMBER'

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

  const copySbar = () => {
    const text = [
      `PATIENT: ${patient.name} (MRN: ${patient.id} | DOB: ${patient.dob}) | PPD ${patient.postpartumDay} (${patient.delivery}) | Language: ${patient.language}`,
      `S: ${doc.sbar.situation}`,
      `B: ${doc.sbar.background}`,
      `A: ${doc.sbar.assessment}`,
      `R: ${doc.sbar.recommendation}`,
    ].join('\n')
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopiedSbar(true)
    window.setTimeout(() => setCopiedSbar(false), 2000)
  }

  const copyPhone = () => {
    navigator.clipboard?.writeText(patient.phone).catch(() => {})
    setCopiedPhone(true)
    window.setTimeout(() => setCopiedPhone(false), 1800)
  }

  const copyAltPhone = () => {
    navigator.clipboard?.writeText(patient.alternateContact.phone).catch(() => {})
    setCopiedAltPhone(true)
    window.setTimeout(() => setCopiedAltPhone(false), 1800)
  }

  const roStatus = READONLY_STATUS_LABEL[patient.status]

  const incisionCheckpoint = liveSummary
    ? liveSummary.incisionText
    : isOutreachNoReply
      ? 'Intact / no drainage (Last reported PPD 1)'
      : patient.id === 'PT-1044'
        ? 'Patient-reported: Redness + drainage'
        : patient.id === 'PT-1041' && patient.status !== 'GREEN'
          ? 'Patient-reported: Worsening pain'
          : patient.id === 'PT-1042'
            ? 'Patient-reported: Worsening perineal pain'
            : patient.delivery === 'OASIS 3rd'
              ? '3rd-degree repair'
              : 'Patient-reported: Intact / no drainage'

  const lochiaCheckpoint = liveSummary
    ? liveSummary.lochiaText
    : isOutreachNoReply
      ? 'Normal, no foul odour (Last reported PPD 1)'
      : patient.id === 'PT-1042'
        ? 'Patient-reported: Foul odour'
        : 'Patient-reported: Normal, no foul odour'

  const systemicSigns = liveSummary
    ? liveSummary.systemicText
    : patient.id === 'PT-1044' || (patient.id === 'PT-1041' && patient.status !== 'GREEN')
      ? 'Shaking chills / rigors reported'
      : patient.id === 'PT-1052'
        ? 'Chills / rigors reported'
        : patient.id === 'PT-1042'
          ? 'None reported (localized pain/discharge)'
          : isOutreachNoReply
            ? 'Unknown (No reply today)'
            : 'None reported'

  const tempTrendDisplay = liveSummary
    ? liveSummary.tempTrendText
    : (patient.tempTrend ??
      (patient.temp !== null
        ? `PPD ${patient.postpartumDay}: ${patient.temp.toFixed(1)}°C`
        : 'No reply today'))

  const callbackDisplay = isOutreachNoReply ? 'Not set (No reply)' : patient.callbackPreference

  return (
    <div className="space-y-3">
      {/* Top Patient Context + Read-Only Status Badge + Clinical Override */}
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
          <span className="font-mono tabular-nums">MRN: {patient.id}</span>
          <span>
            DOB: <span className="font-mono tabular-nums">{patient.dob}</span>
          </span>
          <span>
            PPD: Day {patient.postpartumDay} ({patient.delivery})
          </span>
          <span>Language: {patient.language}</span>
          <span className="text-slate-500">
            Chosen language:{' '}
            {patient.language_pref && patient.language_pref !== 'not set'
              ? patient.language_pref
              : 'not set yet'}
          </span>
          <span>
            Temp:{' '}
            <span className="font-mono tabular-nums">
              {patient.temp === null ? '—' : `${patient.temp.toFixed(1)}°C`}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-sm border px-2.5 py-1 text-[11px] font-bold tracking-wide ${roStatus.cls}`}
            title="Classified by deterministic clinical rules engine"
          >
            {roStatus.label}
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="font-semibold">Clinical Override:</span>
            <select
              value={patient.status}
              onChange={(e) => onReclassify(patient.id, e.target.value as Status)}
              className="rounded-sm border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="GREEN">GREEN — Stable</option>
              <option value="YELLOW">YELLOW — Nurse Review</option>
              <option value="AMBER">AMBER — Admin Outreach</option>
              <option value="RED">RED — Critical 911</option>
            </select>
          </label>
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
            livePhone={isLive ? patientSmsPhone(patient.id) : undefined}
          />
        </section>

        {/* RIGHT COLUMN: Clinical Summary Document */}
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
            <span className="text-[11px] text-slate-500">
              MRN: <span className="font-mono tabular-nums">{patient.id}</span> • PPD {patient.postpartumDay}
            </span>
          </div>

          <div className="space-y-4 p-4 text-xs">
            {/* Clean 2-Row Top Summary Header Grid (Clinical Identifiers + Sepsis Risk Context) */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border border-slate-200 bg-slate-50 p-3 text-[11px] sm:grid-cols-5">
              <div>
                <div className="text-slate-500">PATIENT</div>
                <div className="font-bold text-slate-900">{patient.name}</div>
              </div>
              <div>
                <div className="text-slate-500">MRN</div>
                <div className="font-mono font-bold text-slate-900 tabular-nums">{patient.id}</div>
              </div>
              <div>
                <div className="text-slate-500">DOB</div>
                <div className="font-mono font-bold text-slate-900 tabular-nums">{patient.dob}</div>
              </div>
              <div>
                <div className="text-slate-500">DELIVERY</div>
                <div className="font-bold text-slate-900">
                  {patient.delivery} (PPD {patient.postpartumDay})
                </div>
              </div>
              <div>
                <div className="text-slate-500">LANGUAGE</div>
                <div className="font-bold text-slate-900">{patient.language}</div>
              </div>

              <div>
                <div className="text-slate-500">ALLERGIES</div>
                <div
                  className={`font-bold ${
                    patient.allergies !== 'NKDA' ? 'text-amber-800' : 'text-slate-900'
                  }`}
                >
                  {patient.allergies}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-500">OB / SEPSIS RISK FACTORS</div>
                <div className="font-bold text-slate-900">{patient.riskFactors}</div>
              </div>
              <div>
                <div className="text-slate-500">DISCHARGE MEDS</div>
                <div className="font-bold text-slate-900">{patient.prescribedMed}</div>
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
                1. Reported Vitals &amp; Symptoms
              </h3>
              <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">TEMPERATURE</div>
                  <div className="font-mono font-bold text-slate-900 tabular-nums">{doc.vitals.temp}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">ANTIPYRETIC</div>
                  <div className="font-bold text-slate-900">{doc.vitals.antipyretic}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">SYMPTOMS</div>
                  <div className="font-bold text-slate-900">{doc.vitals.symptoms}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">LAST CONTACT</div>
                  <div className="font-mono font-bold text-slate-900 tabular-nums">{doc.vitals.lastContact}</div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between border-b border-slate-200 pb-1">
                <h3 className="text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                  2. SBAR Clinical Handoff
                </h3>
                <button
                  type="button"
                  onClick={copySbar}
                  className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copiedSbar ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy SBAR
                    </>
                  )}
                </button>
              </div>
              <div className="space-y-1.5 border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800">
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
              <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                3. Communication &amp; Equity Plan
              </h3>
              <div className="space-y-2">
                {patient.language !== 'English' && (
                  <div className="flex items-center gap-2 border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-950">
                    <Globe className="h-4 w-4 shrink-0 text-indigo-700" />
                    Interpreter Required: {patient.language} — Bridge Lingotec OPI via desk phone before dialing
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 border border-slate-200 bg-slate-50 p-2.5 text-[11px] sm:grid-cols-3">
                  <div>
                    <div className="text-slate-500">PATIENT PHONE (DESK DIAL)</div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">{patient.phone}</span>
                      <button
                        type="button"
                        onClick={copyPhone}
                        className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedPhone ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">EXPRESS SMS CONSENT</div>
                    <div className="mt-0.5 font-mono font-bold text-emerald-800 tabular-nums">
                      {patient.consentTimestamp}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">CALLBACK PREFERENCE</div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {callbackDisplay}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">SMS DELIVERY STATUS</div>
                    <div className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                      {patient.smsDeliveryStatus}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-slate-500">ALTERNATE / EMERGENCY CONTACT</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {patient.alternateContact.name} ({patient.alternateContact.relation}) •{' '}
                        <span className="font-mono tabular-nums">{patient.alternateContact.phone}</span>
                      </span>
                      <button
                        type="button"
                        onClick={copyAltPhone}
                        className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedAltPhone ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                4. Postpartum Checkpoints
              </h3>
              <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">INCISION / PERINEUM</div>
                  <div className="font-bold text-slate-900">{incisionCheckpoint}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">LOCHIA / BLEEDING</div>
                  <div className="font-bold text-slate-900">{lochiaCheckpoint}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">SYSTEMIC SIGNS</div>
                  <div className="font-bold text-slate-900">{systemicSigns}</div>
                </div>
                <div className="border border-slate-200 p-2">
                  <div className="text-slate-500">TEMP TREND</div>
                  <div className="font-mono font-bold text-slate-900 tabular-nums">
                    {tempTrendDisplay}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                5. RN Outreach &amp; Handoff Notes
              </h3>
              {notes.length > 0 && (
                <div className="mb-2 space-y-1.5">
                  {notes.map((n, idx) => (
                    <div key={idx} className="border border-slate-200 bg-slate-50 p-2 text-[11px]">
                      <div className="font-semibold text-slate-700">
                        {n.author} • <span className="font-mono text-slate-500">{n.time}</span>
                      </div>
                      <div className="mt-0.5 text-slate-900">{n.text}</div>
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const t = noteDraft.trim()
                  if (!t) return
                  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  setNotes((prev) => [...prev, { author: clinicianLabel, time, text: t }])
                  setNoteDraft('')
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Log outreach note (e.g. Spoke with patient, advised ED)..."
                  className="min-w-0 flex-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!noteDraft.trim()}
                  className="rounded-sm bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:bg-slate-300"
                >
                  Add Note
                </button>
              </form>
            </div>

            {isLive && (
              <div>
                <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                  6. Patient messages
                </h3>
                {intake && intake.entries.length > 0 ? (
                  <div className="space-y-1.5">
                    {[...intake.entries].reverse().map((entry, idx) => {
                      const d = new Date(entry.time)
                      const timeLabel = Number.isNaN(d.getTime())
                        ? entry.time
                        : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      const badgeCls =
                        entry.level === 'RED'
                          ? 'bg-red-100 text-red-800 border-red-300'
                          : entry.level === 'YELLOW'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      return (
                        <div key={`${entry.time}-${idx}`} className="border border-slate-200 bg-slate-50 p-2 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-700">
                              PPD {entry.day} • {timeLabel}
                            </span>
                            <span className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                              {entry.level}
                            </span>
                          </div>
                          <div className="mt-1 text-slate-900">{entry.text}</div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-500">
                    Not reported
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-slate-200 pt-2 text-[10px] text-slate-500">
              Auto-formatted from SMS check-ins for nurse review. Descriptive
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
