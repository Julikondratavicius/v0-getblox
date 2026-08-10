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
  bg: string
  fg: string
  border: string
}> = {
  alta:        { label: 'Alta prioridad', bg: '#FEF2F2', fg: '#9F1239', border: '#FECDD3' },
  media:       { label: 'Para revisar',   bg: '#FFF7ED', fg: '#9A3412', border: '#FED7AA' },
  seguimiento: { label: 'Seguimiento',    bg: '#F0F9F4', fg: '#2A6B4A', border: '#C8ECD8' },
}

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
