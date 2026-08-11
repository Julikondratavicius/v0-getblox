/**
 * Agrupar los casos por motivo — el nivel intermedio del Brief.
 *
 * Con quince atletas una lista plana alcanza. Con noventa, no: para ver el
 * caso número veinte hay que desplegar diecinueve, y en el camino se pierde de
 * vista qué había arriba. El problema no es el largo de la lista, es que **no
 * hay un nivel entre "el plantel entero" y "un atleta"**.
 *
 * Este módulo crea ese nivel. Tres escalones:
 *
 *   1. la franja de tendencia   → cómo viene el plantel
 *   2. los grupos por motivo    → dónde está el problema
 *   3. el caso                  → qué le pasa a esta persona
 *
 * Bajar un escalón nunca hace perder el de arriba: los grupos siguen visibles
 * con su contador aunque estén cerrados.
 */

import type { AthleteDecisionCase, IntelligenceSignalType } from '@/lib/intelligence/types'
import type { IntelligencePriority } from '@/lib/intelligence/types'

export type AttentionTheme =
  | 'bienestar'
  | 'carga'
  | 'disponibilidad'
  | 'plantel'
  | 'fichas'

/**
 * Qué motivo representa cada regla.
 *
 * El motivo se decide por la señal QUE ELEVÓ el caso (la de mayor score, que
 * viene primera), no por todas: un atleta con bienestar bajo y la ficha por
 * vencer es un caso de bienestar que además tiene un trámite pendiente, no
 * medio caso de cada cosa.
 */
const THEME_OF: Record<IntelligenceSignalType, AttentionTheme> = {
  low_feeling:        'bienestar',
  athlete_note:       'bienestar',
  high_rpe:           'carga',
  sustained_rpe:      'carga',
  event_availability: 'disponibilidad',
  player_status:      'plantel',
  prolonged_absence:  'plantel',
  federation_expiry:  'fichas',
}

export const THEME_META: Record<AttentionTheme, { label: string; hint: string }> = {
  bienestar:      { label: 'Bienestar',        hint: 'Cómo dicen que se sienten' },
  carga:          { label: 'Carga y esfuerzo', hint: 'Cuánto les está costando' },
  disponibilidad: { label: 'Disponibilidad',   hint: 'Quién no llega a lo que viene' },
  plantel:        { label: 'Estado del plantel', hint: 'Bajas y situaciones abiertas' },
  fichas:         { label: 'Fichas',           hint: 'Trámites que vencen' },
}

/** Orden de los grupos: primero lo que habla del atleta, después lo administrativo. */
const THEME_ORDER: AttentionTheme[] = [
  'bienestar',
  'carga',
  'disponibilidad',
  'plantel',
  'fichas',
]

const PRIORITY_RANK: Record<IntelligencePriority, number> = {
  alta: 3,
  media: 2,
  seguimiento: 1,
}

export type AttentionGroup = {
  theme: AttentionTheme
  label: string
  hint: string
  cases: AthleteDecisionCase[]
  /** La prioridad más alta adentro. Decide el color y si abre por defecto. */
  topPriority: IntelligencePriority
  /** Cuántos casos de prioridad alta hay adentro. */
  altaCount: number
}

export function themeOfCase(case_: AthleteDecisionCase): AttentionTheme {
  const top = case_.signals[0]
  return (top && THEME_OF[top.type]) ?? 'plantel'
}

/**
 * Agrupa los casos ya rankeados, conservando el orden dentro de cada grupo.
 * Devuelve solo los grupos con contenido.
 */
export function groupCases(cases: AthleteDecisionCase[]): AttentionGroup[] {
  const byTheme = new Map<AttentionTheme, AthleteDecisionCase[]>()

  for (const c of cases) {
    const theme = themeOfCase(c)
    const list = byTheme.get(theme) ?? []
    list.push(c)
    byTheme.set(theme, list)
  }

  const groups: AttentionGroup[] = []

  for (const theme of THEME_ORDER) {
    const list = byTheme.get(theme)
    if (!list || list.length === 0) continue

    groups.push({
      theme,
      label: THEME_META[theme].label,
      hint: THEME_META[theme].hint,
      cases: list,
      topPriority: list.reduce<IntelligencePriority>(
        (acc, c) => (PRIORITY_RANK[c.priority] > PRIORITY_RANK[acc] ? c.priority : acc),
        'seguimiento',
      ),
      altaCount: list.filter((c) => c.priority === 'alta').length,
    })
  }

  // Primero la urgencia, y dentro de la misma urgencia manda el TEMA — no la
  // cantidad.
  //
  // Ordenar por cantidad parece razonable y está mal: cuatro fichas por vencer
  // quedaban arriba de un atleta diciendo que se siente 1/5. El volumen de un
  // trámite no compite con el estado de una persona, y eso es exactamente lo
  // que THEME_ORDER codifica. La cantidad solo desempata dentro del tema.
  return groups.sort((a, b) => PRIORITY_RANK[b.topPriority] - PRIORITY_RANK[a.topPriority]
    || THEME_ORDER.indexOf(a.theme) - THEME_ORDER.indexOf(b.theme)
    || b.altaCount - a.altaCount)
}

/**
 * Qué grupos arrancan abiertos.
 *
 * Los que tienen algo urgente: si Blox dice que hay una prioridad alta, no
 * puede además pedir un clic para mostrarla. Si no hay ninguna urgente, se
 * abre el primero para que la pantalla nunca aparezca toda cerrada.
 */
export function defaultOpenThemes(groups: AttentionGroup[]): Set<AttentionTheme> {
  const conAlta = groups.filter((g) => g.altaCount > 0).map((g) => g.theme)
  if (conAlta.length > 0) return new Set(conAlta)
  return new Set(groups.slice(0, 1).map((g) => g.theme))
}
