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

export interface NurseMessage {
  id: string;
  text: string;
  time: string;
}

export type ConnectionState = "unknown" | "ok" | "error";
