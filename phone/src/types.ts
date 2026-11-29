export type Sender = "patient" | "care-team" | "nurse";
export type MessageStatus = "sending" | "delivered" | "failed";

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  /** ISO timestamp */
  time: string;
  /** Only set on outgoing (patient) messages */
  status?: MessageStatus;
}

/** A patient record as /api/patients returns it (extra file fields pass through). */
export interface PatientRecord {
  id: string;
  name: string;
  phone: string;
  day: number;
  delivery: string;
  language: string;
  [field: string]: unknown;
}

/** One message from /api/patient/thread. */
export interface ThreadMessage {
  id: string;
  sender: Sender;
  text: string;
  time: string;
  proactive?: boolean;
}

export type ConnectionState = "unknown" | "ok" | "error";
