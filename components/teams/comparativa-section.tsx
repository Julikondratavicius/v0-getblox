import { Check, X } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const ROWS: { challenge: string; blox: string; old: string }[] = [
  {
    challenge: 'Armado de rutinas',
    blox: 'Modular y rápido. Plantillas que asignás y adaptás en segundos.',
    old: 'Celda por celda. Lento, repetitivo, propenso a errores.',
  },
  {
    challenge: 'Seguimiento del alumno',
    blox: 'Automático. El alumno carga su marca y el sistema calcula su mejora.',
    old: 'Audios perdidos y tipeo manual los domingos a la noche.',
  },
  {
    challenge: 'Retención y bienestar',
    blox: 'Proactiva. Alertas tempranas si un alumno falta o siente dolor.',
    old: 'Reactiva. Te enterás cuando el alumno ya se dio de baja.',
  },
]

export function ComparativaSection() {
  return (
    <Section id="comparativa" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[720px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>La comparativa</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            El día a día, <span className="text-[var(--blox-mint)]">con y sin BLOX.</span>
          </span>
        </Reveal>
      </div>

      {/* Encabezado (desktop) */}
      <div className="mx-auto mt-12 hidden max-w-[980px] grid-cols-[0.8fr_1fr_1fr] gap-3 px-2 lg:grid">
        <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/40">El desafío diario</span>
        <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--blox-mint)]">Con el ecosistema BLOX</span>
        <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/40">Con planillas y WhatsApp</span>
      </div>

      <div className="mx-auto mt-3 max-w-[980px] space-y-3">
        {ROWS.map((r, i) => (
          <Reveal key={r.challenge} delay={0.06 * i}>
            <div className="grid gap-3 lg:grid-cols-[0.8fr_1fr_1fr] lg:items-stretch">
              <div className="flex items-center rounded-2xl border border-[var(--blox-border)] bg-[var(--blox-surface)] px-5 py-4 text-[15px] font-semibold text-white lg:bg-transparent lg:px-2 lg:py-4">
                {r.challenge}
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[rgba(90,228,147,0.25)] bg-[rgba(90,228,147,0.06)] px-5 py-4">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                <span className="text-[14.5px] leading-[1.5] text-white/90">{r.blox}</span>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[var(--blox-border)] bg-white/[0.015] px-5 py-4">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/35">
                  <X className="size-3" strokeWidth={3} aria-hidden />
                </span>
                <span className="text-[14.5px] leading-[1.5] text-white/45">{r.old}</span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
