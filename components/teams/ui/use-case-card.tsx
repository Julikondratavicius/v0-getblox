import type { LucideIcon } from 'lucide-react'
import { GlassCard } from './glass-card'

/** Card de caso de uso: ícono + título + copy breve. */
export function UseCaseCard({
  icon: Icon,
  title,
  desc,
}: {
  icon: LucideIcon
  title: string
  desc: string
}) {
  return (
    <GlassCard interactive className="flex h-full items-start gap-4 p-5 sm:p-6">
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--blox-border)] bg-[var(--blox-hover)] text-[var(--blox-soft-mint)]">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div>
        <h3 className="text-[15px] font-semibold text-white">{title}</h3>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-white/60">{desc}</p>
      </div>
    </GlassCard>
  )
}
