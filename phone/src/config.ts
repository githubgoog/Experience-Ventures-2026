export const API_BASE: string = (
  import.meta.env.VITE_API_URL ?? "http://100.117.200.38:5000"
).replace(/\/+$/, "");
export const PATIENT_PHONE = "+15551234567";
export const POLL_MS = 3000;

// The AI triage can take several seconds; give up well after that.
export const SEND_TIMEOUT_MS = 30000;
export const POLL_TIMEOUT_MS = 8000;

export const PATIENT = {
  name: "Selam T.",
  initials: "ST",
  mrn: "PT-1041",
  procedure: "C-section",
  postpartumDay: 4,
  language: "Tigrinya",
} as const;

export const OPENING_MESSAGE =
  "Hi Selam, this is your postpartum care check-in. How are you feeling today? Please include your temperature if you have it.";

export const QUICK_FILLS = [
  "Can I shower with my stitches?",
  "My temp is 37.5, I took Tylenol 2 hours ago and my pain is getting worse",
  "I have chest pain and shortness of breath",
] as const;
