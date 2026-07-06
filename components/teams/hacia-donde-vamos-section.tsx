import { Link2, Sparkles, Globe } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const HORIZONS: { icon: typeof Link2; phase: string; title: string; desc: string }[] = [
  {
    icon: Link2,
    phase: 'Hoy',
    title: 'Conectado',
    desc: 'App del atleta, panel del coach y consola del club, funcionando juntos con alertas y chat.',
  },
  {
    icon: Sparkles,
    phase: 'Lo próximo',
    title: 'Más inteligente',
    desc: 'Patrones de lesión, comparativas entre pares y planificación asistida, para adelantarse todavía más.',
  },
  {
    icon: Globe,
    phase: 'El horizonte',
    title: 'El estándar',
    desc: 'Que cuidar a tu gente sea tan simple como entrenarla — en cada club, box y equipo de la región.',
  },
]

export function HaciaDondeVamosSection() {
  return (
    <Section id="futuro" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[760px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>Hacia dónde vamos</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            Recién empezamos. Y sabemos{' '}
            <span className="text-[var(--blox-mint)]">a dónde vamos.</span>
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mx-auto mt-6 block max-w-[600px] text-[16px] leading-[1.6] text-white/65 sm:text-[18px]">
            Hoy conectamos atletas, cuerpo técnico y clubes. Vamos por un ecosistema que
            haga del cuidado la forma normal de rendir.
          </span>
        </Reveal>
      </div>

      <div className="relative mt-14">
        {/* Línea conectora (desktop) */}
        <div
          className="pointer-events-none absolute left-0 right-0 top-[46px] hidden h-px lg:block"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(90,228,147,0.35), transparent)' }}
          aria-hidden
        />
        <div className="grid gap-4 md:grid-cols-3">
          {HORIZONS.map(({ icon: Icon, phase, title, desc }, i) => (
            <Reveal key={phase} delay={0.08 * i}>
              <div className="relative h-full rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7 text-center">
                <span className="relative z-[1] mx-auto flex size-[52px] items-center justify-center rounded-2xl border border-[rgba(90,228,147,0.25)] bg-[var(--blox-black)] text-[var(--blox-mint)]">
                  <Icon className="size-6" strokeWidth={1.6} aria-hidden />
                </span>
                <p className="mt-5 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[var(--blox-soft-mint)]">
                  {phase}
                </p>
                <h3 className="mt-1.5 text-[20px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
                <p className="mx-auto mt-2.5 max-w-[280px] text-[14px] leading-[1.55] text-white/60">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  )
}
