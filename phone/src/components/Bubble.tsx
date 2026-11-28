import type { Message } from "../types";

interface Props {
  message: Message;
  firstInGroup: boolean;
  lastInGroup: boolean;
  showDelivered: boolean;
  onRetry: (id: string) => void;
}

const SENDER_LABEL = { "care-team": "Care Team", nurse: "Nurse" } as const;

export default function Bubble({
  message,
  firstInGroup,
  lastInGroup,
  showDelivered,
  onRetry,
}: Props) {
  const outgoing = message.sender === "patient";
  const failed = message.status === "failed";

  // iMessage-style grouping: the corner facing the sender's side tightens
  // between consecutive bubbles from the same sender.
  const corners = outgoing
    ? `${firstInGroup ? "" : "rounded-tr-[6px]"} ${lastInGroup ? "" : "rounded-br-[6px]"}`
    : `${firstInGroup ? "" : "rounded-tl-[6px]"} ${lastInGroup ? "" : "rounded-bl-[6px]"}`;

  const colors = outgoing
    ? "bg-[#0A84FF] text-white"
    : message.sender === "nurse"
      ? "bg-[#DCF8C6] text-[#1c1c1e]"
      : "bg-[#E9E9EB] text-[#1c1c1e]";

  return (
    <div
      className={`bubble-in flex flex-col ${outgoing ? "items-end" : "items-start"} ${
        firstInGroup ? "mt-2.5" : "mt-0.5"
      }`}
    >
      {!outgoing && firstInGroup && (
        <span
          className={`mb-0.5 ml-3 text-[11px] font-medium ${
            message.sender === "nurse" ? "text-[#2e8b3e]" : "text-[#8E8E93]"
          }`}
        >
          {SENDER_LABEL[message.sender as keyof typeof SENDER_LABEL]}
        </span>
      )}

      <div className="flex max-w-[75%] items-center gap-1.5">
        <div
          className={`whitespace-pre-wrap break-words rounded-[18px] px-3 py-[7px] text-[16px] leading-[21px] ${colors} ${corners} ${
            message.status === "sending" ? "opacity-80" : ""
          }`}
        >
          {message.text}
        </div>
        {failed && (
          <span
            aria-hidden
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF3B30] text-[13px] font-bold text-white"
          >
            !
          </span>
        )}
      </div>

      {failed ? (
        <button
          type="button"
          onClick={() => onRetry(message.id)}
          className="mr-7 mt-0.5 text-[11px] font-medium text-[#FF3B30] hover:underline"
        >
          Not delivered. Tap to retry
        </button>
      ) : (
        showDelivered && (
          <span className="mr-1 mt-0.5 text-[11px] font-medium text-[#8E8E93]">Delivered</span>
        )
      )}
    </div>
  );
}
