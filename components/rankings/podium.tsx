'use client'

import { motion } from 'framer-motion'
import type { PodiumEntry } from '@/lib/rankings-data'

const MEDALLAS = ['🥇', '🥈', '🥉']

// Alturas del podio (1° más alto). Index 0,1,2 → puestos 1,2,3
const ALTURAS = [128, 96, 76]
// Orden visual: 2° - 1° - 3°
const ORDEN_VISUAL = [1, 0, 2]

export function Podium({ entries }: { entries: PodiumEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="rounded-[16px] border border-dashed border-border bg-[var(--color-section-alt)] px-6 py-10 text-center">
        <p className="text-[14px] text-muted-foreground">
          Todavía no cargamos el podio oficial de esta división en Buenos Aires 2026.
        </p>
        <a
          href="https://results.hyrox.com/season-8/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-[13px] font-semibold text-primary hover:underline"
        >
          Ver resultados oficiales →
        </a>
      </div>
    )
  }

  const top3 = entries.slice(0, 3)
  const resto = entries.slice(3)

  return (
    <div>
      {/* Podio visual — top 3 */}
      <div className="flex items-end justify-center gap-2 sm:gap-4">
        {ORDEN_VISUAL.map((origIdx) => {
          const e = top3[origIdx]
          if (!e) return null
          return (
            <motion.div
              key={e.puesto}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: origIdx * 0.1, ease: 'easeOut' }}
              className="flex w-[30%] max-w-[150px] flex-col items-center"
            >
              {/* Card del atleta */}
              <div
                className={`mb-2 w-full rounded-[14px] border p-2.5 text-center sm:p-3 ${
                  e.esArgentino
                    ? 'border-primary/40 bg-[var(--color-avatar-bg)]'
                    : 'border-border bg-card'
                }`}
              >
                <div className="mb-1 text-[24px] leading-none sm:text-[28px]">{MEDALLAS[origIdx]}</div>
                <div className="text-[18px] leading-none">{e.bandera}</div>
                <p className="mt-1.5 line-clamp-2 text-[11px] font-bold leading-tight text-foreground sm:text-[12px]">
                  {e.nombre}
                </p>
                <p className="mt-1 font-mono text-[12px] font-semibold text-primary sm:text-[13px]">
                  {e.tiempo}
                </p>
              </div>
              {/* Base del podio */}
              <motion.div
                initial={{ height: 0 }}
                whileInView={{ height: ALTURAS[origIdx] }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.15 + origIdx * 0.1, ease: 'easeOut' }}
                className="flex w-full items-start justify-center rounded-t-[10px] bg-gradient-to-b from-primary to-[var(--blox-primary-dark,#1f5337)] pt-2"
              >
                <span className="text-[18px] font-bold text-white/90 sm:text-[22px]">{e.puesto}°</span>
              </motion.div>
            </motion.div>
          )
        })}
      </div>

      {/* Resto del top (4°, 5°...) */}
      {resto.length > 0 && (
        <div className="mt-4 flex flex-col gap-1.5">
          {resto.map((e) => (
            <div
              key={e.puesto}
              className={`flex items-center gap-3 rounded-[10px] border px-3.5 py-2.5 ${
                e.esArgentino ? 'border-primary/40 bg-[var(--color-avatar-bg)]' : 'border-border bg-card'
              }`}
            >
              <span className="w-6 shrink-0 text-[13px] font-bold text-muted-foreground">{e.puesto}°</span>
              <span className="text-[15px]">{e.bandera}</span>
              <span className="flex-1 truncate text-[13px] font-semibold text-foreground">{e.nombre}</span>
              {e.esArgentino && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                  Mejor ARG
                </span>
              )}
              <span className="font-mono text-[12px] font-semibold text-primary">{e.tiempo}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
