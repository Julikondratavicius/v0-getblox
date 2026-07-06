import type { Metadata } from 'next'
import {
  LayoutDashboard,
  LayoutTemplate,
  HeartPulse,
  SlidersHorizontal,
  Copy,
  Eye,
  Clock,
  FileSpreadsheet,
  AlertTriangle,
  Check,
} from 'lucide-react'
import { FeaturePage } from '@/components/teams/feature/feature-page'

export const metadata: Metadata = {
  title: 'Dashboard del coach — Planificá sin horas extra | Blox',
  description:
    'Armá y ajustá los planes en minutos con plantillas, y leé la fatiga real de cada persona antes de que se transforme en lesión. El plantel entero, en una pantalla.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/dashboard-del-coach' },
}

function TemplatesMock() {
  const tpl = ['Fuerza · Mesociclo 1', 'Hipertrofia · 4 días', 'Vuelta a entrenar']
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Mis plantillas</p>
      <div className="mt-3 space-y-2">
        {tpl.map((t, i) => (
          <div key={t} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2.5">
            <span className="flex items-center gap-2.5 text-[12.5px] font-medium text-white">
              <LayoutTemplate className="size-4 text-[var(--blox-mint)]" strokeWidth={1.8} aria-hidden />
              {t}
            </span>
            {i === 0 && (
              <span className="rounded-full bg-[rgba(90,228,147,0.12)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--blox-mint)]">
                Asignar
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function FatigaMock() {
  const rows = [
    { n: 'Sofía M.', s: 'Óptima', tone: 'ok' },
    { n: 'Matías R.', s: 'Fatiga alta', tone: 'warn' },
    { n: 'Diego P.', s: 'Óptima', tone: 'ok' },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Estado del plantel · hoy</p>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.n} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2">
            <span className="text-[12.5px] font-medium text-white">{r.n}</span>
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

function AdjustMock() {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-white">Sentadilla · Matías R.</p>
        <span className="text-[11px] text-white/45">Hoy</span>
      </div>
      <div className="mt-4 rounded-xl border border-[var(--blox-border)] bg-white/[0.02] p-3">
        <div className="flex items-center justify-between text-[12px] text-white/60">
          <span>Carga</span>
          <span className="font-semibold text-white">80 kg → <span className="text-[var(--blox-mint)]">70 kg</span></span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-white/10">
          <div className="h-1.5 w-[62%] rounded-full bg-[var(--blox-mint)]" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-[rgba(90,228,147,0.06)] px-3.5 py-2.5">
        <span className="flex size-5 items-center justify-center rounded-full bg-[rgba(90,228,147,0.16)] text-[var(--blox-mint)]">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
        <span className="text-[12px] font-medium text-[var(--blox-mint)]">Actualizado en la app de Matías</span>
      </div>
    </div>
  )
}

export default function DashboardDelCoachPage() {
  return (
    <FeaturePage
      badge={{ icon: LayoutDashboard, label: 'Dashboard del coach' }}
      h1={
        <>
          Planificá sin{' '}
          <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
            horas extra.
          </span>
        </>
      }
      subtitle="Un panel donde armás y ajustás los planes en minutos con plantillas, y leés la fatiga real de cada persona antes de que se transforme en lesión."
      eyebrow={['Planificación por plantillas', 'Lectura de fatiga', 'Estado del plantel', 'Ajustes al instante']}
      problem={{
        headline: 'Planificar no debería costarte el domingo a la noche.',
        lead: 'Copiás y pegás celdas de Excel, adivinás cómo llega cada uno, y te enterás de la fatiga cuando ya hay un tirón.',
        signals: [
          { icon: Clock, text: 'Domingo 23:47 · armando rutinas', rot: '-2deg' },
          { icon: FileSpreadsheet, text: '“¿Cómo venía este?” · sin datos', rot: '1.5deg' },
          { icon: AlertTriangle, text: 'Tirón · que se veía venir', rot: '-1deg' },
        ],
        pivot: 'BLOX te arma la base y te muestra la fatiga real — decidís vos, con contexto.',
      }}
      stepsLabel="Cómo te ahorra tiempo"
      stepsTitle={<>De la planilla <span className="text-[var(--blox-mint)]">a la certeza.</span></>}
      steps={[
        {
          icon: LayoutTemplate,
          kicker: 'Paso 01',
          title: 'Armás desde plantillas',
          line: 'Partís de una base y la adaptás por persona en segundos, no desde cero cada vez.',
          bullets: ['Plantillas de rutina reutilizables.', 'Ajustás cargas por alumno en un toque.', 'Asignás a uno o a todo el grupo.'],
          mock: <TemplatesMock />,
        },
        {
          icon: HeartPulse,
          kicker: 'Paso 02',
          title: 'Leés la fatiga real',
          line: 'Cada alumno reporta cómo llega, y el panel te marca a quién bajarle un cambio hoy.',
          bullets: ['RPE y estado de cada persona.', 'Semáforo de fatiga por alumno.', 'Señales antes del sobreentrenamiento.'],
          mock: <FatigaMock />,
        },
        {
          icon: SlidersHorizontal,
          kicker: 'Paso 03',
          title: 'Ajustás al instante',
          line: 'Ves una señal, tocás, y la rutina de esa persona cambia para hoy mismo.',
          bullets: ['Editás la carga sin rehacer todo.', 'El alumno ve el cambio al toque.', 'Queda registrado en su historial.'],
          mock: <AdjustMock />,
        },
      ]}
      techNote={{
        label: 'Cómo lee la fatiga',
        body: (
          <>
            El panel combina la carga percibida (RPE) que reporta cada alumno con su
            asistencia y su historial reciente. Cuando el esfuerzo percibido sube de forma
            sostenida o se desploma,{' '}
            <span className="text-white">BLOX lo marca</span> — no para decidir por vos,
            sino para que mires a esa persona antes de la próxima sesión.
          </>
        ),
      }}
      ctaBanner="Recuperá tus noches. Planificá con datos."
      deepDiveLabel="Un poco más a fondo"
      deepDive={[
        {
          icon: Copy,
          title: 'Plantillas que se adaptan',
          desc: 'Guardás tus estructuras favoritas y las reusás con cada alumno, cambiando solo lo que hace falta.',
        },
        {
          icon: Eye,
          title: 'El plantel de un vistazo',
          desc: 'Estado, carga y asistencia de todo tu grupo en una sola pantalla, sin abrir diez planillas.',
        },
      ]}
      faq={[
        { q: '¿Tengo que armar cada rutina desde cero?', a: 'No. Partís de plantillas reutilizables y solo ajustás lo puntual de cada persona.' },
        { q: '¿De dónde sale la fatiga?', a: 'Del RPE que reporta cada alumno, más su asistencia e historial reciente.' },
        { q: '¿Puedo asignar a varios a la vez?', a: 'Sí, a un alumno o a todo un grupo/equipo de una sola vez.' },
        { q: '¿El alumno ve mis cambios al instante?', a: 'Sí, la rutina se actualiza en su app apenas la ajustás.' },
        { q: '¿Sirve si tengo muchos alumnos?', a: 'Sí; el panel prioriza a quién mirar hoy para que no se te escape nadie.' },
      ]}
      crossLinks={[
        { name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
        { name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
        { name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
        { name: 'Permisos y multi-equipo', benefit: 'Cada uno ve lo que le toca.', href: '/funcionalidades/permisos-y-multiequipo' },
      ]}
    />
  )
}
