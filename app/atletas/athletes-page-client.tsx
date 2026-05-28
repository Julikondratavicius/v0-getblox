'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  MapPin, Trophy, Zap, Star, Link2, Users, TrendingUp, Award,
  ShoppingBag, Dumbbell, Ticket, Package, ArrowRight, Activity,
  Target, CheckCircle2, Sparkles,
} from 'lucide-react'

// ── Animación utilitaria ──────────────────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

// ── Colores del design system ─────────────────────────────────────────────────
const C = {
  primary:     '#2a6b4a',
  primaryDark: '#1e5238',
  bg:          '#fafaf8',
  surface:     '#ffffff',
  sectionAlt:  '#f4f3ef',
  avatarBg:    '#f4f9f4',
  muted:       '#8f8e8b',
  border:      '#edece7',
  textPrimary: '#302f2b',
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV
// ─────────────────────────────────────────────────────────────────────────────
function AthletesNav() {
  return (
    <nav
      className="fixed left-1/2 top-4 z-50 flex w-[720px] max-w-[calc(100%-1rem)] -translate-x-1/2 items-center justify-between rounded-[40px] border px-4 py-2.5 sm:top-5 sm:px-7"
      style={{
        background: 'rgba(255,255,255,0.88)',
        backdropFilter: 'blur(16px) saturate(1.1)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.1)',
        borderColor: C.border,
        boxShadow: 'rgba(255,255,255,0.55) 0px 1px 0px 0px inset',
      }}
      aria-label="Blox Athletes"
    >
      {/* Logo + badge */}
      <Link href="/" className="flex items-center gap-2">
        {/* Logo SVG inline (mismo que public/logo-blox.svg, escala 72px ancho) */}
        <svg width="72" height="34" viewBox="0 0 135 63" fill="none" aria-label="Blox" xmlns="http://www.w3.org/2000/svg">
          <g clipPath="url(#a)">
            <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill={C.primary}/>
          </g>
          <g clipPath="url(#b)">
            <path d="M65.2 35.72c0 7.687-4.571 13.649-11.65 13.649-3.392 0-6.243-1.527-8.258-4.287v3.795H39V13.5h6.833v12.466c1.917-2.562 4.571-3.892 7.717-3.892 7.079 0 11.65 5.863 11.65 13.648Zm-7.029 0c0-5.026-2.802-7.588-6.144-7.588-3.294 0-6.145 2.513-6.145 7.49 0 4.975 2.752 7.636 6.145 7.636 3.342 0 6.144-2.612 6.144-7.538Zm18.29 13.157H69.58V13.5h6.882v35.377Zm17.728.491c-7.619 0-13.321-6.011-13.321-13.648 0-7.687 5.702-13.648 13.32-13.648 7.62 0 13.322 5.96 13.322 13.648 0 7.637-5.703 13.648-13.321 13.648Zm0-6.06c3.392 0 6.292-2.71 6.292-7.588 0-4.878-2.9-7.539-6.292-7.539-3.391 0-6.291 2.661-6.291 7.539 0 4.877 2.9 7.588 6.29 7.588Zm21.548 5.57h-7.619l8.848-13.402-8.258-12.91h7.865l5.358 9.066 5.407-9.067h7.177l-8.16 13.247 8.799 13.066h-7.767l-5.898-9.46-5.752 9.46Z" fill={C.primary}/>
          </g>
          <defs>
            <clipPath id="a"><rect width="31" height="63" fill="white"/></clipPath>
            <clipPath id="b"><rect width="96" height="36" fill="white" transform="translate(39 13.5)"/></clipPath>
          </defs>
        </svg>
        <span
          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{ background: C.avatarBg, color: C.muted, border: `1px solid ${C.border}` }}
        >
          Athletes
        </span>
      </Link>

      {/* Links */}
      <div className="flex items-center gap-2 sm:gap-4">
        <a
          href="#beneficios"
          className="hidden text-[13px] font-medium sm:block"
          style={{ color: C.textPrimary }}
        >
          Beneficios
        </a>
        <a
          href="#como-funciona"
          className="hidden text-[13px] font-medium sm:block"
          style={{ color: C.textPrimary }}
        >
          Cómo funciona
        </a>
        <a
          href="#reclamar"
          className="rounded-2xl px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:opacity-90 sm:px-4 sm:text-[13px]"
          style={{ background: C.primary }}
        >
          <span className="sm:hidden">Mi URL</span>
          <span className="hidden sm:inline">Reclamar mi URL</span>
        </a>
      </div>
    </nav>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO
// ─────────────────────────────────────────────────────────────────────────────
function HeroSection() {
  return (
    <section
      id="reclamar"
      className="scroll-mt-20 px-4 pb-0 pt-24 sm:px-8 sm:pt-36"
      style={{ background: C.bg }}
    >
      <div className="mx-auto flex max-w-[800px] flex-col items-center gap-6 text-center">

        {/* Eyebrow pill */}
        <motion.div
          {...fadeUp(0)}
          className="flex items-center gap-2 rounded-full px-4 py-1.5"
          style={{
            background: C.avatarBg,
            border: `1px solid rgba(42,107,74,0.15)`,
          }}
        >
          {/* Animated dot */}
          <span className="relative flex size-2">
            <span
              className="absolute inline-flex size-full animate-ping rounded-full opacity-75"
              style={{ background: C.primary }}
            />
            <span className="relative inline-flex size-2 rounded-full" style={{ background: C.primary }} />
          </span>
          <span className="text-[13px] font-semibold" style={{ color: C.primary }}>
            Blox for Athletes — Ya disponible
          </span>
        </motion.div>

        {/* H1 */}
        <motion.h1
          {...fadeUp(0.08)}
          className="text-[36px] font-medium leading-[1.12] sm:text-[52px] md:text-[64px]"
          style={{ color: C.textPrimary }}
        >
          Dejá de esconder tus logros en historias de{' '}
          <span style={{ color: C.primary }}>24 horas.</span>
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          {...fadeUp(0.14)}
          className="max-w-[560px] text-[16px] leading-[1.65] sm:text-[18px]"
          style={{ color: C.muted }}
        >
          Creá tu perfil de atleta en Blox. El espacio donde vive tu rendimiento,
          tus marcas verificadas y tu identidad deportiva.
        </motion.p>

        {/* CTAs */}
        <motion.div {...fadeUp(0.2)} className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center sm:w-auto">
          <a
            href="#reclamar"
            className="flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 sm:py-3"
            style={{ background: C.primary }}
          >
            Reclamar mi URL de Atleta <ArrowRight className="size-4 shrink-0" />
          </a>
          <a
            href="#beneficios"
            className="flex items-center justify-center gap-2 rounded-2xl border px-6 py-3.5 text-[14px] font-semibold transition-colors hover:bg-[#f4f3ef] sm:py-3"
            style={{ borderColor: C.border, color: C.textPrimary }}
          >
            Ver beneficios
          </a>
        </motion.div>

        {/* URL preview */}
        <motion.div
          {...fadeUp(0.26)}
          className="flex flex-wrap items-center justify-center gap-2 text-[13px]"
          style={{ color: C.muted }}
        >
          <span>Tu perfil:</span>
          <code
            className="max-w-full break-all rounded-lg px-3 py-1 font-mono text-[12px] font-medium"
            style={{ background: C.sectionAlt, color: C.primary }}
          >
            blox.io/atleta/tu-nombre
          </code>
        </motion.div>
      </div>

      {/* Hero Preview */}
      <HeroPreview />
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO PREVIEW — mini athlete card + activity feed
// ─────────────────────────────────────────────────────────────────────────────
function HeroPreview() {
  const feed = [
    { text: 'terminó HYROX Buenos Aires', badge: 'PR ↑', badgeColor: C.primary },
    { text: 'asignó nuevo coach', badge: 'Nuevo', badgeColor: '#6366f1' },
    { text: 'actualizó sus PRs de temporada', badge: 'Actualizado', badgeColor: '#0ea5e9' },
    { text: 'desbloqueó sponsorship de indumentaria', badge: '✓ Sponsor', badgeColor: '#16a34a' },
  ]

  return (
    <motion.div
      {...fadeUp(0.32)}
      className="mx-auto mt-10 max-w-[900px] overflow-hidden rounded-t-[16px] px-4 pb-0 sm:mt-14 sm:rounded-t-[20px] sm:px-8"
      style={{ background: C.sectionAlt }}
    >
      <div className="grid gap-5 py-7 sm:grid-cols-2 sm:gap-8 sm:py-10">

        {/* Columna izquierda — Mini Athlete Card */}
        <div className="overflow-hidden rounded-2xl border bg-white" style={{ borderColor: C.border }}>
          {/* Header verde */}
          <div className="px-5 py-4" style={{ background: C.primary }}>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {['CrossFit', 'HYROX', 'Trail'].map((s) => (
                <span
                  key={s}
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}
                >
                  {s}
                </span>
              ))}
            </div>
            <p className="text-[18px] font-semibold text-white">Tu nombre</p>
            <p className="flex items-center gap-1 text-[12px]" style={{ color: 'rgba(255,255,255,0.75)' }}>
              <MapPin className="size-3" /> Tu ubicación
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 divide-x border-b" style={{ borderColor: C.border }}>
            {[
              { label: 'Deportes', val: '3' },
              { label: 'Eventos', val: '12' },
              { label: 'Rating', val: '94' },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center py-3">
                <span className="text-[20px] font-semibold" style={{ color: C.textPrimary }}>{s.val}</span>
                <span className="text-[11px]" style={{ color: C.muted }}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* PRs */}
          <div className="flex flex-col gap-2 px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: C.muted }}>Marcas personales</p>
            {[
              { name: 'Back Squat', val: '140 kg' },
              { name: 'HYROX', val: '1h 12m' },
              { name: 'Trail 21K', val: '1h 58m' },
            ].map((pr) => (
              <div key={pr.name} className="flex items-center justify-between">
                <span className="text-[13px]" style={{ color: C.textPrimary }}>{pr.name}</span>
                <span className="text-[13px] font-semibold" style={{ color: C.primary }}>{pr.val}</span>
              </div>
            ))}
          </div>

          {/* Footer URL */}
          <div className="border-t px-5 py-3" style={{ background: C.avatarBg, borderColor: C.border }}>
            <span className="font-mono text-[11px] font-medium" style={{ color: C.primary }}>
              blox.io/atleta/tu-nombre
            </span>
          </div>
        </div>

        {/* Columna derecha — Activity Feed */}
        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: C.muted }}>Actividad reciente</p>
          {feed.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3"
              style={{ borderColor: C.border }}
            >
              {/* Avatar placeholder */}
              <div
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: C.avatarBg, color: C.primary }}
              >
                A
              </div>
              <p className="min-w-0 flex-1 text-[13px] leading-[1.4]" style={{ color: C.textPrimary }}>
                <span className="font-semibold">Atleta</span> {item.text}
              </p>
              <span
                className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                style={{ background: item.badgeColor }}
              >
                {item.badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MANIFIESTO
// ─────────────────────────────────────────────────────────────────────────────
const SPORTS = [
  'CrossFit','HYROX','Trail Running','Triatlón','Maratón','OCR',
  'Natación','Ciclismo','Halterofilia','Rugby','Funcional','Remo ergómetro',
]

function ManifiestoSection() {
  return (
    <section className="px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[680px]">

        {/* Section label */}
        <motion.div {...fadeUp(0)} className="mb-8 flex items-center gap-4">
          <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
            El cambio de paradigma
          </span>
          <div className="h-px flex-1" style={{ background: C.border }} />
        </motion.div>

        {/* Párrafo 1 */}
        <motion.p {...fadeUp(0.05)} className="mb-6 text-[17px] leading-[1.7]" style={{ color: C.muted }}>
          Corrés, levantás, competís. Pero cuando alguien te pregunta por tu vida deportiva —
          o te quiere buscar — tenés que mandarle una captura de pantalla de Strava,
          un PDF viejo o decirle{' '}
          <em>"mirá mis destacadas de Instagram".</em>
        </motion.p>

        {/* Pull quote */}
        <motion.blockquote
          {...fadeUp(0.1)}
          className="mb-6 rounded-r-xl py-4 pl-5 pr-4 text-[20px] font-medium leading-[1.45] sm:text-[22px]"
          style={{
            borderLeft: `3px solid ${C.primary}`,
            background: C.avatarBg,
            color: C.textPrimary,
          }}
        >
          "Tu disciplina es demasiado real para vivir en formatos temporales."
        </motion.blockquote>

        {/* Párrafo 2 */}
        <motion.p {...fadeUp(0.15)} className="mb-10 text-[17px] leading-[1.7]" style={{ color: C.muted }}>
          Nació una nueva generación de atletas que no buscan likes.{' '}
          <strong style={{ color: C.textPrimary }}>Buscan rendimiento.</strong>
        </motion.p>

        {/* Chips deportes */}
        <motion.div {...fadeUp(0.2)} className="mb-10 flex flex-wrap gap-2">
          {SPORTS.map((s) => (
            <span
              key={s}
              className="rounded-[8px] px-3 py-1 text-[13px] font-semibold"
              style={{
                background: 'rgba(42,107,74,0.08)',
                border: '1px solid rgba(42,107,74,0.15)',
                color: C.primary,
              }}
            >
              {s}
            </span>
          ))}
        </motion.div>

        {/* Headline grande */}
        <motion.h2
          {...fadeUp(0.25)}
          className="text-[28px] font-medium leading-[1.25] sm:text-[36px]"
          style={{ color: C.textPrimary }}
        >
          Blox Athletes es su nuevo hogar digital.
        </motion.h2>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PILLARS — 3 cards
// ─────────────────────────────────────────────────────────────────────────────
const PILLARS = [
  {
    num: '01',
    title: 'Tu ficha de competidor',
    items: [
      'PRs y marcas sincronizados en tiempo real',
      'Historial de competencias verificado',
      'Un solo link para todo tu rendimiento',
    ],
  },
  {
    num: '02',
    title: 'Tu coach, con criterio',
    items: [
      'Filtros por disciplina y especialidad',
      'Precio transparente desde el primer click',
      'Certificaciones y logros verificados',
    ],
  },
  {
    num: '03',
    title: 'Las marcas te ven por lo que hacés',
    items: [
      'Descuentos en indumentaria técnica',
      'Inscripciones anticipadas a eventos',
      'Sponsors por disciplina, no por seguidores',
    ],
  },
]

function PillarsSection() {
  return (
    <section id="beneficios" className="scroll-mt-20 px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1100px]">

        {/* Header */}
        <motion.div {...fadeUp(0)} className="mb-12 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Target className="size-4" style={{ color: C.primary }} />
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
              Para competir en serio
            </span>
          </div>
          <h2 className="text-[28px] font-medium leading-[1.2] sm:text-[40px] md:text-[52px]" style={{ color: C.textPrimary }}>
            Todo lo que necesitás para{' '}
            <span style={{ color: C.primary }}>competir en serio.</span>
          </h2>
        </motion.div>

        {/* Cards grid */}
        <div className="grid gap-5 sm:grid-cols-3">
          {PILLARS.map((p, i) => (
            <motion.div
              key={p.num}
              {...fadeUp(i * 0.08)}
              className="flex flex-col gap-5 rounded-2xl border bg-white p-6"
              style={{ borderColor: C.border }}
            >
              {/* Número + línea */}
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-semibold" style={{ color: C.primary }}>{p.num}</span>
                <div className="h-px flex-1" style={{ background: C.border }} />
              </div>

              <h3 className="text-[18px] font-semibold leading-[1.3]" style={{ color: C.textPrimary }}>
                {p.title}
              </h3>

              <ul className="flex flex-col gap-2">
                {p.items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13px]" style={{ color: C.muted }}>
                    <span className="mt-0.5 shrink-0 font-semibold" style={{ color: C.primary }}>→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROFILE DEMO
// ─────────────────────────────────────────────────────────────────────────────
function ProfileDemoSection() {
  const achievements = [
    { icon: Trophy, text: 'Top 3 — HYROX Buenos Aires 2024' },
    { icon: Award,  text: 'Campeón Regional CrossFit Open 2023' },
    { icon: Zap,    text: 'Record Personal Trail 50K — 4h 22m' },
  ]

  return (
    <section className="px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.bg }}>
      <div className="mx-auto grid max-w-[1100px] items-center gap-12 lg:grid-cols-2 lg:gap-20">

        {/* Texto izquierda */}
        <motion.div {...fadeUp(0)} className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Link2 className="size-4" style={{ color: C.primary }} />
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
              Tu perfil de atleta
            </span>
          </div>
          <h2 className="text-[28px] font-medium leading-[1.2] sm:text-[40px] md:text-[48px]" style={{ color: C.textPrimary }}>
            Un link que vale más que{' '}
            <span style={{ color: C.primary }}>mil stories.</span>
          </h2>
          <p className="text-[16px] leading-[1.65]" style={{ color: C.muted }}>
            Tu perfil de Blox Athletes reúne en un solo lugar todo lo que sos como competidor.
            PRs verificados, historial de eventos, disciplinas y el link directo para compartirlo
            en dos segundos.
          </p>
          <p className="text-[16px] leading-[1.65]" style={{ color: C.muted }}>
            No más capturas de pantalla. No más "buscame en Instagram". Un link, toda tu carrera.
          </p>
          <a
            href="#reclamar"
            className="inline-flex w-fit items-center gap-2 rounded-2xl px-6 py-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: C.primary }}
          >
            Crear mi perfil ahora <ArrowRight className="size-4" />
          </a>
        </motion.div>

        {/* Athlete card derecha */}
        <motion.div {...fadeUp(0.12)} className="w-full sm:mx-auto sm:max-w-[360px]">
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm" style={{ borderColor: C.border }}>
            {/* Header */}
            <div className="px-6 py-5" style={{ background: C.primary }}>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {['CrossFit','Trail Running','Halterofilia'].map((s) => (
                  <span
                    key={s}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}
                  >
                    {s}
                  </span>
                ))}
              </div>
              <p className="text-[20px] font-semibold text-white">Tu nombre</p>
              <p className="flex items-center gap-1 text-[12px]" style={{ color: 'rgba(255,255,255,0.75)' }}>
                <MapPin className="size-3" /> Tu ubicación
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 divide-x border-b" style={{ borderColor: C.border }}>
              {[
                { label: 'Deportes', val: '6+' },
                { label: 'Sudamericano', val: '1°' },
                { label: 'Años activa', val: '30+' },
              ].map((s) => (
                <div key={s.label} className="flex flex-col items-center py-3">
                  <span className="text-[18px] font-semibold" style={{ color: C.textPrimary }}>{s.val}</span>
                  <span className="text-[11px]" style={{ color: C.muted }}>{s.label}</span>
                </div>
              ))}
            </div>

            {/* Logros */}
            <div className="flex flex-col gap-3 px-6 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: C.muted }}>
                Logros destacados
              </p>
              {achievements.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg" style={{ background: C.avatarBg }}>
                    <Icon className="size-3.5" style={{ color: C.primary }} />
                  </div>
                  <span className="text-[13px]" style={{ color: C.textPrimary }}>{text}</span>
                </div>
              ))}
            </div>

            {/* Footer URL */}
            <div className="border-t px-6 py-3" style={{ background: C.avatarBg, borderColor: C.border }}>
              <span className="font-mono text-[11px] font-medium" style={{ color: C.primary }}>
                blox.io/atleta/tu-nombre
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BRANDS — 4 cards 2x2
// ─────────────────────────────────────────────────────────────────────────────
const BRANDS = [
  {
    icon: ShoppingBag,
    title: 'Indumentaria y calzado',
    desc: 'Descuentos exclusivos en marcas técnicas para tu disciplina. Equipate mejor, entrená mejor.',
  },
  {
    icon: Package,
    title: 'Suplementación deportiva',
    desc: 'Acceso a productos de rendimiento con precios de atleta. Directo de las marcas, sin intermediarios.',
  },
  {
    icon: Dumbbell,
    title: 'Equipamiento técnico',
    desc: 'Cinturones, barras, calzado especializado y más. Las marcas que saben lo que usás.',
  },
  {
    icon: Ticket,
    title: 'Entradas y experiencias',
    desc: 'Inscripciones anticipadas a eventos, acceso early bird y experiencias exclusivas de competición.',
  },
]

function BrandsSection() {
  return (
    <section className="px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[1100px]">
        <motion.div {...fadeUp(0)} className="mb-12 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="size-4" style={{ color: C.primary }} />
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
              Beneficios para atletas
            </span>
          </div>
          <h2 className="text-[28px] font-medium leading-[1.2] sm:text-[40px]" style={{ color: C.textPrimary }}>
            Las marcas te ven por{' '}
            <span style={{ color: C.primary }}>lo que hacés.</span>
          </h2>
          <p className="max-w-[480px] text-[16px] leading-[1.65]" style={{ color: C.muted }}>
            No por tus seguidores. Tu rendimiento es tu mejor carta de presentación.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2">
          {BRANDS.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              {...fadeUp(i * 0.07)}
              className="flex gap-4 rounded-2xl border bg-white p-5"
              style={{ borderColor: C.border }}
            >
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: C.avatarBg }}
              >
                <Icon className="size-5" style={{ color: C.primary }} />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[15px] font-semibold" style={{ color: C.textPrimary }}>{title}</h3>
                <p className="text-[13px] leading-[1.6]" style={{ color: C.muted }}>{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// VIRAL — 3 cards
// ─────────────────────────────────────────────────────────────────────────────
const VIRAL_CARDS = [
  {
    icon: Activity,
    title: 'El Pasaporte Deportivo',
    desc: 'Cuando lográs un PR, Blox genera una imagen compartible como el Wrapped de Spotify pero de rendimiento. Cuando los demás la ven, quieren su propia tarjeta.',
  },
  {
    icon: Users,
    title: 'El badge en eventos',
    desc: 'Al competir en un evento, ves quiénes de tu comunidad también compiten. "Todos del box ya están anotados — ¿por qué yo no estoy ahí?"',
  },
  {
    icon: Star,
    title: 'El aval del coach',
    desc: 'Los mejores coaches piden a sus atletas tener perfil en Blox para ver métricas en un solo lugar. Pertenecer al equipo de ese coach significa estar en Blox.',
  },
]

function ViralSection() {
  return (
    <section className="px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.bg }}>
      <div className="mx-auto max-w-[1100px]">
        <motion.div {...fadeUp(0)} className="mb-12 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="size-4" style={{ color: C.primary }} />
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
              Cómo crece la comunidad
            </span>
          </div>
          <h2 className="text-[28px] font-medium leading-[1.2] sm:text-[40px]" style={{ color: C.textPrimary }}>
            Los atletas son el motor{' '}
            <span style={{ color: C.primary }}>de distribución.</span>
          </h2>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-3">
          {VIRAL_CARDS.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              {...fadeUp(i * 0.08)}
              className="flex flex-col gap-4 rounded-2xl border bg-white p-6"
              style={{ borderColor: C.border }}
            >
              <div
                className="flex size-10 items-center justify-center rounded-xl"
                style={{ background: C.avatarBg }}
              >
                <Icon className="size-5" style={{ color: C.primary }} />
              </div>
              <h3 className="text-[17px] font-semibold" style={{ color: C.textPrimary }}>{title}</h3>
              <p className="text-[14px] leading-[1.65]" style={{ color: C.muted }}>{desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// STEPS — 3 pasos
// ─────────────────────────────────────────────────────────────────────────────
const STEPS = [
  {
    num: '01',
    badge: 'Gratis',
    badgeColor: C.primary,
    title: 'Creás tu perfil',
    desc: 'En menos de 5 minutos. Nombre, disciplinas, marcas y foto. Tu URL queda reservada desde el momento uno.',
  },
  {
    num: '02',
    badge: 'Automático',
    badgeColor: '#6366f1',
    title: 'Conectás tus dispositivos',
    desc: 'Garmin, Polar, Strava, Concept2 — tus datos llegan solos. Sin copiar y pegar tiempos desde otras apps.',
  },
  {
    num: '03',
    badge: 'Tu URL propia',
    badgeColor: '#0ea5e9',
    title: 'Compartís tu link',
    desc: 'blox.io/atleta/tu-nombre. Un link en tu bio, en tu firma de email, en el próximo evento. Tu rendimiento, siempre disponible.',
  },
]

function StepsSection() {
  return (
    <section id="como-funciona" className="scroll-mt-20 px-4 py-14 sm:px-8 sm:py-20" style={{ background: C.sectionAlt }}>
      <div className="mx-auto max-w-[720px]">

        <motion.div {...fadeUp(0)} className="mb-12 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-4" style={{ color: C.primary }} />
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: C.primary }}>
              Cómo funciona
            </span>
          </div>
          <h2 className="text-[28px] font-medium leading-[1.2] sm:text-[40px]" style={{ color: C.textPrimary }}>
            Tres pasos para tener{' '}
            <span style={{ color: C.primary }}>tu identidad deportiva.</span>
          </h2>
        </motion.div>

        <div className="flex flex-col">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.num}
              {...fadeUp(i * 0.09)}
              className={`flex gap-5 py-7 ${i < STEPS.length - 1 ? 'border-b' : ''}`}
              style={{ borderColor: C.border }}
            >
              {/* Círculo número */}
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
                style={{ background: C.avatarBg, color: C.primary }}
              >
                {step.num}
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                    style={{ background: step.badgeColor }}
                  >
                    {step.badge}
                  </span>
                </div>
                <h3 className="text-[17px] font-semibold" style={{ color: C.textPrimary }}>{step.title}</h3>
                <p className="text-[14px] leading-[1.65]" style={{ color: C.muted }}>{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// QUOTE
// ─────────────────────────────────────────────────────────────────────────────
function QuoteSection() {
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.bg }}>
      <motion.div {...fadeUp(0)} className="mx-auto max-w-[720px] text-center">
        <p className="mb-4 text-[26px] font-medium leading-[1.35] sm:text-[32px]" style={{ color: C.textPrimary }}>
          "Sos lo que hacés cuando nadie te está mirando."
        </p>
        <p className="text-[15px] font-semibold" style={{ color: C.muted }}>
          Blox Athletes — Para el atleta que va en serio.
        </p>
      </motion.div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CTA FINAL
// ─────────────────────────────────────────────────────────────────────────────
function CtaFinalSection() {
  return (
    <section className="px-4 py-16 sm:px-8 sm:py-24" style={{ background: C.primary }}>
      <motion.div {...fadeUp(0)} className="mx-auto flex max-w-[640px] flex-col items-center gap-6 text-center">
        <h2 className="text-[32px] font-medium leading-[1.2] text-white sm:text-[44px] md:text-[52px]">
          El atleta latinoamericano se merece esto.
        </h2>
        <p className="max-w-[480px] text-[16px] leading-[1.65]" style={{ color: 'rgba(255,255,255,0.65)' }}>
          Blox es gratis para los atletas, porque el precio ya lo pagás cada día en el entrenamiento.
        </p>
        <a
          href="#reclamar"
          className="flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-[15px] font-semibold transition-opacity hover:opacity-90 sm:w-auto"
          style={{ background: C.surface, color: C.primary }}
        >
          Empezar mi Perfil Ahora <ArrowRight className="size-4 shrink-0" />
        </a>
        <p className="text-[12px]" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Sin tarjeta de crédito · Para siempre gratis · Tu URL en minutos
        </p>
      </motion.div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTER — custom para /atletas (sin "Directorio de eventos")
// ─────────────────────────────────────────────────────────────────────────────
function AthletesFooter() {
  return (
    <footer className="px-4 pb-8 pt-16 sm:px-8" style={{ background: C.sectionAlt, borderTop: `1px solid ${C.border}` }}>
      <div className="mx-auto flex max-w-[1100px] flex-col gap-10">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          {/* Marca */}
          <div className="flex flex-col gap-2">
            <Link href="/" className="inline-flex">
              <svg width="72" height="34" viewBox="0 0 135 63" fill="none" aria-label="Blox" xmlns="http://www.w3.org/2000/svg">
                <g clipPath="url(#fa)">
                  <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill={C.primary}/>
                </g>
                <g clipPath="url(#fb)">
                  <path d="M65.2 35.72c0 7.687-4.571 13.649-11.65 13.649-3.392 0-6.243-1.527-8.258-4.287v3.795H39V13.5h6.833v12.466c1.917-2.562 4.571-3.892 7.717-3.892 7.079 0 11.65 5.863 11.65 13.648Zm-7.029 0c0-5.026-2.802-7.588-6.144-7.588-3.294 0-6.145 2.513-6.145 7.49 0 4.975 2.752 7.636 6.145 7.636 3.342 0 6.144-2.612 6.144-7.538Zm18.29 13.157H69.58V13.5h6.882v35.377Zm17.728.491c-7.619 0-13.321-6.011-13.321-13.648 0-7.687 5.702-13.648 13.32-13.648 7.62 0 13.322 5.96 13.322 13.648 0 7.637-5.703 13.648-13.321 13.648Zm0-6.06c3.392 0 6.292-2.71 6.292-7.588 0-4.878-2.9-7.539-6.292-7.539-3.391 0-6.291 2.661-6.291 7.539 0 4.877 2.9 7.588 6.29 7.588Zm21.548 5.57h-7.619l8.848-13.402-8.258-12.91h7.865l5.358 9.066 5.407-9.067h7.177l-8.16 13.247 8.799 13.066h-7.767l-5.898-9.46-5.752 9.46Z" fill={C.primary}/>
                </g>
                <defs>
                  <clipPath id="fa"><rect width="31" height="63" fill="white"/></clipPath>
                  <clipPath id="fb"><rect width="96" height="36" fill="white" transform="translate(39 13.5)"/></clipPath>
                </defs>
              </svg>
            </Link>
            <p className="max-w-[180px] text-[12px] leading-[1.65]" style={{ color: C.muted }}>
              El hogar digital del atleta latinoamericano.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-10">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: C.muted }}>Athletes</p>
              <ul className="flex flex-col gap-2">
                {[
                  { label: 'Beneficios', href: '#beneficios' },
                  { label: 'Cómo funciona', href: '#como-funciona' },
                  { label: 'Reclamar mi URL', href: '#reclamar' },
                ].map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-[13px] font-medium hover:opacity-80" style={{ color: C.muted }}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: C.muted }}>Blox</p>
              <ul className="flex flex-col gap-2">
                {[
                  { label: 'Blox para Coaches', href: '/' },
                  { label: 'Contacto', href: 'mailto:getbloxapp@gmail.com' },
                ].map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-[13px] font-medium hover:opacity-80" style={{ color: C.muted }}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="flex flex-col gap-2 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: C.border }}
        >
          <p className="font-mono text-[11px]" style={{ color: C.muted }}>
            © 2026 Blox. Todos los derechos reservados.
          </p>
          <p className="text-[11px]" style={{ color: C.muted }}>
            Hecho en LATAM por{' '}
            <a
              href="https://bunny-labs-web.vercel.app/studio"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium transition-colors hover:opacity-80"
              style={{ color: C.textPrimary }}
            >
              BunnyStudio
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSICIÓN FINAL
// ─────────────────────────────────────────────────────────────────────────────
export function AthletesPageClient() {
  return (
    <div className="min-h-screen" style={{ background: C.bg, fontFamily: '"DM Sans", ui-sans-serif, sans-serif' }}>
      <AthletesNav />
      <main>
        <HeroSection />
        <ManifiestoSection />
        <PillarsSection />
        <ProfileDemoSection />
        <BrandsSection />
        <ViralSection />
        <StepsSection />
        <QuoteSection />
        <CtaFinalSection />
      </main>
      <AthletesFooter />
    </div>
  )
}
