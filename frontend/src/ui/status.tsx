import type { Status } from '../types'

/**
 * Single source for triage-status vocabulary and styling.
 * Meaning is fixed: RED = critical, YELLOW = review, AMBER (orange) = outreach, GREEN = stable.
 */
export const STATUS: Record<
  Status,
  {
    label: string
    /** Longer phrase for card headers. */
    action: string
    /** Solid chip: strongest signal (cards, chart header, active designation). */
    solid: string
    /** Tinted chip: tables and dense lists. */
    chip: string
    /** Tinted band behind a card header. */
    band: string
    /** 1px card border color. */
    border: string
    /** Status dot (with a ring so pale yellow still has an edge). */
    dot: string
    /** Dark foreground for text on the tint. */
    fg: string
  }
> = {
  RED: {
    label: 'Critical',
    action: 'Immediate escalation',
    solid: 'bg-crit-solid text-white border-crit-solid',
    chip: 'bg-crit-tint text-crit-fg border-crit-line',
    band: 'bg-crit-tint border-crit-line',
    border: 'border-crit-line',
    dot: 'bg-crit-dot',
    fg: 'text-crit-fg',
  },
  YELLOW: {
    label: 'Review',
    action: 'Nurse review required',
    solid: 'bg-review-solid text-review-on-solid border-review-line',
    chip: 'bg-review-tint text-review-fg border-review-line',
    band: 'bg-review-tint border-review-line',
    border: 'border-review-line',
    dot: 'bg-review-dot',
    fg: 'text-review-fg',
  },
  AMBER: {
    label: 'Outreach',
    action: 'No response, outreach',
    solid: 'bg-outreach-solid text-white border-outreach-solid',
    chip: 'bg-outreach-tint text-outreach-fg border-outreach-line',
    band: 'bg-outreach-tint border-outreach-line',
    border: 'border-outreach-line',
    dot: 'bg-outreach-dot',
    fg: 'text-outreach-fg',
  },
  GREEN: {
    label: 'Stable',
    action: 'Stable',
    solid: 'bg-stable-solid text-white border-stable-solid',
    chip: 'bg-stable-tint text-stable-fg border-stable-line',
    band: 'bg-stable-tint border-stable-line',
    border: 'border-stable-line',
    dot: 'bg-stable-dot',
    fg: 'text-stable-fg',
  },
}

export function StatusDot({ status, className = '' }: { status: Status; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/25 ring-inset ${STATUS[status].dot} ${className}`}
    />
  )
}

export function StatusChip({
  status,
  variant = 'chip',
  className = '',
}: {
  status: Status
  variant?: 'chip' | 'solid'
  className?: string
}) {
  const s = STATUS[status]
  return (
    <span
      className={`inline-flex items-center rounded-ui border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase ${
        variant === 'solid' ? s.solid : s.chip
      } ${className}`}
    >
      {s.label}
    </span>
  )
}

/** Shared button recipes (one primary per card, quieter secondaries). */
export const BTN = {
  primary:
    'inline-flex items-center justify-center gap-1.5 rounded-ui border border-primary bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover hover:border-primary-hover disabled:opacity-50',
  secondary:
    'inline-flex items-center justify-center gap-1.5 rounded-ui border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink-2 hover:bg-subtle disabled:opacity-50 disabled:hover:bg-surface',
  ghost:
    'inline-flex items-center justify-center gap-1.5 rounded-ui px-2 py-1 text-sm font-medium text-ink-2 hover:bg-subtle',
} as const

/** Uppercase section/field label. */
export const LABEL = 'text-xs font-semibold tracking-wide text-muted uppercase'
