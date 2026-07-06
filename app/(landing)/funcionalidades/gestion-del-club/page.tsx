import type { Metadata } from 'next'
import {
  CalendarDays,
  ClipboardCheck,
  HeartPulse,
  Users,
  ShieldCheck,
  FileHeart,
  MessageCircle,
  FileSpreadsheet,
  Check,
  Clock,
  X,
} from 'lucide-react'
import { FeaturePage } from '@/components/teams/feature/feature-page'

export const metadata: Metadata = {
  title: 'Gestión del club — Toda tu estructura en un pantallazo | Blox',
  description:
    'Calendario maestro, convocatorias, roster multi-equipo y altas médicas en una sola consola. La visión clara que necesitás como líder, sin planillas ni WhatsApp.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/gestion-del-club' },
}

function CalendarMock() {
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
  const events = [
    { d: 1, t: 'Entrenamiento', tone: 'mint' },
    { d: 3, t: 'Fisio', tone: 'neutral' },
    { d: 5, t: 'Partido', tone: 'mint' },
  ]
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Semana · Primera</p>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const ev = events.find((e) => e.d === i)
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-white/40">{d}</span>
              <div
                className={`flex h-10 w-full items-center justify-center rounded-lg border text-center text-[8px] font-semibold leading-tight ${
                  ev
                    ? ev.tone === 'mint'
                      ? 'border-[rgba(90,228,147,0.3)] bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]'
                      : 'border-[var(--blox-border)] bg-white/[0.04] text-white/55'
                    : 'border-[var(--blox-border)] bg-white/[0.01] text-transparent'
                }`}
              >
                {ev ? ev.t : '·'}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CallupMock() {
  const rows = [
    { n: 'Sofía M.', s: 'Confirmada', tone: 'ok' },
    { n: 'Matías R.', s: 'Pendiente', tone: 'wait' },
    { n: 'Diego P.', s: 'No disponible', tone: 'no' },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-white">Convocatoria · Sábado</p>
        <span className="rounded-full bg-[rgba(90,228,147,0.12)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--blox-mint)]">1/3</span>
      </div>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.n} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2">
            <span className="text-[12.5px] font-medium text-white">{r.n}</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                r.tone === 'ok'
                  ? 'bg-[rgba(90,228,147,0.12)] text-[var(--blox-mint)]'
                  : r.tone === 'wait'
                    ? 'bg-white/5 text-white/50'
                    : 'bg-[rgba(242,140,140,0.12)] text-[#F28C8C]'
              }`}
            >
              {r.tone === 'ok' ? <Check className="size-3" strokeWidth={2.5} aria-hidden /> : r.tone === 'wait' ? <Clock className="size-3" strokeWidth={2.2} aria-hidden /> : <X className="size-3" strokeWidth={2.5} aria-hidden />}
              {r.s}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function MedicalMock() {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Estado médico · Primera</p>
      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between rounded-xl border border-[rgba(242,180,120,0.25)] bg-[rgba(242,180,120,0.06)] px-3 py-2.5">
          <span className="flex items-center gap-2 text-[12.5px] font-medium text-white">
            <FileHeart className="size-4 text-[#F4B478]" strokeWidth={1.8} aria-hidden />
            Apto de Matías R.
          </span>
          <span className="text-[10.5px] font-semibold text-[#F4B478]">Vence en 6 días</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2.5">
          <span className="flex items-center gap-2 text-[12.5px] font-medium text-white">
            <FileHeart className="size-4 text-[var(--blox-mint)]" strokeWidth={1.8} aria-hidden />
            Apto de Sofía M.
          </span>
          <span className="text-[10.5px] font-semibold text-[var(--blox-mint)]">Al día</span>
        </div>
      </div>
    </div>
  )
}

export default function GestionDelClubPage() {
  return (
    <FeaturePage
      badge={{ icon: CalendarDays, label: 'Gestión del club' }}
      h1={
        <>
          Toda tu estructura, en un{' '}
          <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
            solo pantallazo.
          </span>
        </>
      }
      subtitle="Calendario maestro, convocatorias, roster multi-equipo y altas médicas — la visión clara que necesitás como líder, sin planillas sueltas ni grupos de WhatsApp por todos lados."
      eyebrow={['Calendario maestro', 'Convocatorias', 'Roster multi-equipo', 'Altas médicas']}
      problem={{
        headline: 'Gestionar un club no es acordarte de todo de memoria.',
        lead: 'Un partido acá, un apto médico que vence allá, tres planillas de asistencia distintas y un grupo de WhatsApp para cada equipo.',
        signals: [
          { icon: FileHeart, text: 'Apto médico · ¿venció?', rot: '-2deg' },
          { icon: MessageCircle, text: 'Convocatoria · por 4 grupos de WhatsApp', rot: '1.5deg' },
          { icon: FileSpreadsheet, text: 'Asistencia · en 3 planillas', rot: '-1deg' },
        ],
        pivot: 'Blox junta el calendario, el plantel y la salud en una sola consola.',
      }}
      stepsLabel="Cómo ordena tu club"
      stepsTitle={<>De las planillas sueltas <span className="text-[var(--blox-mint)]">a una consola.</span></>}
      steps={[
        {
          icon: CalendarDays,
          kicker: 'Paso 01',
          title: 'Un calendario para todo el club',
          line: 'Entrenamientos, partidos, viajes y estudios médicos, de todos los equipos, en una vista.',
          bullets: ['Eventos por tipo y por equipo.', 'Filtrás por plantel en un toque.', 'Todo el club sincronizado.'],
          mock: <CalendarMock />,
        },
        {
          icon: ClipboardCheck,
          kicker: 'Paso 02',
          title: 'Convocatorias sin vueltas',
          line: 'Armás la lista, avisás y sabés quién está disponible — sin perseguir a nadie por chat.',
          bullets: ['Convocás desde el mismo calendario.', 'El jugador confirma o avisa.', 'Ves disponibilidad real antes del partido.'],
          mock: <CallupMock />,
        },
        {
          icon: HeartPulse,
          kicker: 'Paso 03',
          title: 'El estado médico, al día',
          line: 'Aptos, lesiones y vencimientos a la vista, para que nadie entre a la cancha sin estar habilitado.',
          bullets: ['Alertas de vencimiento de apto.', 'Historial médico por jugador.', 'Acceso solo para quien corresponde.'],
          mock: <MedicalMock />,
        },
      ]}
      techNote={{
        label: 'Cómo se organiza el club',
        body: (
          <>
            Blox estructura tu club en equipos y grupos, con un roster que se mueve entre
            ellos sin duplicar datos. El calendario, las convocatorias y las fichas
            médicas cuelgan de esa misma estructura — así,{' '}
            <span className="text-white">sumar un equipo o mover un jugador no te obliga a rehacer nada</span>.
            Clubes como Los Caranchos gestionan varios planteles desde una sola consola.
          </>
        ),
      }}
      ctaBanner="Ordená todo tu club en una consola."
      deepDiveLabel="Un poco más a fondo"
      deepDive={[
        {
          icon: Users,
          title: 'Roster que se mueve con vos',
          desc: 'Un jugador pasa de reserva a primera sin que tengas que recargar sus datos en otra planilla.',
        },
        {
          icon: ShieldCheck,
          title: 'Cada uno ve lo suyo',
          desc: 'El calendario y las fichas respetan los permisos: el DT, el PF y el médico ven lo que les toca.',
        },
      ]}
      faq={[
        { q: '¿Sirve para varios equipos o sedes?', a: 'Sí. El roster y el calendario son multi-equipo; filtrás por plantel cuando querés.' },
        { q: '¿Cómo funcionan las convocatorias?', a: 'Armás la lista desde el evento, el jugador confirma disponibilidad y ves el estado real antes del partido.' },
        { q: '¿Avisa cuando vence un apto médico?', a: 'Sí, con alertas anticipadas para que nadie quede inhabilitado sin darte cuenta.' },
        { q: '¿Quién ve la información médica?', a: 'Solo el cuerpo técnico con permiso médico sobre ese jugador. Los permisos se controlan por rol y equipo.' },
        { q: '¿Puedo mover un jugador entre equipos?', a: 'Sí, sin duplicar ni recargar sus datos: el roster es uno solo.' },
      ]}
      crossLinks={[
        { name: 'Permisos y multi-equipo', benefit: 'Cada uno ve lo que le toca.', href: '/funcionalidades/permisos-y-multiequipo' },
        { name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
        { name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
        { name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
      ]}
    />
  )
}
