'use client'

import { motion } from 'framer-motion'
import {
  Flame, Trophy, ClipboardList, TrendingUp,
  MessageSquare, Smartphone, ArrowRight, CheckCircle2,
  Zap, Users, BarChart3,
} from 'lucide-react'

// ── Animación ────────────────────────────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

// ── Tokens ───────────────────────────────────────────────────────────────────
const C = {
  bg:          '#0c0c0a',
  surface:     '#161614',
  surfaceHi:   '#1e1e1b',
  sectionAlt:  '#111110',
  primary:     '#4db87a',
  primaryBtn:  '#2a6b4a',
  primaryBtnH: '#235a3e',
  avatarBg:    'rgba(61,143,99,0.18)',
  greenGlow:   'rgba(42,107,74,0.15)',
  text:        '#edeae2',
  secondary:   '#8a8a82',
  muted:       '#5a5a56',
  border:      'rgba(255,255,255,0.08)',
  borderGreen: 'rgba(61,143,99,0.25)',
}

// ── Primitivos ───────────────────────────────────────────────────────────────
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="mb-5 inline-block w-fit rounded-lg px-3 py-1 text-[13px] font-semibold"
      style={{ color: C.primary, background: 'rgba(61,143,99,0.12)', border: `1px solid ${C.borderGreen}` }}
    >
      {children}
    </span>
  )
}

function Card({ children, className = '', highlight = false }: { children: React.ReactNode; className?: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-2xl border ${className}`}
      style={{
        borderColor: highlight ? C.borderGreen : C.border,
        background: highlight ? C.greenGlow : C.surface,
      }}
    >
      {children}
    </div>
  )
}

// ── Mock UI del atleta ────────────────────────────────────────────────────────
function AthleteAppMock() {
  return (
    <div className="w-full max-w-[340px] mx-auto">
      {/* WOD Card mock */}
      <Card className="p-5 mb-3" highlight>
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide" style={{ color: C.primary, background: 'rgba(61,143,99,0.2)', border: `1px solid ${C.borderGreen}` }}>
            🔥 WOD de hoy
          </span>
          <span className="text-[12px] font-semibold" style={{ color: C.primary }}>Publicado</span>
        </div>
        <h3 className="mb-1 text-[17px] font-black" style={{ color: C.text }}>For Time</h3>
        <pre className="mb-4 whitespace-pre-wrap text-[13px] leading-relaxed font-sans" style={{ color: C.secondary }}>
          {`5 Rounds:\n10 Thrusters 43 kg\n15 Pull-ups\n200 m Run`}
        </pre>
        <div className="flex gap-2">
          <div className="flex-1 rounded-xl py-2.5 text-center text-[13px] font-bold text-white" style={{ background: C.primaryBtn }}>
            Registrar score
          </div>
          <div className="rounded-xl border px-3 py-2.5 text-[13px] font-semibold" style={{ borderColor: C.border, color: C.secondary }}>
            Ver leaderboard
          </div>
        </div>
      </Card>

      {/* Leaderboard mock */}
      <Card className="p-4">
        <p className="mb-3 text-[12px] font-bold uppercase tracking-wide" style={{ color: C.muted }}>Leaderboard · 8 scores</p>
        {[
          { pos: '🥇', name: 'Martín R.', score: '18:42', pr: true },
          { pos: '🥈', name: 'Vos',       score: '19:15', pr: true, isMe: true },
          { pos: '🥉', name: 'Camila F.', score: '20:01', pr: false },
        ].map((row) => (
          <div
            key={row.name}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 mb-1.5"
            style={{ background: row.isMe ? 'rgba(61,143,99,0.12)' : C.surfaceHi, border: `1px solid ${row.isMe ? C.borderGreen : 'transparent'}` }}
          >
            <span className="text-[15px]">{row.pos}</span>
            <span className="flex-1 text-[13px] font-semibold" style={{ color: row.isMe ? C.primary : C.text }}>{row.name}</span>
            {row.pr && <span className="rounded-full border px-1.5 py-0.5 text-[10px] font-bold" style={{ borderColor: 'rgba(251,191,36,0.4)', color: '#fbbf24', background: 'rgba(251,191,36,0.1)' }}>PR</span>}
            <span className="text-[13px] font-black" style={{ color: C.text }}>{row.score}</span>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-center gap-1 text-[12px]" style={{ color: C.muted }}>
          <Zap className="size-3" /> Actualización en tiempo real
        </div>
      </Card>
    </div>
  )
}

// ── HERO ─────────────────────────────────────────────────────────────────────
function HeroSection() {
  return (
    <section className="relative px-4 pb-20 pt-28 sm:px-8 sm:pt-36 sm:pb-24" style={{ background: C.bg }}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute right-[-10%] top-[-15%] h-[600px] w-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(42,107,74,0.15) 0%, transparent 65%)' }} />
      </div>

      <div className="relative mx-auto max-w-[1200px]">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">

          <motion.div {...fadeUp(0)} className="flex flex-col">
            <Eyebrow>Blox para atletas · CrossFit · HYROX · Functional fitness</Eyebrow>

            <h1
              className="mb-5 text-[32px] font-medium leading-[1.1] sm:text-[44px] lg:text-[54px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Todo lo que hacés en el box,{' '}
              <span style={{ color: C.primary }}>ahora queda registrado.</span>
            </h1>

            <p className="mb-8 max-w-[480px] text-[16px] leading-[1.75]" style={{ color: C.secondary }}>
              Cuando tu coach usa Blox, recibís una app personalizada con el WOD del día, tus rutinas, tu historial de PRs y el leaderboard de tu box — sin instalar nada.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://www.getblox.io/#coaches"
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-[14px] font-semibold text-white transition-all hover:opacity-90"
                style={{ background: C.primaryBtn }}
              >
                ¿Sos coach? Probá Blox gratis <ArrowRight className="size-4 shrink-0" />
              </a>
            </div>

            <p className="mt-4 text-[13px]" style={{ color: C.muted }}>
              Disponible para CrossFit, HYROX, functional fitness y más
            </p>
          </motion.div>

          <motion.div {...fadeUp(0.12)} className="flex justify-center lg:justify-end">
            <AthleteAppMock />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ── STATS ────────────────────────────────────────────────────────────────────
function StatsSection() {
  const stats = [
    { num: '5×',          label: 'El atleta promedio abre la app 5 veces al día' },
    { num: '0 fricción',  label: 'Sin instalar nada. Un link y ya estás adentro' },
    { num: 'Tiempo real', label: 'El leaderboard se actualiza mientras entrenás' },
  ]
  return (
    <section style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <div
          className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          style={{ borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, borderColor: C.border }}
        >
          {stats.map((s) => (
            <motion.div
              key={s.label}
              {...fadeUp(0)}
              className="flex items-center gap-4 px-4 py-5 sm:flex-col sm:items-center sm:gap-0 sm:px-0 sm:py-8 sm:text-center"
              style={{ borderColor: C.border }}
            >
              <p className="text-[22px] font-medium leading-none sm:text-[32px]" style={{ color: C.primary }}>{s.num}</p>
              <p className="text-[13px] leading-[1.45] sm:mt-2" style={{ color: C.muted }}>{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── FEATURES ─────────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: Flame,
    title: 'El WOD del día, antes de llegar al box',
    desc: 'Tu coach publica el workout y lo recibís directo en la app. Llegás sabiendo qué viene. Sin sorpresas, con tiempo para mentalizarte.',
  },
  {
    icon: Trophy,
    title: 'Leaderboard en tiempo real',
    desc: 'Registrás tu score y en segundos aparece en el ranking del box. Mirá quién mejoró su PR, celebrá a tus compañeros, medite con el mejor.',
  },
  {
    icon: ClipboardList,
    title: 'Tus rutinas, siempre en la mano',
    desc: 'Tu coach te diseña la rutina. Vos la seguís set por set desde el celu. Cargas, repeticiones, descansos — todo organizado, sin papeles.',
  },
  {
    icon: TrendingUp,
    title: 'Tu historial de PRs y progreso',
    desc: 'Cada marca personal guardada para siempre. Mirá cómo evolucionaste en cada movimiento. Tu progreso real, no el que recuerdan.',
  },
  {
    icon: MessageSquare,
    title: 'Feedback al coach en cada sesión',
    desc: 'RPE, notas, cargas del día. Tu coach lo ve y ajusta el siguiente ciclo. El entrenamiento se vuelve una conversación, no un monólogo.',
  },
  {
    icon: Smartphone,
    title: 'Sin app que instalar',
    desc: 'Tu coach te manda un link. Lo abrís desde cualquier celu y ya estás adentro. Funciona en Android, iPhone, sin pasar por el App Store.',
  },
]

function FeaturesSection() {
  return (
    <section id="beneficios" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-14 max-w-[560px]">
          <Eyebrow>Lo que recibís como atleta</Eyebrow>
          <h2
            className="mb-4 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Una app hecha para{' '}
            <span style={{ color: C.primary }}>el atleta en serio.</span>
          </h2>
          <p className="text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
            Todo lo que necesitás para entrenar, registrar tu progreso y competir dentro del box — en un solo lugar.
          </p>
        </motion.div>

        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} {...fadeUp(i * 0.06)} className="h-full">
              <Card className="flex h-full flex-col p-6 transition-all duration-200 hover:border-[rgba(61,143,99,0.2)]">
                <div className="mb-4 flex size-10 shrink-0 items-center justify-center rounded-[10px]" style={{ background: C.avatarBg }}>
                  <Icon className="size-5" style={{ color: C.primary }} />
                </div>
                <h3 className="mb-2 text-[17px] font-semibold" style={{ color: C.text }}>{title}</h3>
                <p className="text-[14px] leading-[1.65]" style={{ color: C.secondary }}>{desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── CÓMO FUNCIONA ─────────────────────────────────────────────────────────────
const STEPS = [
  {
    num: '01',
    icon: Users,
    title: 'Tu coach activa Blox',
    desc: 'El entrenador se registra, carga sus clientes y empieza a publicar rutinas y WODs desde su panel.',
  },
  {
    num: '02',
    icon: Smartphone,
    title: 'Te manda un link',
    desc: 'Recibís un link por WhatsApp o email. Lo abrís, creás tu cuenta en 30 segundos y quedás conectado a tu coach.',
  },
  {
    num: '03',
    icon: BarChart3,
    title: 'Empezás a entrenar mejor',
    desc: 'WOD del día, rutinas, leaderboard y registro de sesiones — todo disponible desde el primer día.',
  },
]

function HowItWorksSection() {
  return (
    <section id="como-funciona" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-12">
          <Eyebrow>Cómo funciona</Eyebrow>
          <h2
            className="mb-3 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Tres pasos para tener{' '}
            <span style={{ color: C.primary }}>tu app del box.</span>
          </h2>
          <p className="text-[16px]" style={{ color: C.secondary }}>
            Sin instalar nada. En menos de dos minutos.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon
            return (
              <motion.div key={s.num} {...fadeUp(i * 0.08)}>
                <Card className="relative p-7">
                  <p className="mb-4 text-[40px] font-medium leading-none" style={{ color: 'rgba(255,255,255,0.06)' }}>{s.num}</p>
                  <div className="mb-3 flex size-10 items-center justify-center rounded-[10px]" style={{ background: C.avatarBg }}>
                    <Icon className="size-5" style={{ color: C.primary }} />
                  </div>
                  <h3 className="mb-2 text-[17px] font-semibold" style={{ color: C.text }}>{s.title}</h3>
                  <p className="text-[14px] leading-[1.65]" style={{ color: C.secondary }}>{s.desc}</p>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ── PARA EL COACH ─────────────────────────────────────────────────────────────
function ForCoachSection() {
  const bullets = [
    'Publicá el WOD del día en segundos',
    'Armá rutinas personalizadas para cada atleta',
    'Mirá el leaderboard en tiempo real desde tu panel',
    'Recibí feedback de cada sesión — RPE, notas, cargas',
    'Gestión de clientes, cobros y notificaciones en un solo lugar',
    'Tus atletas entran por un link — sin fricción',
  ]
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">

          <motion.div {...fadeUp(0)} className="flex flex-col gap-4">
            <Eyebrow>Para coaches, gyms y estudios</Eyebrow>
            <h2
              className="text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[48px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Tus atletas merecen{' '}
              <span style={{ color: C.primary }}>esta experiencia.</span>
            </h2>
            <p className="text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
              Blox es la herramienta para el coach. Cuando lo activás, tus atletas reciben automáticamente todo lo que vieron en esta página.
            </p>
          </motion.div>

          <motion.div {...fadeUp(0.1)}>
            <Card className="p-7" highlight>
              <ul className="flex flex-col gap-0">
                {bullets.map((item, i) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 py-3 text-[14px]"
                    style={{ borderBottom: i < bullets.length - 1 ? `1px solid ${C.border}` : 'none', color: C.secondary }}
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" style={{ color: C.primary }} />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <a
                  href="/"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:opacity-90"
                  style={{ background: C.primaryBtn }}
                >
                  Empezar gratis como coach <ArrowRight className="size-4 shrink-0" />
                </a>
                <p className="mt-2 text-center text-[12px]" style={{ color: C.muted }}>
                  Sin tarjeta de crédito · Tus atletas entran en minutos
                </p>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ── CTA FINAL ─────────────────────────────────────────────────────────────────
function CtaSection() {
  return (
    <section
      className="relative overflow-hidden px-4 py-20 sm:px-8 sm:py-28"
      style={{ background: C.primaryBtn }}
    >
      <motion.div {...fadeUp(0)} className="relative mx-auto flex max-w-[640px] flex-col items-center gap-6 text-center">
        <Eyebrow>El atleta latinoamericano se merece esto</Eyebrow>

        <h2
          className="text-[32px] font-medium leading-[1.1] text-white sm:text-[44px] md:text-[52px]"
          style={{ letterSpacing: '-0.02em' }}
        >
          Mostráselo a{' '}
          <span style={{ color: 'rgba(255,255,255,0.6)' }}>tu coach.</span>
        </h2>

        <p className="max-w-[480px] text-[16px] leading-[1.7]" style={{ color: 'rgba(255,255,255,0.65)' }}>
          Si ya entrenás en serio, pedile a tu coach que use Blox. En minutos tenés tu app del box con WODs, rutinas y leaderboard.
        </p>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-[15px] font-semibold transition-all hover:opacity-90 sm:w-auto"
            style={{ background: '#ffffff', color: C.primaryBtn }}
          >
            ¿Sos coach? Probá Blox gratis <ArrowRight className="size-4 shrink-0" />
          </a>
        </div>

        <div className="flex flex-wrap justify-center gap-x-6 gap-y-1.5">
          {['CrossFit', 'HYROX', 'Functional Fitness', 'Weightlifting', 'Endurance'].map((item) => (
            <p key={item} className="text-[13px]" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {item}
            </p>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

// ── COMPOSICIÓN ───────────────────────────────────────────────────────────────
export function AthletesPageClient() {
  return (
    <div
      className="overflow-x-hidden"
      style={{ background: C.bg, fontFamily: '"DM Sans", ui-sans-serif, sans-serif', colorScheme: 'dark' }}
    >
      <main>
        <HeroSection />
        <StatsSection />
        <FeaturesSection />
        <HowItWorksSection />
        <ForCoachSection />
        <CtaSection />
      </main>
    </div>
  )
}
