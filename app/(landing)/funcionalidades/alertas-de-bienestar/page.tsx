import type { Metadata } from 'next'
import {
  Bell,
  CalendarX,
  HeartPulse,
  CalendarClock,
  Radar,
  Inbox,
  MousePointerClick,
  ArrowRight,
  Check,
  Clock,
  Users,
  MessageCircle,
  FileSpreadsheet,
  StickyNote,
} from 'lucide-react'
import { Section } from '@/components/teams/ui/section'
import { SectionLabel } from '@/components/teams/ui/section-label'
import { Reveal } from '@/components/teams/ui/reveal'
import { AccessButton } from '@/components/teams/ui/access-button'
import { BloxButton } from '@/components/teams/ui/blox-button'
import { FeatureFAQ } from '@/components/teams/feature/feature-faq'
import { FeatureCTABanner } from '@/components/teams/feature/feature-cta-banner'
import { FeatureCrossLinks } from '@/components/teams/feature/feature-cross-links'

export const metadata: Metadata = {
  title: 'Alertas de bienestar — El cuidado que se adelanta | Blox',
  description:
    'BLOX detecta ausencias, señales de dolor y fatiga, y el fin de un bloque de carga en segundo plano, y te avisa a quién prestarle atención hoy. Actuá en un solo clic.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/alertas-de-bienestar' },
}

const EYEBROW = [
  'Detección de ausencias',
  'Señales de dolor y fatiga',
  'Fin de bloque de carga',
  'Acción en un clic',
]

const STEPS: {
  icon: typeof Radar
  kicker: string
  title: string
  line: string
  bullets: string[]
}[] = [
  {
    icon: Radar,
    kicker: 'Paso 01',
    title: 'BLOX escucha en segundo plano',
    line: 'Mientras vos entrenás, el sistema cruza la asistencia, la carga percibida y el estado reportado de cada persona.',
    bullets: [
      'Analiza patrones de asistencia, alumno por alumno.',
      'Lee la carga percibida (RPE) sesión a sesión.',
      'Registra molestias y dolores apenas se reportan.',
    ],
  },
  {
    icon: Inbox,
    kicker: 'Paso 02',
    title: 'Te muestra quién te necesita hoy',
    line: 'Cada mañana abrís una bandeja priorizada con las personas que requieren tu atención — no una lista de todos.',
    bullets: [
      'Prioriza por urgencia: ausencia, dolor, fin de bloque.',
      'Un motivo claro por alerta, sin jerga técnica.',
      'Se actualiza sola cuando el alumno vuelve a estar bien.',
    ],
  },
  {
    icon: MousePointerClick,
    kicker: 'Paso 03',
    title: 'Actuás en un solo clic',
    line: 'Desde la misma alerta resolvés: un contacto, un ajuste de carga o una derivación al cuerpo médico.',
    bullets: [
      'Contactás al atleta con el contexto listo.',
      'Ajustás la rutina o marcás un seguimiento.',
      'Derivás al kine con el historial ya adjunto.',
    ],
  },
]

const OTHER_FEATURES = [
  { name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
  { name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
  { name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
  { name: 'Permisos y multi-equipo', benefit: 'Cada uno ve lo que le toca.', href: '/funcionalidades/permisos-y-multiequipo' },
]

const FAQ = [
  {
    q: '¿En cuánto tiempo aparece una alerta de ausencia?',
    a: 'Es configurable. Por defecto, BLOX considera la frecuencia habitual de cada alumno: alguien que entrena 5 veces por semana dispara la alerta antes que alguien que va 2. Así evitás falsos positivos.',
  },
  {
    q: '¿Los alumnos ven estas alertas?',
    a: 'No. Las alertas son privadas del equipo. El alumno solo ve su propia app; el cuidado sucede del lado tuyo.',
  },
  {
    q: '¿Puedo elegir qué alertas recibir?',
    a: 'Sí. Podés activar o silenciar cada tipo (ausencia, dolor/molestia, fin de bloque de carga) y filtrarlas por equipo o sede.',
  },
  {
    q: '¿Funciona si tengo varios equipos o profes?',
    a: 'Sí. Las alertas respetan los permisos por rol y por equipo: cada profe ve la bandeja del plantel que le corresponde, y lo que comparten queda a la vista de todos.',
  },
  {
    q: '¿Qué necesita hacer el alumno para que funcione?',
    a: 'Nada extra: solo usar la app como siempre —registrar sus sesiones y cómo se siente—. De esas señales cotidianas BLOX arma las alertas.',
  },
]

export default function AlertasDeBienestarPage() {
  return (
    <>
      {/* 1-2. Hero: eyebrow-lista + H1 de beneficio + subtítulo funcional */}
      <Section className="pt-32 sm:pt-36">
        <div className="mx-auto max-w-[820px] text-center">
          <Reveal className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--blox-border)] bg-[var(--blox-surface)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--blox-soft-mint)]">
              <Bell className="size-3.5" strokeWidth={2} aria-hidden />
              Alertas de bienestar
            </span>
          </Reveal>
          <Reveal delay={0.06} as="h1">
            <span className="mt-6 block text-[40px] font-medium leading-[1.04] tracking-[-0.035em] text-white sm:text-[56px] lg:text-[64px]">
              El cuidado que{' '}
              <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
                se adelanta.
              </span>
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mx-auto mt-6 block max-w-[620px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[18.5px]">
              BLOX vigila en segundo plano la asistencia, la carga percibida y las señales
              de tu gente, y te avisa a quién prestarle atención hoy — antes de que un
              problema se convierta en una baja.
            </span>
          </Reveal>
          <Reveal delay={0.18}>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              {EYEBROW.map((e) => (
                <li
                  key={e}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--blox-border)] bg-white/[0.02] px-3 py-1.5 text-[12.5px] text-white/60"
                >
                  <span className="size-1.5 rounded-full bg-[var(--blox-mint)]" aria-hidden />
                  {e}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <AccessButton>Empezar ahora</AccessButton>
              <BloxButton href="/#funcionalidades" variant="secondary" size="lg">
                Ver todas las funcionalidades
              </BloxButton>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 3. Problema narrado con detalle sucio */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[860px]">
          <Reveal>
            <SectionLabel>El problema real</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[46px]">
              Para cuando te enterás, ya es tarde.
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mt-5 block max-w-[520px] text-[16.5px] leading-[1.6] text-white/60 sm:text-[18px]">
              La señal siempre estuvo. Pero repartida entre un audio, una planilla y tu
              memoria — nunca junta, nunca a tiempo.
            </span>
          </Reveal>

          {/* Señales dispersas */}
          <div className="mt-10 flex flex-wrap gap-3">
            {[
              { icon: MessageCircle, text: 'Audio de Sofía · hace 10 días', rot: '-2deg' },
              { icon: FileSpreadsheet, text: 'Excel · sin cargar hace 3 semanas', rot: '1.5deg' },
              { icon: StickyNote, text: '“Matías no vino”… ¿desde cuándo?', rot: '-1deg' },
            ].map(({ icon: Icon, text, rot }, i) => (
              <Reveal key={text} delay={0.06 * i}>
                <span
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-[var(--blox-border)] bg-white/[0.02] px-4 py-3 text-[13.5px] text-white/45"
                  style={{ transform: `rotate(${rot})` }}
                >
                  <Icon className="size-4 text-white/30" strokeWidth={1.8} aria-hidden />
                  {text}
                </span>
              </Reveal>
            ))}
          </div>

          {/* Pivot a la solución */}
          <Reveal delay={0.2}>
            <p className="mt-11 flex items-start gap-3 text-[19px] font-medium leading-[1.4] tracking-[-0.01em] text-[var(--blox-mint)] sm:text-[23px]">
              <ArrowRight className="mt-1 size-6 shrink-0" strokeWidth={2} aria-hidden />
              <span>BLOX junta esas señales y te las trae antes, no después.</span>
            </p>
          </Reveal>
        </div>
      </Section>

      {/* 4. Paso a paso (el corazón) */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[720px] text-center">
          <Reveal className="flex justify-center">
            <SectionLabel>Cómo te cuida, paso a paso</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[40px]">
              De la señal <span className="text-[var(--blox-mint)]">a la acción.</span>
            </span>
          </Reveal>
        </div>

        <div className="mt-14 space-y-16 sm:space-y-20">
          {STEPS.map(({ icon: Icon, kicker, title, line, bullets }, i) => (
            <div
              key={kicker}
              className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14"
            >
              {/* Texto */}
              <Reveal className={i % 2 === 1 ? 'lg:order-2' : ''}>
                <div>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-soft-mint)]">
                    {kicker}
                  </span>
                  <h3 className="mt-3 flex items-center gap-3 text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[30px]">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                    </span>
                    {title}
                  </h3>
                  <p className="mt-4 text-[15.5px] leading-[1.6] text-white/65">{line}</p>
                  <ul className="mt-5 space-y-2.5">
                    {bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-[14.5px] leading-[1.5] text-white/80">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(90,228,147,0.12)] text-[var(--blox-mint)]">
                          <Check className="size-3" strokeWidth={2.5} aria-hidden />
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              {/* Mockup */}
              <Reveal delay={0.1} className={i % 2 === 1 ? 'lg:order-1' : ''}>
                <StepMock step={i} />
              </Reveal>
            </div>
          ))}
        </div>
      </Section>

      {/* 5. Párrafo técnico para el curioso */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[760px]">
          <Reveal>
            <div className="rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7 sm:p-9">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/45">
                Cómo lo decide BLOX
              </p>
              <p className="mt-4 text-[15.5px] leading-[1.7] text-white/70">
                ¿Cómo decide BLOX a quién priorizar? Combina tres señales: los días sin
                asistencia —ponderados por la frecuencia habitual de cada alumno—, las
                variaciones bruscas en la carga percibida (un RPE que se dispara o se
                desploma), y cualquier molestia reportada en las últimas sesiones. No es
                una IA de caja negra:{' '}
                <span className="text-white">
                  cada alerta te dice exactamente por qué apareció
                </span>
                , para que decidas vos con contexto, no a ciegas.
              </p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 6. CTA banner liviano */}
      <FeatureCTABanner title="Empezá a adelantarte al cuidado de tu gente." />

      {/* 7. Profundización */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[900px]">
          <Reveal>
            <SectionLabel>Un poco más a fondo</SectionLabel>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              {
                icon: Clock,
                title: 'Alertas que aprenden tu ritmo',
                desc: 'Un alumno que viene 2 veces por semana no dispara la misma alerta que uno que viene 5. BLOX conoce la frecuencia de cada persona y ajusta el umbral solo.',
              },
              {
                icon: Users,
                title: 'Nada se pierde entre turnos',
                desc: 'Si tenés varios profes, todos comparten la misma bandeja del plantel. La señal que ve uno a la mañana no se le escapa al que entra a la tarde.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <Reveal key={title}>
                <div className="teams-card h-full rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                    <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                  </span>
                  <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-white/60">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Section>

      {/* 8. FAQ */}
      <FeatureFAQ items={FAQ} />

      {/* 9. Explorá otras funcionalidades */}
      <FeatureCrossLinks items={OTHER_FEATURES} />
    </>
  )
}

/* ─── Mockups de cada paso ─── */

function StepMock({ step }: { step: number }) {
  if (step === 0) {
    // Escaneo en segundo plano
    const rows = [
      { n: 'Sofía M.', s: 'ok' },
      { n: 'Matías R.', s: 'scan' },
      { n: 'Lucía F.', s: 'ok' },
      { n: 'Diego P.', s: 'ok' },
    ]
    return (
      <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[rgba(90,228,147,0.12)] text-[var(--blox-mint)]">
            <Radar className="size-4" strokeWidth={1.9} aria-hidden />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-white">Analizando el plantel</p>
            <p className="text-[11px] text-white/45">Asistencia · RPE · molestias</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {rows.map((r) => (
            <div key={r.n} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2">
              <span className="text-[12.5px] font-medium text-white">{r.n}</span>
              {r.s === 'ok' ? (
                <span className="flex size-4 items-center justify-center rounded-full bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]">
                  <Check className="size-2.5" strokeWidth={3} aria-hidden />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--blox-soft-mint)]">
                  <span className="size-2 animate-pulse rounded-full bg-[var(--blox-mint)]" aria-hidden />
                  Revisando
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (step === 1) {
    // Bandeja priorizada de alertas
    const alerts = [
      { icon: CalendarX, text: 'Matías no asiste hace 8 días.' },
      { icon: HeartPulse, text: 'Sofía reportó dolor lumbar.' },
      { icon: CalendarClock, text: 'El bloque de fuerza termina hoy.' },
    ]
    return (
      <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
        <div className="flex items-center justify-between px-1">
          <p className="text-[13px] font-semibold text-white">Requieren tu atención</p>
          <span className="rounded-full bg-[rgba(90,228,147,0.12)] px-2 py-0.5 text-[11px] font-semibold text-[var(--blox-mint)]">3 hoy</span>
        </div>
        <div className="mt-3 space-y-2">
          {alerts.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3 rounded-xl border border-[var(--blox-border)] bg-[var(--blox-surface-2)] px-3 py-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[rgba(242,180,120,0.12)] text-[#F4B478]">
                <Icon className="size-4" strokeWidth={1.9} aria-hidden />
              </span>
              <span className="text-[12.5px] font-medium text-white">{text}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }
  // step 2 — acción resuelta
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="rounded-xl border border-[var(--blox-border)] bg-[var(--blox-surface-2)] p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[rgba(242,180,120,0.12)] text-[#F4B478]">
            <CalendarX className="size-4" strokeWidth={1.9} aria-hidden />
          </span>
          <span className="text-[12.5px] font-medium text-white">Matías no asiste hace 8 días.</span>
        </div>
        <div className="mt-3 flex gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--blox-mint)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--blox-deep)]">
            Contactar
            <ArrowRight className="size-3.5" strokeWidth={2.2} aria-hidden />
          </span>
          <span className="rounded-full border border-[var(--blox-border)] px-3 py-1.5 text-[11.5px] font-medium text-white/60">
            Marcar seguimiento
          </span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-[rgba(90,228,147,0.06)] px-3.5 py-2.5">
        <span className="flex size-5 items-center justify-center rounded-full bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
        <span className="text-[12px] font-medium text-[var(--blox-mint)]">Mensaje enviado · registrado en el historial de Matías</span>
      </div>
    </div>
  )
}
