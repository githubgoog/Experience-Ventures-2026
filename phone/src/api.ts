import { API_BASE, POLL_TIMEOUT_MS, SEND_TIMEOUT_MS } from "./config";
import type { PatientRecord, Sender, ThreadMessage } from "./types";

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function postJson(path: string, body: unknown): Promise<void> {
  const res = await fetchWithTimeout(
    `${API_BASE}${path}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    },
    POLL_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/** Extracts the text of the first <Message> in a TwiML response, or null. */
export function parseTwiml(xml: string): string | null {
  try {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (doc.getElementsByTagName("parsererror").length > 0) return null;
    const el = doc.getElementsByTagName("Message")[0];
    const text = el?.textContent?.trim();
    return text ? text : null;
  } catch {
    return null;
  }
}

/**
 * Sends the patient's message as if it arrived via Twilio SMS.
 * Resolves with the auto-reply text (or null if the server sent none).
 * Throws on network/CORS errors, timeouts, and non-2xx responses.
 */
export async function sendInbound(from: string, body: string): Promise<string | null> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/sms/inbound`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ From: from, Body: body }),
    },
    SEND_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseTwiml(await res.text());
}

function isPatientRecord(v: unknown): v is PatientRecord {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return typeof p.id === "string" && typeof p.name === "string" && typeof p.phone === "string";
}

/**
 * Asks the care server to re-fetch the nurse dashboard and reload its registry.
 * Resolves with the server's count; throws on network errors, non-2xx and {ok:false}.
 */
export async function scanPatients(): Promise<number> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/patients/scan`,
    { method: "POST", headers: { Accept: "application/json" } },
    SEND_TIMEOUT_MS,
  );
  const data = (await res.json().catch(() => null)) as { ok?: unknown; count?: unknown; error?: unknown } | null;
  if (!res.ok || data?.ok !== true) {
    throw new Error(typeof data?.error === "string" ? data.error : `HTTP ${res.status}`);
  }
  return Number(data.count) || 0;
}

/** Every patient on the dashboard. Throws on any failure. */
export async function fetchPatients(): Promise<PatientRecord[]> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/patients`,
    { method: "GET", headers: { Accept: "application/json" } },
    POLL_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  const list = (data as { patients?: unknown })?.patients;
  if (!Array.isArray(list)) throw new Error("Malformed /api/patients response");
  return list.filter(isPatientRecord).map((p) => ({
    ...p,
    day: Number(p.day) || 0,
    delivery: String(p.delivery ?? ""),
    language: String(p.language ?? ""),
  }));
}

/** Sets the postpartum day; the server then queues a proactive check-in. */
export function setPatientDay(id: string, day: number): Promise<void> {
  return postJson(`/api/patients/${encodeURIComponent(id)}/day`, { day });
}

/** Clears one patient's conversation and day override. Pass the id too when it is known. */
export function resetPatient(phone: string, patientId?: string): Promise<void> {
  return postJson("/api/patients/reset", patientId ? { phone, patient_id: patientId } : { phone });
}

const SENDERS: readonly Sender[] = ["patient", "care-team", "nurse"];

function toThreadMessage(v: unknown): ThreadMessage | null {
  if (typeof v !== "object" || v === null) return null;
  const m = v as Record<string, unknown>;
  if (typeof m.id !== "string" && typeof m.id !== "number") return null;
  if (typeof m.text !== "string" || typeof m.time !== "string") return null;
  if (!SENDERS.includes(m.sender as Sender)) return null;
  return {
    id: String(m.id),
    sender: m.sender as Sender,
    text: m.text,
    time: m.time,
    proactive: m.proactive === true,
  };
}

const timeOf = (t: string) => {
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? 0 : ms;
};

/** Full conversation for one phone number, oldest first. Throws on any failure. */
export async function fetchThread(phone: string): Promise<ThreadMessage[]> {
  const params = new URLSearchParams({ from: phone });
  const res = await fetchWithTimeout(
    `${API_BASE}/api/patient/thread?${params}`,
    { method: "GET", headers: { Accept: "application/json" } },
    POLL_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  const list = (data as { messages?: unknown })?.messages;
  if (!Array.isArray(list)) return [];
  return list
    .map(toThreadMessage)
    .filter((m): m is ThreadMessage => m !== null)
    .sort((a, b) => timeOf(a.time) - timeOf(b.time));
}
