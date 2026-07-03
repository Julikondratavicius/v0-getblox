import type { LucideIcon } from 'lucide-react'
import { GlassCard } from './glass-card'

/** Card de feature del producto: ícono lineal + título + descripción. */
export function FeatureCard({
  icon: Icon,
  title,
  desc,
}: {
  icon: LucideIcon
  title: string
  desc: string
}) {
  return (
    <GlassCard interactive className="flex h-full flex-col gap-4 p-6 sm:p-7">
      <span className="flex size-11 items-center justify-center rounded-[14px] border border-[var(--blox-border)] bg-[var(--blox-hover)] text-[var(--blox-mint)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <h3 className="text-[17px] font-semibold text-white">{title}</h3>
        <p className="mt-2 text-[14px] leading-[1.6] text-white/65">{desc}</p>
      </div>
    </GlassCard>
  )
}
