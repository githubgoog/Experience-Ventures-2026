import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Patient, PhoneMessage } from '../types'
import { api, parseTime, type ThreadEntry } from '../services/api'
import { getTranslatedTemplate, VERIFIED_TEMPLATES, type VerifiedTemplate } from '../data/threads'
import { Bubble } from './phone/Bubble'
import { TypingIndicator } from './phone/TypingIndicator'

/**
 * Nurse-facing iPhone view of a patient's SMS thread. Visual design ported from the
 * postpartum demo phone (postpartum-demo/src/components/Phone.tsx).
 *
 * - livePhone set: seed history, a "Live conversation" divider, then the backend thread
 *   (GET /api/patient/thread, polled every 2s while visible). Nurse sends POST to the
 *   backend with an optimistic bubble that is swapped for the server copy on the next poll.
 * - livePhone unset: seed thread only; nurse sends are appended locally.
 */
interface Props {
  patient: Patient
  seedMessages: PhoneMessage[]
  livePhone?: string
  onSent?: (text: string) => void
}

type Connection = 'unknown' | 'ok' | 'error'

const POLL_MS = 2000
const TYPING_MAX_MS = 40_000
/** How far apart an optimistic bubble and its server copy may be timestamped. */
const MATCH_WINDOW_MS = 120_000

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

const hhmm = (iso: string) =>
  new Date(parseTime(iso)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

function StatusBar({ connection, live }: { connection: Connection; live: boolean }) {
  const now = useClock()
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')
  const dot = !live ? 'bg-[#C7C7CC]' : { unknown: 'bg-[#C7C7CC]', ok: 'bg-[#34C759]', error: 'bg-[#FF3B30]' }[connection]
  const dotLabel = !live
    ? 'Demo patient (not connected)'
    : { unknown: 'Connecting…', ok: 'Connected to live SMS backend', error: 'Last poll failed' }[connection]

  return (
    <div className="relative flex h-[44px] shrink-0 items-center justify-between px-7 pt-1.5 text-[14px] font-semibold text-black">
      <span className="w-[56px] text-center tabular-nums">{time}</span>
      <div className="flex w-[72px] items-center justify-end gap-1.5">
        <span className={`h-2 w-2 rounded-full ${dot}`} title={dotLabel} aria-label={dotLabel} />
        <svg width="15" height="10" viewBox="0 0 17 11" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.5} y={8 - i * 2.6} width="3" height={3 + i * 2.6} rx="0.8" fill="black" />
          ))}
        </svg>
        <svg width="22" height="11" viewBox="0 0 26 12" aria-hidden>
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="black" strokeOpacity="0.4" />
          <rect x="2" y="2" width="16" height="8" rx="1.8" fill="black" />
          <path d="M24 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="black" fillOpacity="0.4" />
        </svg>
      </div>
    </div>
  )
}

type Item = { kind: 'msg'; m: PhoneMessage } | { kind: 'divider'; label: string }

export function NursePhone({ patient, seedMessages, livePhone, onSent }: Props) {
  const [live, setLive] = useState<ThreadEntry[]>([])
  const [local, setLocal] = useState<PhoneMessage[]>([])
  const [connection, setConnection] = useState<Connection>('unknown')
  const [draft, setDraft] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const scrollRef = useRef<HTMLDivElement>(null)
  const firstSeen = useRef(new Map<string, number>())

  // Reset when switching patients / live target.
  useEffect(() => {
    setLive([])
    setLocal([])
    setDraft('')
    setConnection('unknown')
    firstSeen.current = new Map()
  }, [patient.id, livePhone])

  // Poll the live thread every 2s while mounted; paused while the tab is hidden.
  useEffect(() => {
    if (!livePhone || !api.fetchThread) return
    let cancelled = false
    let inFlight = false
    const poll = async () => {
      if (cancelled || inFlight || document.visibilityState === 'hidden') return
      inFlight = true
      try {
        const list = await api.fetchThread!(livePhone)
        if (cancelled) return
        const t = Date.now()
        // Dedupe by id (keep first occurrence) and remember when each id first appeared.
        const seen = new Set<string>()
        const deduped = list.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
        deduped.forEach((m) => {
          if (!firstSeen.current.has(m.id)) firstSeen.current.set(m.id, t)
        })
        setLive(deduped)
        setNow(t)
        setConnection('ok')
      } catch {
        if (!cancelled) setConnection('error')
      } finally {
        inFlight = false
      }
    }
    void poll()
    const timer = window.setInterval(() => void poll(), POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void poll()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [livePhone])

  // Live thread + optimistic nurse bubbles. A sent optimistic bubble is hidden once the
  // server returns a nurse message with the same text near the same time (each server
  // message absorbs at most one optimistic bubble).
  const liveMessages = useMemo<PhoneMessage[]>(() => {
    const server: PhoneMessage[] = live.map((m) => ({ ...m }))
    if (!livePhone) return server
    const used = new Set<string>()
    const pending = local.filter((l) => {
      if (l.status !== 'sent') return true
      const lt = parseTime(l.time!)
      const match = live.find(
        (s) =>
          s.sender === 'nurse' &&
          !used.has(s.id) &&
          s.text.trim() === l.text.trim() &&
          Math.abs(parseTime(s.time) - lt) < MATCH_WINDOW_MS,
      )
      if (match) used.add(match.id)
      return !match
    })
    return [...server, ...pending].sort((a, b) => parseTime(a.time!) - parseTime(b.time!))
  }, [live, local, livePhone])

  // Prune optimistic bubbles that the server has absorbed, so local state doesn't grow.
  useEffect(() => {
    if (!livePhone) return
    const keep = new Set(liveMessages.map((m) => m.id))
    setLocal((prev) => {
      const next = prev.filter((l) => l.status !== 'sent' || keep.has(l.id))
      return next.length === prev.length ? prev : next
    })
  }, [liveMessages, livePhone])

  const items = useMemo<Item[]>(() => {
    const out: Item[] = seedMessages.map((m) => ({ kind: 'msg', m }))
    if (livePhone) {
      out.push({ kind: 'divider', label: 'Live conversation' })
      liveMessages.forEach((m) => out.push({ kind: 'msg', m }))
    } else {
      local.forEach((m) => out.push({ kind: 'msg', m }))
    }
    return out
  }, [seedMessages, livePhone, liveMessages, local])

  // AI typing: newest live (server) message is the patient's, for up to 40s.
  const typingDeadline = useMemo(() => {
    const last = live[live.length - 1]
    if (!livePhone || !last || last.sender !== 'patient') return 0
    const start = Math.min(parseTime(last.time), firstSeen.current.get(last.id) ?? Date.now())
    return start + TYPING_MAX_MS
  }, [live, livePhone])
  const typing = typingDeadline > now

  useEffect(() => {
    if (!typing) return
    const t = window.setTimeout(() => setNow(Date.now()), typingDeadline - Date.now() + 50)
    return () => window.clearTimeout(t)
  }, [typing, typingDeadline])

  // Auto-scroll the chat area (not the page) to the newest message.
  const msgCount = items.length
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [msgCount, typing])

  const deliver = useCallback(
    async (id: string, text: string) => {
      if (!livePhone) return
      try {
        if (!api.sendNurseReply) throw new Error('Live send unavailable')
        await api.sendNurseReply(livePhone, text)
        setLocal((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'sent' as const } : m)))
        onSent?.(text)
      } catch (err) {
        console.warn('sendNurseReply failed:', err)
        setLocal((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'failed' as const } : m)))
      }
    },
    [livePhone, onSent],
  )

  const isNonEnglish = patient.language !== 'English'

  const sendMessage = (text: string, native?: string) => {
    const id = `local-${uid()}`
    const time = new Date().toISOString()
    if (livePhone) {
      setLocal((prev) => [...prev, { id, sender: 'nurse', text, native, time, status: 'sending' }])
      void deliver(id, native ? `${native}\n(${text})` : text)
    } else {
      setLocal((prev) => [...prev, { id, sender: 'nurse', text, native, time, status: 'sent' }])
      onSent?.(text)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isNonEnglish) return
    const text = draft.trim()
    if (!text) return
    setDraft('')
    sendMessage(text)
  }

  const sendVerifiedTemplate = (tpl: VerifiedTemplate) => {
    const payload = getTranslatedTemplate(tpl, patient.language)
    sendMessage(payload.text, payload.native)
  }

  const retry = (id: string) => {
    const msg = local.find((m) => m.id === id)
    if (!msg || msg.status !== 'failed') return
    setLocal((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: 'sending' as const, time: new Date().toISOString() } : m)),
    )
    void deliver(id, msg.text)
  }

  const groupKey = (m: PhoneMessage) => `${m.sender}|${m.sender === 'patient' ? (m.level ?? '') : ''}`
  const timeText = (m: PhoneMessage) => (m.time ? hhmm(m.time) : m.timeLabel)

  return (
    <div className="flex w-[340px] max-w-full shrink-0 flex-col items-center gap-2">
      <div className="relative h-[680px] w-[340px] max-w-full rounded-[46px] bg-[#1c1c1e] p-[7px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45),0_0_0_1px_rgba(0,0,0,0.6)]">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[39px] bg-white">
          {/* Dynamic Island */}
          <div className="absolute top-[9px] left-1/2 z-20 h-[28px] w-[100px] -translate-x-1/2 rounded-full bg-black" />

          <div className="shrink-0 bg-[#F6F6F6]">
            <StatusBar connection={connection} live={!!livePhone} />
          </div>

          {/* iMessage header */}
          <div className="relative shrink-0 border-b border-black/10 bg-[#F6F6F6]/95 pt-0.5 pb-1.5 backdrop-blur">
            <span aria-hidden className="absolute top-3.5 left-2.5 flex items-center text-[#0A84FF]">
              <svg width="10" height="18" viewBox="0 0 12 20">
                <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {livePhone && (
              <span className="absolute top-3 right-3 rounded-full bg-[#FF3B30] px-1.5 py-[1px] text-[9px] font-bold tracking-wider text-white">
                LIVE
              </span>
            )}
            <div className="flex flex-col items-center px-8">
              <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-gradient-to-b from-[#A5ABB8] to-[#858A96] text-[17px] font-medium text-white">
                {initials(patient.name)}
              </div>
              <div className="mt-0.5 flex items-center text-[12px] text-black">
                {patient.name}
                <svg width="6" height="10" viewBox="0 0 6 10" className="ml-1 text-[#8E8E93]" aria-hidden>
                  <path d="m1 1 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <div className="truncate text-[10px] text-[#8E8E93]">
                {patient.id} · {patient.language} · PPD {patient.postpartumDay}
              </div>
            </div>
          </div>

          <div ref={scrollRef} className="no-scrollbar flex-1 overflow-x-hidden overflow-y-auto px-3 pb-3" aria-live="polite">
            <div className="pt-3 pb-1 text-center text-[10.5px] font-medium text-[#8E8E93]">SMS</div>
            {items.map((it, i) => {
              if (it.kind === 'divider') {
                return (
                  <div key={`div-${i}`} className="my-3 flex items-center gap-2 text-[10px] font-medium text-[#8E8E93]">
                    <span className="h-px flex-1 bg-black/10" />
                    {it.label}
                    <span className="h-px flex-1 bg-black/10" />
                  </div>
                )
              }
              const m = it.m
              const prev = items[i - 1]
              const next = items[i + 1]
              const first = !prev || prev.kind !== 'msg' || groupKey(prev.m) !== groupKey(m)
              const last =
                !next ||
                next.kind !== 'msg' ||
                groupKey(next.m) !== groupKey(m) ||
                timeText(next.m) !== timeText(m)
              return (
                <Bubble
                  key={m.id}
                  message={m}
                  patientLabel={patient.name}
                  firstInGroup={first}
                  lastInGroup={last}
                  timeText={timeText(m)}
                  onRetry={retry}
                />
              )
            })}
            {livePhone && liveMessages.length === 0 && (
              <div className="pt-1 text-center text-[10.5px] text-[#8E8E93]">
                {connection === 'error' ? 'Could not reach the SMS backend.' : 'No live messages yet.'}
              </div>
            )}
            {typing && <TypingIndicator />}
          </div>

          <div className="shrink-0 border-t border-black/5 bg-white pt-2 pb-6">
            {isNonEnglish ? (
              <div className="space-y-1.5 px-3">
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10.5px] leading-snug font-medium text-amber-950">
                  Free-text disabled for non-English patients — use Lingotec Phone Interpreter or send a pre-verified template
                </div>
                <div className="flex flex-wrap gap-1">
                  {VERIFIED_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => sendVerifiedTemplate(tpl)}
                      className="rounded-md border border-[#0A84FF] bg-[#0A84FF]/10 px-2 py-1 text-[10.5px] font-semibold text-[#0A84FF] transition hover:bg-[#0A84FF] hover:text-white"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center rounded-full border border-[#E5E5EA] bg-[#F2F2F7] px-3 py-1.5 text-[12px] text-[#8E8E93]">
                  Free-text locked ({patient.language})
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="flex items-center gap-2 px-3">
                <div className="flex min-w-0 flex-1 items-center rounded-full border border-[#C7C7CC] py-[3px] pr-[3px] pl-3.5">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Message as nurse"
                    aria-label={`Message ${patient.name} as nurse`}
                    className="min-w-0 flex-1 bg-transparent py-1 text-[14px] text-black outline-none placeholder:text-[#C7C7CC]"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="Send"
                    className="ml-1 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#34C759] text-white transition-opacity disabled:opacity-30"
                  >
                    <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden>
                      <path d="M7 12V2M2.5 6.5 7 2l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Home indicator */}
          <div className="pointer-events-none absolute bottom-2 left-1/2 h-[5px] w-[120px] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
      {!livePhone && (
        <p className="text-center text-xs text-slate-600">Demo patient, messages are not sent</p>
      )}
    </div>
  )
}
