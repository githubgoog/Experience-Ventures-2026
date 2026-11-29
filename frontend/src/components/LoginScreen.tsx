import { useEffect, useRef, useState } from 'react'
import { CreditCard, KeyRound, Loader2, Lock, ShieldCheck, Wifi } from 'lucide-react'
import { CLINICIAN_PROFILES, type ClinicianProfile } from '../data/auth'

interface Props {
  lockedProfile?: ClinicianProfile | null
  onLogin: (profile: ClinicianProfile) => void
}

export function LoginScreen({ lockedProfile, onLogin }: Props) {
  const [authState, setAuthState] = useState<'idle' | 'badge' | 'oneid'>('idle')
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current)
  }, [])

  const targetProfile = lockedProfile ?? CLINICIAN_PROFILES[0]

  const startAuth = (method: 'badge' | 'oneid') => {
    if (authState !== 'idle') return
    setAuthState(method)
    timerRef.current = window.setTimeout(() => {
      onLogin(targetProfile)
    }, 500)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 font-sans text-slate-900">
      <div className="w-full max-w-md border border-slate-300 bg-white shadow-sm">
        {/* Clinical Workstation Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              PatientCompanion — Post-Discharge Triage
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Maternal-Newborn Unit Workstation • Local Hospital Node
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-slate-300 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            <ShieldCheck className="h-3 w-3 text-emerald-700" />
            Hospital SSO
          </span>
        </div>

        {/* Locked Workstation Banner */}
        {lockedProfile && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs font-medium text-amber-900">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Workstation locked for <b>{lockedProfile.name}</b> ({lockedProfile.id}). Tap badge or sign in with ONE ID to resume.
            </span>
          </div>
        )}

        <div className="space-y-4 p-5 text-xs">
          {/* Primary Action — RFID/NFC Badge-Tap Zone */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => startAuth('badge')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                startAuth('badge')
              }
            }}
            className="cursor-pointer border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-blue-600 hover:bg-blue-50/40 focus:border-blue-700 focus:outline-none"
          >
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-sm border border-slate-300 bg-white text-blue-700">
              {authState === 'badge' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <div className="relative flex items-center justify-center">
                  <CreditCard className="h-5 w-5" />
                  <Wifi className="ml-0.5 h-3 w-3 rotate-90 text-slate-500" />
                </div>
              )}
            </div>
            <div className="text-sm font-bold text-slate-900">
              {authState === 'badge'
                ? 'Authenticating badge via Hospital SSO...'
                : 'Tap Hospital ID Badge to Sign In'}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              RFID / NFC proximity reader ready on workstation
            </p>
          </div>

          <button
            type="button"
            disabled={authState !== 'idle'}
            onClick={() => startAuth('badge')}
            className="flex w-full items-center justify-center gap-2 rounded-sm bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60"
          >
            {authState === 'badge' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating badge via Hospital SSO...
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                Simulate RN Badge Tap — Sarah Jenkins, RN, BScN (RN-4821)
              </>
            )}
          </button>

          {/* Subtle Divider */}
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Secondary Action — Federated SSO */}
          <button
            type="button"
            disabled={authState !== 'idle'}
            onClick={() => startAuth('oneid')}
            className="flex w-full items-center justify-center gap-2 rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {authState === 'oneid' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                Signing in via Ontario Health ONE ID (SSO)...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4 text-slate-600" />
                Sign in with Ontario Health ONE ID (SSO)
              </>
            )}
          </button>

          {/* Muted IdP Security Notice */}
          <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-500">
            MFA, role-based access, and workstation auto-lock are enforced by the Hospital Identity Provider (IdP).
          </p>
        </div>

        {/* Footer Compliance Badge */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-center text-[10px] font-semibold tracking-wide text-slate-500">
          PHIPA-Aware | Local Data Sovereignty | Mock Demo Data Only
        </div>
      </div>
    </div>
  )
}
