'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, ArrowRight, Menu, X,
  Medal, Link2, LayoutGrid, Users,
  Handshake, Signal,
} from 'lucide-react'

// ── Animación ────────────────────────────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

// ── Dark design tokens ────────────────────────────────────────────────────────
const C = {
  // Fondos
  bg:         '#0c0c0a',
  surface:    '#161614',
  surfaceHi:  '#1e1e1b',
  sectionAlt: '#111110',
  // Marca
  primary:    '#4db87a',   // verde más claro para texto/iconos sobre dark
  primaryBtn: '#2a6b4a',   // verde oscuro para botones
  primaryBtnH:'#235a3e',
  avatarBg:   'rgba(61,143,99,0.18)',
  greenGlow:  'rgba(42,107,74,0.15)',
  // Texto
  text:       '#edeae2',
  secondary:  '#8a8a82',
  muted:      '#5a5a56',
  // Bordes
  border:     'rgba(255,255,255,0.08)',
  borderGreen:'rgba(61,143,99,0.25)',
}

// ── Componentes base ─────────────────────────────────────────────────────────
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

function BtnPrimary({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl px-6 py-3 text-[14px] font-semibold text-white transition-all hover:opacity-90"
      style={{ background: C.primaryBtn }}
    >
      {children}
    </a>
  )
}

function BtnGhost({ href, children, fullWidth }: { href: string; children: React.ReactNode; fullWidth?: boolean }) {
  return (
    <a
      href={href}
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border px-6 py-3 text-[14px] font-semibold transition-all hover:bg-white/5 ${fullWidth ? 'w-full justify-center' : ''}`}
      style={{ borderColor: C.border, color: C.text }}
    >
      {children}
    </a>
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

// ── Logo SVG ─────────────────────────────────────────────────────────────────
function BloxLogo({ width = 58 }: { width?: number }) {
  const h = Math.round(width * 0.465)
  return (
    <svg width={width} height={h} viewBox="0 0 135 63" fill="none" aria-hidden xmlns="http://www.w3.org/2000/svg">
      <g clipPath="url(#la)">
        <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill={C.primary}/>
      </g>
      <g clipPath="url(#lb)">
        <path d="M65.2 35.72c0 7.687-4.571 13.649-11.65 13.649-3.392 0-6.243-1.527-8.258-4.287v3.795H39V13.5h6.833v12.466c1.917-2.562 4.571-3.892 7.717-3.892 7.079 0 11.65 5.863 11.65 13.648Zm-7.029 0c0-5.026-2.802-7.588-6.144-7.588-3.294 0-6.145 2.513-6.145 7.49 0 4.975 2.752 7.636 6.145 7.636 3.342 0 6.144-2.612 6.144-7.538Zm18.29 13.157H69.58V13.5h6.882v35.377Zm17.728.491c-7.619 0-13.321-6.011-13.321-13.648 0-7.687 5.702-13.648 13.32-13.648 7.62 0 13.322 5.96 13.322 13.648 0 7.637-5.703 13.648-13.321 13.648Zm0-6.06c3.392 0 6.292-2.71 6.292-7.588 0-4.878-2.9-7.539-6.292-7.539-3.391 0-6.291 2.661-6.291 7.539 0 4.877 2.9 7.588 6.29 7.588Zm21.548 5.57h-7.619l8.848-13.402-8.258-12.91h7.865l5.358 9.066 5.407-9.067h7.177l-8.16 13.247 8.799 13.066h-7.767l-5.898-9.46-5.752 9.46Z" fill={C.primary}/>
      </g>
      <defs>
        <clipPath id="la"><rect width="31" height="63" fill="white"/></clipPath>
        <clipPath id="lb"><rect width="96" height="36" fill="white" transform="translate(39 13.5)"/></clipPath>
      </defs>
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV
// ─────────────────────────────────────────────────────────────────────────────
const NAV_LINKS = [
  { label: 'Beneficios',    href: '#beneficios' },
  { label: 'Marcas',        href: '#marcas' },
  { label: 'Cómo funciona', href: '#como-funciona' },
]

function AthletesNav() {
  const [open, setOpen] = useState(false)

  function close() { setOpen(false) }

  return (
    <>
      <div className="fixed left-0 right-0 top-4 z-50 flex justify-center px-4">
        <nav
          className="flex w-full max-w-[700px] items-center justify-between rounded-[40px] border px-4 py-2.5 sm:px-5"
          style={{
            background: 'rgba(14,14,12,0.88)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderColor: C.border,
            boxShadow: 'rgba(255,255,255,0.04) 0px 1px 0px 0px inset',
          }}
          aria-label="Blox Athletes"
        >
          <Link href="/" className="flex items-center gap-2" onClick={close}>
            <BloxLogo width={58} />
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-5 sm:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.label} href={l.href} className="text-[13px] font-medium transition-colors hover:text-white" style={{ color: C.secondary }}>
                {l.label}
              </a>
            ))}
            <a
              href="https://athletes.getblox.io/login"
              className="rounded-2xl px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:opacity-90"
              style={{ background: C.primaryBtn }}
            >
              Reclamar mi URL
            </a>
          </div>

          {/* Mobile: hamburger */}
          <button
            className="flex size-9 items-center justify-center rounded-full border sm:hidden"
            style={{ borderColor: C.border, color: C.text, background: C.surface }}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </nav>
      </div>

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-x-4 top-[72px] z-40 overflow-hidden rounded-2xl border sm:hidden"
            style={{
              background: 'rgba(14,14,12,0.97)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderColor: C.border,
            }}
          >
            <div className="flex flex-col px-6 py-6">
              {/* Links */}
              <nav className="mb-6 flex flex-col gap-1">
                {NAV_LINKS.map((l) => (
                  <a
                    key={l.label}
                    href={l.href}
                    onClick={close}
                    className="rounded-xl px-4 py-3 text-[16px] font-medium transition-colors hover:bg-white/5"
                    style={{ color: C.text }}
                  >
                    {l.label}
                  </a>
                ))}
              </nav>

              {/* Divider */}
              <div className="mb-6 h-px" style={{ background: C.border }} />

              {/* CTA — mismo que el hero */}
              <a
                href="https://athletes.getblox.io/login"
                onClick={close}
                className="flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ background: C.primaryBtn }}
              >
                Reclamar mi URL — Gratis <ArrowRight className="size-4 shrink-0" />
              </a>

              <p className="mt-3 text-center text-[12px]" style={{ color: C.muted }}>
                Sin tarjeta de crédito · Tu URL lista en minutos
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop para cerrar al tocar afuera */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 sm:hidden"
            onClick={close}
          />
        )}
      </AnimatePresence>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO PROFILE CARD
// ─────────────────────────────────────────────────────────────────────────────
function HeroProfileCard() {
  return (
    <Card className="p-6 sm:p-7">
      {/* Header */}
      <div className="mb-6 flex items-start gap-4">
        <div
          className="flex size-14 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold"
          style={{ background: C.avatarBg, color: C.primary }}
        >
          TN
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold" style={{ color: C.text }}>Tu nombre</p>
          <p className="mt-0.5 flex items-center gap-1 text-[13px]" style={{ color: C.muted }}>
            <MapPin className="size-3 shrink-0" /> Tu ubicación
          </p>
        </div>
        <span
          className="hidden shrink-0 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold sm:inline-block"
          style={{ color: C.primary, background: C.greenGlow, border: `1px solid ${C.borderGreen}` }}
        >
          blox.io/atleta/tu-nombre
        </span>
      </div>

      {/* Sport tags */}
      <div className="mb-6 flex flex-wrap gap-2">
        {['CrossFit', 'HYROX', 'Trail Running'].map((t) => (
          <span
            key={t}
            className="rounded-full px-3 py-1 text-[12px] font-semibold"
            style={{ color: C.primary, background: C.greenGlow, border: `1px solid ${C.borderGreen}` }}
          >
            {t}
          </span>
        ))}
      </div>

      {/* PRs */}
      <div className="mb-5 grid grid-cols-3 gap-2">
        {[
          { val: '140 kg', label: 'Back Squat' },
          { val: '1h 12m', label: 'HYROX' },
          { val: '1h 58m', label: 'Trail 21K' },
        ].map((pr) => (
          <div key={pr.label} className="rounded-xl p-3 text-center" style={{ background: C.sectionAlt, border: `1px solid ${C.border}` }}>
            <p className="text-[17px] font-medium leading-none" style={{ color: C.primary }}>{pr.val}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.muted }}>{pr.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 h-px" style={{ background: C.border }} />

      {/* Events */}
      {[
        { name: 'HYROX Buenos Aires 2025', result: '1h 12m ↑ PR' },
        { name: 'CrossFit Open 25.3',      result: 'Top 15% AR' },
        { name: 'Trail 21K Córdoba',       result: '1h 58m' },
      ].map((ev, i) => (
        <div key={ev.name} className={`flex items-center justify-between py-2 text-[14px] ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: C.border }}>
          <span style={{ color: C.secondary }}>{ev.name}</span>
          <span className="font-semibold" style={{ color: C.primary }}>{ev.result}</span>
        </div>
      ))}
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO
// ─────────────────────────────────────────────────────────────────────────────
function HeroSection() {
  return (
    <section id="reclamar" className="relative scroll-mt-20 px-4 pb-16 pt-28 sm:px-8 sm:pt-36 sm:pb-20" style={{ background: C.bg }}>
      {/* Glow decorativo */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute right-[-10%] top-[-15%] h-[600px] w-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(42,107,74,0.18) 0%, transparent 65%)' }} />
      </div>

      <div className="relative mx-auto max-w-[1200px]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">

          {/* Texto */}
          <motion.div {...fadeUp(0)} className="flex flex-col">
            <Eyebrow>Blox Athletes · Ya disponible en LATAM</Eyebrow>

            <h1
              className="mb-5 text-[32px] font-medium leading-[1.1] sm:text-[44px] lg:text-[56px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Todo lo que construís como atleta,{' '}
              <span style={{ color: C.primary }}>en un solo lugar.</span>
            </h1>

            {/* URL preview */}
            <div
              className="mb-8 inline-flex w-fit items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[13px]"
              style={{ background: C.sectionAlt, border: `1px solid ${C.border}`, color: C.secondary }}
            >
              blox.io/atleta/<span className="font-semibold" style={{ color: C.primary }}>tu-nombre</span>
            </div>

            <p className="mb-8 max-w-[480px] text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
              Entrenás en serio. Pagás coach, viajás a competir, superás tus marcas.
              Pero cuando alguien te busca — no tenés nada que mostrar más que una historia que desaparece en 24 horas.
            </p>

            <div className="mb-4 flex flex-row flex-wrap items-center gap-3">
              <BtnPrimary href="https://athletes.getblox.io/login">Reclamar mi URL — Gratis</BtnPrimary>
              <BtnGhost href="#beneficios">Ver beneficios</BtnGhost>
            </div>

            <p className="text-[13px]" style={{ color: C.muted }}>
              Sin tarjeta de crédito · Tu URL lista en minutos
            </p>
          </motion.div>

          {/* Profile Card */}
          <motion.div {...fadeUp(0.1)} className="w-full">
            <HeroProfileCard />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// STATS BAR
// ─────────────────────────────────────────────────────────────────────────────
function StatsSection() {
  return (
    <section style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        <div
          className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          style={{ borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, borderColor: C.border }}
        >
          {[
            { num: '1 link',        label: 'Para mostrar todo tu rendimiento' },
            { num: 'Todos tus PRs', label: 'En un solo lugar' },
            { num: '0 excusas',     label: 'Para no tener tu perfil' },
          ].map((s) => (
            <motion.div key={s.label} {...fadeUp(0)} className="flex items-center gap-4 px-4 py-5 sm:flex-col sm:items-center sm:gap-0 sm:px-0 sm:py-8 sm:text-center" style={{ borderColor: C.border }}>
              <p className="text-[22px] font-medium leading-none sm:text-[34px]" style={{ color: C.primary }}>{s.num}</p>
              <p className="text-[13px] leading-[1.45] sm:mt-2" style={{ color: C.muted }}>{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FEATURES — 6 cards
// ─────────────────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Medal,      title: 'Todo tu historial deportivo, en un solo lugar.',  desc: 'Resultados, competencias, categorías, marcas y evolución real. Sin perder publicaciones ni depender de algoritmos.' },
  { icon: Link2,      title: 'URL propia permanente',                           desc: 'Tu nombre. Tu perfil. Tu espacio. Una URL propia para mostrar quién sos como atleta, hoy y dentro de años.' },
  { icon: LayoutGrid, title: 'Tus resultados merecen verse bien.',              desc: 'Cada PR se transforma en una tarjeta limpia, compartible y hecha para mostrar progreso real.' },
  { icon: Users,      title: 'Encontrá coaches que ya demostraron resultados.', desc: 'Especialidades, atletas entrenados y experiencia visible desde el primer vistazo.' },
  { icon: Signal,     title: 'Tu progreso se actualiza solo.',                  desc: 'Conectá tus apps y dispositivos para que Blox registre automáticamente tu evolución.' },
  { icon: Handshake,  title: 'Acceso a marcas',                                 desc: 'Beneficios, descuentos y oportunidades de sponsors que te encuentran por tu rendimiento — no por cuántos seguidores tenés.' },
]

function FeaturesSection() {
  return (
    <section id="beneficios" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-14 max-w-[560px]">
          <Eyebrow>Todo lo que incluye</Eyebrow>
          <h2 className="mb-4 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]" style={{ color: C.text, letterSpacing: '-0.02em' }}>
            Para competir <span style={{ color: C.primary }}>en serio.</span>
          </h2>
          <p className="text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
            Cada feature pensada para el atleta que entrena más horas de las que cualquiera imagina — y que se merece una plataforma que lo represente a su altura.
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

// ─────────────────────────────────────────────────────────────────────────────
// THREE SIDES
// ─────────────────────────────────────────────────────────────────────────────
const SIDES = [
  {
    who: 'Para atletas',
    title: 'Tu carrera deportiva,\nen un solo lugar.',
    subtitle: 'Todo lo que construiste como atleta, organizado para siempre.',
    highlight: true,
    items: [
      'Perfil deportivo con URL propia',
      'Historial competitivo completo',
      'Resultados y PRs verificados',
      'Pasaporte de rendimiento compartible',
      'Acceso a coaches certificados',
      'Beneficios por rendimiento real',
      'Gratis para atletas',
    ],
    cta: null,
  },
  {
    who: 'Para marcas',
    title: 'Atletas reales.\nImpacto real.',
    subtitle: null,
    highlight: false,
    items: [
      'Encontrá atletas por disciplina y rendimiento',
      'Acceso a perfiles verificados',
      'Audiencias auténticas y comprometidas',
      'Activaciones segmentadas por deporte y región',
      'Presencia dentro de la comunidad deportiva más seria de LATAM',
    ],
    cta: { label: 'Ser marca partner →', href: '#marcas' },
  },
  {
    who: 'Para coaches',
    title: 'Tus atletas.\nTu reputación.\nTodo conectado.',
    subtitle: null,
    highlight: false,
    items: [
      'Perfil profesional verificable',
      'Especialidades visibles para atletas',
      'Historial deportivo de tus atletas',
      'Seguimiento centralizado del progreso',
      'Transparencia desde el primer contacto',
    ],
    cta: null,
  },
]

function ThreeSidesSection() {
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-12">
          <Eyebrow>El ecosistema</Eyebrow>
          <h2 className="mb-3 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]" style={{ color: C.text, letterSpacing: '-0.02em' }}>
            El ecosistema del <span style={{ color: C.primary }}>atleta moderno.</span>
          </h2>
          <p className="text-[16px]" style={{ color: C.secondary }}>Atletas, coaches y marcas conectados por rendimiento real.</p>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-3">
          {SIDES.map((s, i) => (
            <motion.div key={s.who} {...fadeUp(i * 0.08)}>
              <Card className="flex h-full flex-col p-8" highlight={s.highlight}>
                <p className="mb-1.5 text-[13px] font-semibold" style={{ color: C.primary }}>{s.who}</p>
                <h3 className="mb-2 text-[22px] font-semibold leading-[1.25]" style={{ color: C.text }}>
                  {s.title.split('\n').map((line, j) => <span key={j}>{line}{j < s.title.split('\n').length - 1 && <br />}</span>)}
                </h3>
                {s.subtitle && (
                  <p className="mb-4 text-[13px] leading-[1.6]" style={{ color: C.secondary }}>{s.subtitle}</p>
                )}
                <ul className="flex flex-1 flex-col">
                  {s.items.map((item) => (
                    <li key={item} className="flex gap-2.5 border-b py-2 text-[14px] last:border-0" style={{ borderColor: C.border, color: C.secondary }}>
                      <span className="mt-0.5 shrink-0 font-semibold" style={{ color: C.primary }}>→</span>
                      {item}
                    </li>
                  ))}
                </ul>
                {s.cta && (
                  <div className="mt-5">
                    <BtnGhost href={s.cta.href}>{s.cta.label}</BtnGhost>
                  </div>
                )}
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PASSPORT SECTION
// ─────────────────────────────────────────────────────────────────────────────
function PassportSection() {
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">

          {/* Texto */}
          <motion.div {...fadeUp(0)} className="flex flex-col gap-4">
            <Eyebrow>Pasaporte de rendimiento</Eyebrow>
            <h2 className="text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]" style={{ color: C.text, letterSpacing: '-0.02em' }}>
              Tus resultados merecen verse{' '}
              <span style={{ color: C.primary }}>como lo que son.</span>
            </h2>
            <p className="text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
              Cada PR genera una tarjeta lista para compartir. Clara, limpia y hecha para representar el trabajo que hubo detrás.
            </p>
            <ul className="flex flex-col gap-2">
              {['Sin editar screenshots', 'Sin explicar qué app usaste', 'Sin perder contexto'].map((item) => (
                <li key={item} className="flex items-center gap-2 text-[15px]" style={{ color: C.secondary }}>
                  <span className="font-semibold" style={{ color: C.primary }}>→</span> {item}
                </li>
              ))}
            </ul>
            <div className="mt-2">
              <BtnPrimary href="https://athletes.getblox.io/login">Obtener mi URL</BtnPrimary>
            </div>
          </motion.div>

          {/* Passport card — sin botón de compartir */}
          <motion.div {...fadeUp(0.1)} className="flex justify-center lg:justify-end">
            <Card className="w-full max-w-[400px] p-7">
              <div className="mb-5 flex items-center justify-between">
                <span className="rounded-lg px-2.5 py-1 text-[13px] font-semibold" style={{ color: C.primary, background: C.greenGlow, border: `1px solid ${C.borderGreen}` }}>HYROX</span>
                <span className="text-[13px]" style={{ color: C.muted }}>Buenos Aires · 2025</span>
              </div>
              <p className="mb-1 text-[52px] font-medium leading-none tracking-tight" style={{ color: C.text, letterSpacing: '-0.02em' }}>1:12:34</p>
              <p className="mb-5 text-[13px] font-semibold" style={{ color: C.primary }}>↑ Nuevo PR — mejoraste 4 minutos 12 segundos</p>
              <div className="mb-5 grid grid-cols-2 gap-3">
                {[
                  { val: 'Top 8%',      key: 'División' },
                  { val: '247 / 3.084', key: 'Posición general' },
                  { val: '−4:12',       key: 'vs PR anterior' },
                  { val: '38 años',     key: 'Categoría' },
                ].map((s) => (
                  <div key={s.key} className="rounded-xl p-3.5" style={{ background: C.sectionAlt, border: `1px solid ${C.border}` }}>
                    <p className="text-[17px] font-medium leading-none" style={{ color: C.text }}>{s.val}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.muted }}>{s.key}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: C.border }}>
                <span className="font-mono text-[12px]" style={{ color: C.muted }}>blox.io/atleta/tu-nombre</span>
                <span className="text-[13px] font-semibold" style={{ color: C.primary }}>Blox</span>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SPONSORS
// ─────────────────────────────────────────────────────────────────────────────
function SponsorsSection() {
  return (
    <section id="marcas" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-14 grid gap-10 lg:grid-cols-2 lg:gap-20">
          <motion.div {...fadeUp(0)}>
            <Eyebrow>Marcas partner</Eyebrow>
            <h2 className="mb-4 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]" style={{ color: C.text, letterSpacing: '-0.02em' }}>
              El sponsorship deportivo{' '}
              <span style={{ color: C.primary }}>está roto.</span>
            </h2>
            <p className="mb-4 text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
              Hoy las marcas miran seguidores. Blox las ayuda a descubrir atletas por rendimiento, disciplina y credibilidad real.
            </p>
            <p className="text-[16px] leading-[1.7]" style={{ color: C.secondary }}>
              Queremos que las oportunidades vuelvan a llegar a quienes realmente entrenan, compiten y representan el deporte todos los días.
            </p>
          </motion.div>

          <motion.div {...fadeUp(0.1)}>
            <Card className="p-7">
              <p className="mb-3 text-[13px] font-semibold" style={{ color: C.primary }}>¿Tu marca quiere llegar a estos atletas?</p>
              <h3 className="mb-3 text-[18px] font-semibold" style={{ color: C.text }}>Acceso anticipado disponible.</h3>
              <p className="mb-3 text-[14px] leading-[1.65]" style={{ color: C.secondary }}>
                Accedé al directorio de atletas de Blox — filtrado por disciplina, nivel y región. Llegá a la comunidad más comprometida del deporte funcional en LATAM.
              </p>
              <p className="mb-5 text-[13px]" style={{ color: C.muted }}>Marcas partner actuales en indumentaria, suplementación y equipamiento técnico.</p>
              <BtnPrimary href="mailto:getbloxapp@gmail.com?subject=Quiero ser marca partner de Blox Athletes">
                Quiero ser marca partner
              </BtnPrimary>
            </Card>
          </motion.div>
        </div>

        <motion.div {...fadeUp(0.1)}>
          <p className="mb-4 text-[13px] font-semibold" style={{ color: C.muted }}>Marcas que creen en el atleta real</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { name: 'Indumentaria', cat: 'Coming soon', filled: true },
              { name: 'Nutrición',    cat: 'Coming soon', filled: true },
              { name: null, filled: false },
              { name: null, filled: false },
            ].map((slot, i) => (
              <div key={i} className="flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-5 text-center" style={{ background: slot.filled ? C.greenGlow : C.surface, borderColor: slot.filled ? C.borderGreen : C.border }}>
                {slot.filled ? (
                  <>
                    <p className="text-[13px] font-semibold" style={{ color: C.text }}>{slot.name}</p>
                    <p className="text-[11px] uppercase tracking-wide" style={{ color: C.muted }}>{slot.cat}</p>
                  </>
                ) : (
                  <>
                    <p className="text-[20px] leading-none" style={{ color: C.muted }}>+</p>
                    <p className="text-[11px] uppercase tracking-wide" style={{ color: C.muted }}>Tu marca acá</p>
                  </>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HOW IT WORKS
// ─────────────────────────────────────────────────────────────────────────────
const STEPS = [
  { num: '01', title: 'Creás tu perfil',   desc: 'Nombre, disciplinas, marcas y foto. Tu URL queda reservada desde el momento uno. No hace falta tarjeta de crédito.' },
  { num: '02', title: 'Cargás tus datos',  desc: 'Tus PRs, historial de eventos y competencias. Carga manual para empezar — sincronización con tus dispositivos y apps, muy pronto.' },
  { num: '03', title: 'Compartís tu link', desc: 'blox.io/atleta/tu-nombre. En tu bio, en tu firma, en el próximo evento. Tu rendimiento, siempre disponible.' },
]

function HowSection() {
  return (
    <section id="como-funciona" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-12">
          <Eyebrow>Cómo funciona</Eyebrow>
          <h2 className="mb-3 text-[28px] font-medium leading-[1.15] sm:text-[40px] lg:text-[52px]" style={{ color: C.text, letterSpacing: '-0.02em' }}>
            Tres pasos para tener tu identidad <span style={{ color: C.primary }}>deportiva.</span>
          </h2>
          <p className="text-[16px]" style={{ color: C.secondary }}>En menos de 5 minutos. Sin complicaciones.</p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div key={s.num} {...fadeUp(i * 0.08)}>
              <Card className="relative p-7">
                <p className="mb-4 text-[40px] font-medium leading-none" style={{ color: 'rgba(255,255,255,0.07)' }}>{s.num}</p>
                <h3 className="mb-2 text-[17px] font-semibold" style={{ color: C.text }}>{s.title}</h3>
                <p className="text-[14px] leading-[1.65]" style={{ color: C.secondary }}>{s.desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CTA FINAL — verde premium, centrado
// ─────────────────────────────────────────────────────────────────────────────
function CtaSection() {
  return (
    <section
      id="reclamar-final"
      className="relative overflow-hidden px-4 py-20 sm:px-8 sm:py-28"
      style={{ background: C.primaryBtn }}
    >
      <motion.div {...fadeUp(0)} className="relative mx-auto flex max-w-[640px] flex-col items-center gap-6 text-center">
        <Eyebrow>El atleta latinoamericano se merece esto</Eyebrow>

        <h2
          className="text-[32px] font-medium leading-[1.1] text-white sm:text-[44px] md:text-[52px]"
          style={{ letterSpacing: '-0.02em' }}
        >
          Todo lo que construiste como atleta,{' '}
          <span style={{ color: 'rgba(255,255,255,0.6)' }}>en un solo lugar.</span>
        </h2>

        <p className="max-w-[480px] text-[16px] leading-[1.7]" style={{ color: 'rgba(255,255,255,0.65)' }}>
          Gratis para atletas. Porque creemos que cada deportista merece un lugar donde su historia pueda quedarse.
        </p>

        {/* URL preview */}
        <div
          className="flex items-center gap-1.5 rounded-lg px-4 py-2 font-mono text-[14px]"
          style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.6)' }}
        >
          blox.io/atleta/<span className="font-semibold text-white">tu-nombre</span>
        </div>

        <a
          href="https://athletes.getblox.io/login"
          className="flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-[15px] font-semibold transition-all hover:opacity-90 sm:w-auto"
          style={{ background: '#ffffff', color: C.primaryBtn }}
        >
          Crear mi perfil ahora <ArrowRight className="size-4 shrink-0" />
        </a>

        <div className="flex flex-col items-center gap-1.5">
          {['Sin tarjeta de crédito', 'Gratis para atletas, siempre', 'Tu URL reservada en minutos'].map((item) => (
            <p key={item} className="flex items-center gap-2 text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>
              <span className="font-semibold text-white">✓</span> {item}
            </p>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTER
// ─────────────────────────────────────────────────────────────────────────────
function AthletesFooter() {
  return (
    <footer className="border-t px-4 py-8 sm:px-8" style={{ background: C.sectionAlt, borderColor: C.border }}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label="Blox"><BloxLogo width={52} /></Link>
        <div className="flex flex-wrap gap-4 sm:gap-6">
          {[
            { label: 'Beneficios',        href: '#beneficios' },
            { label: 'Marcas',            href: '#marcas' },
            { label: 'Cómo funciona',     href: '#como-funciona' },
            { label: 'Contacto',          href: 'mailto:getbloxapp@gmail.com' },
            { label: 'Blox para Coaches', href: '/' },
          ].map((l) => (
            <a key={l.label} href={l.href} className="text-[13px] transition-colors hover:opacity-80" style={{ color: C.muted }}>{l.label}</a>
          ))}
        </div>
        <p className="text-[12px]" style={{ color: C.muted }}>© 2026 Blox. Hecho en LATAM.</p>
      </div>
    </footer>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSICIÓN FINAL
// ─────────────────────────────────────────────────────────────────────────────
export function AthletesPageClient() {
  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: C.bg, fontFamily: '"DM Sans", ui-sans-serif, sans-serif', colorScheme: 'dark' }}>
      <AthletesNav />
      <main>
        <HeroSection />
        <StatsSection />
        <FeaturesSection />
        <ThreeSidesSection />
        <PassportSection />
        <SponsorsSection />
        <HowSection />
        <CtaSection />
      </main>
      <AthletesFooter />
    </div>
  )
}
