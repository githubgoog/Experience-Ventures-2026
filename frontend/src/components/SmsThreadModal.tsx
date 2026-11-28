import { useEffect, useRef, useState } from 'react'
import { api, type ThreadEntry } from '../services/api'

interface Props {
  patientName: string
  phone: string
  onClose: () => void
}

function fmt(t: string) {
  const d = new Date(t.replace(/(\.\d{3})\d+/, '$1'))
  return Number.isNaN(d.getTime()) ? t : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function SmsThreadModal({ patientName, phone, onClose }: Props) {
  const [thread, setThread] = useState<ThreadEntry[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastLen = useRef(0)

  const refresh = async () => {
    if (!api.fetchThread) return
    try {
      const t = await api.fetchThread(phone)
      setThread(t)
      setError(null)
    } catch (e) {
      setError(`Could not load thread: ${String(e)}`)
    }
  }

  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => void refresh(), 3000)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone])

  useEffect(() => {
    if (thread.length !== lastLen.current) {
      lastLen.current = thread.length
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [thread])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !api.sendNurseReply) return
    setSending(true)
    try {
      await api.sendNurseReply(phone, text)
      setDraft('')
      await refresh()
    } catch (err) {
      setError(`Send failed: ${String(err)}`)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside
        role="dialog"
        aria-label={`SMS thread with ${patientName}`}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-300 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-slate-300 bg-slate-50 px-4 py-2">
          <div>
            <div className="text-sm font-bold">
              SMS Thread — {patientName}
              <span className="ml-2 rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                LIVE
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-500">{phone} · refreshes every 3s</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </header>

        <div className="flex-1 space-y-2 overflow-y-auto bg-slate-100 p-3 text-sm">
          {thread.length === 0 && !error && (
            <div className="pt-8 text-center text-xs text-slate-500">No messages yet.</div>
          )}
          {thread.map((m, i) => (
            <div key={`${m.time}-${i}`} className={`flex ${m.sender === 'nurse' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] px-3 py-2 ${
                  m.sender === 'nurse'
                    ? 'rounded-sm bg-blue-700 text-white'
                    : 'rounded-lg border border-slate-200 bg-white text-slate-900'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>
                <div className={`mt-1 text-[10px] ${m.sender === 'nurse' ? 'text-blue-100' : 'text-slate-400'}`}>
                  {m.sender === 'nurse' ? 'Nurse' : patientName} · {fmt(m.time)}
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {error && <div className="border-t border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-800">{error}</div>}

        <form onSubmit={send} className="flex gap-2 border-t border-slate-300 p-3">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply to patient…"
            className="flex-1 rounded-sm border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            autoFocus
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="rounded-sm bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </aside>
    </div>
  )
}
