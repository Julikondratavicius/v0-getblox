import type { Metadata } from 'next'
import { MessageSquare, MessageCircle, Video, History, Lock, Users, Volume2, Dumbbell } from 'lucide-react'
import { FeaturePage } from '@/components/teams/feature/feature-page'

export const metadata: Metadata = {
  title: 'Chat del club — La charla del entrenamiento, en su lugar | Blox',
  description:
    'Videos de técnica, feedback de lesiones y dudas diarias en un canal profesional y seguro, atado al historial de cada alumno. Sin perderse entre chats personales.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades/chat-del-club' },
}

/* ── Mockups ── */

function ThreadsMock() {
  const rows = [
    { n: 'Sofía M.', m: 'Te mandé el video del clean', u: true },
    { n: 'Matías R.', m: 'Profe, ¿bajo la carga hoy?', u: false },
    { n: 'Lucía F.', m: 'Terminé la serie 💪', u: false },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-4 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="px-1 pb-2 text-[13px] font-semibold text-white">Conversaciones</p>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.n} className="flex items-center gap-3 rounded-xl border border-[var(--blox-border)] bg-white/[0.02] px-3 py-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[11px] font-semibold text-white/70">
              {r.n.split(' ').map((x) => x[0]).join('')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-white">{r.n}</p>
              <p className="truncate text-[11px] text-white/45">{r.m}</p>
            </div>
            {r.u && <span className="size-2 shrink-0 rounded-full bg-[var(--blox-mint)]" aria-hidden />}
          </div>
        ))}
      </div>
    </div>
  )
}

function ChatMock() {
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <div className="flex flex-col items-start gap-1.5">
        <div className="max-w-[82%] rounded-2xl rounded-tl-md border border-[var(--blox-border)] bg-[var(--blox-surface-2)] px-4 py-2.5">
          <p className="text-[13.5px] text-white/90">Profe, ¿está bien así el clean?</p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-white/55">
            <Video className="size-3.5" strokeWidth={1.8} aria-hidden />
            clean-serie3.mp4
          </span>
        </div>
        <span className="pl-1 text-[10.5px] text-white/35">Sofía M. · sobre “Fuerza · Día 2”</span>
      </div>
      <div className="mt-4 flex flex-col items-end gap-1.5">
        <div className="max-w-[82%] rounded-2xl rounded-tr-md border border-[rgba(90,228,147,0.25)] bg-[rgba(90,228,147,0.1)] px-4 py-2.5">
          <p className="text-[13.5px] text-white/95">Buenísimo. Subí 2kg la próxima y cuidá la espalda al bajar.</p>
        </div>
        <span className="pr-1 text-[10.5px] text-white/35">Vos · 10:22</span>
      </div>
    </div>
  )
}

function HistoryMock() {
  const items = [
    { icon: Video, t: 'Video de técnica · clean', d: 'Hoy' },
    { icon: MessageCircle, t: 'Ajuste de carga +2kg', d: 'Hoy' },
    { icon: Dumbbell, t: 'Molestia lumbar · resuelta', d: 'Hace 3 semanas' },
  ]
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border-strong)] bg-[rgba(12,14,11,0.7)] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md">
      <p className="text-[13px] font-semibold text-white">Historial de Sofía M.</p>
      <div className="mt-4 space-y-3 border-l border-[var(--blox-border)] pl-4">
        {items.map(({ icon: Icon, t, d }) => (
          <div key={t} className="relative">
            <span className="absolute -left-[22px] top-0.5 flex size-4 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
              <Icon className="size-2.5" strokeWidth={2} aria-hidden />
            </span>
            <p className="text-[12.5px] font-medium text-white">{t}</p>
            <p className="text-[11px] text-white/40">{d}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ChatDelClubPage() {
  return (
    <FeaturePage
      badge={{ icon: MessageSquare, label: 'Chat del club' }}
      h1={
        <>
          La charla del entrenamiento,{' '}
          <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
            en su lugar.
          </span>
        </>
      }
      subtitle="Videos de técnica, feedback de lesiones y dudas diarias en un canal profesional y seguro, atado al historial de cada alumno — no perdido entre mil chats personales."
      eyebrow={['Videos de técnica', 'Feedback de lesiones', 'Historial atado al alumno', 'Canal por equipo']}
      problem={{
        headline: 'El feedback importante se pierde en el chat de siempre.',
        lead: 'Un video de técnica entre memes, un “me duele acá” que se hunde bajo veinte mensajes. Cuando lo necesitás, ya no lo encontrás.',
        signals: [
          { icon: Video, text: 'Video de técnica · mezclado con memes', rot: '-2deg' },
          { icon: MessageCircle, text: '“Me duele acá” · sin contexto', rot: '1.5deg' },
          { icon: Volume2, text: 'Audio importante · perdido en el scroll', rot: '-1deg' },
        ],
        pivot: 'Blox le da a cada alumno su propio hilo — y todo queda guardado en su historial.',
      }}
      stepsLabel="Cómo ordena la conversación"
      stepsTitle={<>Del mensaje suelto <span className="text-[var(--blox-mint)]">al historial.</span></>}
      steps={[
        {
          icon: MessageSquare,
          kicker: 'Paso 01',
          title: 'Cada alumno, su propio hilo',
          line: 'La conversación con cada persona vive en un canal dedicado, separado del ruido de los chats personales.',
          bullets: ['Un hilo por alumno, atado a su ficha.', 'Videos y audios sin perderse en el scroll.', 'Nada se mezcla con lo personal.'],
          mock: <ThreadsMock />,
        },
        {
          icon: Video,
          kicker: 'Paso 02',
          title: 'El video llega con contexto',
          line: 'El alumno graba su ejercicio y vos ves exactamente qué corregir, sobre su rutina de hoy.',
          bullets: ['Adjunta video de técnica en un toque.', 'Respondés con el ajuste sobre la misma rutina.', 'Queda ligado a la sesión, no suelto.'],
          mock: <ChatMock />,
        },
        {
          icon: History,
          kicker: 'Paso 03',
          title: 'Todo queda en el historial',
          line: 'Cada mensaje, video y ajuste se guarda en la ficha del alumno. Cuando lo buscás, está.',
          bullets: ['Buscás una lesión vieja y aparece el hilo.', 'El próximo profe ve el contexto completo.', 'Cero “¿qué habíamos hablado?”.'],
          mock: <HistoryMock />,
        },
      ]}
      techNote={{
        label: 'Cómo se guarda todo',
        body: (
          <>
            Cada mensaje del chat queda vinculado a la ficha del alumno y, cuando
            corresponde, a la sesión o rutina puntual. Así, un comentario sobre una
            molestia no es un mensaje suelto:{' '}
            <span className="text-white">es parte del historial de esa persona</span>,
            disponible para el cuerpo técnico con permiso — sin depender de que alguien se acuerde
            de anotarlo.
          </>
        ),
      }}
      ctaBanner="Centralizá la conversación del entrenamiento."
      deepDiveLabel="Un poco más a fondo"
      deepDive={[
        {
          icon: Lock,
          title: 'Un canal profesional, no tu WhatsApp personal',
          desc: 'Separás tu vida del trabajo. El alumno te escribe por Blox, no a tu número — y vos respondés cuando querés.',
        },
        {
          icon: Users,
          title: 'Todo el equipo en sintonía',
          desc: 'Si un alumno reporta algo, el profe, el PF y el kine lo ven en el mismo hilo, según sus permisos.',
        },
      ]}
      faq={[
        { q: '¿El alumno necesita mi número de teléfono?', a: 'No. La conversación pasa por la app; tu número personal queda privado.' },
        { q: '¿Se pueden mandar videos?', a: 'Sí, videos de técnica y audios, atados a la rutina o sesión del alumno.' },
        { q: '¿Quién puede ver los hilos?', a: 'Solo el cuerpo técnico con permiso sobre ese alumno o equipo. El alumno ve únicamente su propio hilo.' },
        { q: '¿Los mensajes se borran?', a: 'No: quedan en el historial del alumno para consulta futura.' },
        { q: '¿Reemplaza a WhatsApp?', a: 'Reemplaza el caos del entrenamiento en WhatsApp. La relación humana la seguís teniendo donde quieras; lo importante queda ordenado en Blox.' },
      ]}
      crossLinks={[
        { name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
        { name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
        { name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
        { name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
      ]}
    />
  )
}
