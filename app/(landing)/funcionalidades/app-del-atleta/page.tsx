import type { Metadata } from 'next'
import {
  Smartphone,
  TrendingUp,
  Trophy,
  Bell,
  LineChart,
  HelpCircle,
  EyeOff,
  Check,
  Medal,
} from 'lucide-react'
import { FeaturePage } from '@/components/teams/feature/feature-page'

export const metadata: Metadata = {
  title: 'App del atleta — El progreso que se siente tuyo | Blox',
  description:
    'La app donde tus deportistas siguen su plan, registran sus marcas, ven su evolución y sienten que pertenecen. El progreso a la vista es lo que sostiene la permanencia.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/app-del-atleta' },
}

function PlanMock() {
  const ex = ['Sentadilla 4×5', 'Press banca 4×6', 'Remo 3×8']
  return (
    <div className="mx-auto w-[210px] rounded-[34px] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-3 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-white/15" />
      <div className="rounded-2xl border border-[var(--blox-border)] bg-[var(--blox-surface)] p-3.5">
        <p className="text-[12px] font-semibold text-white">Mi plan · Hoy</p>
        <p className="text-[10px] text-white/45">Fuerza · Semana 4</p>
        <div className="mt-3 space-y-1.5">
          {ex.map((e, i) => (
            <div key={e} className="flex items-center gap-2 rounded-lg border border-[var(--blox-border)] bg-white/[0.02] px-2 py-1.5">
              <span className={`flex size-4 items-center justify-center rounded-full ${i < 2 ? 'bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]' : 'bg-white/5 text-white/30'}`}>
                <Check className="size-2.5" strokeWidth={3} aria-hidden />
              </span>
              <span className="text-[10.5px] text-white/75">{e}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ProgressMock() {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] font-semibold text-white">Sentadilla</p>
          <p className="text-[11px] text-white/45">Récord personal</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(90,228,147,0.12)] px-2.5 py-1 text-[11px] font-semibold text-[var(--blox-mint)]">
          <Trophy className="size-3.5" strokeWidth={2} aria-hidden />
          120 kg
        </span>
      </div>
      <svg viewBox="0 0 300 90" className="mt-4 w-full" role="img" aria-label="Evolución ascendente">
        <defs>
          <linearGradient id="atArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(90,228,147,0.3)" />
            <stop offset="100%" stopColor="rgba(90,228,147,0)" />
          </linearGradient>
        </defs>
        <path d="M0,74 L60,66 L120,58 L180,44 L240,30 L300,14 L300,90 L0,90 Z" fill="url(#atArea)" />
        <path d="M0,74 L60,66 L120,58 L180,44 L240,30 L300,14" fill="none" stroke="var(--blox-mint)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="300" cy="14" r="4" fill="var(--blox-mint)" />
      </svg>
    </div>
  )
}

function RankingMock() {
  const rows = [
    { p: 1, n: 'Diego P.', v: '132 kg' },
    { p: 2, n: 'Sofía M. · Vos', v: '120 kg', me: true },
    { p: 3, n: 'Lucía F.', v: '115 kg' },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Ranking del grupo · Sentadilla</p>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div
            key={r.n}
            className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
              r.me ? 'border-[rgba(90,228,147,0.3)] bg-[rgba(90,228,147,0.07)]' : 'border-[var(--blox-border)] bg-white/[0.02]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${r.p === 1 ? 'bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]' : 'bg-white/5 text-white/50'}`}>
                {r.p === 1 ? <Medal className="size-3.5" strokeWidth={2} aria-hidden /> : r.p}
              </span>
              <span className={`text-[12.5px] font-medium ${r.me ? 'text-[var(--blox-mint)]' : 'text-white'}`}>{r.n}</span>
            </span>
            <span className="text-[12px] font-semibold text-white/70">{r.v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AppDelAtletaPage() {
  return (
    <FeaturePage
      badge={{ icon: Smartphone, label: 'App del atleta' }}
      h1={
        <>
          El progreso que se siente{' '}
          <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
            tuyo.
          </span>
        </>
      }
      subtitle="La app donde tus deportistas siguen su plan, registran sus marcas, ven su evolución y sienten que pertenecen — sin planillas y sin depender de vos para saber qué toca hoy."
      eyebrow={['Plan del día', 'Marcas históricas', 'Ranking sano', 'Pertenencia']}
      problem={{
        headline: 'Un alumno que no ve su progreso, es un alumno que se va.',
        lead: 'Si cada semana es igual y nadie le muestra cuánto mejoró, la motivación se apaga — y con ella, la permanencia.',
        signals: [
          { icon: HelpCircle, text: '“¿Qué hago hoy?” · otra vez', rot: '-2deg' },
          { icon: Trophy, text: 'Marca de hace meses · perdida', rot: '1.5deg' },
          { icon: EyeOff, text: 'Progreso · invisible', rot: '-1deg' },
        ],
        pivot: 'BLOX le muestra su plan, sus récords y su lugar en el equipo — todos los días.',
      }}
      stepsLabel="Cómo lo engancha"
      stepsTitle={<>Del “¿qué hago hoy?” <span className="text-[var(--blox-mint)]">al récord propio.</span></>}
      steps={[
        {
          icon: Smartphone,
          kicker: 'Paso 01',
          title: 'Su plan, siempre a mano',
          line: 'Abre la app y sabe exactamente qué toca hoy, con videos y cargas de cada ejercicio.',
          bullets: ['Rutina del día, sin preguntarte.', 'Videos de cada movimiento.', 'Marca lo hecho en un toque.'],
          mock: <PlanMock />,
        },
        {
          icon: TrendingUp,
          kicker: 'Paso 02',
          title: 'Su progreso, a la vista',
          line: 'Registra sus marcas y ve su evolución en gráficos claros — la prueba de que está mejorando.',
          bullets: ['Historial de marcas por ejercicio.', 'Récords personales destacados.', 'Gráficos de evolución simples.'],
          mock: <ProgressMock />,
        },
        {
          icon: Trophy,
          kicker: 'Paso 03',
          title: 'Su lugar en el equipo',
          line: 'Un ranking sano y una sensación de pertenencia que lo hacen volver.',
          bullets: ['Ranking del grupo, sano y motivador.', 'Logros y récords para compartir.', 'Se siente parte, no un número.'],
          mock: <RankingMock />,
        },
      ]}
      techNote={{
        label: 'Cómo se calcula la mejora',
        body: (
          <>
            Cada vez que el atleta carga una marca, BLOX la compara con su propio historial
            y actualiza sus récords y su curva de evolución. No compite contra un ideal
            abstracto:{' '}
            <span className="text-white">compite contra sí mismo de la semana pasada</span>
            {' '}— que es la comparación que de verdad motiva y sostiene el hábito.
          </>
        ),
      }}
      ctaBanner="Dale a tus atletas la app que se merecen."
      deepDiveLabel="Un poco más a fondo"
      deepDive={[
        {
          icon: Bell,
          title: 'Pertenencia, todos los días',
          desc: 'Recordatorios, logros y el pulso del grupo hacen que la app sea parte de su rutina, no una obligación.',
        },
        {
          icon: LineChart,
          title: 'La prueba de que sirve',
          desc: 'Cuando el alumno ve su propia mejora, se queda. La retención se construye mostrando progreso.',
        },
      ]}
      faq={[
        { q: '¿El alumno tiene que instalar algo?', a: 'Accede desde su celular con su usuario; la experiencia es la de una app, siempre con su progreso a mano.' },
        { q: '¿Puede ver videos de los ejercicios?', a: 'Sí, cada movimiento puede llevar su video de técnica.' },
        { q: '¿Qué es el “ranking sano”?', a: 'Un ranking del grupo pensado para motivar y crear pertenencia, no para exponer a nadie.' },
        { q: '¿Registra sus propias marcas?', a: 'Sí, y BLOX arma solo su historial, sus récords y su curva de evolución.' },
        { q: '¿Sirve para presenciales y online?', a: 'Sí; en ambos casos el atleta tiene su plan y su progreso en la mano.' },
      ]}
      crossLinks={[
        { name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
        { name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
        { name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
        { name: 'Permisos y multi-equipo', benefit: 'Cada uno ve lo que le toca.', href: '/funcionalidades/permisos-y-multiequipo' },
      ]}
    />
  )
}
