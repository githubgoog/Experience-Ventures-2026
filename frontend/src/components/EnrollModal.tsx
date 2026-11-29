import { useState } from 'react'
import { CheckCircle2, Send, UserPlus, X } from 'lucide-react'
import type { Patient } from '../types'

interface Props {
  nextMrnNumber: number
  onEnroll: (patient: Patient) => void
  onClose: () => void
}

const LANGUAGES = [
  'English',
  'Tigrinya',
  'Arabic',
  'Spanish',
  'Somali',
  'Cantonese',
  'Tagalog',
  'French',
]

export function EnrollModal({ nextMrnNumber, onEnroll, onClose }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState('Tigrinya')
  const [delivery, setDelivery] = useState('C-Section')
  const [analgesic, setAnalgesic] = useState('Acetaminophen 500mg QID')
  const [consent, setConsent] = useState(true)
  const [testSent, setTestSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleTestSms = () => {
    if (!phone.trim()) {
      setError('Enter a patient mobile number before sending a Teach-Back SMS.')
      return
    }
    setError(null)
    setTestSent(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim()) {
      setError('Patient mobile phone number is required.')
      return
    }
    if (!consent) {
      setError('Express SMS consent is required for discharge enrollment.')
      return
    }
    const newPatient: Patient = {
      id: `PT-${nextMrnNumber}`,
      name: name.trim() || `Patient ${nextMrnNumber}`,
      dob: '1996-06-15',
      phone: phone.trim(),
      delivery,
      postpartumDay: 1,
      language,
      allergies: 'NKDA',
      riskFactors: delivery === 'C-Section' ? 'G1P1 • Scheduled C/S' : 'G1P1 • Uncomplicated SVD',
      prescribedMed: analgesic === 'None' ? 'None prescribed' : `Rx: ${analgesic}`,
      callbackPreference: 'Call in 1 Hour',
      smsDeliveryStatus: testSent ? 'Delivered • Teach-Back Verified' : 'Enrolled Today',
      consentTimestamp: 'Verified Nov 29, 11:45 (Revocable via STOP)',
      alternateContact: { name: 'On-File Contact', relation: 'Spouse', phone: '(519) 555-0190' },
      lastCheckIn: testSent ? 'Teach-Back Verified' : 'Enrolled Today',
      temp: 36.6,
      tempTrend: 'PPD 1: 36.6°C (Baseline)',
      status: 'GREEN',
    }
    onEnroll(newPatient)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg border border-slate-300 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
            <UserPlus className="h-4 w-4 text-blue-700" />
            60-Second Bedside Discharge Enrollment (MRN: PT-{nextMrnNumber})
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enrollment modal"
            className="rounded-sm border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                1. Patient Mobile Phone *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(519) 555-0194"
                className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Patient Name (Optional Display)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meron A."
                className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                2. Preferred Language *
              </label>
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value)
                  setTestSent(false)
                }}
                className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                3. Delivery Profile *
              </label>
              <select
                value={delivery}
                onChange={(e) => setDelivery(e.target.value)}
                className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              >
                <option value="C-Section">C-Section</option>
                <option value="SVD">Spontaneous Vaginal (SVD)</option>
                <option value="OASIS 3rd">OASIS 3rd/4th Degree Tear</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Prescribed Analgesics (Antipyretic Masking Watch)
            </label>
            <select
              value={analgesic}
              onChange={(e) => setAnalgesic(e.target.value)}
              className="w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="Acetaminophen 500mg QID">
                Acetaminophen 500mg QID (Scheduled)
              </option>
              <option value="Ibuprofen 400mg + Acetaminophen">
                Ibuprofen 400mg + Acetaminophen
              </option>
              <option value="PRN Analgesics Only">PRN Analgesics Only</option>
              <option value="None">None</option>
            </select>
          </div>

          {/* Field 4: Express SMS Consent */}
          <label className="flex items-start gap-2 border border-slate-200 bg-slate-50 p-2.5">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-blue-700"
            />
            <span className="text-[11px] leading-snug text-slate-700">
              <b>4. Express SMS Consent:</b> Patient consented to automated
              postpartum SMS check-ins (Days 2, 4, 7, 10, 14) and received
              calibrated digital thermometer.
            </span>
          </label>

          {/* AHRQ Teach-Back Test SMS */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 p-2.5">
            <button
              type="button"
              onClick={handleTestSms}
              className="inline-flex items-center gap-1.5 rounded-sm border border-blue-700 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50"
            >
              <Send className="h-3.5 w-3.5" />
              Send Teach-Back Test SMS ({language})
            </button>

            {testSent && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Test SMS delivered ({language})
              </span>
            )}
          </div>

          {error && (
            <div className="border border-red-300 bg-red-50 px-3 py-1.5 font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-sm bg-blue-700 px-4 py-1.5 font-bold text-white hover:bg-blue-800"
            >
              Complete Enrollment
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
