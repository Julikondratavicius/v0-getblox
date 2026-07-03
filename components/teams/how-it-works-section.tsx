import { UserCheck, Eye, ShieldCheck } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { GlassCard } from './ui/glass-card'
import { Reveal } from './ui/reveal'

const STEPS = [
  {
    icon: UserCheck,
    step: '01',
    title: 'El atleta reporta',
    desc: 'Molestias, disponibilidad, recuperación o carga percibida, en segundos.',
  },
  {
    icon: Eye,
    step: '02',
    title: 'El staff ve el contexto',
    desc: 'Blox organiza la información en una vista clara y compartida.',
  },
  {
    icon: ShieldCheck,
    step: '03',
    title: 'El equipo decide mejor',
    desc: 'Entrenadores, PF y salud trabajan con la misma información.',
  },
]

export function HowItWorksSection() {
  return (
    <Section id="como-funciona">
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>Cómo funciona</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
            Del registro a la decisión.
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.step} delay={0.08 + i * 0.1}>
            <GlassCard interactive className="flex h-full flex-col gap-4 p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-[14px] border border-[var(--blox-border)] bg-[var(--blox-hover)] text-[var(--blox-mint)]">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="text-[13px] font-semibold text-white/30">{s.step}</span>
              </div>
              <h3 className="text-[17px] font-semibold text-white">{s.title}</h3>
              <p className="text-[14px] leading-[1.6] text-white/60">{s.desc}</p>
            </GlassCard>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
