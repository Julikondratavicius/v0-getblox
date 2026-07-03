import { cn } from '@/lib/utils'

/**
 * Chip de estado deportivo del atleta. No depende solo del color:
 * cada estado lleva su punto + etiqueta textual (accesibilidad).
 */
export type StatusTone = 'available' | 'recovery' | 'restricted' | 'injured' | 'signal'

const TONES: Record<StatusTone, { dot: string; text: string; bg: string; border: string }> = {
  available: {
    dot: 'bg-[var(--blox-mint)]',
    text: 'text-[var(--blox-soft-mint)]',
    bg: 'bg-[rgba(147,193,156,0.10)]',
    border: 'border-[rgba(147,193,156,0.24)]',
  },
  recovery: {
    dot: 'bg-[#7FC6FF]',
    text: 'text-[#AEDCFF]',
    bg: 'bg-[rgba(127,198,255,0.10)]',
    border: 'border-[rgba(127,198,255,0.24)]',
  },
  restricted: {
    dot: 'bg-[#F2C879]',
    text: 'text-[#F6D89E]',
    bg: 'bg-[rgba(242,200,121,0.10)]',
    border: 'border-[rgba(242,200,121,0.24)]',
  },
  injured: {
    dot: 'bg-[#F28B82]',
    text: 'text-[#F6ADA6]',
    bg: 'bg-[rgba(242,139,130,0.10)]',
    border: 'border-[rgba(242,139,130,0.26)]',
  },
  signal: {
    dot: 'bg-[#F2C879]',
    text: 'text-[#F6D89E]',
    bg: 'bg-[rgba(242,200,121,0.10)]',
    border: 'border-[rgba(242,200,121,0.24)]',
  },
}

export function StatusChip({
  tone,
  children,
  className,
}: {
  tone: StatusTone
  children: React.ReactNode
  className?: string
}) {
  const t = TONES[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        t.bg,
        t.border,
        t.text,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', t.dot)} aria-hidden />
      {children}
    </span>
  )
}
