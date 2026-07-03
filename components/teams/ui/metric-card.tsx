import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Métrica compacta para mockups del dashboard: valor grande + label. */
export function MetricCard({
  icon: Icon,
  value,
  label,
  accent = false,
  className,
}: {
  icon?: LucideIcon
  value: string
  label: string
  accent?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--teams-radius-sm)] border p-3',
        accent
          ? 'border-[rgba(147,193,156,0.22)] bg-[rgba(147,193,156,0.08)]'
          : 'border-[var(--blox-border)] bg-[rgba(255,255,255,0.02)]',
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        {Icon ? (
          <Icon
            className={cn('size-3.5', accent ? 'text-[var(--blox-mint)]' : 'text-[var(--blox-soft-mint)]')}
            aria-hidden
          />
        ) : null}
        <p
          className={cn(
            'text-[10.5px] font-medium uppercase tracking-wide',
            accent ? 'text-[var(--blox-soft-mint)]' : 'text-white/55',
          )}
        >
          {label}
        </p>
      </div>
      <p className="mt-1 text-[19px] font-semibold leading-none text-white">{value}</p>
    </div>
  )
}
