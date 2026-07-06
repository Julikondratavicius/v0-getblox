'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Heart, ClipboardList, LayoutGrid, Check, TrendingUp, AlertTriangle } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

type Tab = {
  key: string
  label: string
  icon: typeof Heart
  title: string
  copy: string
  bullets: string[]
}

const TABS: Tab[] = [
  {
    key: 'atleta',
    label: 'El atleta, en el centro',
    icon: Heart,
    title: 'La experiencia que tus deportistas merecen.',
    copy: 'Una app pensada para que sigan su plan, registren sus marcas y sientan tu acompañamiento todos los días.',
    bullets: ['Tu plan en su bolsillo', 'Progreso visible', 'Motivación real: ranking sano y pertenencia'],
  },
  {
    key: 'equipo',
    label: 'El equipo, cuidando',
    icon: ClipboardList,
    title: 'Tus profes y médicos trabajando en sintonía.',
    copy: 'Guiá con certezas, cuidá el bienestar y planificá sin horas extra frente a la pantalla.',
    bullets: ['Planificación ágil', 'Cuidado preventivo de la fatiga', 'Cuerpo técnico alineado'],
  },
  {
    key: 'gestion',
    label: 'La gestión, sosteniendo',
    icon: LayoutGrid,
    title: 'Toda tu estructura en un solo pantallazo.',
    copy: 'La visión clara que necesitás como líder para gestionar desde un box hasta un plantel completo.',
    bullets: ['Mapa de asistencias', 'Logística sin estrés', 'Identidad profesional'],
  },
]

function Visual({ tabKey }: { tabKey: string }) {
  if (tabKey === 'atleta') {
    return (
      <div className="mx-auto w-[210px] rounded-[34px] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-3 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
        <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-white/15" />
        <div className="rounded-2xl border border-[var(--blox-border)] bg-[var(--blox-surface)] p-3.5">
          <p className="text-[12px] font-semibold text-white">Mi plan · Hoy</p>
          <p className="text-[10px] text-white/45">Fuerza · Semana 4</p>
          <div className="mt-3 space-y-1.5">
            {['Sentadilla 4×5', 'Press banca 4×6', 'Remo 3×8'].map((ex, i) => (
              <div key={ex} className="flex items-center gap-2 rounded-lg border border-[var(--blox-border)] bg-white/[0.02] px-2 py-1.5">
                <span className={`flex size-4 items-center justify-center rounded-full ${i < 2 ? 'bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]' : 'bg-white/5 text-white/30'}`}>
                  <Check className="size-2.5" strokeWidth={3} aria-hidden />
                </span>
                <span className="text-[10.5px] text-white/75">{ex}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-[rgba(90,228,147,0.08)] px-2.5 py-1.5">
            <span className="text-[10px] font-semibold text-[var(--blox-mint)]">Récord de sentadilla</span>
            <span className="text-[10px] font-bold text-[var(--blox-mint)]">+5 kg</span>
          </div>
        </div>
      </div>
    )
  }
  if (tabKey === 'equipo') {
    return (
      <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
        <p className="text-[13px] font-semibold text-white">Dashboard del coach</p>
        <p className="text-[11px] text-white/45">Estado del plantel · hoy</p>
        <div className="mt-4 space-y-2">
          {[
            { n: 'Sofía M.', s: 'Óptima', tone: 'ok' },
            { n: 'Matías R.', s: 'Fatiga alta', tone: 'warn' },
            { n: 'Lucía F.', s: 'Óptima', tone: 'ok' },
          ].map((r) => (
            <div key={r.n} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2">
              <span className="text-[12px] font-medium text-white">{r.n}</span>
              {r.tone === 'warn' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(242,180,120,0.14)] px-2 py-0.5 text-[10.5px] font-semibold text-[#F4B478]">
                  <AlertTriangle className="size-3" strokeWidth={2.2} aria-hidden />
                  {r.s}
                </span>
              ) : (
                <span className="rounded-full bg-[rgba(90,228,147,0.12)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--blox-mint)]">
                  {r.s}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/45">Retención de alumnos</p>
      <div className="mt-2 flex items-end gap-2">
        <span className="text-[52px] font-semibold leading-none text-white">92%</span>
        <span className="mb-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--blox-mint)]">
          <TrendingUp className="size-4" strokeWidth={2.2} aria-hidden />
          +7 pts
        </span>
      </div>
      <div className="mt-5 flex items-end gap-1.5">
        {[40, 55, 48, 62, 70, 78, 92].map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-gradient-to-t from-[rgba(90,228,147,0.25)] to-[var(--blox-mint)]"
            style={{ height: `${h}px` }}
          />
        ))}
      </div>
    </div>
  )
}

export function EcosistemaSection() {
  const [active, setActive] = useState(TABS[0].key)
  const reduce = useReducedMotion() ?? false
  const tab = TABS.find((t) => t.key === active) ?? TABS[0]

  return (
    <Section id="ecosistema" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[760px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>El ecosistema central</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            Todo gira en torno a una persona:{' '}
            <span className="text-[var(--blox-mint)]">el atleta.</span>
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mx-auto mt-5 block max-w-[560px] text-[16px] leading-[1.6] text-white/65 sm:text-[18px]">
            Así se ve ese cuidado desde cada rincón de tu comunidad.
          </span>
        </Reveal>
      </div>

      {/* Tabs */}
      <Reveal delay={0.16}>
        <div className="mt-10 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:justify-center [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => {
            const on = t.key === active
            const TIcon = t.icon
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActive(t.key)}
                aria-pressed={on}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[13.5px] font-medium transition-all duration-200 ${
                  on
                    ? 'border-transparent bg-[var(--blox-mint)] text-[var(--blox-deep)]'
                    : 'border-[var(--blox-border)] bg-[var(--blox-surface)] text-white/70 hover:border-[var(--blox-border-strong)] hover:text-white'
                }`}
              >
                <TIcon className="size-4" strokeWidth={1.75} aria-hidden />
                {t.label}
              </button>
            )
          })}
        </div>
      </Reveal>

      {/* Panel */}
      <div className="mx-auto mt-8 max-w-[980px]">
        <motion.div
          key={tab.key}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="grid items-center gap-8 rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-6 sm:p-10 lg:grid-cols-2"
        >
          <div>
            <h3 className="text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[30px]">
              {tab.title}
            </h3>
            <p className="mt-4 text-[15.5px] leading-[1.6] text-white/65">{tab.copy}</p>
            <ul className="mt-6 space-y-3">
              {tab.bullets.map((b) => (
                <li key={b} className="flex items-center gap-3 text-[15px] text-white/85">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[rgba(90,228,147,0.12)] text-[var(--blox-mint)]">
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center justify-center">
            <Visual tabKey={tab.key} />
          </div>
        </motion.div>
      </div>
    </Section>
  )
}
