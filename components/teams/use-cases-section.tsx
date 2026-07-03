import {
  CalendarCheck,
  ShieldCheck,
  HeartPulse,
  Gauge,
  UserCheck,
  MessageCircle,
} from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { UseCaseCard } from './ui/use-case-card'
import { Reveal } from './ui/reveal'

const CASES = [
  { icon: CalendarCheck, title: 'Pretemporada', desc: 'Seguí la carga y la adaptación de todo el plantel desde el arranque.' },
  { icon: ShieldCheck, title: 'Semana de partido', desc: 'Llegá a la convocatoria sabiendo quién está realmente disponible.' },
  { icon: HeartPulse, title: 'Retorno de lesión', desc: 'Coordiná el retorno progresivo entre kine, PF y entrenador.' },
  { icon: Gauge, title: 'Control de carga', desc: 'Cruzá carga percibida, molestias y asistencia para leer señales.' },
  { icon: UserCheck, title: 'Seguimiento de asistencia', desc: 'Sabé quién entrenó, quién faltó y por qué, sin planillas sueltas.' },
  { icon: MessageCircle, title: 'Comunicación del staff', desc: 'Un mismo hilo de contexto para todo el cuerpo técnico.' },
]

export function UseCasesSection() {
  return (
    <Section id="casos">
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>Casos de uso</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
            Dónde Blox empieza a cambiar el día a día.
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mt-5 block text-[16px] leading-[1.65] text-white/65 sm:text-[17px]">
            De la pretemporada al retorno de lesión — en planteles juveniles y superiores,
            masculinos y femeninos.
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CASES.map((c, i) => (
          <Reveal key={c.title} delay={0.06 + (i % 3) * 0.06}>
            <UseCaseCard icon={c.icon} title={c.title} desc={c.desc} />
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
