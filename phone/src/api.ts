import {
  API_BASE,
  PATIENT_PHONE,
  POLL_TIMEOUT_MS,
  SEND_TIMEOUT_MS,
} from "./config";
import type { NurseMessage } from "./types";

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
export async function sendInbound(body: string): Promise<string | null> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/sms/inbound`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ From: PATIENT_PHONE, Body: body }),
    },
    SEND_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseTwiml(await res.text());
}

function isNurseMessage(v: unknown): v is NurseMessage {
  if (typeof v !== "object" || v === null) return false;
  const m = v as Record<string, unknown>;
  return (
    (typeof m.id === "string" || typeof m.id === "number") &&
    typeof m.text === "string" &&
    typeof m.time === "string"
  );
}

/** Nurse-sent messages for this patient. Throws on any failure. */
export async function fetchNurseMessages(): Promise<NurseMessage[]> {
  const params = new URLSearchParams({ from: PATIENT_PHONE });
  const res = await fetchWithTimeout(
    `${API_BASE}/api/patient/messages?${params}`,
    { method: "GET", headers: { Accept: "application/json" } },
    POLL_TIMEOUT_MS,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  const list = (data as { messages?: unknown })?.messages;
  if (!Array.isArray(list)) return [];
  return list
    .filter(isNurseMessage)
    .map((m) => ({ ...m, id: String(m.id) }))
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}
