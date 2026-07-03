import { Bell, MessageCircle, HeartPulse, TrendingUp } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { GlassCard } from './ui/glass-card'
import { StatusChip } from './ui/status-chip'
import { Reveal } from './ui/reveal'

const REPORTS = [
  { name: 'Lucía Ferrari', note: 'Molestia leve en isquios · RPE 8', tone: 'signal' as const, label: 'Revisar' },
  { name: 'Tomás Giménez', note: 'Volvió a entrenar sin dolor', tone: 'available' as const, label: 'Ok' },
  { name: 'Camila Núñez', note: 'Sueño bajo · carga percibida alta', tone: 'recovery' as const, label: 'Seguir' },
]

export function DashboardPreview() {
  return (
    <Section>
      <div className="max-w-[720px]">
        <Reveal>
          <SectionLabel>Una sola vista</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
            Todo el equipo, en una sola vista.
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mt-5 block text-[16px] leading-[1.65] text-white/65 sm:text-[17px]">
            Una vista simple para entender qué está pasando con el plantel antes de tomar decisiones.
          </span>
        </Reveal>
      </div>

      <Reveal delay={0.14} className="mt-12">
        <GlassCard className="overflow-hidden p-5 shadow-[0_32px_80px_rgba(0,0,0,0.4)] sm:p-7">
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* Columna: disponibilidad + reportes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold text-white">Disponibilidad del plantel</p>
                  <p className="text-[12px] text-white/50">27 atletas · actualizado hoy</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusChip tone="available">24 disponibles</StatusChip>
                  <StatusChip tone="recovery">2 recuperación</StatusChip>
                  <StatusChip tone="injured">1 lesionado</StatusChip>
                </div>
              </div>

              {/* Barra de disponibilidad */}
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/5" aria-hidden>
                <span className="h-full bg-[var(--blox-mint)]" style={{ width: '82%' }} />
                <span className="h-full bg-[#7FC6FF]" style={{ width: '11%' }} />
                <span className="h-full bg-[#F28B82]" style={{ width: '7%' }} />
              </div>

              {/* Reportes recientes */}
              <p className="mt-6 text-[12px] font-semibold uppercase tracking-wide text-white/45">
                Últimos reportes
              </p>
              <div className="mt-3 space-y-2">
                {REPORTS.map((r) => (
                  <div
                    key={r.name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--blox-border)] bg-[rgba(255,255,255,0.02)] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-white">{r.name}</p>
                      <p className="truncate text-[12px] text-white/55">{r.note}</p>
                    </div>
                    <StatusChip tone={r.tone}>{r.label}</StatusChip>
                  </div>
                ))}
              </div>
            </div>

            {/* Columna: alertas + comunicación */}
            <div className="flex flex-col gap-3">
              <div className="rounded-[var(--teams-radius-md)] border border-[rgba(242,200,121,0.22)] bg-[rgba(242,200,121,0.06)] p-4">
                <div className="flex items-center gap-2 text-[#F6D89E]">
                  <Bell className="size-4" aria-hidden />
                  <span className="text-[13px] font-semibold">Alertas</span>
                </div>
                <ul className="mt-3 space-y-2 text-[13px] text-white/70">
                  <li className="flex items-start gap-2">
                    <HeartPulse className="mt-0.5 size-3.5 shrink-0 text-[#F6D89E]" aria-hidden />
                    Molestia reportada por 2 atletas hoy
                  </li>
                  <li className="flex items-start gap-2">
                    <TrendingUp className="mt-0.5 size-3.5 shrink-0 text-[#F6D89E]" aria-hidden />
                    Carga alta sostenida en el grupo de backs
                  </li>
                </ul>
              </div>

              <div className="flex-1 rounded-[var(--teams-radius-md)] border border-[var(--blox-border)] bg-[rgba(255,255,255,0.02)] p-4">
                <div className="flex items-center gap-2 text-[var(--blox-soft-mint)]">
                  <MessageCircle className="size-4" aria-hidden />
                  <span className="text-[13px] font-semibold">Comunicación del staff</span>
                </div>
                <div className="mt-3 space-y-3">
                  <div>
                    <p className="text-[12px] font-semibold text-white">PF · Rodrigo</p>
                    <p className="text-[12.5px] leading-[1.5] text-white/60">
                      Bajamos carga a Lucía esta semana, retorno progresivo.
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold text-white">Kine · Ana</p>
                    <p className="text-[12.5px] leading-[1.5] text-white/60">
                      Tomás habilitado para contacto. Sin restricción.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </Reveal>
    </Section>
  )
}
