/**
 * Qué le está pasando a esta persona, en castellano.
 *
 * El caso expandido mostraba una lista de campos con forma de línea de tiempo:
 * decía qué dato llegó y cuándo, pero no contaba una historia. Leer
 * "Sensación: 1/5 · Pulse · hace 2 h" obliga a armar el relato en la cabeza,
 * y armar el relato es justamente el trabajo que Blox tiene que ahorrar.
 *
 * Este módulo compone el párrafo que un coach le diría a otro: qué viene
 * pasando, qué dijo el atleta, y qué hay por delante.
 *
 * ─── Determinístico a propósito ──────────────────────────────────────────────
 *
 * No hay LLM acá. Las frases se arman de las mismas señales que ya produjo el
 * motor, así que el texto es auditable, gratis, instantáneo y no puede
 * inventar un dato que el atleta nunca reportó — que en un contexto de salud
 * es exactamente el riesgo que no se puede correr.
 */

import type { AthleteDecisionCase, IntelligenceSignal } from '@/lib/intelligence/types'

/** El valor de la primera evidencia de la señal. */
function valor(s: IntelligenceSignal): string {
  return s.evidence[0]?.value ?? ''
}

function detalle(s: IntelligenceSignal): string | null {
  const d = s.evidence[0]?.detail?.trim()
  return d || null
}

/**
 * La frase de cada señal. En presente y con el sujeto tácito: el nombre ya
 * está arriba en la fila, repetirlo en cada oración suena a robot.
 */
function frase(s: IntelligenceSignal, nombre: string): string | null {
  switch (s.type) {
    case 'low_feeling': {
      const evento = detalle(s)
      return `reportó sentirse ${valor(s)}${evento ? ` después de ${evento.toLocaleLowerCase('es')}` : ''}`
    }

    case 'high_rpe': {
      const evento = detalle(s)
      return `marcó un esfuerzo de ${valor(s)}${evento ? ` en ${evento.toLocaleLowerCase('es')}` : ''}`
    }

    case 'sustained_rpe':
      return `viene sosteniendo esfuerzo alto en ${s.evidence.length} de sus últimos registros`

    case 'athlete_note':
      return `escribió: «${valor(s)}»`

    case 'event_availability': {
      // El titular ya dice a qué evento y cuándo. Acá suma el motivo, que es
      // lo que el titular no puede contener.
      const motivo = detalle(s)
      const base = s.title.charAt(0).toLocaleLowerCase('es') + s.title.slice(1)
      return motivo ? `${base}, y aclaró: «${motivo}»` : base
    }

    case 'player_status':
      return `figura como ${valor(s).toLocaleLowerCase('es')} en el plantel`

    case 'prolonged_absence':
      return `lleva ${valor(s)} en ese estado`

    case 'federation_expiry':
      return `tiene la ficha federativa ${valor(s).toLocaleLowerCase('es')}`

    default:
      return s.title.charAt(0).toLocaleLowerCase('es') + s.title.slice(1)
  }
}

/** Conectores por posición. El primero no lleva; los demás encadenan. */
const CONECTORES = ['', 'Además, ', 'Y ', 'También ']

function mayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1)
}

/**
 * El párrafo del caso.
 *
 * Máximo cuatro frases: más que eso deja de ser un relato y vuelve a ser una
 * lista, que es de donde veníamos. Las señales llegan ordenadas por score, así
 * que si hay que cortar se corta lo menos importante.
 */
export function buildNarrative(case_: AthleteDecisionCase): string {
  const nombre = case_.athlete.name.split(/\s+/)[0] ?? 'El atleta'

  const frases = case_.signals
    .map((s) => frase(s, nombre))
    .filter((f): f is string => !!f)
    .slice(0, CONECTORES.length)

  if (frases.length === 0) return case_.headline

  const oraciones = frases.map((f, i) => {
    const conector = CONECTORES[i] ?? 'También '
    return i === 0 ? `${nombre} ${f}.` : `${conector}${f}.`
  })

  return oraciones.map((o, i) => (i === 0 ? o : mayuscula(o))).join(' ')
}

/**
 * La pregunta abierta del caso: qué hay que averiguar antes de decidir.
 *
 * Va separada del párrafo porque no es lo que pasó, es lo que falta. Mezclarlas
 * hace que el relato termine en una recomendación y se lea como una orden.
 */
export function buildOpenQuestion(case_: AthleteDecisionCase): string | null {
  const top = case_.signals[0]
  return top?.recommendation ?? null
}
