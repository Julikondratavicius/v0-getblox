import type { Metadata } from 'next'
import {
  ShieldCheck,
  UserCog,
  Lock,
  LayoutGrid,
  History,
  FileSpreadsheet,
  FileHeart,
  HelpCircle,
  Check,
} from 'lucide-react'
import { FeaturePage } from '@/components/teams/feature/feature-page'

export const metadata: Metadata = {
  title: 'Permisos y multi-equipo — Cada uno ve lo que le toca | Blox',
  description:
    'Roles claros, permisos por función aplicados en la base de datos y gestión de varios equipos desde un solo lugar. Lo sensible, protegido de verdad.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/permisos-y-multiequipo' },
}

function RolesMock() {
  const roles = ['DT', 'Ayudante', 'Preparador físico', 'Kinesiólogo', 'Médico', 'Coordinador']
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Roles del cuerpo técnico</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {roles.map((r) => (
          <span key={r} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--blox-border)] bg-white/[0.02] px-3 py-1.5 text-[12px] font-medium text-white/75">
            <UserCog className="size-3.5 text-[var(--blox-mint)]" strokeWidth={1.8} aria-hidden />
            {r}
          </span>
        ))}
      </div>
    </div>
  )
}

function PermissionMock() {
  const rows = [
    { r: 'Editar roster', who: 'DT · Coordinador', ok: true },
    { r: 'Ver ficha médica', who: 'Médico · Kine', ok: true },
    { r: 'Ficha médica (PF)', who: 'Bloqueado', ok: false },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Permisos · Preparador físico</p>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.r} className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2.5">
            <div>
              <p className="text-[12.5px] font-medium text-white">{r.r}</p>
              <p className="text-[10.5px] text-white/40">{r.who}</p>
            </div>
            {r.ok ? (
              <span className="flex size-6 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
                <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
              </span>
            ) : (
              <span className="flex size-6 items-center justify-center rounded-full bg-white/5 text-white/35">
                <Lock className="size-3" strokeWidth={2} aria-hidden />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function TeamsMock() {
  const teams = [
    { n: 'Primera', a: true },
    { n: 'Reserva', a: false },
    { n: 'Inferiores', a: false },
  ]
  return (
    <div className="mx-auto w-full max-w-[360px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Tus equipos</p>
      <div className="mt-3 space-y-2">
        {teams.map((t) => (
          <div
            key={t.n}
            className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
              t.a ? 'border-[rgba(90,228,147,0.3)] bg-[rgba(90,228,147,0.07)]' : 'border-[var(--blox-border)] bg-white/[0.02]'
            }`}
          >
            <span className="flex items-center gap-2.5 text-[12.5px] font-medium text-white">
              <LayoutGrid className={`size-4 ${t.a ? 'text-[var(--blox-mint)]' : 'text-white/40'}`} strokeWidth={1.8} aria-hidden />
              {t.n}
            </span>
            {t.a && <span className="text-[10.5px] font-semibold text-[var(--blox-mint)]">Activo</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PermisosMultiequipoPage() {
  return (
    <FeaturePage
      badge={{ icon: ShieldCheck, label: 'Permisos y multi-equipo' }}
      h1={
        <>
          Cada uno ve lo que{' '}
          <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
            le toca.
          </span>
        </>
      }
      subtitle="Roles claros, permisos por función y gestión de varios equipos desde un solo lugar — el cuerpo técnico trabaja junto sin que nadie vea de más ni de menos."
      eyebrow={['Roles por función', 'Permisos por rol', 'Multi-equipo', 'Datos médicos protegidos']}
      problem={{
        headline: 'No todos tienen que ver todo.',
        lead: 'El PF no necesita la ficha médica, el médico no arma la táctica y el ayudante no debería poder borrar el plantel. Pero en una planilla compartida, todos pueden todo.',
        signals: [
          { icon: FileSpreadsheet, text: 'Excel compartido · todos editan todo', rot: '-2deg' },
          { icon: FileHeart, text: 'Ficha médica · a la vista de cualquiera', rot: '1.5deg' },
          { icon: HelpCircle, text: '“¿Quién borró esto?” · sin registro', rot: '-1deg' },
        ],
        pivot: 'Blox le da a cada rol exactamente los permisos que necesita — ni más, ni menos.',
      }}
      stepsLabel="Cómo protege la información"
      stepsTitle={<>Del “todos pueden todo” <span className="text-[var(--blox-mint)]">al acceso justo.</span></>}
      steps={[
        {
          icon: UserCog,
          kicker: 'Paso 01',
          title: 'Un rol para cada función',
          line: 'DT, ayudante, PF, kinesiólogo, médico y coordinador: cada uno con su lugar.',
          bullets: ['Roles pensados para el deporte.', 'Permisos por defecto según la función.', 'Ajustables persona por persona.'],
          mock: <RolesMock />,
        },
        {
          icon: Lock,
          kicker: 'Paso 02',
          title: 'Ve solo lo que le corresponde',
          line: 'Los datos sensibles —lo médico, lo táctico— quedan detrás del permiso correcto.',
          bullets: ['Ficha médica solo para el cuerpo de salud.', 'Edición del roster solo para quien debe.', 'Cada acción queda registrada.'],
          mock: <PermissionMock />,
        },
        {
          icon: LayoutGrid,
          kicker: 'Paso 03',
          title: 'Varios equipos, un solo lugar',
          line: 'Coordinás múltiples planteles sin mezclar datos ni perder el control de quién hace qué.',
          bullets: ['Una persona puede trabajar en varios equipos.', 'Cada equipo, con sus permisos.', 'El coordinador ve el conjunto.'],
          mock: <TeamsMock />,
        },
      ]}
      techNote={{
        label: 'Cómo se protegen los datos',
        body: (
          <>
            Los permisos no son una cortesía visual: están aplicados en la base de datos.
            Cada persona del cuerpo técnico accede únicamente a los datos de los equipos y las
            funciones que tiene habilitadas —{' '}
            <span className="text-white">un preparador físico no puede abrir una ficha médica aunque quiera</span>.
            Así trabajan clubes como Los Caranchos, con varios planteles y un cuerpo
            técnico amplio, sin exponer lo sensible.
          </>
        ),
      }}
      ctaBanner="Dale a cada uno el acceso justo."
      deepDiveLabel="Un poco más a fondo"
      deepDive={[
        {
          icon: ShieldCheck,
          title: 'Lo sensible, protegido de verdad',
          desc: 'Lo médico y lo táctico quedan detrás del permiso correcto, no de la buena voluntad de nadie.',
        },
        {
          icon: History,
          title: 'Todo queda registrado',
          desc: 'Quién cambió qué y cuándo. Se terminó el “¿quién tocó esto?”.',
        },
      ]}
      faq={[
        { q: '¿Qué roles existen?', a: 'DT, ayudante, preparador físico, kinesiólogo, médico, coordinador y administración — cada uno con permisos por defecto.' },
        { q: '¿Puedo personalizar los permisos?', a: 'Sí; además del rol, podés ajustar permisos persona por persona.' },
        { q: '¿Quién ve la información médica?', a: 'Solo el cuerpo de salud con permiso sobre ese jugador.' },
        { q: '¿Una persona puede estar en varios equipos?', a: 'Sí, con permisos distintos en cada uno si hace falta.' },
        { q: '¿Los permisos son reales o solo visuales?', a: 'Se aplican en la base de datos: no es una cortina, es control real de acceso.' },
      ]}
      crossLinks={[
        { name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
        { name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
        { name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
        { name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
      ]}
    />
  )
}
