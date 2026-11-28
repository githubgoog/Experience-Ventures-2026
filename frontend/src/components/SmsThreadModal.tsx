import { useEffect, useMemo, useRef } from 'react'
import type { Patient } from '../types'
import { getPhoneSeed } from '../data/threads'
import { NursePhone } from './NursePhone'

interface Props {
  patient: Patient
  phone: string
  onClose: () => void
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/** "SMS thread (live)" overlay: the same NursePhone used in the chart view. */
export function SmsThreadModal({ patient, phone, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Focus the close button on open, trap Tab inside, Escape closes, restore focus on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onCloseRef.current()
      if (e.key !== 'Tab' || !dialogRef.current) return
      const els = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (els.length === 0) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seed = useMemo(() => getPhoneSeed(patient, true), [patient.id])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`SMS thread with ${patient.name}`}
        className="flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-[340px] items-center justify-between gap-3 border border-slate-300 bg-slate-50 px-4 py-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">
              SMS Thread — {patient.name}
              <span className="ml-2 rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                LIVE
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-500">{phone}</div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-sm border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
        <NursePhone patient={patient} seedMessages={seed} livePhone={phone} />
      </div>
    </div>
  )
}
