import { ShieldCheck, Users, Activity, Gauge, HeartPulse, Layers } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { PersonaCard } from './ui/persona-card'
import { Reveal } from './ui/reveal'

const PERSONAS = [
  { icon: ShieldCheck, role: 'Clubes deportivos', desc: 'Más orden operativo y visibilidad real de cada plantel.' },
  { icon: Users, role: 'Equipos competitivos', desc: 'El estado del plantel claro antes de entrenar o competir.' },
  { icon: Layers, role: 'Staffs técnicos', desc: 'Todo el cuerpo técnico trabajando sobre la misma información.' },
  { icon: Activity, role: 'Preparadores físicos', desc: 'Carga, asistencia y recuperación sin perseguir datos.' },
  { icon: HeartPulse, role: 'Kinesiólogos y médicos', desc: 'Molestias, lesiones y retorno progresivo con historial claro.' },
  { icon: Gauge, role: 'Coordinadores', desc: 'Varios planteles y staffs ordenados desde un solo lugar.' },
]

export function PersonasSection() {
  return (
    <Section id="para-quien">
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>Para quién es</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
            Construido para equipos que necesitan cuidar mejor.
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PERSONAS.map((p, i) => (
          <Reveal key={p.role} delay={0.06 + (i % 3) * 0.06}>
            <PersonaCard icon={p.icon} role={p.role} desc={p.desc} />
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
