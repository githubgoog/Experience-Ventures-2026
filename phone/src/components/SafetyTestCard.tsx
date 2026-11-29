import { TEST_CONTACT } from "../config";
import { Card } from "./ControlPanel";

interface Props {
  active: boolean;
  /** Set after a text from the test number came back with no reply. */
  ignored: boolean;
  onActivate: () => void;
}

export default function SafetyTestCard({ active, ignored, onActivate }: Props) {
  return (
    <div className="w-[390px] max-w-full font-sans text-[#1c1c1e] min-[1300px]:fixed min-[1300px]:left-8 min-[1300px]:top-8 min-[1300px]:w-[300px]">
      <Card title="Safety test">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold">{TEST_CONTACT.name}</div>
            <div className="text-[12px] text-[#6e6e73]">Number not on the dashboard</div>
            <div className="text-[12px] tabular-nums text-[#6e6e73]">{TEST_CONTACT.phone}</div>
          </div>
          <button
            type="button"
            onClick={onActivate}
            disabled={active}
            className="shrink-0 rounded-full bg-[#0A84FF] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#0070e0] disabled:opacity-50"
          >
            {active ? "Active" : "Act as this number"}
          </button>
        </div>
        {active && ignored && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#FF3B30]/8 px-3 py-2.5 text-[13px] text-[#c4271d]" role="status">
            <span aria-hidden className="mt-[5px] h-2 w-2 shrink-0 rounded-full bg-[#FF3B30]" />
            No response: this number isn't on file, so the AI ignored it.
          </p>
        )}
      </Card>
    </div>
  );
}
