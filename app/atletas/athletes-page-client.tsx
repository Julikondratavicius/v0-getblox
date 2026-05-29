'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  MapPin, Trophy, Zap, Award, ArrowRight,
  Medal, Link2, LayoutGrid, Users, Dumbbell,
  Handshake, Signal,
} from 'lucide-react'

// ── Animación ────────────────────────────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.5, delay, ease: 'easeOut' as const },
})

// ── Design system ────────────────────────────────────────────────────────────
const C = {
  primary:    '#2a6b4a',
  primaryDk:  '#1e5238',
  bg:         '#fafaf8',
  surface:    '#ffffff',
  sectionAlt: '#f4f3ef',
  avatarBg:   '#f4f9f4',
  text:       '#302f2b',
  secondary:  '#8f8e8b',
  muted:      '#b7b9b9',
  border:     '#edece7',
}

// ── Componentes reutilizables ────────────────────────────────────────────────
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="mb-5 inline-block rounded-[8px] px-[10px] py-[4px] text-[13px] font-semibold"
      style={{ color: C.primary, background: 'rgba(42,107,74,0.08)', border: '1px solid rgba(42,107,74,0.15)' }}
    >
      {children}
    </span>
  )
}

function BtnPrimary({ href, children, fullMobile }: { href: string; children: React.ReactNode; fullMobile?: boolean }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[14px] font-semibold text-white transition-colors hover:opacity-90 ${fullMobile ? 'w-full justify-center sm:w-auto' : ''}`}
      style={{ background: C.primary }}
    >
      {children}
    </a>
  )
}

function BtnGhost({ href, children, fullWidth }: { href: string; children: React.ReactNode; fullWidth?: boolean }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-2 rounded-2xl border px-6 py-3.5 text-[14px] font-semibold transition-colors hover:bg-[#f4f3ef] ${fullWidth ? 'w-full justify-center' : ''}`}
      style={{ borderColor: C.border, color: C.text }}
    >
      {children}
    </a>
  )
}

function Card({ children, className = '', highlight = false }: { children: React.ReactNode; className?: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-2xl border bg-white shadow-[0_1px_4px_rgba(48,47,43,0.04)] ${className}`}
      style={{ borderColor: highlight ? 'rgba(42,107,74,0.2)' : C.border, background: highlight ? 'rgba(42,107,74,0.05)' : C.surface }}
    >
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV
// ─────────────────────────────────────────────────────────────────────────────
function AthletesNav() {
  return (
    <div className="fixed left-0 right-0 top-4 z-50 flex justify-center px-4 sm:top-4">
      <nav
        className="flex w-full max-w-[700px] items-center justify-between rounded-[40px] border px-4 py-3 sm:px-5"
        style={{
          background: 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderColor: C.border,
          boxShadow: 'rgba(255,255,255,0.55) 0px 1px 0px 0px inset',
        }}
        aria-label="Blox Athletes"
      >
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold" style={{ color: C.primary }}>
          {/* Logo SVG */}
          <svg width="58" height="27" viewBox="0 0 135 63" fill="none" aria-hidden xmlns="http://www.w3.org/2000/svg">
            <g clipPath="url(#na)">
              <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill={C.primary}/>
            </g>
            <g clipPath="url(#nb)">
              <path d="M65.2 35.72c0 7.687-4.571 13.649-11.65 13.649-3.392 0-6.243-1.527-8.258-4.287v3.795H39V13.5h6.833v12.466c1.917-2.562 4.571-3.892 7.717-3.892 7.079 0 11.65 5.863 11.65 13.648Zm-7.029 0c0-5.026-2.802-7.588-6.144-7.588-3.294 0-6.145 2.513-6.145 7.49 0 4.975 2.752 7.636 6.145 7.636 3.342 0 6.144-2.612 6.144-7.538Zm18.29 13.157H69.58V13.5h6.882v35.377Zm17.728.491c-7.619 0-13.321-6.011-13.321-13.648 0-7.687 5.702-13.648 13.32-13.648 7.62 0 13.322 5.96 13.322 13.648 0 7.637-5.703 13.648-13.321 13.648Zm0-6.06c3.392 0 6.292-2.71 6.292-7.588 0-4.878-2.9-7.539-6.292-7.539-3.391 0-6.291 2.661-6.291 7.539 0 4.877 2.9 7.588 6.29 7.588Zm21.548 5.57h-7.619l8.848-13.402-8.258-12.91h7.865l5.358 9.066 5.407-9.067h7.177l-8.16 13.247 8.799 13.066h-7.767l-5.898-9.46-5.752 9.46Z" fill={C.primary}/>
            </g>
            <defs>
              <clipPath id="na"><rect width="31" height="63" fill="white"/></clipPath>
              <clipPath id="nb"><rect width="96" height="36" fill="white" transform="translate(39 13.5)"/></clipPath>
            </defs>
          </svg>
        </Link>

        <div className="flex items-center gap-3 sm:gap-6">
          <a href="#beneficios" className="hidden text-[14px] sm:block" style={{ color: C.secondary }}>Beneficios</a>
          <a href="#marcas" className="hidden text-[14px] sm:block" style={{ color: C.secondary }}>Marcas</a>
          <a href="#como-funciona" className="hidden text-[14px] sm:block" style={{ color: C.secondary }}>Cómo funciona</a>
          <a
            href="#reclamar"
            className="rounded-2xl px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:opacity-90 sm:px-4"
            style={{ background: C.primary }}
          >
            <span className="sm:hidden">Mi URL</span>
            <span className="hidden sm:inline">Reclamar mi URL</span>
          </a>
        </div>
      </nav>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO — 2 cols: texto + profile card
// ─────────────────────────────────────────────────────────────────────────────
function HeroProfileCard() {
  return (
    <Card className="p-6 sm:p-7">
      {/* Header row */}
      <div className="mb-6 flex items-center gap-4">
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
          className="shrink-0 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold"
          style={{ color: C.primary, background: 'rgba(42,107,74,0.08)', border: '1px solid rgba(42,107,74,0.15)' }}
        >
          blox.io/atleta/tu-nombre
        </span>
      </div>

      {/* Sport tags */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        {['CrossFit', 'HYROX', 'Trail Running'].map((t) => (
          <span
            key={t}
            className="rounded-[8px] px-2.5 py-1 text-[12px] font-semibold"
            style={{ color: C.secondary, background: C.sectionAlt, border: `1px solid ${C.border}` }}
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
          <div
            key={pr.label}
            className="rounded-xl p-3 text-center"
            style={{ background: C.sectionAlt, border: `1px solid ${C.border}` }}
          >
            <p className="text-[17px] font-medium leading-none" style={{ color: C.primary }}>{pr.val}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.muted }}>{pr.label}</p>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="mb-4 h-px" style={{ background: C.border }} />

      {/* Events */}
      {[
        { name: 'HYROX Buenos Aires 2025', result: '1h 12m ↑ PR' },
        { name: 'CrossFit Open 25.3',      result: 'Top 15% AR' },
        { name: 'Trail 21K Córdoba',       result: '1h 58m' },
      ].map((ev, i) => (
        <div
          key={ev.name}
          className={`flex items-center justify-between py-2 text-[14px] ${i > 0 ? 'border-t' : ''}`}
          style={{ borderColor: C.border }}
        >
          <span style={{ color: C.secondary }}>{ev.name}</span>
          <span className="font-semibold" style={{ color: C.primary }}>{ev.result}</span>
        </div>
      ))}
    </Card>
  )
}

function HeroSection() {
  return (
    <section
      id="reclamar"
      className="scroll-mt-20 px-4 pb-16 pt-28 sm:px-8 sm:pt-36 sm:pb-20"
      style={{ background: C.bg }}
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">

          {/* Izquierda */}
          <motion.div {...fadeUp(0)} className="flex flex-col">
            <Eyebrow>Blox Athletes · Ya disponible en LATAM</Eyebrow>

            <h1
              className="mb-5 text-[36px] font-medium leading-[1.12] tracking-tight sm:text-[48px] lg:text-[64px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Todo lo que entrenaste merece un lugar{' '}
              <span style={{ color: C.primary }}>propio.</span>
            </h1>

            {/* URL preview */}
            <div
              className="mb-8 inline-flex w-fit items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[13px]"
              style={{ background: C.sectionAlt, border: `1px solid ${C.border}`, color: C.secondary }}
            >
              blox.io/atleta/<span className="font-semibold" style={{ color: C.primary }}>tu-nombre</span>
            </div>

            <p className="mb-8 max-w-[480px] text-[16px] leading-[1.6]" style={{ color: C.secondary }}>
              Entrenás en serio. Pagás coach, viajás a competir, superás tus marcas.
              Pero cuando alguien te busca — no tenés nada que mostrar más que una
              historia que desaparece en 24 horas.
            </p>

            <div className="mb-4 flex w-full flex-col gap-3 sm:flex-row sm:items-center">
              <BtnPrimary href="#reclamar" fullMobile>Reclamar mi URL — Gratis</BtnPrimary>
              <BtnGhost href="#beneficios" fullWidth>Ver beneficios</BtnGhost>
            </div>

            <p className="mb-8 text-[13px]" style={{ color: C.muted }}>
              Sin tarjeta de crédito · Tu URL lista en minutos
            </p>

            {/* Stats */}
            <div
              className="flex flex-wrap gap-6 border-t pt-6 sm:gap-8"
              style={{ borderColor: C.border }}
            >
              {[
                { num: '550K+',  label: 'Atletas HYROX en 2025' },
                { num: '0',      label: 'Plataformas para ellos en LATAM' },
                { num: '100%',   label: 'Gratis para atletas' },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-[26px] font-medium leading-none" style={{ color: C.primary }}>{s.num}</p>
                  <p className="mt-1 text-[13px]" style={{ color: C.muted }}>{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Derecha — Profile Card */}
          <motion.div {...fadeUp(0.1)} className="w-full">
            <HeroProfileCard />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// SHIFT — El cambio de paradigma
// ─────────────────────────────────────────────────────────────────────────────
function ShiftSection() {
  return (
    <section id="beneficios" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">

          {/* Izquierda */}
          <motion.div {...fadeUp(0)}>
            <Eyebrow>El cambio de paradigma</Eyebrow>
            <h2
              className="mb-5 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Competís en serio.<br />Tu historial tiene que{' '}
              <span style={{ color: C.primary }}>estar a la altura.</span>
            </h2>
            <p className="mb-4 text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              CrossFit, HYROX, Trail Running, OCR, Halterofilia. Existe una generación de atletas que no son
              profesionales ni casuales. Entrenás con la disciplina de un élite, pero sin contrato, sin manager,
              sin ninguna infraestructura que te represente.
            </p>
            <p className="mb-4 text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              Cuando terminás una carrera con tu mejor tiempo, ¿qué queda? Una captura de la app oficial,
              una story que dura 24 horas. El momento pasa y no hay rastro.
            </p>
            <p className="mb-8 text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              Tu disciplina es demasiado real para vivir en formatos temporales.
            </p>

            {/* Stat block */}
            <Card className="p-6">
              <p className="text-[48px] font-medium leading-none" style={{ color: C.primary }}>550K+</p>
              <p className="mt-2 text-[14px] leading-[1.6]" style={{ color: C.secondary }}>
                atletas compitieron en HYROX solo en 2025. CrossFit, Trail y OCR multiplican eso.{' '}
                <strong style={{ color: C.text }}>Esta no es una tendencia — es una categoría nueva de atleta.</strong>
              </p>
            </Card>
          </motion.div>

          {/* Derecha — Before/After */}
          <motion.div {...fadeUp(0.1)} className="flex flex-col gap-3">
            <div
              className="rounded-2xl border p-5 sm:p-6"
              style={{ background: C.surface, borderColor: C.border }}
            >
              <p className="mb-2.5 text-[13px] font-semibold" style={{ color: C.muted }}>Hoy — sin Blox</p>
              <p className="text-[14px] leading-[1.65]" style={{ color: C.secondary }}>
                Terminás HYROX con tu mejor tiempo. Querés mostrarlo. Mandás una captura de la app oficial.
                Subís una story que desaparece. Intentás explicar qué es HYROX. El momento pasa y no queda rastro.
              </p>
            </div>
            <div
              className="rounded-2xl border p-5 sm:p-6"
              style={{ background: 'rgba(42,107,74,0.05)', borderColor: 'rgba(42,107,74,0.2)' }}
            >
              <p className="mb-2.5 text-[13px] font-semibold" style={{ color: C.primary }}>Con Blox →</p>
              <p className="text-[14px] leading-[1.65]" style={{ color: C.secondary }}>
                Tu PR queda verificado en tu perfil. Compartís un link:{' '}
                <span className="font-semibold" style={{ color: C.primary }}>blox.io/atleta/tu-nombre</span>.
                Cualquiera ve tu historial completo, tus marcas, tus eventos. Permanente. Tuyo.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FEATURES — 6 cards 3-col
// ─────────────────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Medal,    title: 'Tu ficha de competidor',  desc: 'PRs y marcas verificadas, historial de competencias completo, disciplinas activas. Un solo link para todo tu rendimiento.' },
  { icon: Link2,    title: 'URL propia permanente',    desc: 'blox.io/atleta/tu-nombre. Sin algoritmos. Sin que desaparezca a las 24 horas. Es tuya desde el momento en que la reclamás.' },
  { icon: LayoutGrid, title: 'Pasaporte de rendimiento', desc: 'Cada PR genera una imagen compartible de alto impacto — premium, limpia, hecha para mostrar sin vergüenza lo que lograste.' },
  { icon: Users,    title: 'Tu coach, verificado',     desc: 'Encontrá coaches certificados filtrados por disciplina, especialidad y precio transparente desde el primer click.' },
  { icon: Signal,   title: 'Sincronización de datos',  desc: 'Tus dispositivos y apps de entrenamiento conectados a tu perfil. Los datos llegan solos — sin copiar y pegar desde otras plataformas.' },
  { icon: Handshake, title: 'Acceso a marcas',         desc: 'Beneficios, descuentos y oportunidades de sponsors que te encuentran por tu rendimiento — no por cuántos seguidores tenés.' },
]

function FeaturesSection() {
  return (
    <section id="que-incluye" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-14 max-w-[560px]">
          <Eyebrow>Todo lo que incluye</Eyebrow>
          <h2
            className="mb-4 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Para competir{' '}
            <span style={{ color: C.primary }}>en serio.</span>
          </h2>
          <p className="text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
            Cada feature pensada para el atleta que entrena más horas de las que cualquiera imagina —
            y que se merece una plataforma que lo represente a su altura.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} {...fadeUp(i * 0.06)}>
              <Card className="p-7">
                <div
                  className="mb-4 flex size-10 items-center justify-center rounded-[10px]"
                  style={{ background: C.avatarBg }}
                >
                  <Icon className="size-5" style={{ color: C.primary }} />
                </div>
                <h3 className="mb-2 text-[18px] font-semibold" style={{ color: C.text }}>{title}</h3>
                <p className="text-[14px] leading-[1.6]" style={{ color: C.secondary }}>{desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// THREE SIDES — ecosistema atletas / marcas / coaches
// ─────────────────────────────────────────────────────────────────────────────
const SIDES = [
  {
    who: 'Para atletas',
    title: 'Tu identidad.\nTu historial.\nTu lugar.',
    highlight: true,
    items: [
      'Perfil público permanente con URL propia',
      'PRs y marcas verificadas en tiempo real',
      'Historial de competencias completo',
      'Pasaporte de rendimiento compartible',
      'Acceso a coaches certificados',
      'Beneficios de marcas por rendimiento real',
      'Siempre gratis',
    ],
    cta: null,
  },
  {
    who: 'Para marcas',
    title: 'Atletas reales.\nNo\ninfluencers.',
    highlight: false,
    items: [
      'Acceso a perfiles verificados por disciplina y región',
      'Búsqueda por rendimiento, no por seguidores',
      'Atletas con engagement auténtico y alto poder de compra',
      'Distribución de beneficios segmentada',
      'Visibilidad en la comunidad más seria de LATAM',
    ],
    cta: { label: 'Ser marca partner →', href: '#marcas' },
  },
  {
    who: 'Para coaches',
    title: 'Tus atletas,\nen un solo\nlugar.',
    highlight: false,
    items: [
      'Perfil verificado con certificaciones y logros',
      'Disciplinas y especialidades visibles para atletas',
      'Precio transparente desde el primer contacto',
      'Historial de atletas entrenados visible',
      'Métricas de progreso centralizadas',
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
          <h2
            className="mb-3 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Para todos los que hacen el{' '}
            <span style={{ color: C.primary }}>deporte real.</span>
          </h2>
          <p className="text-[16px]" style={{ color: C.secondary }}>Blox conecta atletas, marcas y coaches en un solo lugar.</p>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-3">
          {SIDES.map((s, i) => (
            <motion.div key={s.who} {...fadeUp(i * 0.08)}>
              <Card className="flex h-full flex-col p-8" highlight={s.highlight}>
                <p className="mb-1.5 text-[13px] font-semibold" style={{ color: C.primary }}>{s.who}</p>
                <h3
                  className="mb-5 text-[22px] font-semibold leading-[1.3]"
                  style={{ color: C.text }}
                >
                  {s.title.split('\n').map((line, j) => <span key={j}>{line}<br /></span>)}
                </h3>
                <ul className="flex flex-1 flex-col">
                  {s.items.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2.5 border-b py-2 text-[14px] last:border-0"
                      style={{ borderColor: C.border, color: C.secondary }}
                    >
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
// PASSPORT — tarjeta de rendimiento compartible
// ─────────────────────────────────────────────────────────────────────────────
function PassportCard() {
  return (
    <Card className="w-full max-w-[400px] p-7">
      {/* Top row */}
      <div className="mb-5 flex items-center justify-between">
        <span
          className="rounded-[8px] px-2.5 py-1 text-[13px] font-semibold"
          style={{ color: C.primary, background: 'rgba(42,107,74,0.08)', border: '1px solid rgba(42,107,74,0.15)' }}
        >
          HYROX
        </span>
        <span className="text-[13px]" style={{ color: C.muted }}>Buenos Aires · 2025</span>
      </div>

      {/* Main time */}
      <p className="mb-1 text-[52px] font-medium leading-none tracking-tight" style={{ color: C.text, letterSpacing: '-0.02em' }}>
        1:12:34
      </p>
      <p className="mb-5 text-[13px] font-semibold" style={{ color: C.primary }}>
        ↑ Nuevo PR — mejoraste 4 minutos 12 segundos
      </p>

      {/* Stats */}
      <div className="mb-5 grid grid-cols-2 gap-3">
        {[
          { val: 'Top 8%',      key: 'División' },
          { val: '247 / 3.084', key: 'Posición general' },
          { val: '−4:12',       key: 'vs PR anterior' },
          { val: '38 años',     key: 'Categoría' },
        ].map((s) => (
          <div
            key={s.key}
            className="rounded-xl p-3.5"
            style={{ background: C.sectionAlt, border: `1px solid ${C.border}` }}
          >
            <p className="text-[17px] font-medium leading-none" style={{ color: C.text }}>{s.val}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: C.muted }}>{s.key}</p>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: C.border }}>
        <span className="text-[13px]" style={{ color: C.muted }}>blox.io/atleta/tu-nombre</span>
        <span className="text-[13px] font-semibold" style={{ color: C.primary }}>Blox</span>
      </div>
    </Card>
  )
}

function PassportSection() {
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">

          {/* Texto */}
          <motion.div {...fadeUp(0)} className="flex flex-col gap-4">
            <Eyebrow>Pasaporte de rendimiento</Eyebrow>
            <h2
              className="text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Un resultado que vale la pena{' '}
              <span style={{ color: C.primary }}>mostrar.</span>
            </h2>
            <p className="text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              Cada vez que superás una marca, Blox genera una tarjeta compartible con todo lo que importa —
              tiempo, posición, evento, delta respecto a tu anterior.
            </p>
            <p className="text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              Limpia, precisa, hecha para compartir en dos segundos. Sin capturas feas, sin explicar qué app usaste.
            </p>
            <div className="mt-2">
              <BtnPrimary href="#reclamar">Crear mi perfil ahora</BtnPrimary>
            </div>
          </motion.div>

          {/* Passport card + share button */}
          <motion.div {...fadeUp(0.1)} className="flex flex-col items-center gap-4">
            <PassportCard />
            <BtnGhost href="#reclamar" fullWidth>
              Compartir resultado →
            </BtnGhost>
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

        {/* Intro 2-col */}
        <div className="mb-14 grid gap-10 lg:grid-cols-2 lg:gap-20">
          <motion.div {...fadeUp(0)}>
            <Eyebrow>Marcas partner</Eyebrow>
            <h2
              className="mb-4 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
              style={{ color: C.text, letterSpacing: '-0.02em' }}
            >
              Las marcas te ven por lo que{' '}
              <span style={{ color: C.primary }}>hacés.</span>
            </h2>
            <p className="mb-4 text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              El modelo de sponsoreo deportivo está roto. Las marcas buscan influencers con seguidores.
              Los atletas serios — que realmente usan el producto, que lo recomiendan con autoridad — quedan afuera.
            </p>
            <p className="text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
              <strong style={{ color: C.text }}>Blox invierte esa lógica.</strong> Las marcas acceden a atletas
              verificados y los atletas reciben beneficios reales por su rendimiento. Sin intermediarios.
              Sin follower count mínimo.
            </p>
          </motion.div>

          <motion.div {...fadeUp(0.1)}>
            <Card className="p-7">
              <p className="mb-3 text-[13px] font-semibold" style={{ color: C.primary }}>
                ¿Tu marca quiere llegar a estos atletas?
              </p>
              <h3 className="mb-3 text-[18px] font-semibold" style={{ color: C.text }}>
                Acceso anticipado disponible.
              </h3>
              <p className="mb-3 text-[14px] leading-[1.6]" style={{ color: C.secondary }}>
                Accedé al directorio de atletas de Blox — filtrado por disciplina, nivel y región. Llegá a la
                comunidad más comprometida del deporte funcional en LATAM.
              </p>
              <p className="mb-5 text-[13px]" style={{ color: C.muted }}>
                Marcas partner actuales en indumentaria, suplementación y equipamiento técnico.
              </p>
              <BtnPrimary href="mailto:getbloxapp@gmail.com?subject=Quiero ser marca partner de Blox Athletes">
                Quiero ser marca partner
              </BtnPrimary>
            </Card>
          </motion.div>
        </div>

        {/* Sponsor slots */}
        <motion.div {...fadeUp(0.1)}>
          <p className="mb-4 text-[13px] font-semibold" style={{ color: C.muted }}>
            Marcas que creen en el atleta real
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { name: 'Indumentaria', cat: 'Coming soon', filled: true },
              { name: 'Nutrición',    cat: 'Coming soon', filled: true },
              { name: null, cat: null, filled: false },
              { name: null, cat: null, filled: false },
            ].map((slot, i) => (
              <div
                key={i}
                className="flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-5 text-center"
                style={{
                  background: slot.filled ? 'rgba(42,107,74,0.03)' : C.surface,
                  borderColor: slot.filled ? 'rgba(42,107,74,0.2)' : C.border,
                }}
              >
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
// HOW IT WORKS — 3 pasos
// ─────────────────────────────────────────────────────────────────────────────
const STEPS = [
  { num: '01', badge: 'Gratis',                         title: 'Creás tu perfil',       desc: 'Nombre, disciplinas, marcas y foto. Tu URL queda reservada desde el momento uno. No hace falta tarjeta de crédito.' },
  { num: '02', badge: 'Manual primero, automático después', title: 'Cargás tus datos',  desc: 'Tus PRs, historial de eventos y competencias. Carga manual para empezar — sincronización con tus dispositivos y apps, muy pronto.' },
  { num: '03', badge: 'Tu URL propia',                  title: 'Compartís tu link',     desc: 'blox.io/atleta/tu-nombre. En tu bio, en tu firma, en el próximo evento. Tu rendimiento, siempre disponible.' },
]

function HowSection() {
  return (
    <section id="como-funciona" className="scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="mb-12">
          <Eyebrow>Cómo funciona</Eyebrow>
          <h2
            className="mb-3 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Tres pasos para tener tu identidad{' '}
            <span style={{ color: C.primary }}>deportiva.</span>
          </h2>
          <p className="text-[16px]" style={{ color: C.secondary }}>En menos de 5 minutos. Sin complicaciones.</p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div key={s.num} {...fadeUp(i * 0.08)}>
              <Card className="relative p-7">
                <p className="mb-4 text-[40px] font-medium leading-none" style={{ color: C.border }}>{s.num}</p>
                <span
                  className="mb-3 inline-block rounded-[8px] px-2.5 py-1 text-[13px] font-semibold"
                  style={{ color: C.primary, background: 'rgba(42,107,74,0.08)', border: '1px solid rgba(42,107,74,0.15)' }}
                >
                  {s.badge}
                </span>
                <h3 className="mb-2 text-[18px] font-semibold" style={{ color: C.text }}>{s.title}</h3>
                <p className="text-[14px] leading-[1.6]" style={{ color: C.secondary }}>{s.desc}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CTA FINAL
// ─────────────────────────────────────────────────────────────────────────────
function CtaSection() {
  return (
    <section id="reclamar-final" className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1200px]">
        <motion.div {...fadeUp(0)} className="max-w-[640px]">
          <Eyebrow>Empezá hoy</Eyebrow>
          <h2
            className="mb-4 text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[40px] lg:text-[52px]"
            style={{ color: C.text, letterSpacing: '-0.02em' }}
          >
            Reclamá tu URL.<br />
            Tu historial,{' '}
            <span style={{ color: C.primary }}>para siempre.</span>
          </h2>
          <p className="mb-8 text-[16px] leading-[1.65]" style={{ color: C.secondary }}>
            Gratis para atletas — porque el precio ya lo pagás cada día en el entrenamiento.
            El único costo es no tenerlo cuando alguien te busca.
          </p>

          {/* URL preview */}
          <div
            className="mb-7 inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-[14px]"
            style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.secondary }}
          >
            blox.io/atleta/<span className="font-semibold" style={{ color: C.primary }}>tu-nombre</span>
          </div>

          <div className="mb-6">
            <BtnPrimary href="#reclamar" fullMobile>Crear mi perfil ahora <ArrowRight className="size-4 shrink-0" /></BtnPrimary>
          </div>

          <div className="flex flex-col gap-1.5">
            {['Sin tarjeta de crédito', 'Gratis para atletas, siempre', 'Tu URL reservada en minutos'].map((item) => (
              <p key={item} className="flex items-center gap-2 text-[14px]" style={{ color: C.muted }}>
                <span className="font-semibold" style={{ color: C.primary }}>✓</span> {item}
              </p>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTER
// ─────────────────────────────────────────────────────────────────────────────
function AthletesFooter() {
  return (
    <footer
      className="border-t px-4 py-8 sm:px-8"
      style={{ background: C.sectionAlt, borderColor: C.border }}
    >
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-[15px] font-semibold" style={{ color: C.primary }}>
          Blox
        </Link>
        <div className="flex flex-wrap gap-4 sm:gap-6">
          {[
            { label: 'Beneficios',         href: '#beneficios' },
            { label: 'Marcas',             href: '#marcas' },
            { label: 'Cómo funciona',      href: '#como-funciona' },
            { label: 'Contacto',           href: 'mailto:getbloxapp@gmail.com' },
            { label: 'Blox para Coaches',  href: '/' },
          ].map((l) => (
            <a key={l.label} href={l.href} className="text-[14px] transition-colors hover:opacity-80" style={{ color: C.muted }}>
              {l.label}
            </a>
          ))}
        </div>
        <p className="text-[13px]" style={{ color: C.muted }}>© 2026 Blox. Hecho en LATAM.</p>
      </div>
    </footer>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSICIÓN FINAL
// ─────────────────────────────────────────────────────────────────────────────
export function AthletesPageClient() {
  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: C.bg, fontFamily: '"DM Sans", ui-sans-serif, sans-serif' }}>
      <AthletesNav />
      <main>
        <HeroSection />
        <ShiftSection />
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
