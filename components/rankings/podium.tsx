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

  return (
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
            <div className="mb-2 w-full rounded-[14px] border border-border bg-card p-2.5 text-center sm:p-3">
              <div className="mb-1 text-[24px] leading-none sm:text-[28px]">{MEDALLAS[origIdx]}</div>
              <div className="text-[18px] leading-none">{e.bandera}</div>
              <p className="mt-1.5 line-clamp-2 text-[11px] font-bold leading-tight text-foreground sm:text-[12px]">
                {e.nombre}
              </p>
              <p className="mt-1 text-[12px] font-semibold text-primary sm:text-[13px]">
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
  )
}
