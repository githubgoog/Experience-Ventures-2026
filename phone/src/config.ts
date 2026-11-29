export const API_BASE: string = (
  import.meta.env.VITE_API_URL ?? "http://100.117.200.38:5000"
).replace(/\/+$/, "");
export const PATIENT_PHONE = "+15551234567";
export const POLL_MS = 2000;

// The AI triage can take several seconds; give up well after that.
export const SEND_TIMEOUT_MS = 30000;
export const POLL_TIMEOUT_MS = 8000;

/** Used until /api/patients answers, and whenever it can't be reached. */
export const DEFAULT_PATIENT = {
  id: "PT-1041",
  name: "Selam T.",
  phone: PATIENT_PHONE,
  day: 4,
  delivery: "C-Section",
  language: "Tigrinya",
} as const;

/**
 * Safety-test contact: deliberately NOT on the dashboard or in the server registry.
 * Only ever used as the From number of an inbound text, to show the care server ignores unknown numbers.
 */
export const TEST_CONTACT = { id: "TEST-UNKNOWN", name: "Alex R.", phone: "+15559990000" } as const;

/** The patient "Reset Meron to Day 4" rebuilds for the live demo. */
export const DEMO_PATIENT = { id: "PT-1041", name: "Meron T.", phone: "+15551234567" } as const;
/**
 * Her Days 1-3 history. Each was checked against the live server and comes back GREEN
 * ("No symptoms reported"): plain statements, temperature under 37.5, no symptom words or questions.
 */
export const DEMO_HISTORY = [
  "Hi, I'm home now. Temperature 36.8, feeling a bit tired.",
  "Temperature 36.9. Resting and feeding the baby.",
  "Temperature 37.0. Walking around a little and eating well.",
] as const;
/** Per-step wait for a server reply or check-in (a cold model can take ~40s). */
export const DEMO_STEP_TIMEOUT_MS = 60000;

export const SELECTED_PATIENT_KEY = "phone_demo_selected_patient";
export const DAY_PRESETS = [1, 3, 7, 14, 21, 42] as const;
/** How long to show typing dots waiting for a proactive check-in after a day change. */
export const PROACTIVE_WAIT_MS = 15000;

export const openingMessage = (name: string) =>
  `Hi ${name.split(/\s+/)[0] || name}, this is your postpartum care check-in. How are you feeling today? Please include your temperature if you have it.`;

export const initialsOf = (name: string) =>
  name
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export const QUICK_FILLS = [
  "Can I shower with my stitches?",
  "My temp is 37.5, I took Tylenol 2 hours ago and my pain is getting worse",
  "I have chest pain and shortness of breath",
] as const;
