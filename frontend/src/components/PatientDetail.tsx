import { useMemo } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { BTN, LABEL, STATUS, StatusChip, StatusDot } from '../ui/status'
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

const STATUS_ORDER: Status[] = ['GREEN', 'YELLOW', 'AMBER', 'RED']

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

  // Reason box: status tint for exceptions, neutral for a routine (stable) check-in.
  const tone =
    patient.status === 'GREEN' ? 'border-line bg-subtle text-ink' : `${STATUS[patient.status].band} ${STATUS[patient.status].fg}`

  const vitals: { label: string; value: string }[] = [
    { label: 'Temperature', value: doc.vitals.temp },
    { label: 'Antipyretic', value: doc.vitals.antipyretic },
    { label: 'Symptoms', value: doc.vitals.symptoms },
    { label: 'Last contact', value: doc.vitals.lastContact },
  ]
  const sbar = [
    ['S', 'Situation', doc.sbar.situation],
    ['B', 'Background', doc.sbar.background],
    ['A', 'Assessment', doc.sbar.assessment],
    ['R', 'Recommendation', doc.sbar.recommendation],
  ] as const

  return (
    <div className="space-y-3">
      {/* Patient context + manual reclassification */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-ui border border-line bg-surface px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" onClick={onBack} className={BTN.secondary}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> Worklist
          </button>
          <div className="flex items-center gap-2">
            <StatusDot status={patient.status} />
            <h2 className="text-lg leading-tight font-semibold text-ink">{patient.name}</h2>
            <StatusChip status={patient.status} variant="solid" />
          </div>
          <span className="tabular text-xl leading-none font-bold text-ink" title="Latest temperature">
            {patient.temp === null ? <span className="text-base font-medium text-muted">Temp —</span> : `${patient.temp.toFixed(1)}°C`}
          </span>
          <span className="flex flex-wrap gap-x-3 text-sm text-ink-2">
            <span className="font-mono text-[13px]">{patient.id}</span>
            {patient.dob && <span className="tabular">DOB {patient.dob}</span>}
            <span>
              POD Day {patient.postpartumDay} ({patient.delivery})
            </span>
            <span>{patient.language}</span>
          </span>
        </div>

        <div role="group" aria-labelledby="designate-label" className="flex flex-wrap items-center gap-2">
          <span id="designate-label" className={LABEL}>
            Designate status
          </span>
          <div className="flex overflow-hidden rounded-ui border border-line">
            {STATUS_ORDER.map((st) => {
              const active = patient.status === st
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onReclassify(patient.id, st)}
                  className={`flex items-center gap-1.5 border-r border-line px-2.5 py-1.5 text-sm last:border-r-0 focus-visible:-outline-offset-2 ${
                    active ? `${STATUS[st].solid} font-semibold` : 'bg-surface font-medium text-ink-2 hover:bg-subtle'
                  }`}
                >
                  {!active && <StatusDot status={st} />}
                  {STATUS[st].label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Nurse phone (live SMS thread for the live patient, seed thread otherwise) */}
        <section aria-label={`SMS thread with ${patient.name}`} className="flex justify-center lg:sticky lg:top-3">
          <NursePhone
            patient={patient}
            seedMessages={seedMessages}
            livePhone={isLive ? LIVE_PATIENT_PHONE : undefined}
          />
        </section>

        {/* Clinical summary document */}
        <section aria-labelledby="doc-title" className="rounded-ui border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-100 px-4 py-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" aria-hidden />
              <h3 id="doc-title" className="text-sm font-semibold text-ink">
                {doc.title.charAt(0) + doc.title.slice(1).toLowerCase()}
              </h3>
              {liveAlert && (
                <span className="inline-flex items-center gap-1 rounded-ui bg-live px-1.5 py-0.5 text-xs font-bold tracking-wider text-white">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
                  LIVE SMS ALERT
                </span>
              )}
            </div>
            <span className="tabular text-sm text-muted">
              <span className="font-mono text-[13px]">{patient.id}</span> · POD {patient.postpartumDay}
            </span>
          </div>

          <div className="space-y-5 p-4 text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {(
                [
                  ['Patient', patient.name],
                  ['Delivery', patient.delivery],
                  ['Language', patient.language],
                  ['Reviewing clinician', clinicianLabel],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className={LABEL}>{k}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>

            <div className={`rounded-ui border px-3 py-2.5 ${tone}`}>
              <div className="text-xs font-semibold tracking-wide uppercase opacity-90">Reason for review</div>
              <div className="mt-0.5 text-base font-semibold">{doc.chiefComplaint}</div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold text-ink">Pertinent telemetry &amp; vitals</h4>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {vitals.map((v, i) => (
                  <div key={v.label} className="rounded-ui border border-line-soft p-2.5">
                    <dt className={LABEL}>{v.label}</dt>
                    <dd className={`tabular mt-1 font-semibold text-ink ${i === 0 ? 'text-lg leading-tight' : ''}`}>
                      {v.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold text-ink">SBAR handoff</h4>
              <dl className="grid grid-cols-[minmax(8rem,auto)_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-ui border border-line-soft bg-subtle p-3 leading-relaxed">
                {sbar.map(([k, title, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-semibold text-muted">
                      <span className="text-ink">{k}</span> · {title}
                    </dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h4 className="mb-1 text-sm font-semibold text-ink">Communication &amp; equity plan</h4>
              <p className="max-w-[75ch] text-ink">{doc.communicationPlan}</p>
            </div>

            <p className="border-t border-line-soft pt-3 text-xs leading-relaxed text-muted">
              Auto-formatted from SMS telemetry for nurse review. Descriptive only, not a medical diagnosis. Triage
              classification is deterministic; clinical judgement remains with the attending team. PHIPA-Aware | Local
              Data Sovereignty | Mock Demo Data Only.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
