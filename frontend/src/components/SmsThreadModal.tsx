import { useEffect, useMemo, useRef } from 'react'
import { X } from 'lucide-react'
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4"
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
        <div className="flex w-[340px] items-center justify-between gap-3 text-white">
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold">{patient.name}</div>
            <div className="font-mono text-xs text-slate-200">{phone}</div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-ui border border-white/40 bg-white/10 px-2.5 py-1.5 text-sm font-medium hover:bg-white/20 focus-visible:outline-white"
          >
            <X className="h-4 w-4" aria-hidden /> Close
          </button>
        </div>
        <NursePhone patient={patient} seedMessages={seed} livePhone={phone} />
      </div>
    </div>
  )
}
