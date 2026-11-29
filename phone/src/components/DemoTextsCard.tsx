import { quickFillsFor } from "../quickFills";
import { Card } from "./ControlPanel";

/**
 * The exact texts from the presentation. The Tigrinya one reuses the ti "temp 37.5 + Tylenol" chip
 * (index 1 of the ti bank) so it always matches what the chip sends; triage needs "37.5" and "Tylenol".
 */
const DEMO_TEXTS = [
  { label: "FAQ: shower", text: "Can I shower with my bandage?" },
  { label: "Meron: masked fever (Tigrinya)", text: quickFillsFor("ti")[1] ?? "" },
] as const;

interface Props {
  /** Name of whoever the texts will be sent as, or null when nobody is selected. */
  sendsAs: string | null;
  /** A message is already on its way. */
  busy: boolean;
  onSend: (text: string) => void;
}

export default function DemoTextsCard({ sendsAs, busy, onSend }: Props) {
  const disabled = !sendsAs || busy;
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
        </div>
      </Card>
    </div>
  );
}
