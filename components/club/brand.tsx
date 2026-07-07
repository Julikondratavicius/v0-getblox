/**
 * Branding del área de Club (cuerpo técnico de club deportivo).
 *
 * Fuente única de los ESTADOS de jugador. Colores tomados 1:1 de los Status
 * Tokens del Design System v1.0 (docs/design-system.md §6, Light Mode) e íconos
 * de Tabler (nunca emojis en UI core — DS §14). Se mantienen como hex porque
 * algunos consumidores les concatenan alpha (`${bg}18`), lo que exige un string
 * hexadecimal; los mismos valores viven como --status-* en globals.css.
 */

import {
  IconCircleCheck,
  IconAlertTriangle,
  IconBandage,
  IconReload,
  IconBan,
  IconHome,
  IconCircleDashed,
  IconClock,
  IconFileOff,
} from '@tabler/icons-react'
import type { ComponentType, CSSProperties } from 'react'

/** Props mínimas de un ícono Tabler; mismo patrón que client-app/app-icons.tsx
 *  para no acoplarse a los tipos internos de la librería. */
export type StatusIcon = ComponentType<{
  size?: number | string
  stroke?: number | string
  className?: string
  color?: string
  style?: CSSProperties
}>

export const CLUB_BG = {
  background: '#1a3829',
  fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
} as const

type StatusEntry = { label: string; color: string; bg: string; border: string; icon: StatusIcon; dot?: string }

/** Estado del jugador. color/bg/border = Status Tokens DS §6 (Light). */
export const STATUS_CONFIG: Record<string, StatusEntry> = {
  disponible:             { label: 'Disponible',      color: '#007633', bg: '#E8F8EF', border: '#BCECCF', icon: IconCircleCheck,   dot: '#007633' },
  disponible_restriccion: { label: 'Con restricción', color: '#0277A8', bg: '#E8F5FB', border: '#B8E1F2', icon: IconAlertTriangle, dot: '#0277A8' },
  lesionado:              { label: 'Lesionado',       color: '#B42318', bg: '#FDECEC', border: '#F5B5B0', icon: IconBandage,       dot: '#B42318' },
  recuperacion:           { label: 'Recuperación',    color: '#B76A00', bg: '#FFF4DE', border: '#F7D69A', icon: IconReload,        dot: '#B76A00' },
  suspendido:             { label: 'Suspendido',      color: '#6941C6', bg: '#F1ECFF', border: '#D6BBFB', icon: IconBan,           dot: '#6941C6' },
  ausente:                { label: 'Ausente',         color: '#667069', bg: '#F2F4F3', border: '#D9DED9', icon: IconHome,          dot: '#667069' },
  no_seleccionado:        { label: 'No seleccionado', color: '#8A928C', bg: '#F7F8F6', border: '#E7EAE6', icon: IconCircleDashed,  dot: '#8A928C' },
}

/**
 * Opciones que el jugador puede declarar para disponibilidad ante un partido.
 * NO incluye 'no_seleccionado' (ese lo asigna el coach, no el jugador).
 */
export const AVAILABILITY_OPTIONS: {
  value: string
  label: string
  sublabel: string
  color: string
  bg: string
  border: string
  icon: StatusIcon
}[] = [
  { value: 'disponible',             label: 'Disponible',      sublabel: 'Listo para jugar',        color: '#007633', bg: '#E8F8EF', border: '#BCECCF', icon: IconCircleCheck },
  { value: 'disponible_restriccion', label: 'Con restricción', sublabel: 'Disponible con reservas', color: '#0277A8', bg: '#E8F5FB', border: '#B8E1F2', icon: IconAlertTriangle },
  { value: 'lesionado',              label: 'Lesionado',       sublabel: 'No puedo jugar',          color: '#B42318', bg: '#FDECEC', border: '#F5B5B0', icon: IconBandage },
  { value: 'recuperacion',           label: 'En recuperación', sublabel: 'Todavía recuperándome',   color: '#B76A00', bg: '#FFF4DE', border: '#F7D69A', icon: IconReload },
  { value: 'suspendido',             label: 'Suspendido',      sublabel: 'Sanción vigente',         color: '#6941C6', bg: '#F1ECFF', border: '#D6BBFB', icon: IconBan },
  { value: 'ausente',                label: 'Ausente',         sublabel: 'No voy a estar',          color: '#667069', bg: '#F2F4F3', border: '#D9DED9', icon: IconHome },
]

/** Estado de la ficha federativa. Reusa la familia de status tokens del DS. */
export const FED_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: StatusIcon }> = {
  vigente:   { label: 'Al día',     color: '#007633', bg: '#E8F8EF', border: '#BCECCF', icon: IconCircleCheck },
  vencida:   { label: 'Vencida',    color: '#B76A00', bg: '#FFF4DE', border: '#F7D69A', icon: IconAlertTriangle },
  tramite:   { label: 'En trámite', color: '#0277A8', bg: '#E8F5FB', border: '#B8E1F2', icon: IconClock },
  sin_ficha: { label: 'No fichado', color: '#8A928C', bg: '#F7F8F6', border: '#E7EAE6', icon: IconFileOff },
}

export function ClubTag() {
  return (
    <span className="rounded-full bg-(--bg-surface-brand) px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-(--text-brand)">
      Club
    </span>
  )
}
