import type { PhoneMessage } from '../../types'

// Ported from postpartum-demo/src/components/Bubble.tsx, mirrored for the nurse's
// point of view: patient on the left (gray), AI + nurse on the right (blue / green).

interface Props {
  message: PhoneMessage
  patientLabel: string
  firstInGroup: boolean
  lastInGroup: boolean
  /** Shown under the last bubble of a group (local HH:MM or seed label). */
  timeText?: string
  onRetry: (id: string) => void
}

const LEVEL_DOT = {
  RED: 'bg-[#FF3B30]',
  YELLOW: 'bg-[#FFCC00]',
  GREEN: 'bg-[#34C759]',
} as const

export function Bubble({ message, patientLabel, firstInGroup, lastInGroup, timeText, onRetry }: Props) {
  const outgoing = message.sender !== 'patient'
  const failed = message.status === 'failed'

  // iMessage-style grouping: the corner facing the sender's side tightens
  // between consecutive bubbles from the same sender.
  const corners = outgoing
    ? `${firstInGroup ? '' : 'rounded-tr-[6px]'} ${lastInGroup ? '' : 'rounded-br-[6px]'}`
    : `${firstInGroup ? '' : 'rounded-tl-[6px]'} ${lastInGroup ? '' : 'rounded-bl-[6px]'}`

  const colors =
    message.sender === 'patient'
      ? 'bg-[#E9E9EB] text-[#1c1c1e]'
      : message.sender === 'nurse'
        ? 'bg-emerald-700 text-white'
        : 'bg-blue-600 text-white'

  const label =
    message.sender === 'patient' ? patientLabel : message.sender === 'nurse' ? 'Nurse' : 'AI assistant'
  const labelColor =
    message.sender === 'nurse' ? 'text-emerald-700' : message.sender === 'care-team' ? 'text-blue-700' : 'text-[#8E8E93]'

  return (
    <div
      className={`bubble-in flex flex-col ${outgoing ? 'items-end' : 'items-start'} ${
        firstInGroup ? 'mt-2.5' : 'mt-0.5'
      }`}
    >
      {firstInGroup && (
        <span
          className={`mb-0.5 flex items-center gap-1 text-[10px] font-medium ${labelColor} ${
            outgoing ? 'mr-3' : 'ml-3'
          }`}
        >
          {message.sender === 'patient' && message.level && (
            <span
              className={`inline-block h-[7px] w-[7px] rounded-full ${LEVEL_DOT[message.level]}`}
              title={`Triage: ${message.level}`}
              aria-label={`Triage level ${message.level}`}
            />
          )}
          {label}
          {message.sender === 'patient' && message.level && (
            <span className="text-[#8E8E93]">· {message.level}</span>
          )}
        </span>
      )}

      <div className={`flex max-w-[80%] items-center gap-1.5 ${outgoing ? 'flex-row' : ''}`}>
        <div
          className={`rounded-[18px] px-3 py-[6px] text-[14px] leading-[19px] break-words whitespace-pre-wrap ${colors} ${corners} ${
            message.status === 'sending' ? 'opacity-70' : ''
          }`}
        >
          {message.native ? (
            <>
              <div className="mb-1 border-b border-current/25 pb-1 font-medium">{message.native}</div>
              <div className="text-[11.5px] leading-[16px] opacity-85">
                <span className="mr-1 text-[9.5px] font-bold uppercase opacity-75">EN:</span>
                {message.text}
              </div>
            </>
          ) : (
            message.text
          )}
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
          className="mt-0.5 mr-7 text-[10.5px] font-medium text-[#FF3B30] hover:underline"
        >
          Not delivered. Tap to retry
        </button>
      ) : (
        lastInGroup &&
        timeText && (
          <span className={`mt-0.5 text-[10px] text-[#8E8E93] tabular-nums ${outgoing ? 'mr-1' : 'ml-1'}`}>
            {message.status === 'sending' ? 'Sending…' : timeText}
          </span>
        )
      )}
    </div>
  )
}
