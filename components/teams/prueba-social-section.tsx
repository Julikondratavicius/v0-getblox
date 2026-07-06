import { MapPin, Cpu, Trophy } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const PROOF: { n: string; icon: typeof MapPin; title: string; desc: string }[] = [
  {
    n: '01',
    icon: MapPin,
    title: 'En la cancha',
    desc: 'Los Caranchos RC y más estructuras ya gestionan su día a día con BLOX, validando la plataforma en cada entrenamiento real.',
  },
  {
    n: '02',
    icon: Cpu,
    title: 'El motor prendido',
    desc: 'Tres plataformas operativas hoy: la app del atleta, el panel del coach y la consola del club. No es un proyecto a futuro.',
  },
  {
    n: '03',
    icon: Trophy,
    title: 'Aporte regional',
    desc: 'Desarrollamos de forma nativa los tableros oficiales de HYROX LATAM. Entendemos el rendimiento porque somos parte de la comunidad.',
  },
]

export function PruebaSocialSection() {
  return (
    <Section id="respaldo" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[760px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>Infraestructura real</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            Tecnología validada <span className="text-[var(--blox-mint)]">en el terreno.</span>
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {PROOF.map(({ n, icon: Icon, title, desc }, i) => (
          <Reveal key={n} delay={0.08 * i}>
            <div className="teams-card h-full rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                  <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                </span>
                <span className="text-[15px] font-semibold tracking-[0.1em] text-white/25">{n}</span>
              </div>
              <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-white/60">{desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
