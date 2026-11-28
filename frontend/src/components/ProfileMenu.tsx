import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  ChevronDown,
  Clock,
  Lock,
  LogOut,
  Settings,
  Shield,
  User,
} from 'lucide-react'
import {
  CLINICIAN_PROFILES,
  type ClinicianProfile,
  type DutyStatus,
  type ProfilePreferences,
} from '../data/auth'

interface Props {
  profile: ClinicianProfile
  prefs: ProfilePreferences
  onChangeProfile: (p: ClinicianProfile) => void
  onChangePrefs: (next: ProfilePreferences) => void
  onLock: () => void
  onLogout: () => void
}

const DUTY_DOT: Record<DutyStatus, string> = {
  'On Duty': 'bg-emerald-500',
  'Stepping Away': 'bg-amber-400',
  'Shift Handoff': 'bg-slate-400',
}

export function ProfileMenu({
  profile,
  prefs,
  onChangeProfile,
  onChangePrefs,
  onLock,
  onLogout,
}: Props) {
  const [open, setOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      setSettingsOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Clinician menu: ${profile.name}, ${prefs.dutyStatus}`}
        className="flex items-center gap-2 rounded-ui border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-sm text-white hover:bg-slate-700"
      >
        <span aria-hidden className={`h-2 w-2 rounded-full ${DUTY_DOT[prefs.dutyStatus]}`} />
        <User className="h-4 w-4 text-slate-300" aria-hidden />
        <span className="font-semibold">{profile.name}</span>
        <span className="hidden text-slate-300 lg:inline">
          ({profile.credentials} • {profile.id})
        </span>
        <ChevronDown className="h-4 w-4 text-slate-300" aria-hidden />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-1 w-80 rounded-ui border border-line bg-surface text-sm text-ink shadow-[0_8px_24px_-8px_rgba(15,23,42,0.35)]">
          {/* Clinician Identity Header */}
          <div className="border-b border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                {profile.name}, {profile.credentials}
              </span>
              <span className="rounded-ui border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {profile.id}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-slate-600">{profile.role}</div>
            <div className="mt-1 flex items-center justify-between text-xs text-muted">
              <span>{profile.licenseNo}</span>
              <span>{profile.shift}</span>
            </div>
          </div>

          {/* Duty Status Selector */}
          <div className="border-b border-slate-200 p-2.5">
            <div className="mb-1.5 text-xs font-bold tracking-wider text-muted uppercase">
              Duty Status
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['On Duty', 'Stepping Away', 'Shift Handoff'] as DutyStatus[]).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() =>
                      onChangePrefs({ ...prefs, dutyStatus: status })
                    }
                    className={`rounded-ui border px-1.5 py-1 text-xs font-semibold ${
                      prefs.dutyStatus === status
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${DUTY_DOT[status]}`}
                    />
                    {status}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Switch Active Role */}
          <div className="border-b border-slate-200 p-2.5">
            <div className="mb-1.5 text-xs font-bold tracking-wider text-muted uppercase">
              Switch Clinician (Demo)
            </div>
            <div className="space-y-1">
              {CLINICIAN_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChangeProfile(p)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-ui px-2 py-1 text-left ${
                    p.id === profile.id
                      ? 'bg-blue-50 font-semibold text-blue-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    {p.name} ({p.credentials})
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {p.id}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="p-1.5">
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(true)
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-ui px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-100"
            >
              <Settings className="h-3.5 w-3.5 text-muted" />
              Profile &amp; Workstation Preferences
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLock()
              }}
              className="flex w-full items-center gap-2 rounded-ui px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-100"
            >
              <Lock className="h-3.5 w-3.5 text-muted" />
              Lock Workstation
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLogout()
              }}
              className="flex w-full items-center gap-2 rounded-ui px-2.5 py-1.5 text-left font-semibold text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Profile & Security Preferences Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Clinician profile and workstation settings"
            className="w-full max-w-md rounded-ui border border-line bg-surface text-ink shadow-[0_8px_24px_-8px_rgba(15,23,42,0.35)]"
          >
            <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Shield className="h-4 w-4 text-blue-700" />
                Clinician Profile &amp; Workstation Settings
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-ui border border-slate-300 bg-white px-2 py-0.5 text-sm font-medium text-ink-2 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 p-4 text-sm">
              <div className="border border-slate-200 bg-slate-50 p-3">
                <div className="font-bold text-slate-900">
                  {profile.name}, {profile.credentials}
                </div>
                <div className="mt-0.5 text-slate-600">
                  {profile.role} • {profile.department}
                </div>
                <div className="mt-1 font-mono text-xs text-muted">
                  {profile.id} • {profile.licenseNo} • {profile.extension}
                </div>
              </div>

              <label className="flex items-center justify-between border border-slate-200 p-2.5">
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <Bell className="h-3.5 w-3.5 text-muted" />
                  Audio Triage Alert Chime
                </span>
                <input
                  type="checkbox"
                  checked={prefs.chimeEnabled}
                  onChange={(e) =>
                    onChangePrefs({ ...prefs, chimeEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-700"
                />
              </label>

              <div className="flex items-center justify-between border border-slate-200 p-2.5">
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <Clock className="h-3.5 w-3.5 text-muted" />
                  Workstation Auto-Lock
                </span>
                <select
                  value={prefs.autoLockMinutes}
                  onChange={(e) =>
                    onChangePrefs({
                      ...prefs,
                      autoLockMinutes: Number(e.target.value) as 5 | 15 | 30,
                    })
                  }
                  className="rounded-ui border border-slate-300 bg-white px-2 py-1 text-sm"
                >
                  <option value={5}>5 minutes</option>
                  <option value={15}>15 minutes (Standard)</option>
                  <option value={30}>30 minutes</option>
                </select>
              </div>

              <div className="flex items-center justify-between border border-slate-200 p-2.5">
                <span className="font-semibold text-slate-800">
                  Default Interpreter Routing
                </span>
                <select
                  value={prefs.interpreterNetwork}
                  onChange={(e) =>
                    onChangePrefs({
                      ...prefs,
                      interpreterNetwork: e.target
                        .value as ProfilePreferences['interpreterNetwork'],
                    })
                  }
                  className="rounded-ui border border-slate-300 bg-white px-2 py-1 text-sm"
                >
                  <option value="WRHN Lingotec">WRHN Lingotec</option>
                  <option value="Hospital Phone Pool">
                    Hospital Phone Pool
                  </option>
                </select>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-ui bg-blue-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
