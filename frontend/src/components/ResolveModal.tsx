import { CheckCircle2, X } from 'lucide-react'
import type { DispositionOutcome, Patient } from '../types'

interface Props {
  patient: Patient
  onConfirm: (outcome: DispositionOutcome) => void
  onClose: () => void
}

const OUTCOMES: {
  value: DispositionOutcome
  desc: string
  cls: string
}[] = [
  {
    value: 'Confirmed ED / 911',
    desc: 'Patient confirmed en route to ED / 911 contacted per protocol.',
    cls: 'border-red-300 bg-red-50 text-red-900 hover:bg-red-100',
  },
  {
    value: 'Clinic F/U Booked',
    desc: 'Scheduled same-day or next-day OB / wound clinic evaluation.',
    cls: 'border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100',
  },
  {
    value: 'Reassured / Monitoring',
    desc: 'Spoke with patient; advised home monitoring and return precautions.',
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
  },
  {
    value: 'Unable to Reach → Move to Admin',
    desc: 'No answer after call attempt; transfer to Unit Clerk / Admin outreach queue.',
    cls: 'border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100',
  },
]

export function ResolveModal({ patient, onConfirm, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Resolve encounter for ${patient.name}`}
        className="w-full max-w-md border border-slate-300 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            Closed-Loop Disposition — {patient.name} ({patient.id})
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close disposition modal"
            className="rounded-sm border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2 p-4 text-xs">
          <p className="text-slate-600">
            Select a 1-click clinical disposition to close this triage item:
          </p>

          <div className="space-y-2">
            {OUTCOMES.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => onConfirm(o.value)}
                className={`w-full rounded-sm border p-3 text-left transition ${o.cls}`}
              >
                <div className="font-bold">{o.value}</div>
                <div className="mt-0.5 text-[11px] opacity-85">{o.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
