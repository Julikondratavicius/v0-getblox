import type { LucideIcon } from 'lucide-react'
import { GlassCard } from './glass-card'

/** Card de persona / público objetivo: ícono + rol + qué resuelve. */
export function PersonaCard({
  icon: Icon,
  role,
  desc,
}: {
  icon: LucideIcon
  role: string
  desc: string
}) {
  return (
    <GlassCard interactive className="flex h-full flex-col gap-3 p-6">
      <span className="flex size-10 items-center justify-center rounded-xl border border-[var(--blox-border)] bg-[var(--blox-hover)] text-[var(--blox-mint)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="text-[15.5px] font-semibold text-white">{role}</h3>
      <p className="text-[13.5px] leading-[1.55] text-white/60">{desc}</p>
    </GlassCard>
  )
}
