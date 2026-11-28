import { useEffect, useState } from 'react'
import {
  Globe,
  Grid3X3,
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { Patient } from '../types'

interface Props {
  patient: Patient
  interpreterNetwork: string
  withInterpreter?: boolean
  onClose: (durationSec: number) => void
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

export function CallModal({
  patient,
  interpreterNetwork,
  withInterpreter = false,
  onClose,
}: Props) {
  const [phase, setPhase] = useState<'dialing' | 'connected'>('dialing')
  const [seconds, setSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [onHold, setOnHold] = useState(false)
  const [speaker, setSpeaker] = useState(true)
  const [interpreterOn, setInterpreterOn] = useState(
    withInterpreter || patient.language !== 'English',
  )
  const [keypadOpen, setKeypadOpen] = useState(false)
  const [dtmf, setDtmf] = useState('')

  useEffect(() => {
    const t = window.setTimeout(() => setPhase('connected'), 1100)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (phase !== 'connected' || onHold) return
    const interval = window.setInterval(() => {
      setSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [phase, onHold])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, '0')
    const r = (s % 60).toString().padStart(2, '0')
    return `${m}:${r}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-sm border border-slate-300 bg-white shadow-2xl">
        {/* Top Hospital Voice Bar */}
        <div className="flex items-center justify-between border-b border-slate-300 bg-slate-900 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs font-bold">
            <PhoneCall className="h-4 w-4 text-emerald-400" />
            3-Way Hospital Interpreter Bridge
          </div>
          <span className="font-mono text-[10px] text-slate-300">
            MRN: {patient.id}
          </span>
        </div>

        {/* Patient & Call Status */}
        <div className="space-y-3 p-5 text-center">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {patient.name}
            </h2>
            <p className="text-xs text-slate-500">
              POD Day {patient.postpartumDay} ({patient.delivery}) •{' '}
              {patient.language}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-semibold">
            {phase === 'dialing' ? (
              <>
                <span className="h-2 w-2 animate-ping rounded-full bg-amber-500" />
                <span className="text-amber-800">Dialing patient...</span>
              </>
            ) : onHold ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-amber-800">
                  ON HOLD • {formatTime(seconds)}
                </span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span className="text-emerald-800">
                  CONNECTED • {formatTime(seconds)}
                </span>
              </>
            )}
          </div>

          {/* Interpreter Bridge Pill */}
          <div
            className={`flex items-center justify-between border px-3 py-1.5 text-left text-[11px] ${
              interpreterOn
                ? 'border-indigo-200 bg-indigo-50 text-indigo-900'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <span className="flex items-center gap-1.5 font-semibold">
              <Globe className="h-3.5 w-3.5" />
              {interpreterOn
                ? `${interpreterNetwork}: ${patient.language} Bridged`
                : 'No Interpreter Bridged'}
            </span>
            <button
              type="button"
              onClick={() => setInterpreterOn((v) => !v)}
              className="rounded-sm border border-current px-2 py-0.5 text-[10px] font-bold hover:opacity-80"
            >
              {interpreterOn ? 'Remove' : 'Bridge'}
            </button>
          </div>

          {/* Optional DTMF Keypad */}
          {keypadOpen && (
            <div className="border border-slate-200 bg-slate-50 p-2.5">
              <div className="mb-2 h-6 border border-slate-200 bg-white px-2 font-mono text-xs leading-6 text-slate-800">
                {dtmf || 'Enter digits...'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {KEYPAD.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDtmf((d) => (d + k).slice(-16))}
                    className="rounded-sm border border-slate-300 bg-white py-1.5 font-mono text-xs font-bold text-slate-800 hover:bg-slate-100 active:bg-slate-200"
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Standard Call Controls */}
          <div className="grid grid-cols-4 gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold transition ${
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
              className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold transition ${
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
              className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold transition ${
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
              className={`flex flex-col items-center gap-1 rounded-sm border py-2 text-[11px] font-semibold transition ${
                keypadOpen
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Grid3X3 className="h-4 w-4" />
              Keypad
            </button>
          </div>

          {/* Hang Up */}
          <button
            type="button"
            onClick={() => onClose(seconds)}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-sm bg-red-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
          >
            <PhoneOff className="h-4 w-4" />
            Hang Up / End Encounter
          </button>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-center text-[10px] text-slate-500">
          Mock Voice Bridge • PHIPA-Aware | Mock Demo Data Only
        </div>
      </div>
    </div>
  )
}
