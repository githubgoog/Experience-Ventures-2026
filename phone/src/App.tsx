import { useCallback, useEffect, useRef, useState } from "react";
import { fetchNurseMessages, sendInbound } from "./api";
import { OPENING_MESSAGE, POLL_MS } from "./config";
import Phone from "./components/Phone";
import type { ConnectionState, Message } from "./types";

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const seedMessages = (): Message[] => [
  { id: "seed", sender: "care-team", text: OPENING_MESSAGE, time: new Date().toISOString() },
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>(seedMessages);
  const [pending, setPending] = useState(0);
  const [connection, setConnection] = useState<ConnectionState>("unknown");

  // Nurse message ids already shown. Kept across resets so old nurse
  // replies don't reappear after "Reset conversation".
  const seenNurseIds = useRef(new Set<string>());
  // Bumped on reset so replies to in-flight sends from the old chat are dropped.
  const epoch = useRef(0);

  const deliver = useCallback(async (id: string, text: string) => {
    const myEpoch = epoch.current;
    setPending((n) => n + 1);
    try {
      const reply = await sendInbound(text);
      if (myEpoch !== epoch.current) return;
      setConnection("ok");
      setMessages((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, status: "delivered" as const } : m));
        return reply
          ? [...next, { id: uid(), sender: "care-team", text: reply, time: new Date().toISOString() }]
          : next;
      });
    } catch (err) {
      console.warn("sendInbound failed:", err);
      if (myEpoch !== epoch.current) return;
      setConnection("error");
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: "failed" as const } : m)));
    } finally {
      if (myEpoch === epoch.current) setPending((n) => Math.max(0, n - 1));
    }
  }, []);

  const handleSend = useCallback(
    (text: string) => {
      const id = uid();
      setMessages((prev) => [
        ...prev,
        { id, sender: "patient", text, time: new Date().toISOString(), status: "sending" },
      ]);
      void deliver(id, text);
    },
    [deliver],
  );

  const handleRetry = useCallback(
    (id: string) => {
      const msg = messages.find((m) => m.id === id);
      if (!msg || msg.status !== "failed") return;
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: "sending" as const } : m)));
      void deliver(id, msg.text);
    },
    [messages, deliver],
  );

  // Poll for nurse replies; paused while the tab is hidden. Failures are
  // silent because the endpoint may not exist yet.
  useEffect(() => {
    let inFlight = false;
    let cancelled = false;

    async function poll() {
      if (inFlight || cancelled || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        const list = await fetchNurseMessages();
        if (cancelled) return;
        setConnection("ok");
        const fresh = list.filter((m) => !seenNurseIds.current.has(m.id));
        if (fresh.length) {
          fresh.forEach((m) => seenNurseIds.current.add(m.id));
          setMessages((prev) => [
            ...prev,
            ...fresh.map((m) => ({ id: `nurse-${m.id}`, sender: "nurse" as const, text: m.text, time: m.time })),
          ]);
        }
      } catch {
        // intentionally silent
      } finally {
        inFlight = false;
      }
    }

    void poll();
    const timer = setInterval(poll, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  function reset() {
    epoch.current += 1;
    setPending(0);
    setMessages(seedMessages());
  }

  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-4 py-6 font-sans">
      <Phone
        messages={messages}
        typing={pending > 0}
        connection={connection}
        onSend={handleSend}
        onRetry={handleRetry}
      />
      <button
        type="button"
        onClick={reset}
        className="text-[13px] text-[#6e6e73] underline-offset-2 hover:text-[#1c1c1e] hover:underline"
      >
        Reset conversation
      </button>
    </main>
  );
}
