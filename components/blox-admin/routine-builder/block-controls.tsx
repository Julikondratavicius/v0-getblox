'use client'

/**
 * Builder v2 — controles de bloque (gated superadmin).
 * Selector de tipo de bloque (alcanzable desde cero, default Fuerza) + control
 * de circuito para bloques de fuerza: "×N series · pausa M" a nivel bloque
 * (resuelve el "PRINCIPAL x5 pausa 3'" de una sesión de fuerza).
 */

import * as React from 'react'
import { IconChevronDown } from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import type { RoutineSection } from '@/lib/blox-admin/types'
import { BLOCK_TYPES, blockTypeMeta, type BlockConfig } from '@/lib/blox-admin/block-types'

/** Un bloque simple (fuerza/warmup/accesorio/cooldown) puede ser circuito. */
function isCircuitCapable(type: string | null | undefined): boolean {
  const meta = blockTypeMeta(type)
  return !meta.hasFormat && !meta.hasIntervals && !meta.isHyrox && !meta.isTest
}

export function BlockControls({
  section,
  onUpdate,
}: {
  section: RoutineSection
  onUpdate: (patch: Partial<RoutineSection>) => void
}) {
  const [pickingType, setPickingType] = React.useState(false)
  const meta = blockTypeMeta(section.type)
  const circuitCapable = isCircuitCapable(section.type)
  const cfg: BlockConfig = section.config ?? {}
  const isCircuit = circuitCapable && ((cfg.rounds ?? 0) > 1 || (cfg.restSec ?? 0) > 0)

  function setType(type: string) {
    setPickingType(false)
    onUpdate({ type: type as RoutineSection['type'] })
  }

  function patchCfg(patch: Partial<BlockConfig>) {
    onUpdate({ config: { ...cfg, ...patch } })
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[#f0efe9] bg-[#FAFBF8] px-3 py-2">
      {/* Selector de tipo */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setPickingType((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-[#E7EAE6] bg-white px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors hover:border-[#2a6b4a]"
          style={{ color: meta.color }}
        >
          <meta.Icon className="size-3.5" stroke={2} />
          {meta.short}
          <IconChevronDown className="size-3 text-[#8A928C]" />
        </button>
        {pickingType && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setPickingType(false)} />
            <div className="absolute left-0 top-9 z-30 w-52 overflow-hidden rounded-xl border border-[#E7EAE6] bg-white py-1 shadow-lg">
              {BLOCK_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    'flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-semibold transition-colors hover:bg-[#FAFBFA]',
                    (section.type ?? 'strength') === t.value ? 'text-[#0C0E0C]' : 'text-[#667069]',
                  )}
                >
                  <t.Icon className="size-4 shrink-0" style={{ color: t.color }} stroke={2} />
                  {t.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Circuito (solo bloques simples) */}
      {circuitCapable && (
        isCircuit ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#8A928C]">Circuito</span>
            <input
              value={cfg.rounds ?? ''}
              onChange={(e) => patchCfg({ rounds: e.target.value ? Math.max(1, parseInt(e.target.value, 10) || 1) : undefined })}
              inputMode="numeric"
              placeholder="5"
              aria-label="Series del bloque"
              className="w-11 rounded-lg border border-[#E7EAE6] bg-white py-1.5 text-center text-[13px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            />
            <span className="text-[11px] text-[#8A928C]">series · pausa</span>
            <input
              value={cfg.restSec ?? ''}
              onChange={(e) => patchCfg({ restSec: e.target.value ? Math.max(0, parseInt(e.target.value, 10) || 0) : undefined })}
              inputMode="numeric"
              placeholder="180"
              aria-label="Pausa entre vueltas (s)"
              className="w-14 rounded-lg border border-[#E7EAE6] bg-white py-1.5 text-center text-[13px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            />
            <span className="text-[11px] text-[#8A928C]">s</span>
            <button
              type="button"
              onClick={() => patchCfg({ rounds: undefined, restSec: undefined })}
              className="text-[11px] font-bold text-[#8A928C] hover:text-[#b91c1c]"
            >
              quitar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => patchCfg({ rounds: 3 })}
            className="rounded-lg border border-dashed border-[#D5DAD2] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
          >
            + Circuito (series · pausa)
          </button>
        )
      )}
    </div>
  )
}
