import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchPatients, fetchThread, resetPatient, scanPatients, sendInbound, setPatientDay } from "./api";
import {
  DEFAULT_PATIENT,
  POLL_MS,
  PROACTIVE_WAIT_MS,
  DEMO_HISTORY,
  DEMO_PATIENT,
  DEMO_STEP_TIMEOUT_MS,
  SELECTED_PATIENT_KEY,
  TEST_CONTACT,
  openingMessage,
} from "./config";
import ControlPanel from "./components/ControlPanel";
import type { PatientsStatus, ScanResult } from "./components/ControlPanel";
import Phone from "./components/Phone";
import SafetyTestCard from "./components/SafetyTestCard";
import DemoTextsCard from "./components/DemoTextsCard";
import type { DemoRunState } from "./components/DemoTextsCard";
import { quickFillsFor } from "./quickFills";
import type { ConnectionState, Message, PatientRecord, ThreadMessage } from "./types";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** A patient message shown before the server thread has its copy. */
interface Optimistic extends Message {
  /** Server message ids that already existed when this was sent; those can't be its copy. */
  baseline: ReadonlySet<string>;
}

/** Server copies older/newer than this (relative to the local send) never match. */
const MATCH_WINDOW_MS = 10 * 60 * 1000;

function readStoredId(): string {
  try {
    return localStorage.getItem(SELECTED_PATIENT_KEY) || DEFAULT_PATIENT.id;
  } catch {
    return DEFAULT_PATIENT.id;
  }
}

function storeId(id: string) {
  try {
    localStorage.setItem(SELECTED_PATIENT_KEY, id);
  } catch {
    // storage disabled; selection just won't persist
  }
}

const sameText = (a: string, b: string) => a.trim() === b.trim();

function closeInTime(a: string, b: string) {
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return true;
  return Math.abs(ta - tb) <= MATCH_WINDOW_MS;
}

/** Drops optimistic messages whose server copy has arrived. Each server message matches at most once. */
function reconcile(server: ThreadMessage[], optimistic: Optimistic[]): Optimistic[] {
  if (!optimistic.length) return optimistic;
  const used = new Set<string>();
  const left = optimistic.filter((o) => {
    const copy = server.find(
      (s) =>
        s.sender === "patient" &&
        !used.has(s.id) &&
        !o.baseline.has(s.id) &&
        sameText(s.text, o.text) &&
        closeInTime(s.time, o.time),
    );
    if (!copy) return true;
    used.add(copy.id);
    return false;
  });
  return left.length === optimistic.length ? optimistic : left;
}

export default function App() {
  // ---- patients ----------------------------------------------------------
  const [patients, setPatients] = useState<PatientRecord[] | null>(null);
  const [patientsStatus, setPatientsStatus] = useState<PatientsStatus>("loading");
  const [fallback, setFallback] = useState<PatientRecord>({ ...DEFAULT_PATIENT });
  const [selectedId, setSelectedId] = useState<string>(readStoredId);
  const [notice, setNotice] = useState<string | null>(null);
  // Acting as the safety-test number instead of a dashboard patient (not persisted).
  const [testActive, setTestActive] = useState(false);
  // The test number's last text came back with no reply.
  const [testIgnored, setTestIgnored] = useState(false);

  const selected: PatientRecord = useMemo(() => {
    if (patients?.length) {
      return (
        patients.find((p) => p.id === selectedId) ?? patients[0]!
      );
    }
    return fallback;
  }, [patients, selectedId, fallback]);
  const phone = testActive ? TEST_CONTACT.phone : selected.phone;

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  /** quiet: just reload GET /api/patients. Otherwise ask the server to re-scan the dashboard first. */
  const scan = useCallback(async (quiet = false) => {
    if (!quiet) setPatientsStatus("loading");
    let scanned = quiet;
    if (!quiet) {
      try {
        await scanPatients();
        scanned = true;
      } catch (err) {
        console.warn("scanPatients failed:", err);
      }
    }
    try {
      const list = await fetchPatients();
      setPatients(list);
      setPatientsStatus("ok");
      if (!quiet) setScanResult(scanned ? { ok: true, count: list.length } : { ok: false });
    } catch (err) {
      console.warn("fetchPatients failed:", err);
      if (!quiet) {
        setPatientsStatus("error");
        setScanResult({ ok: false });
      }
    }
  }, []);

  useEffect(() => {
    void scan();
  }, [scan]);

  /** Updates one patient's day locally, so the header changes before the server confirms. */
  const patchDay = useCallback((id: string, day: number) => {
    setPatients((prev) => prev?.map((p) => (p.id === id ? { ...p, day } : p)) ?? prev);
    setFallback((prev) => (prev.id === id ? { ...prev, day } : prev));
  }, []);

  // ---- thread ------------------------------------------------------------
  const [server, setServer] = useState<ThreadMessage[]>([]);
  const [threadReady, setThreadReady] = useState(false);
  const [optimistic, setOptimistic] = useState<Optimistic[]>([]);
  const [pending, setPending] = useState(0);
  const [awaitingCheckIn, setAwaitingCheckIn] = useState(false);
  const [connection, setConnection] = useState<ConnectionState>("unknown");
  // Bumped with the epoch so the poll loop restarts under it, even when the phone is unchanged.
  const [threadKey, setThreadKey] = useState(0);

  // Bumped on patient switch and reset so late responses from the old chat are dropped.
  const epoch = useRef(0);
  const serverRef = useRef<ThreadMessage[]>([]);
  const pollNow = useRef<() => Promise<void>>(async () => {});
  const checkIn = useRef<{ baseline: ReadonlySet<string>; timer: ReturnType<typeof setTimeout> } | null>(null);

  const stopWaitingForCheckIn = useCallback(() => {
    if (checkIn.current) clearTimeout(checkIn.current.timer);
    checkIn.current = null;
    setAwaitingCheckIn(false);
  }, []);

  const clearLocalThread = useCallback(() => {
    epoch.current += 1;
    serverRef.current = [];
    setServer([]);
    setThreadReady(false);
    setOptimistic([]);
    setPending(0);
    stopWaitingForCheckIn();
    setThreadKey((k) => k + 1);
  }, [stopWaitingForCheckIn]);

  // Poll the server thread for the selected phone; paused while the tab is hidden.
  useEffect(() => {
    let inFlight = false;
    let cancelled = false;
    const myEpoch = epoch.current;

    async function poll() {
      if (inFlight || cancelled || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        const list = await fetchThread(phone);
        if (cancelled || myEpoch !== epoch.current) return;
        setConnection("ok");
        serverRef.current = list;
        setServer(list);
        setOptimistic((prev) => reconcile(list, prev));
        const wait = checkIn.current;
        if (wait && list.some((m) => m.sender !== "patient" && !wait.baseline.has(m.id))) {
          stopWaitingForCheckIn();
        }
      } catch (err) {
        // The test number has no record; a failed poll for it isn't worth a console entry.
        if (phone !== TEST_CONTACT.phone) console.warn("fetchThread failed:", err);
        if (!cancelled && myEpoch === epoch.current) setConnection("error");
      } finally {
        inFlight = false;
        if (!cancelled && myEpoch === epoch.current) setThreadReady(true);
      }
    }

    pollNow.current = poll;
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
  }, [phone, threadKey, stopWaitingForCheckIn]);

  // ---- actions -----------------------------------------------------------
  /** Resolves true once the server accepted the text, false if it failed or the chat was switched away. */
  const deliver = useCallback(
    async (id: string, text: string): Promise<boolean> => {
      const myEpoch = epoch.current;
      const isTest = phone === TEST_CONTACT.phone;
      if (isTest) setTestIgnored(false);
      setPending((n) => n + 1);
      try {
        const reply = await sendInbound(phone, text);
        if (myEpoch !== epoch.current) return false;
        setConnection("ok");
        // Never fabricate a reply bubble: an empty reply for the unknown number is the point of the test.
        if (isTest && !reply) setTestIgnored(true);
        // The reply lands in the server thread; pull it now rather than waiting a tick.
        setOptimistic((prev) => prev.map((m) => (m.id === id ? { ...m, status: "delivered" as const } : m)));
        await pollNow.current();
        // A reply may have set the patient's language (e.g. they answered the language menu);
        // reload the records so the chips switch right away.
        if (!isTest) void scan(true);
        return true;
      } catch (err) {
        console.warn("sendInbound failed:", err);
        if (myEpoch !== epoch.current) return false;
        setConnection("error");
        setOptimistic((prev) => prev.map((m) => (m.id === id ? { ...m, status: "failed" as const } : m)));
        return false;
      } finally {
        if (myEpoch === epoch.current) setPending((n) => Math.max(0, n - 1));
      }
    },
    [phone, scan],
  );

  const handleSend = useCallback(
    (text: string) => {
      const id = uid();
      const baseline = new Set(serverRef.current.map((m) => m.id));
      setOptimistic((prev) => [
        ...prev,
        { id, sender: "patient", text, time: new Date().toISOString(), status: "sending", baseline },
      ]);
      return deliver(id, text);
    },
    [deliver],
  );

  const handleRetry = useCallback(
    (id: string) => {
      const msg = optimistic.find((m) => m.id === id);
      if (!msg || msg.status !== "failed") return;
      setOptimistic((prev) => prev.map((m) => (m.id === id ? { ...m, status: "sending" as const } : m)));
      void deliver(id, msg.text);
    },
    [optimistic, deliver],
  );

  // After a scan, a selected patient who left the dashboard falls back to the first one.
  useEffect(() => {
    const first = patients?.[0];
    if (!first || patients!.some((p) => p.id === selectedId)) return;
    if (!testActive) clearLocalThread();
    setSelectedId(first.id);
    storeId(first.id);
  }, [patients, selectedId, testActive, clearLocalThread]);

  function selectPatient(id: string) {
    if (id === selected.id && !testActive) return;
    setNotice(null);
    clearLocalThread();
    setTestActive(false);
    setTestIgnored(false);
    setSelectedId(id);
    storeId(id);
  }

  function actAsTestContact() {
    if (testActive) return;
    setNotice(null);
    clearLocalThread();
    setTestActive(true);
    setTestIgnored(false);
  }

  /** force: post the day even if it equals the current one. Resolves true once the server accepted it. */
  async function changeDay(day: number, force = false): Promise<boolean> {
    const target = selected;
    if (testActive || day < 1 || (!force && day === target.day)) return false;
    setNotice(null);
    const previous = target.day;
    patchDay(target.id, day);

    stopWaitingForCheckIn();
    const myEpoch = epoch.current;
    checkIn.current = {
      baseline: new Set(serverRef.current.map((m) => m.id)),
      timer: setTimeout(stopWaitingForCheckIn, PROACTIVE_WAIT_MS),
    };
    setAwaitingCheckIn(true);

    try {
      await setPatientDay(target.id, day);
      if (myEpoch !== epoch.current) return false;
      void pollNow.current();
      void scan(true);
      return true;
    } catch (err) {
      console.warn("setPatientDay failed:", err);
      if (myEpoch !== epoch.current) return false;
      patchDay(target.id, previous);
      stopWaitingForCheckIn();
      setNotice(`Could not change ${target.name} to Day ${day}. Is the care server running?`);
      return false;
    }
  }

  // ---- "Reset Meron to Day 4" ---------------------------------------------
  // Rebuilds her demo history through the real pipeline: the same day control and send path as the UI.
  const [demoRun, setDemoRun] = useState<DemoRunState>({ kind: "idle" });
  const demoRunning = useRef(false);
  // The runner awaits across renders; read the current selection and actions through this ref.
  const latest = useRef({ selected, handleSend, changeDay });
  useEffect(() => {
    latest.current = { selected, handleSend, changeDay };
  });

  async function resetDemoPatient() {
    if (demoRunning.current) return; // a double click must not start a second run
    demoRunning.current = true;
    const started = Date.now();
    const { id, phone: demoPhone, name } = DEMO_PATIENT;

    const threadIds = async () => new Set((await fetchThread(demoPhone)).map((m) => m.id));
    async function waitFor(what: string, baseline: ReadonlySet<string>, match: (m: ThreadMessage) => boolean) {
      const end = Date.now() + DEMO_STEP_TIMEOUT_MS;
      while (Date.now() < end) {
        try {
          if ((await fetchThread(demoPhone)).some((m) => !baseline.has(m.id) && match(m))) return;
        } catch {
          // keep polling until the step times out
        }
        await sleep(1500);
      }
      throw new Error(`no ${what} within ${DEMO_STEP_TIMEOUT_MS / 1000}s`);
    }
    const isCheckIn = (m: ThreadMessage) => m.sender === "care-team" && m.proactive === true;
    const isReply = (m: ThreadMessage) => m.sender !== "patient";

    const setDay = (day: number, what: string) => async () => {
      const baseline = await threadIds();
      if (latest.current.selected.id !== id) throw new Error(`${name} (${id}) is not on the dashboard`);
      if (!(await latest.current.changeDay(day, true))) throw new Error(`the server did not accept Day ${day}`);
      await waitFor(what, baseline, isCheckIn);
    };
    const send = (text: string, wait: "reply" | "check-in") => async () => {
      const baseline = await threadIds();
      if (!(await latest.current.handleSend(text))) throw new Error(`could not send "${text}"`);
      if (wait === "reply") await waitFor("reply", baseline, isReply);
      else await waitFor("Day 1 check-in", baseline, isCheckIn);
    };

    const steps: { label: string; run: () => Promise<void> }[] = [
      {
        label: "Clear her conversation",
        run: async () => {
          setNotice(null);
          setTestActive(false);
          setTestIgnored(false);
          setSelectedId(id);
          storeId(id);
          await resetPatient(demoPhone, id);
          clearLocalThread();
          await scan(true);
        },
      },
      { label: "Day 1: language question", run: setDay(1, "language question") },
      { label: 'Reply "1" (English)', run: send("1", "check-in") },
      { label: "Day 1 text", run: send(DEMO_HISTORY[0], "reply") },
      { label: "Day 2 check-in", run: setDay(2, "Day 2 check-in") },
      { label: "Day 2 text", run: send(DEMO_HISTORY[1], "reply") },
      { label: "Day 3 check-in", run: setDay(3, "Day 3 check-in") },
      { label: "Day 3 text", run: send(DEMO_HISTORY[2], "reply") },
      { label: "Day 4 check-in", run: setDay(4, "Day 4 check-in") },
    ];

    let current = 0;
    try {
      for (const [i, step] of steps.entries()) {
        current = i;
        setDemoRun({ kind: "running", step: i + 1, total: steps.length, label: step.label });
        await step.run();
      }
      setDemoRun({ kind: "done", seconds: Math.round((Date.now() - started) / 1000) });
    } catch (err) {
      console.warn("Reset demo patient failed:", err);
      const step = steps[current]!;
      setDemoRun({
        kind: "failed",
        message: `Step ${current + 1}/${steps.length} (${step.label}) failed: ${
          err instanceof Error ? err.message : String(err)
        }`,
      });
    } finally {
      demoRunning.current = false;
    }
  }

  async function reset() {
    setNotice(null);
    if (testActive) {
      // No server record to reset for the test number; just start its chat over locally.
      clearLocalThread();
      setTestIgnored(false);
      return;
    }
    try {
      await resetPatient(phone);
    } catch (err) {
      console.warn("resetPatient failed:", err);
      setNotice("Could not reset the conversation on the care server.");
    }
    clearLocalThread();
    void scan(true);
  }

  // ---- render ------------------------------------------------------------
  const messages: Message[] = useMemo(() => {
    const fromServer: Message[] = server.map((m) => ({
      id: `srv-${m.id}`,
      sender: m.sender,
      text: m.text,
      time: m.time,
      ...(m.sender === "patient" ? { status: "delivered" as const } : {}),
    }));
    const local: Message[] = optimistic.map(({ baseline: _b, ...m }) => m);
    const intro: Message[] =
      !testActive && threadReady && server.length === 0
        ? [{ id: `intro-${phone}`, sender: "care-team", text: openingMessage(selected.name), time: "" }]
        : [];
    return [...intro, ...fromServer, ...local];
  }, [server, optimistic, threadReady, phone, selected.name, testActive]);

  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-4 py-6 font-sans min-[1100px]:items-start min-[1100px]:px-0">
      {/* Centered on wide screens; slides left only when it would come within 96px of the pinned panel
          (32px right margin + 380px panel + 96px gap + 390px phone = 898px). */}
      <div className="flex shrink-0 flex-col items-center gap-6 min-[1100px]:ml-[min(calc(50vw-195px),calc(100vw-898px))]">
      {/* Stacks above the phone; pinned to the left edge once there is room beside it. */}
      <div className="flex w-[390px] max-w-full flex-col gap-3 min-[1300px]:fixed min-[1300px]:left-8 min-[1300px]:top-8 min-[1300px]:w-[300px]">
        <SafetyTestCard active={testActive} ignored={testIgnored} onActivate={actAsTestContact} />
        {/* Same send path as typing in the input and pressing send. */}
        <DemoTextsCard
          sendsAs={testActive ? TEST_CONTACT.name : selected.name || null}
          busy={pending > 0}
          onSend={handleSend}
          reset={demoRun}
          onReset={() => void resetDemoPatient()}
        />
      </div>
      <Phone
        patientName={testActive ? TEST_CONTACT.name : selected.name}
        postpartumDay={selected.day}
        subtitle={testActive ? "Unknown number" : undefined}
        quickFills={quickFillsFor(testActive ? undefined : selected.language_pref)}
        messages={messages}
        typing={pending > 0 || awaitingCheckIn}
        connection={connection}
        onSend={handleSend}
        onRetry={handleRetry}
      />
      </div>
      <ControlPanel
        patients={patients}
        status={patientsStatus}
        scanResult={scanResult}
        selected={selected}
        dayBusy={awaitingCheckIn}
        notice={notice}
        testActive={testActive}
        onScan={() => void scan()}
        onSelect={selectPatient}
        onSetDay={(d) => void changeDay(d)}
        onReset={() => void reset()}
      />
    </main>
  );
}
