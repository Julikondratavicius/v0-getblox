'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { DIVISIONS, PODIOS_BA2026, RECORDS_ARG, getDivision, type Division } from '@/lib/rankings-data'
import { Podium } from '@/components/rankings/podium'
import { WhereDoYouRank } from '@/components/rankings/where-do-you-rank'

const LINKS_INTERNOS = [
  { href: '/ciudades/buenos-aires', titulo: 'Hyrox Buenos Aires 2026', sub: 'Guía completa del evento' },
  { href: '/blog/resultados-hyrox-buenos-aires-2026', titulo: 'Resultados completos BA 2026', sub: 'Ganadores, tiempos y análisis' },
  { href: '/blog/que-tiempo-es-bueno-en-hyrox', titulo: '¿Qué tiempo es bueno en Hyrox?', sub: 'Tiempos de referencia por nivel' },
  { href: '/blog/como-bajar-de-1h30-en-hyrox', titulo: 'Cómo bajar de 1h30', sub: 'Plan para atletas intermedios' },
  { href: '/blog/como-bajar-de-1h15-en-hyrox', titulo: 'Cómo bajar de 1h15', sub: 'De avanzado a élite' },
  { href: '/hyrox/entrenamiento', titulo: 'Las 8 estaciones', sub: 'Guía técnica de cada estación' },
]

export function RankingsClient({
  initialDivision = 'open-h',
  initialTime = '',
}: {
  initialDivision?: Division
  initialTime?: string
}) {
  const [division, setDivision] = React.useState<Division>(initialDivision)
  const info = getDivision(division)!
  const podio = PODIOS_BA2026[division]

  return (
    <div className="flex flex-col gap-10">
      {/* ── Herramienta interactiva (lo primero, es el gancho) ── */}
      <WhereDoYouRank initialDivision={initialDivision} initialTime={initialTime} />

      {/* ── Podios BA 2026 ── */}
      <section>
        <h2 className="mb-1 text-[22px] font-bold text-foreground sm:text-[26px]">
          Podios — Buenos Aires 2026
        </h2>
        <p className="mb-4 text-[14px] text-muted-foreground">
          Los mejores tiempos del debut de Hyrox en Argentina, por división.
        </p>

        {/* Tabs de división */}
        <div className="mb-5 flex flex-wrap gap-2">
          {DIVISIONS.map((d) => {
            const active = d.id === division
            return (
              <button
                key={d.id}
                onClick={() => setDivision(d.id)}
                className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-white'
                    : 'border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
              >
                {d.label}
              </button>
            )
          })}
        </div>

        <motion.div
          key={division}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Podium entries={podio} />
        </motion.div>

        {info.tipo === 'pro' && podio.length > 0 && (
          <p className="mt-3 text-center text-[12px] text-muted-foreground">
            Datos del podio Pro de Buenos Aires 2026.{' '}
            <a
              href="https://www.hyresult.com/event/s8-2026-buenos-aires"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              Ver más en Hyresult →
            </a>
          </p>
        )}
      </section>

      {/* ── Récords argentinos ── */}
      <section>
        <h2 className="mb-1 text-[22px] font-bold text-foreground sm:text-[26px]">
          Lo que dejó Argentina
        </h2>
        <p className="mb-4 text-[14px] text-muted-foreground">
          Los mejores resultados locales del primer Hyrox en el país.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {RECORDS_ARG.map((r) => (
            <div
              key={r.nombre}
              className="rounded-[16px] border border-primary/25 bg-[var(--color-avatar-bg)] p-5"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-bold uppercase tracking-wide text-primary">
                  {getDivision(r.division)?.label}
                </span>
                <span className="text-[18px]">🇦🇷</span>
              </div>
              <p className="text-[18px] font-bold text-foreground">{r.nombre}</p>
              <p className="my-1 font-mono text-[24px] font-extrabold text-primary">{r.tiempo}</p>
              <p className="text-[13px] leading-relaxed text-muted-foreground">{r.detalle}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Links internos ── */}
      <section>
        <h2 className="mb-1 text-[22px] font-bold text-foreground sm:text-[26px]">Seguí explorando</h2>
        <p className="mb-4 text-[14px] text-muted-foreground">
          Todo lo que necesitás para mejorar tu próximo tiempo.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {LINKS_INTERNOS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="group flex items-center justify-between rounded-[14px] border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/30 hover:bg-[var(--color-section-alt)]"
            >
              <div>
                <p className="text-[14px] font-semibold text-foreground group-hover:text-primary">
                  {l.titulo}
                </p>
                <p className="text-[12px] text-muted-foreground">{l.sub}</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-primary">
                <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
