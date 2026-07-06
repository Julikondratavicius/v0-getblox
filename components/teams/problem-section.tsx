import { MessageCircle, ClipboardList, CircleAlert } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { GlassCard } from './ui/glass-card'
import { Reveal } from './ui/reveal'

const PROBLEMS = [
  {
    icon: MessageCircle,
    title: 'Mensajes sueltos',
    desc: 'El estado del atleta vive en chats de WhatsApp que nadie centraliza ni recuerda.',
  },
  {
    icon: ClipboardList,
    title: 'Planillas desconectadas',
    desc: 'Cada área arma su propia planilla. La carga, la asistencia y las molestias no se cruzan.',
  },
  {
    icon: CircleAlert,
    title: 'Decisiones sin contexto',
    desc: 'Se entrena, se convoca o se compite sin ver el cuadro completo del plantel.',
  },
]

export function ProblemSection() {
  return (
    <Section>
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>El problema</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[42px]">
            Cuando la información llega tarde, el equipo decide peor.
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mt-5 block text-[16px] leading-[1.65] text-white/65 sm:text-[17px]">
            En muchos clubes, el seguimiento vive repartido entre mensajes, planillas y memoria
            del cuerpo técnico. Blox ordena esas señales para que el equipo pueda actuar antes.
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {PROBLEMS.map((p, i) => (
          <Reveal key={p.title} delay={0.1 + i * 0.08}>
            <GlassCard className="flex h-full flex-col gap-4 p-6">
              <span className="flex size-11 items-center justify-center rounded-[14px] border border-[var(--blox-border)] bg-[var(--blox-hover)] text-white/70">
                <p.icon className="size-5" aria-hidden />
              </span>
              <h3 className="text-[16px] font-semibold text-white">{p.title}</h3>
              <p className="text-[14px] leading-[1.6] text-white/60">{p.desc}</p>
            </GlassCard>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
