import { Card } from "./ControlPanel";

/**
 * The exact texts from the presentation. Server triage parses "37.5" and the Latin word "Tylenol"
 * in the masked-fever text, so keep both exactly as written.
 */
const DEMO_TEXTS = [
  { label: "FAQ: shower", text: "Can I shower with my bandage?" },
  { label: "Meron: masked fever", text: "My temp is 37.5, I took Tylenol 2 hours ago." },
  { label: "Critical: about to pass out", text: "I feel like I'm about to pass out." },
] as const;

export type DemoRunState =
  | { kind: "idle" }
  | { kind: "running"; step: number; total: number; label: string }
  | { kind: "done"; seconds: number }
  | { kind: "failed"; message: string };

interface Props {
  /** Name of whoever the texts will be sent as, or null when nobody is selected. */
  sendsAs: string | null;
  /** A message is already on its way. */
  busy: boolean;
  onSend: (text: string) => void;
  /** Progress of "Reset Meron to Day 4". */
  reset: DemoRunState;
  onReset: () => void;
}

export default function DemoTextsCard({ sendsAs, busy, onSend, reset, onReset }: Props) {
  const resetting = reset.kind === "running";
  const disabled = !sendsAs || busy || resetting;
  return (
    <div className="font-sans text-[#1c1c1e]">
      <Card title="Demo texts">
        <p className="-mt-2 mb-2.5 truncate text-[12px] text-[#6e6e73]">Sends as: {sendsAs ?? "no patient selected"}</p>
        <div className="flex flex-col gap-1.5">
          {DEMO_TEXTS.map((d) => (
            <button
              key={d.label}
              type="button"
              disabled={disabled || !d.text}
              onClick={() => onSend(d.text)}
              title={d.text}
              className="truncate rounded-lg bg-[#f2f2f7] px-3 py-1.5 text-left text-[13px] font-medium text-[#1c1c1e] transition-colors hover:bg-[#e5e5ea] disabled:pointer-events-none disabled:opacity-40"
            >
              {d.label}
            </button>
          ))}
          <button
            type="button"
            disabled={resetting}
            onClick={onReset}
            className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-left text-[13px] font-medium text-[#1c1c1e] transition-colors hover:bg-[#f2f2f7] disabled:pointer-events-none disabled:opacity-40"
          >
            Reset Meron to Day 4
          </button>
        </div>
        {reset.kind === "running" && (
          <p className="mt-2 truncate text-[12px] text-[#6e6e73]" role="status" title={reset.label}>
            Resetting... step {reset.step}/{reset.total} · {reset.label}
          </p>
        )}
        {reset.kind === "done" && (
          <p className="mt-2 text-[12px] text-[#2e8b3e]" role="status">
            Meron is ready on Day 4 ({reset.seconds}s).
          </p>
        )}
        {reset.kind === "failed" && (
          <p className="mt-2 flex items-start gap-2 rounded-xl bg-[#FF3B30]/8 px-3 py-2 text-[12px] text-[#c4271d]" role="alert">
            <span aria-hidden className="mt-[4px] h-2 w-2 shrink-0 rounded-full bg-[#FF3B30]" />
            {reset.message}
          </p>
        )}
      </Card>
    </div>
  );
}
