import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { initialsOf } from "../config";
import type { ConnectionState, Message } from "../types";
import Bubble from "./Bubble";
import QuickChips from "./QuickChips";
import TypingIndicator from "./TypingIndicator";

interface Props {
  patientName: string;
  postpartumDay: number;
  /** Replaces "Postpartum Day N" under the name when set. */
  subtitle?: string;
  /** Quick-reply chips, already in the patient's chosen language. */
  quickFills: readonly string[];
  messages: Message[];
  typing: boolean;
  connection: ConnectionState;
  onSend: (text: string) => void;
  onRetry: (id: string) => void;
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function StatusBar({ connection }: { connection: ConnectionState }) {
  const now = useClock();
  const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");
  const dot = { unknown: "bg-[#C7C7CC]", ok: "bg-[#34C759]", error: "bg-[#FF3B30]" }[connection];
  const dotLabel = { unknown: "Not connected yet", ok: "Connected to care team server", error: "Last request failed" }[connection];

  return (
    <div className="relative flex h-[54px] shrink-0 items-center justify-between px-8 pt-2 text-[16px] font-semibold text-black">
      <span className="w-[70px] text-center tabular-nums">{time}</span>
      <div className="flex w-[90px] items-center justify-end gap-1.5">
        <span className={`h-2 w-2 rounded-full ${dot}`} title={dotLabel} aria-label={dotLabel} />
        {/* signal bars */}
        <svg width="17" height="11" viewBox="0 0 17 11" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.5} y={8 - i * 2.6} width="3" height={3 + i * 2.6} rx="0.8" fill="black" />
          ))}
        </svg>
        {/* battery */}
        <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden>
          <rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="black" strokeOpacity="0.4" />
          <rect x="2" y="2" width="16" height="8" rx="1.8" fill="black" />
          <path d="M24 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="black" fillOpacity="0.4" />
        </svg>
      </div>
    </div>
  );
}

function Header({ name, subtitle }: { name: string; subtitle: string }) {
  return (
    <div className="relative shrink-0 border-b border-black/10 bg-[#F6F6F6]/95 pb-2 pt-1 backdrop-blur">
      <button
        type="button"
        aria-label="Back"
        className="absolute left-2 top-4 flex items-center text-[#0A84FF]"
      >
        <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden>
          <path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="flex flex-col items-center">
        <div className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-gradient-to-b from-[#A5ABB8] to-[#858A96] text-[20px] font-medium text-white">
          {initialsOf(name)}
        </div>
        <div className="mt-1 flex items-center text-[12px] text-black">
          {name}
          <svg width="6" height="10" viewBox="0 0 6 10" className="ml-1 text-[#8E8E93]" aria-hidden>
            <path d="m1 1 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="text-[10.5px] text-[#8E8E93]">{subtitle}</div>
      </div>
    </div>
  );
}

export default function Phone({ patientName, postpartumDay, subtitle, quickFills, messages, typing, connection, onSend, onRetry }: Props) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typing]);

  const lastOutgoingIdx = messages.findLastIndex((m) => m.sender === "patient");
  const canSend = draft.trim().length > 0;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    onSend(draft.trim());
    setDraft("");
  }

  function pickChip(text: string) {
    setDraft(text);
    inputRef.current?.focus();
  }

  const firstTime = messages[0] ? new Date(messages[0].time) : null;
  const dayLabel =
    firstTime && !Number.isNaN(firstTime.getTime())
      ? `Today ${firstTime.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
      : "Today";

  return (
    <div className="relative h-[min(800px,calc(100vh-72px))] w-[390px] shrink-0 rounded-[52px] bg-[#1c1c1e] p-[8px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45),0_0_0_1px_rgba(0,0,0,0.6)]">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[44px] bg-white">
        {/* Dynamic Island */}
        <div className="absolute left-1/2 top-[11px] z-20 h-[34px] w-[120px] -translate-x-1/2 rounded-full bg-black" />

        <div className="shrink-0 bg-[#F6F6F6]">
          <StatusBar connection={connection} />
        </div>
        <Header name={patientName} subtitle={subtitle ?? `Postpartum Day ${postpartumDay}`} />

        <div className="no-scrollbar flex-1 overflow-y-auto px-3 pb-3" aria-live="polite">
          <div className="pb-1 pt-3 text-center text-[11px] font-medium text-[#8E8E93]">
            <span className="text-[#8E8E93]">iMessage</span>
            <br />
            {dayLabel}
          </div>
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const next = messages[i + 1];
            return (
              <Bubble
                key={m.id}
                message={m}
                firstInGroup={!prev || prev.sender !== m.sender}
                lastInGroup={!next || next.sender !== m.sender}
                showDelivered={i === lastOutgoingIdx && m.status === "delivered"}
                onRetry={onRetry}
              />
            );
          })}
          {typing && <TypingIndicator />}
          <div ref={endRef} />
        </div>

        <div className="shrink-0 border-t border-black/5 bg-white pb-6">
          <QuickChips options={quickFills} onPick={pickChip} />
          <form onSubmit={submit} className="flex items-center gap-2 px-3">
            <div className="flex flex-1 items-center rounded-full border border-[#C7C7CC] py-[3px] pl-3.5 pr-[3px]">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="iMessage"
                aria-label="Message"
                className="min-w-0 flex-1 bg-transparent py-1 text-[16px] text-black outline-none placeholder:text-[#C7C7CC]"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send"
                className="ml-1 flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-[#0A84FF] text-white transition-opacity disabled:opacity-30"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M7 12V2M2.5 6.5 7 2l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </form>
        </div>

        {/* Home indicator */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}
