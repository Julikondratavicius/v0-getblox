'use client'

/**
 * Cómo viene el plantel — la franja que se lee antes de entrar a ningún caso.
 *
 * Responde una pregunta distinta a la de la lista. La lista dice **a quién**
 * mirar; esto dice **cómo viene el conjunto**, que es lo que te hace entender
 * si los tres casos de hoy son un mal día o el final de una escalada.
 *
 * Cada tópico muestra cuatro números y una línea:
 *
 *   · **hoy**      el período vigente
 *   · **antes**    el anterior, para saber hacia dónde va
 *   · **techo**    el máximo de la ventana, para dimensionar el hoy
 *   · **media**    el normal de este plantel, que es contra lo que se compara
 *
 * Deliberadamente NO hay porcentajes contra baseline: con pocos datos un
 * "+38%" explota y asusta por nada. Valores absolutos, en su unidad.
 *
 * El sparkline es SVG a mano y no una librería de charts: son seis puntos, no
 * justifica sumar peso ni un runtime nuevo.
 */

import * as React from 'react'
import type { TrendTopic } from '@/lib/intelligence/trends'
import { cn } from '@/lib/utils'

/** La línea del sparkline. Corta donde no hubo datos en vez de interpolar. */
function Sparkline({ topic }: { topic: TrendTopic }) {
  const W = 100
  const H = 28
  const PAD = 3

  const pts = topic.points
  if (pts.length < 2) return null

  // Escala acotada a lo observado (con un respiro), no a la escala completa:
  // sobre 0–10 una variación real de 6,8 a 7,4 se ve como una línea plana.
  const valores = pts.filter((p) => p.value != null).map((p) => p.value!)
  if (valores.length < 2) return null

  const lo = Math.min(...valores)
  const hi = Math.max(...valores)
  const span = hi - lo || 1
  const min = Math.max(0, lo - span * 0.25)
  const max = Math.min(topic.scaleMax, hi + span * 0.25)
  const rango = max - min || 1

  const x = (i: number) => PAD + (i / (pts.length - 1)) * (W - PAD * 2)
  const y = (v: number) => H - PAD - ((v - min) / rango) * (H - PAD * 2)

  // Tramos continuos: un período sin datos parte la línea en dos.
  const tramos: string[] = []
  let actual: string[] = []
  pts.forEach((p, i) => {
    if (p.value == null) {
      if (actual.length > 1) tramos.push(actual.join(' '))
      actual = []
      return
    }
    actual.push(`${actual.length === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
  })
  if (actual.length > 1) tramos.push(actual.join(' '))

  const ultimo = [...pts].reverse().find((p) => p.value != null)
  const ultimoIdx = ultimo ? pts.lastIndexOf(ultimo) : -1

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-7 w-full"
      preserveAspectRatio="none"
      aria-hidden
    >
      {tramos.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="#0A0A0A"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {ultimo && ultimoIdx >= 0 && (
        <circle cx={x(ultimoIdx)} cy={y(ultimo.value!)} r={2.5} fill="#0A0A0A" />
      )}
    </svg>
  )
}

function Dato({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase leading-4 tracking-wide text-[#A3A3A3]">{label}</p>
      <p className="text-[12px] font-semibold leading-4 text-[#525252] tabular-nums">
        {value == null ? '—' : `${value}${unit}`}
      </p>
    </div>
  )
}

function TrendCard({ topic }: { topic: TrendTopic }) {
  const { current, previous, higherIsBetter } = topic

  // La flecha dice hacia dónde va; el color, si eso es bueno o malo para ESTE
  // tópico. Esfuerzo que sube no es lo mismo que bienestar que sube.
  const delta = current != null && previous != null ? current - previous : null
  const mejora = delta == null || delta === 0
    ? null
    : (delta > 0) === higherIsBetter

  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-[#E5E5E5] bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-[12px] font-semibold text-[#525252]">{topic.label}</p>
        {delta != null && delta !== 0 && (
          <span
            className={cn(
              'shrink-0 text-[11px] font-semibold tabular-nums',
              mejora ? 'text-[#007633]' : 'text-[#B42318]',
            )}
          >
            {delta > 0 ? '↑' : '↓'} {Math.abs(Math.round(delta * 10) / 10)}
          </span>
        )}
      </div>

      <p className="mt-1 text-[26px] font-bold leading-none tracking-[-0.02em] text-[#0A0A0A] tabular-nums">
        {current == null ? '—' : current}
        <span className="ml-0.5 text-[14px] font-semibold text-[#A3A3A3]">{topic.unit}</span>
      </p>

      <div className="mt-2">
        <Sparkline topic={topic} />
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#F5F5F5] pt-2">
        <Dato label="Antes"  value={previous}   unit={topic.unit} />
        <Dato label="Techo"  value={topic.max}  unit={topic.unit} />
        <Dato label="Media"  value={topic.mean} unit={topic.unit} />
      </div>
    </div>
  )
}

export function AttentionTrendStrip({ topics }: { topics: TrendTopic[] }) {
  // Sin datos suficientes no se dibuja nada. Un gráfico plano de dos puntos
  // ocupa el mismo lugar que uno útil y afirma cosas que no puede sostener.
  if (topics.length === 0) return null

  return (
    <div className="mb-5">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">
          Cómo viene el plantel
        </h2>
        <span className="text-[11px] text-[#A3A3A3]">últimas 6 semanas</span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {topics.map((t) => (
          <TrendCard key={t.key} topic={t} />
        ))}
      </div>
    </div>
  )
}
