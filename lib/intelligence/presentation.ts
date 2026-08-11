/**
 * Cómo se muestran las señales — compartido entre el laboratorio de superadmin
 * (`components/blox-admin/intelligence-brief.tsx`) y el panel del club
 * (`components/club/club-attention-panel.tsx`).
 *
 * Vive acá para que una prioridad no se vea roja en una pantalla y naranja en
 * la otra, y para que agregar una fuente nueva no obligue a acordarse de dos
 * archivos. `SOURCE_LABEL` es especialmente propenso a eso: el render cae a
 * mostrar la clave cruda cuando falta la etiqueta, así que el olvido no rompe
 * nada — solo saca "ficha" en pantalla en vez de "Ficha federativa".
 */

import type { IntelligencePriority } from '@/lib/intelligence/types'

/**
 * Prioridad: nunca solo por color. Cada nivel lleva etiqueta escrita y color.
 * Si alguien no distingue el matiz, la etiqueta sigue diciendo lo mismo.
 */
export const PRIORITY_META: Record<IntelligencePriority, {
  label: string
  /** Versión corta para la fila densa. "Alta prioridad" gritaba y comía ancho
   *  que necesita el titular, que es lo que de verdad se lee. */
  short: string
  bg: string
  fg: string
  border: string
  /** Barra de color al borde izquierdo de la fila. La prioridad se comunica
   *  con peso visual, no con un chip. */
  bar: string
}> = {
  alta:        { label: 'Alta prioridad', short: 'Prioritario',  bg: '#FEF2F2', fg: '#9F1239', border: '#FECDD3', bar: '#E11D48' },
  media:       { label: 'Para revisar',   short: 'Para revisar', bg: '#FFF7ED', fg: '#9A3412', border: '#FED7AA', bar: '#F59E0B' },
  seguimiento: { label: 'Seguimiento',    short: 'Seguimiento',  bg: '#F5F5F5', fg: '#525252', border: '#E5E5E5', bar: '#D4D4D4' },
}

/**
 * El veredicto, en palabras que un coach diría.
 *
 * Antes decía "Útil / Ruido". "Ruido" es jerga de quien construye el motor, no
 * de quien lo usa: al coach no le estás preguntando si la señal tenía relación
 * señal-ruido, le estás preguntando si le sirvió que le avisaras.
 */
export const VERDICT_META = {
  util:  { label: 'Me sirvió',      hint: 'Avisame de nuevo en casos así.' },
  ruido: { label: 'No hacía falta', hint: 'No me avises por esto.' },
} as const

export const SOURCE_LABEL: Record<string, string> = {
  plantel:        'Plantel',
  pulse:          'Pulse',
  disponibilidad: 'Disponibilidad',
  ficha:          'Ficha federativa',
}

export function fmtDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

export function fmtRelative(iso: string): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const hours = Math.floor((Date.now() - then) / 3_600_000)
  if (hours < 1) return 'recién'
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`
  return fmtDate(iso)
}
