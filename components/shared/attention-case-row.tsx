'use client'

/**
 * Un caso de atención, como fila densa.
 *
 * Reemplaza a la tarjeta grande que había antes. El problema de la tarjeta no
 * era estético: con una por atleta entraba **una y media en pantalla**, así que
 * para saber a quién mirar primero había que scrollear — justo lo contrario de
 * lo que tiene que hacer esta pantalla.
 *
 * Reglas de esta fila:
 *
 *  · **Una línea de titular hace el trabajo.** El nombre y qué pasó, nada más.
 *    Lo demás vive en la expansión. Premisa: no me hagas pensar.
 *  · **La prioridad es peso visual, no un chip.** Barra de color a la izquierda.
 *    La palabra sigue estando (accesibilidad, y el color nunca comunica solo)
 *    pero en la línea de contexto, chica, sin gritar.
 *  · **La evidencia se lee como línea de tiempo**, no como lista de campos. Lo
 *    que el coach necesita reconstruir es la secuencia: qué pasó, después qué.
 *
 * Es compartido a propósito: lo usan el Brief y el panel del club. Las acciones
 * cambian entre superficies, así que entran por slot en vez de estar acá.
 */

import * as React from 'react'
import { IconChevronDown as ChevronDown } from '@tabler/icons-react'
import type { AthleteDecisionCase } from '@/lib/intelligence/types'
import { PRIORITY_META, SOURCE_LABEL, fmtRelative } from '@/lib/intelligence/presentation'
import { buildNarrative } from '@/lib/intelligence/narrative'
import { cn } from '@/lib/utils'

/** Momento de la línea de tiempo: una observación con su fuente y cuándo fue. */
function TimelineItem({
  label,
  value,
  source,
  at,
  last,
}: {
  label: string
  value: string
  source: string
  at: string
  last: boolean
}) {
  return (
    <li className="relative flex gap-3 pb-3 last:pb-0">
      {/* Riel + punto. El riel no baja en el último para que la secuencia
          termine, en vez de quedar colgando. */}
      <div className="flex flex-col items-center">
        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#A3A3A3]" />
        {!last && <span className="mt-1 w-px flex-1 bg-[#E5E5E5]" />}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-5 text-[#0A0A0A]">
          <span className="text-[#525252]">{label}: </span>
          <span className="font-semibold">{value}</span>
        </p>
        <p className="text-[11px] leading-4 text-[#737373]">
          {SOURCE_LABEL[source] ?? source} · {fmtRelative(at)}
        </p>
      </div>
    </li>
  )
}

export function AttentionCaseRow({
  item,
  actions,
  footer,
  defaultOpen = false,
}: {
  item: AthleteDecisionCase
  /** Qué se puede hacer con el caso. Cambia entre el Brief y el club. */
  actions?: React.ReactNode
  /** Pie opcional (links de contexto). */
  footer?: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = React.useState(defaultOpen)
  const meta = PRIORITY_META[item.priority]

  // Toda la evidencia de todas las señales, en una sola secuencia ordenada.
  // El coach no piensa en "reglas": piensa en qué pasó y cuándo.
  const evidencia = React.useMemo(() => {
    return item.signals
      .flatMap((s) => s.evidence)
      .slice()
      .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime())
  }, [item.signals])

  const ultimo = evidencia[0]

  return (
    <div className="relative">
      {/* Barra de prioridad: lo primero que ve el ojo al bajar por la lista. */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ background: meta.bar }}
      />

      {/* `cursor-pointer` explícito: el navegador le pone `default` a los
          <button>, así que sin esto la fila no se siente clickeable — que fue
          justamente lo que se reportó. */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full cursor-pointer items-start gap-2 py-3 pl-5 pr-3 text-left transition-colors hover:bg-[#FAFAFA]"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <p className="truncate text-[14px] font-semibold leading-5 text-[#0A0A0A]">
              {item.athlete.name}
            </p>
            {/* La flecha va pegada al nombre, no contra el borde derecho: a
                760px de ancho, allá lejos no se lee como "esto se abre". */}
            <ChevronDown
              className={cn(
                'size-3.5 shrink-0 translate-y-px text-[#A3A3A3] transition-transform group-hover:text-[#525252]',
                open && 'rotate-180',
              )}
            />
          </div>

          {/* El titular es lo que se lee. Una línea, sin adornos. */}
          <p className="truncate text-[13px] leading-5 text-[#525252]">
            {item.headline}
          </p>
          <p className="mt-0.5 truncate text-[11px] leading-4 text-[#737373]">
            {meta.short}
            {item.athlete.squadName && ` · ${item.athlete.squadName}`}
            {ultimo && ` · ${fmtRelative(ultimo.observedAt)}`}
          </p>
        </div>

        {/* Cuántas observaciones hay adentro. Sin esto no sabés si abrir algo
            te va a dar un dato o cinco. */}
        {evidencia.length > 1 && (
          <span className="shrink-0 rounded-md bg-[#F5F5F5] px-1.5 py-0.5 text-[11px] font-semibold text-[#525252]">
            {evidencia.length}
          </span>
        )}
      </button>

      {open && (
        <div className="border-t border-[#F5F5F5] bg-[#FAFAFA] py-4 pl-5 pr-4">
          {/* ── Qué le está pasando ──────────────────────────────────────── */}
          {/* El párrafo primero, los datos después. La lista de campos decía
              qué dato llegó y cuándo, pero armar el relato con eso es
              justamente el trabajo que Blox tiene que ahorrar. */}
          <p className="text-[14px] leading-6 text-[#0A0A0A]">
            {buildNarrative(item)}
          </p>

          {/* ── Qué falta averiguar ──────────────────────────────────────── */}
          {/* Separado del relato a propósito: si va pegado, el párrafo termina
              en una recomendación y se lee como una orden. */}
          {item.recommendation && (
            <p className="mt-2.5 border-l-2 border-[#72e0a0] pl-3 text-[13px] leading-5 text-[#525252]">
              {item.recommendation}
            </p>
          )}

          {actions}

          {/* ── El respaldo ──────────────────────────────────────────────── */}
          {/* Plegado: es lo que sostiene el párrafo, no lo que venís a leer.
              Pero tiene que estar, porque una afirmación sobre un atleta sin
              el dato atrás no se puede evaluar. */}
          <details className="mt-3">
            <summary className="cursor-pointer list-none text-[12px] font-semibold text-[#737373] hover:text-[#0A0A0A]">
              Ver los {evidencia.length} registros
            </summary>
            <ul className="mt-2.5">
              {evidencia.map((ev, i) => (
                <TimelineItem
                  key={ev.id}
                  label={ev.label}
                  value={ev.value}
                  source={ev.source}
                  at={ev.observedAt}
                  last={i === evidencia.length - 1}
                />
              ))}
            </ul>
          </details>

          {footer}
        </div>
      )}
    </div>
  )
}

/** Contenedor de la lista: bordes y separadores una sola vez, no por fila. */
export function AttentionCaseList({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-[#F5F5F5] overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      {children}
    </div>
  )
}
