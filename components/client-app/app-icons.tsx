/**
 * app-icons — fuente única de íconos semánticos de la app del atleta (/c/[token]).
 *
 * Reemplaza los emojis por Tabler Icons (outline-rounded) con una convención
 * consistente. Los colores/bg quedan en cada caller (varían entre superficies
 * light y dark); acá vive solo la CLASIFICACIÓN + el ícono, sin duplicar lógica.
 *
 * Convención de render: <Icon size={n} stroke={1.75} /> heredando currentColor.
 */

import type { ComponentType, CSSProperties } from 'react'
import {
  IconFlame,
  IconStretching,
  IconHeartbeat,
  IconTarget,
  IconLink,
  IconBolt,
  IconScale,
  IconBarbell,
  IconArrowBigUpLines,
  IconWeight,
  IconArrowBigDownLines,
} from '@tabler/icons-react'
import { markExercise } from '@/lib/marks/catalog'

/** Props mínimas que aceptan todos los íconos Tabler; evita depender de sus tipos. */
export type AppIcon = ComponentType<{
  size?: number | string
  stroke?: number | string
  className?: string
  color?: string
  style?: CSSProperties
}>

// ── Secciones/tipos de sesión ────────────────────────────────────────────────

export type SectionKind =
  | 'warmup'
  | 'cooldown'
  | 'cardio'
  | 'core'
  | 'connector'
  | 'ballistic'
  | 'balance'
  | 'main'

/** Clasifica una sección por su nombre (misma heurística que usaban los emojis). */
export function sectionKind(name: string): SectionKind {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm') || l.includes('movilidad')) return 'warmup'
  if (l.includes('estir') || l.includes('cool') || l.includes('flex') || l.includes('recuper')) return 'cooldown'
  if (l.includes('cardio') || l.includes('aerob')) return 'cardio'
  if (l.includes('core') || l.includes('abdom') || l.includes('zona')) return 'core'
  if (l.includes('conector') || l.includes('activ')) return 'connector'
  if (l.includes('balist') || l.includes('potencia') || l.includes('pliom')) return 'ballistic'
  if (l.includes('equilib') || l.includes('complement')) return 'balance'
  return 'main'
}

export const SECTION_ICON: Record<SectionKind, AppIcon> = {
  warmup:    IconFlame,
  cooldown:  IconStretching,
  cardio:    IconHeartbeat,
  core:      IconTarget,
  connector: IconLink,
  ballistic: IconBolt,
  balance:   IconScale,
  main:      IconBarbell,
}

/** Ícono de una sección directamente por nombre. */
export function sectionIcon(name: string): AppIcon {
  return SECTION_ICON[sectionKind(name)]
}

// ── Ejercicios de fuerza (marcas / 1RM) ──────────────────────────────────────

/** Ícono por categoría de levantamiento. La diferenciación fina la dan color + label. */
export const MARK_CATEGORY_ICON: Record<string, AppIcon> = {
  Sentadilla: IconBarbell,
  Empuje:     IconArrowBigUpLines,
  Bisagra:    IconWeight,
  Tirón:      IconArrowBigDownLines,
  Olímpico:   IconBolt,
}

/** Ícono de un ejercicio por su key del catálogo de marcas. */
export function markKeyIcon(key: string): AppIcon {
  const category = markExercise(key)?.category
  return (category && MARK_CATEGORY_ICON[category]) || IconBarbell
}
