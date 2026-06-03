'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Bell, CheckCircle, TrendingUp } from 'lucide-react'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

// ── Mockup: Routine Builder ──────────────────────────────────────────────────

function RoutineMockup({ isDark }: { isDark: boolean }) {
  const bg      = isDark ? '#161614' : '#ffffff'
  const surf    = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)'
  const border  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const text    = isDark ? '#F0F2EF' : '#0f1f12'
  const muted   = isDark ? '#a0a89e' : '#6b7280'
  const accent  = isDark ? '#4db87a' : '#2a6b4a'
  const accentBg = 'rgba(42,107,74,0.10)'

  const exercises = [
    { name: 'Back Squat',   sets: '4×8',  load: '75% 1RM', rpe: 'RPE 7' },
    { name: 'Romanian DL',  sets: '3×10', load: '60 kg',   rpe: 'RPE 6' },
    { name: 'Leg Press',    sets: '3×12', load: '100 kg',  rpe: 'RPE 7' },
  ]

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <motion.div
        className="rounded-2xl border shadow-2xl"
        style={{ background: bg, borderColor: border }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: border }}>
          <div>
            <p className="text-[13px] font-semibold" style={{ color: text }}>Rutina — Tren Inferior A</p>
            <p className="text-[11px]" style={{ color: muted }}>Martina López · Lun/Mié/Vie</p>
          </div>
          <div className="rounded-lg px-2.5 py-1 text-[11px] font-semibold" style={{ background: accentBg, color: accent }}>
            3 ejercicios
          </div>
        </div>

        <div className="space-y-2 p-4">
          {exercises.map((ex, i) => (
            <motion.div
              key={ex.name}
              className="rounded-xl px-4 py-3"
              style={{ background: surf, border: `1px solid ${border}` }}
              initial={{ opacity: 0, x: 8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.25 + i * 0.07, duration: 0.4 }}
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold" style={{ color: text }}>{ex.name}</p>
                <span className="text-[11px] font-semibold" style={{ color: accent }}>{ex.rpe}</span>
              </div>
              <div className="mt-1 flex gap-3">
                <span className="text-[12px]" style={{ color: muted }}>{ex.sets}</span>
                <span className="text-[12px]" style={{ color: muted }}>·</span>
                <span className="text-[12px]" style={{ color: muted }}>{ex.load}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex gap-2 border-t px-4 py-3" style={{ borderColor: border }}>
          <div className="flex-1 rounded-xl py-2 text-center text-[12px] font-semibold" style={{ background: accentBg, color: accent }}>
            Vista previa alumno
          </div>
          <div className="flex-1 rounded-xl bg-[#2a6b4a] py-2 text-center text-[12px] font-semibold text-white">
            Enviar por WhatsApp
          </div>
        </div>
      </motion.div>

      {/* Badge flotante — sólo sm+ */}
      <motion.div
        className="absolute -left-4 -top-4 hidden rounded-2xl border px-3.5 py-2.5 shadow-xl sm:-left-8 sm:block"
        style={{ background: isDark ? '#1e1e1b' : '#ffffff', borderColor: border }}
        initial={{ opacity: 0, x: -12, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.55, duration: 0.5, ease: 'easeOut' }}
      >
        <p className="text-[12px] font-semibold" style={{ color: text }}>Creada en 4 min</p>
        <p className="text-[11px]" style={{ color: muted }}>desde el celu ✓</p>
      </motion.div>
    </div>
  )
}

// ── Mockup: Seguimiento / RPE ────────────────────────────────────────────────

function TrackingMockup({ isDark }: { isDark: boolean }) {
  const bg      = isDark ? '#161614' : '#ffffff'
  const surf    = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)'
  const border  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const text    = isDark ? '#F0F2EF' : '#0f1f12'
  const muted   = isDark ? '#a0a89e' : '#6b7280'
  const accent  = isDark ? '#4db87a' : '#2a6b4a'
  const accentBg = 'rgba(42,107,74,0.10)'

  const clients = [
    { name: 'Martina L.', rpe: 8, trend: '↑', alert: false },
    { name: 'Carlos R.',  rpe: 6, trend: '→', alert: false },
    { name: 'Fer G.',     rpe: 9, trend: '↑', alert: true  },
    { name: 'Diego S.',   rpe: 7, trend: '↓', alert: false },
  ]

  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <motion.div
        className="rounded-2xl border shadow-2xl"
        style={{ background: bg, borderColor: border }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: border }}>
          <p className="text-[14px] font-semibold" style={{ color: text }}>Seguimiento semana</p>
          <TrendingUp className="size-4" style={{ color: accent }} />
        </div>

        <div className="space-y-1.5 p-4">
          {clients.map((c, i) => (
            <motion.div
              key={c.name}
              className="flex items-center justify-between rounded-xl px-3 py-2.5"
              style={{ background: c.alert ? 'rgba(215,155,65,0.05)' : surf, border: `1px solid ${c.alert ? 'rgba(215,155,65,0.2)' : border}` }}
              initial={{ opacity: 0, x: 8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.07 }}
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-7 items-center justify-center rounded-full text-[10px] font-bold" style={{ background: accentBg, color: accent }}>
                  {c.name.split(' ')[0][0]}{c.name.split(' ')[1]?.[0] ?? ''}
                </div>
                <span className="text-[13px] font-medium" style={{ color: text }}>{c.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {c.alert && <Bell className="size-3.5" style={{ color: '#D79B41' }} />}
                <span className="text-[13px] font-semibold" style={{ color: c.alert ? '#D79B41' : accent }}>
                  RPE {c.rpe} {c.trend}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 border-t px-4 pb-4 pt-3" style={{ borderColor: border }}>
          {[
            { label: 'Con datos',   val: '4/4', color: accent },
            { label: 'En riesgo',   val: '1',   color: '#D79B41' },
            { label: 'Sem. actual', val: 'S12',  color: muted },
          ].map(s => (
            <div key={s.label} className="rounded-xl px-2.5 py-2 text-center" style={{ background: surf, border: `1px solid ${border}` }}>
              <p className="text-[14px] font-semibold" style={{ color: s.color }}>{s.val}</p>
              <p className="text-[10px]" style={{ color: muted }}>{s.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Badge flotante — sólo sm+ */}
      <motion.div
        className="absolute -bottom-4 -right-4 hidden rounded-2xl border px-3.5 py-2.5 shadow-xl sm:-right-8 sm:block"
        style={{ background: isDark ? '#1e1e1b' : '#ffffff', borderColor: border }}
        initial={{ opacity: 0, x: 12, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.6, duration: 0.5, ease: 'easeOut' }}
      >
        <p className="text-[12px] font-semibold" style={{ color: text }}>⚠ Fernanda tiene RPE 9</p>
        <p className="text-[11px]" style={{ color: muted }}>Revisá su carga esta semana</p>
      </motion.div>
    </div>
  )
}

// ── Section wrapper ──────────────────────────────────────────────────────────

interface FeatureSectionProps {
  eyebrow: string
  title: React.ReactNode
  desc: string
  bullets: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }[]
  reverse?: boolean
  isDark: boolean
  children: React.ReactNode
  reduce: boolean | null
}

function FeatureSection({ eyebrow, title, desc, bullets, reverse, isDark: _isDark, children, reduce }: FeatureSectionProps) {
  const fU = reduce ? () => ({}) : fadeUp
  return (
    <section className="overflow-x-hidden bg-background px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">
          <div className={reverse ? 'order-2 lg:order-1' : ''}>
            <motion.div {...fU(0)}>
              <span
                className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
                style={{
                  color:      'var(--color-primary)',
                  background: 'var(--color-avatar-bg)',
                  border:     '1px solid rgba(61,143,99,0.25)',
                }}
              >
                {eyebrow}
              </span>
            </motion.div>
            <motion.h2 className="mb-5 text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[40px]" {...fU(0.06)}>
              {title}
            </motion.h2>
            <motion.p className="mb-8 max-w-[460px] text-[15px] leading-[1.7] text-muted-foreground" {...fU(0.12)}>
              {desc}
            </motion.p>
            <div className="space-y-4">
              {bullets.map((b, i) => (
                <motion.div key={b.title} className="flex gap-3.5" {...fU(0.16 + i * 0.06)}>
                  <div
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'var(--color-avatar-bg)', color: 'var(--color-primary)' }}
                  >
                    <b.icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{b.title}</p>
                    <p className="mt-0.5 text-[13px] leading-[1.6] text-muted-foreground">{b.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <div className={`flex justify-center ${reverse ? 'order-1 lg:order-2 lg:justify-end' : 'lg:justify-end'}`}>
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Export ───────────────────────────────────────────────────────────────────

export function CoachesFeaturesSection() {
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme }     = useTheme()
  const reduce                = useReducedMotion()
  useEffect(() => setMounted(true), [])
  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <>
      <FeatureSection
        eyebrow="Rutinas"
        title={<>Creá rutinas en menos de <span style={{ color: 'var(--color-primary)' }}>5 minutos.</span></>}
        desc="Constructor de rutinas con %1RM, RPE y biblioteca de ejercicios personalizada. El alumno accede desde su celular sin descargar nada."
        bullets={[
          { icon: CheckCircle, title: 'Biblioteca de ejercicios propia',   desc: 'Agregá tus ejercicios con video, descripción y métricas.' },
          { icon: TrendingUp,  title: '%1RM y RPE incluidos',              desc: 'Prescribí carga relativa, no solo peso absoluto.' },
          { icon: CheckCircle, title: 'Enviá por WhatsApp con un click',   desc: 'El alumno recibe el link de su rutina en segundos.' },
        ]}
        isDark={isDark}
        reduce={reduce}
      >
        <RoutineMockup isDark={isDark} />
      </FeatureSection>

      <FeatureSection
        eyebrow="Seguimiento"
        title={<>Sabés cómo entrenan <span style={{ color: 'var(--color-primary)' }}>todos tus alumnos.</span></>}
        desc="RPE semanal, presencia en sesiones y alertas automáticas cuando un alumno no registra actividad. Sin preguntar por WhatsApp."
        bullets={[
          { icon: TrendingUp,  title: 'Registro de RPE post-sesión',         desc: 'El alumno registra cómo se sintió. Vos lo ves en tiempo real.' },
          { icon: Bell,        title: 'Alertas de riesgo de abandono',        desc: 'Notificación cuando un alumno lleva 3+ días sin actividad.' },
          { icon: CheckCircle, title: 'Historial de carga por ejercicio',     desc: 'Evolución de peso y volumen por movimiento a lo largo del tiempo.' },
        ]}
        reverse
        isDark={isDark}
        reduce={reduce}
      >
        <TrackingMockup isDark={isDark} />
      </FeatureSection>
    </>
  )
}
