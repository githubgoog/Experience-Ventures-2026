import { useState } from 'react'
import { Lock, ShieldCheck, Stethoscope, UserCheck } from 'lucide-react'
import { CLINICIAN_PROFILES, type ClinicianProfile } from '../data/auth'

interface Props {
  lockedProfile?: ClinicianProfile | null
  onLogin: (profile: ClinicianProfile) => void
}

export function LoginScreen({ lockedProfile, onLogin }: Props) {
  const [selectedId, setSelectedId] = useState(
    lockedProfile?.id ?? CLINICIAN_PROFILES[0].id,
  )
  const [employeeId, setEmployeeId] = useState(
    lockedProfile?.id ?? CLINICIAN_PROFILES[0].id,
  )
  const [password, setPassword] = useState('••••••••••••')
  const [mfaCode, setMfaCode] = useState('482910')
  const [error, setError] = useState<string | null>(null)

  const handleSelectPreset = (p: ClinicianProfile) => {
    setSelectedId(p.id)
    setEmployeeId(p.id)
    setError(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!employeeId.trim() || !password.trim()) {
      setError('Employee ID and password are required.')
      return
    }
    if (mfaCode.trim().length < 6) {
      setError('Enter the 6-digit hospital authenticator code.')
      return
    }
    const match =
      CLINICIAN_PROFILES.find(
        (p) => p.id.toLowerCase() === employeeId.trim().toLowerCase(),
      ) ?? CLINICIAN_PROFILES[0]
    onLogin(match)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-4 font-sans text-slate-900">
      <div className="w-full max-w-md border border-slate-300 bg-white shadow-md">
        {/* Top Hospital Banner */}
        <div className="flex items-center justify-between border-b border-slate-300 bg-slate-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-ui bg-blue-600">
              <Stethoscope className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">
                Companion Loop
              </div>
              <div className="text-xs text-slate-300">
                L&amp;D Postpartum Unit (East Wing)
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-ui border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            SSO / MFA
          </span>
        </div>

        {/* Locked Workstation Banner */}
        {lockedProfile && (
          <div className="flex items-center gap-2 border-b border-amber-300 bg-amber-50 px-5 py-2 text-xs font-medium text-amber-900">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Workstation locked for <b>{lockedProfile.name}</b> ({lockedProfile.id}). Re-authenticate to resume session.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <h1 className="text-base font-semibold text-ink">
              {lockedProfile ? 'Unlock Clinical Workstation' : 'Hospital Clinician Sign-In'}
            </h1>
            <p className="mt-0.5 text-sm text-muted">
              Authorized perinatal care staff only. All triage actions are audit-logged.
            </p>
          </div>

          {/* Quick Role Presets for Demo */}
          <div>
            <div className="mb-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
              Quick Demo Role Select
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CLINICIAN_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`rounded-ui border px-2.5 py-2 text-left text-sm ${
                    selectedId === p.id
                      ? 'border-blue-700 bg-blue-50 text-blue-950'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">{p.name}</div>
                  <div className="text-xs text-muted">
                    {p.credentials} • {p.id}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-3">
            <div>
              <label htmlFor="login-employee" className="mb-1 block text-sm font-medium text-ink-2">
                Hospital Employee ID / Badge
              </label>
              <input
                id="login-employee"
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full rounded-ui border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm"
                placeholder="e.g. RN-4821"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-ink-2">
                Network Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-ui border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="login-mfa" className="mb-1 block text-sm font-medium text-ink-2">
                2FA / Authenticator Token (6-digit)
              </label>
              <input
                id="login-mfa"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="w-full rounded-ui border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm tracking-widest"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-ui bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <UserCheck className="h-4 w-4" />
            {lockedProfile ? 'Unlock Workstation' : 'Sign In to Triage Worklist'}
          </button>
        </form>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-center text-xs font-semibold tracking-wide text-muted">
          PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only
        </div>
      </div>
    </div>
  )
}
