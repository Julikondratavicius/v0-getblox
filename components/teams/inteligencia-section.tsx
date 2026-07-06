import { CalendarX, HeartPulse, CalendarClock, Video, ArrowRight } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const ALERTS: { icon: typeof CalendarX; text: string; action: string }[] = [
  { icon: CalendarX, text: 'Matías no asiste hace 8 días.', action: 'Contactar' },
  { icon: HeartPulse, text: 'Sofía reportó dolor lumbar.', action: 'Revisar' },
  { icon: CalendarClock, text: 'El bloque de fuerza termina hoy.', action: 'Planificar' },
]

export function InteligenciaSection() {
  return (
    <Section id="inteligencia" className="border-t border-[var(--blox-border)]">
      <Reveal className="flex justify-center">
        <SectionLabel>Inteligencia & comunicación</SectionLabel>
      </Reveal>

      {/* Bloque A — Atención proactiva */}
      <div className="mt-16 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-soft-mint)]">
              Atención proactiva
            </p>
            <h3 className="mt-4 text-[26px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[34px]">
              Siempre un paso adelante de las necesidades de tu equipo.
            </h3>
            <p className="mt-5 max-w-[480px] text-[15.5px] leading-[1.6] text-white/65">
              BLOX analiza patrones de asistencia y esfuerzo en segundo plano, te avisa
              quién requiere tu atención hoy, y te deja actuar con un solo clic.
            </p>
          </div>
        </Reveal>

        <div className="space-y-3">
          {ALERTS.map(({ icon: Icon, text, action }, i) => (
            <Reveal key={text} delay={0.12 * i}>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--blox-border)] bg-[var(--blox-surface-2)] px-4 py-3.5 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[rgba(242,180,120,0.12)] text-[#F4B478]">
                    <Icon className="size-[18px]" strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="text-[14px] font-medium text-white">{text}</span>
                </div>
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[rgba(90,228,147,0.12)] px-3 py-1.5 text-[12px] font-semibold text-[var(--blox-mint)] transition-colors hover:bg-[rgba(90,228,147,0.2)]"
                >
                  {action}
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Bloque B — Contexto claro */}
      <div className="mt-28 grid items-center gap-12 lg:mt-36 lg:grid-cols-2 lg:gap-16">
        {/* Chat (aparece primero en desktop) */}
        <Reveal className="lg:order-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-soft-mint)]">
              Contexto claro
            </p>
            <h3 className="mt-4 text-[26px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[34px]">
              La conversación del entrenamiento, donde tiene que estar.
            </h3>
            <p className="mt-5 max-w-[480px] text-[15.5px] leading-[1.6] text-white/65">
              Centralizá videos de técnica, feedback de lesiones y dudas diarias en un
              canal profesional, seguro y atado al historial del alumno.
            </p>
          </div>
        </Reveal>

        <div className="lg:order-1">
          <div className="mx-auto max-w-[420px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[rgba(12,14,11,0.6)] p-5 backdrop-blur-md sm:p-6">
            <Reveal>
              <div className="flex flex-col items-start gap-1.5">
                <div className="max-w-[80%] rounded-2xl rounded-tl-md border border-[var(--blox-border)] bg-[var(--blox-surface-2)] px-4 py-2.5">
                  <p className="text-[13.5px] text-white/90">Profe, sentí un pinchazo acá</p>
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-white/55">
                    <Video className="size-3.5" strokeWidth={1.8} aria-hidden />
                    video-tecnica.mp4
                  </span>
                </div>
                <span className="pl-1 text-[10.5px] text-white/35">Matías R. · 09:14</span>
              </div>
            </Reveal>
            <Reveal delay={0.35}>
              <div className="mt-4 flex flex-col items-end gap-1.5">
                <div className="max-w-[80%] rounded-2xl rounded-tr-md border border-[rgba(90,228,147,0.25)] bg-[rgba(90,228,147,0.1)] px-4 py-2.5">
                  <p className="text-[13.5px] text-white/95">Aflojá la carga, te ajusté la rutina de hoy.</p>
                </div>
                <span className="pr-1 text-[10.5px] text-white/35">Vos · 09:16</span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </Section>
  )
}
