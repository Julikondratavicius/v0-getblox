import {
  Users,
  Gauge,
  Radar,
  MessageCircle,
  ClipboardList,
  BarChart3,
} from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { FeatureCard } from './ui/feature-card'
import { Reveal } from './ui/reveal'

const FEATURES = [
  {
    icon: Users,
    title: 'Estado del plantel',
    desc: 'Visualizá quién está disponible, en recuperación, con restricción o lesionado.',
  },
  {
    icon: Gauge,
    title: 'Disponibilidad deportiva',
    desc: 'Entendé el estado real del equipo antes de entrenar, competir o convocar.',
  },
  {
    icon: Radar,
    title: 'Señales tempranas',
    desc: 'Detectá ausencias, molestias o cambios de carga antes de que sea tarde.',
  },
  {
    icon: MessageCircle,
    title: 'Comunicación del staff',
    desc: 'Que el entrenador, el PF y el equipo de salud trabajen sobre la misma información.',
  },
  {
    icon: ClipboardList,
    title: 'Historial del atleta',
    desc: 'Molestias, cargas, recuperación y contexto siempre disponibles, sin buscar en chats.',
  },
  {
    icon: BarChart3,
    title: 'Reportes del equipo',
    desc: 'Una lectura clara del plantel para tomar decisiones con más contexto.',
  },
]

export function ProductOverviewSection() {
  return (
    <Section id="producto">
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>Producto</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
            Seguimiento, disponibilidad y alertas en un solo lugar.
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mt-5 block text-[16px] leading-[1.65] text-white/65 sm:text-[17px]">
            Estado del plantel, disponibilidad, señales y comunicación para que cada decisión
            tenga más contexto.
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={0.06 + (i % 3) * 0.06}>
            <FeatureCard icon={f.icon} title={f.title} desc={f.desc} />
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
