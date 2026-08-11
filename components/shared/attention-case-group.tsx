'use client'

/**
 * El escalón intermedio: casos agrupados por motivo.
 *
 * Existe porque entre "el plantel entero" y "un atleta" no había nada, y con
 * noventa personas eso se paga caro: para llegar al caso veinte hay que
 * desplegar diecinueve y en el camino se pierde de vista qué había arriba.
 *
 * El grupo cerrado sigue diciendo lo suyo — cuántos casos, cuántos urgentes —
 * así que bajar un escalón nunca hace perder el de arriba.
 *
 * Los grupos con algo urgente arrancan abiertos: si Blox dice que hay una
 * prioridad alta, no puede además pedir un clic para mostrarla.
 */

import * as React from 'react'
import { IconChevronDown as ChevronDown } from '@tabler/icons-react'
import type { AttentionGroup } from '@/lib/intelligence/grouping'
import { PRIORITY_META } from '@/lib/intelligence/presentation'
import { cn } from '@/lib/utils'

/** Cuántos casos se muestran por grupo antes de pedir "ver todos". */
const POR_GRUPO = 6

export function AttentionCaseGroupBlock({
  group,
  open,
  onToggle,
  renderCase,
}: {
  group: AttentionGroup
  open: boolean
  onToggle: () => void
  renderCase: (case_: AttentionGroup['cases'][number]) => React.ReactNode
}) {
  const [verTodos, setVerTodos] = React.useState(false)
  const meta = PRIORITY_META[group.topPriority]

  const visibles = verTodos ? group.cases : group.cases.slice(0, POR_GRUPO)
  const restantes = group.cases.length - visibles.length

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA]"
      >
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-[#A3A3A3] transition-transform',
            open && 'rotate-180',
          )}
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold leading-5 text-[#0A0A0A]">
            {group.label}
          </p>
          {/* El subtítulo dice qué pregunta responde el grupo. Con el grupo
              cerrado es lo único que orienta. */}
          <p className="truncate text-[11px] leading-4 text-[#737373]">{group.hint}</p>
        </div>

        {/* Cuántos urgentes, si los hay. Es el dato que decide si vale abrirlo. */}
        {group.altaCount > 0 && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ background: meta.bg, color: meta.fg }}
          >
            {group.altaCount} urgente{group.altaCount > 1 ? 's' : ''}
          </span>
        )}

        <span className="shrink-0 rounded-md bg-[#F5F5F5] px-2 py-0.5 text-[12px] font-semibold text-[#525252] tabular-nums">
          {group.cases.length}
        </span>
      </button>

      {open && (
        <div className="divide-y divide-[#F5F5F5] border-t border-[#F5F5F5]">
          {visibles.map((c) => (
            <React.Fragment key={c.id}>{renderCase(c)}</React.Fragment>
          ))}

          {restantes > 0 && (
            <button
              type="button"
              onClick={() => setVerTodos(true)}
              className="w-full cursor-pointer px-4 py-2.5 text-center text-[12px] font-semibold text-[#525252] transition-colors hover:bg-[#FAFAFA] hover:text-[#0A0A0A]"
            >
              Ver {restantes} {restantes === 1 ? 'caso más' : 'casos más'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
