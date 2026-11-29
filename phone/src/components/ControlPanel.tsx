import type { ReactNode } from "react";
import { DAY_PRESETS, initialsOf } from "../config";
import type { PatientRecord } from "../types";

export type PatientsStatus = "loading" | "ok" | "error";
export type ScanResult = { ok: true; count: number } | { ok: false };

interface Props {
  patients: PatientRecord[] | null;
  status: PatientsStatus;
  /** Outcome of the last dashboard scan, or null before the first one finishes. */
  scanResult: ScanResult | null;
  selected: PatientRecord;
  dayBusy: boolean;
  notice: string | null;
  /** The safety-test contact is active: no patient row is selected and there is no record to show. */
  testActive: boolean;
  onScan: () => void;
  onSelect: (id: string) => void;
  onSetDay: (day: number) => void;
  onReset: () => void;
}

const MAX_DAY = 365;

/** Field order for the file card; anything else follows alphabetically. */
const FIELD_ORDER = ["name", "id", "delivery", "day", "language"];
const FIELD_LABEL: Record<string, string> = { id: "MRN", day: "Postpartum day" };

function humanize(key: string) {
  if (FIELD_LABEL[key]) return FIELD_LABEL[key];
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.length ? v.map(formatValue).join(", ") : "—";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function fileFields(record: PatientRecord): [string, string][] {
  const keys = Object.keys(record).filter((k) => k !== "phone");
  keys.sort((a, b) => {
    const ia = FIELD_ORDER.indexOf(a);
    const ib = FIELD_ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
  return keys.map((k) => [humanize(k), formatValue(record[k])]);
}

export function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function ControlPanel({
  patients,
  status,
  scanResult,
  selected,
  dayBusy,
  notice,
  testActive,
  onScan,
  onSelect,
  onSetDay,
  onReset,
}: Props) {
  const day = selected.day;
  const stepBtn =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-white text-[18px] font-medium text-[#1c1c1e] hover:bg-[#f2f2f7] disabled:opacity-35";

  return (
    <aside className="flex w-[390px] max-w-full shrink-0 flex-col gap-3 font-sans text-[#1c1c1e] min-[1100px]:fixed min-[1100px]:right-8 min-[1100px]:top-8 min-[1100px]:max-h-[calc(100vh-64px)] min-[1100px]:w-[380px] min-[1100px]:overflow-y-auto">
      <Card
        title="Acting as"
        action={
          <button
            type="button"
            onClick={onScan}
            disabled={status === "loading"}
            className="rounded-full bg-[#0A84FF] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#0070e0] disabled:opacity-50"
          >
            {status === "loading" ? "Scanning…" : "Scan dashboard"}
          </button>
        }
      >
        {status === "error" && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-[#FF3B30]/8 px-3 py-2.5 text-[13px] text-[#c4271d]">
            <span>Could not reach the care server</span>
            <button
              type="button"
              onClick={onScan}
              className="shrink-0 rounded-full border border-[#c4271d]/30 px-2.5 py-0.5 text-[12px] font-semibold hover:bg-[#FF3B30]/10"
            >
              Retry
            </button>
          </div>
        )}

        {/* When the server is unreachable altogether, the box above already says so. */}
        {scanResult && status === "ok" && (
          <p className={`mb-2 px-1 text-[12px] ${scanResult.ok ? "text-[#6e6e73]" : "text-[#c4271d]"}`}>
            {scanResult.ok
              ? `Scanned the dashboard: ${scanResult.count} patients`
              : "Could not scan the dashboard, showing last known list"}
          </p>
        )}

        {patients && patients.length > 0 ? (
          <ul className="-mx-1 flex flex-col">
            {patients.map((p) => {
              const active = !testActive && p.id === selected.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(p.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors ${
                      active ? "bg-[#0A84FF]/10" : "hover:bg-[#f2f2f7]"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-white ${
                        active ? "bg-[#0A84FF]" : "bg-gradient-to-b from-[#A5ABB8] to-[#858A96]"
                      }`}
                    >
                      {initialsOf(p.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold">{p.name}</span>
                        <span className="shrink-0 text-[12px] tabular-nums text-[#6e6e73]">Day {p.day}</span>
                      </span>
                      <span className="block truncate text-[12px] text-[#6e6e73]">
                        {p.id} · {p.delivery || "—"} · {p.language || "—"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-[#6e6e73]">
            {status === "loading"
              ? "Loading patients…"
              : status === "error"
                ? `Using ${selected.name} (${selected.phone}) until the server is back.`
                : "No patients on the dashboard."}
          </p>
        )}
      </Card>

      <Card title="Postpartum day">
        {testActive && <p className="mb-2 text-[13px] text-[#6e6e73]">No record on file</p>}
        <div className={`flex items-center gap-2 ${testActive ? "pointer-events-none opacity-40" : ""}`} aria-disabled={testActive}>
          <button
            type="button"
            className={stepBtn}
            aria-label="Previous day"
            disabled={testActive || dayBusy || day <= 1}
            onClick={() => onSetDay(day - 1)}
          >
            −
          </button>
          <div className="flex-1 text-center">
            <div className="text-[22px] font-semibold tabular-nums leading-tight">{testActive ? "—" : `Day ${day}`}</div>
            <div className="text-[11px] text-[#6e6e73]">{testActive ? "Unknown number" : dayBusy ? "Waiting for check-in…" : selected.name}</div>
          </div>
          <button
            type="button"
            className={stepBtn}
            aria-label="Next day"
            disabled={testActive || dayBusy || day >= MAX_DAY}
            onClick={() => onSetDay(day + 1)}
          >
            +
          </button>
        </div>
        <div className={`mt-3 grid grid-cols-6 gap-1.5 ${testActive ? "pointer-events-none opacity-40" : ""}`}>
          {DAY_PRESETS.map((d) => (
            <button
              key={d}
              type="button"
              disabled={testActive || dayBusy}
              onClick={() => onSetDay(d)}
              className={`rounded-lg py-1.5 text-[13px] font-medium tabular-nums transition-colors disabled:opacity-50 ${
                !testActive && d === day ? "bg-[#1c1c1e] text-white" : "bg-[#f2f2f7] text-[#1c1c1e] hover:bg-[#e5e5ea]"
              }`}
            >
              Day {d}
            </button>
          ))}
        </div>
      </Card>

      <Card title="File the AI reads">
        {testActive ? (
          <p className="text-[13px] text-[#6e6e73] opacity-60">No record on file</p>
        ) : (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            {fileFields(selected).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-[#6e6e73]">{k}</dt>
                <dd className="min-w-0 break-words font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>

      {notice && <p className="px-1 text-[12px] text-[#c4271d]">{notice}</p>}

      <button
        type="button"
        onClick={onReset}
        className="self-start px-1 text-[13px] text-[#6e6e73] underline-offset-2 hover:text-[#1c1c1e] hover:underline"
      >
        Reset conversation
      </button>
    </aside>
  );
}
