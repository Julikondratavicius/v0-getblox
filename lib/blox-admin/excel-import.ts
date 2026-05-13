/**
 * Lógica pura de parseo de Excel → RoutineDay[]
 * Sin efectos secundarios, testeable.
 */
import type { RoutineDay, RoutineExercise, RoutineSection } from '@/lib/blox-admin/types'

export type ColMap = {
  day?: string        // columna que contiene el nombre del día
  section?: string    // columna que contiene el nombre de la sección/bloque
  exercise: string    // columna obligatoria con el nombre del ejercicio
  sets?: string
  reps?: string
  rest?: string
  notes?: string
}

export type ExcelRow = Record<string, string | number | null | undefined>

/** Intenta auto-detectar el mapeo de columnas por nombre fuzzy */
export function autoDetectColMap(headers: string[]): ColMap {
  function find(...candidates: string[]): string | undefined {
    return headers.find((h) =>
      candidates.some((c) => h.toLowerCase().includes(c.toLowerCase())),
    )
  }
  return {
    day:      find('día', 'dia', 'day', 'jornada', 'sesion', 'sesión'),
    section:  find('sección', 'seccion', 'section', 'bloque', 'modulo', 'módulo', 'fase'),
    exercise: find('ejercicio', 'exercise', 'nombre', 'name', 'movimiento') ?? headers[0] ?? 'ejercicio',
    sets:     find('series', 'sets', 'serie'),
    reps:     find('reps', 'repeticiones', 'rep'),
    rest:     find('descanso', 'rest', 'pausa', 'recuperación', 'recuperacion'),
    notes:    find('nota', 'note', 'notas', 'notes', 'obs', 'observ', 'comentario'),
  }
}

function str(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

function newId(): string {
  return crypto.randomUUID()
}

/** Convierte filas de Excel con un ColMap en RoutineDay[] */
export function parseRowsToRoutineDays(rows: ExcelRow[], colMap: ColMap): RoutineDay[] {
  const dayMap = new Map<string, Map<string, RoutineExercise[]>>()
  const dayOrder: string[] = []
  const sectionOrder = new Map<string, string[]>()

  for (const row of rows) {
    const exName = str(row[colMap.exercise])
    if (!exName) continue // ignorar filas vacías

    const dayKey  = colMap.day     ? str(row[colMap.day])     || 'Día A' : 'Día A'
    const secKey  = colMap.section ? str(row[colMap.section]) || 'Bloque principal' : 'Bloque principal'

    const setsVal = colMap.sets  ? str(row[colMap.sets])  : ''
    const repsVal = colMap.reps  ? str(row[colMap.reps])  : ''
    const restVal = colMap.rest  ? str(row[colMap.rest])  : ''
    const noteVal = colMap.notes ? str(row[colMap.notes]) : ''

    let setsReps = ''
    if (setsVal && repsVal) setsReps = `${setsVal}x${repsVal}`
    else if (setsVal)       setsReps = `${setsVal} series`
    else if (repsVal)       setsReps = repsVal

    const ex: RoutineExercise = {
      id: newId(),
      name: exName,
      setsReps,
      rest: restVal,
      notes: noteVal,
    }

    // Mantener orden de inserción
    if (!dayMap.has(dayKey)) {
      dayMap.set(dayKey, new Map())
      dayOrder.push(dayKey)
      sectionOrder.set(dayKey, [])
    }
    const sections = dayMap.get(dayKey)!
    const secList  = sectionOrder.get(dayKey)!
    if (!sections.has(secKey)) {
      sections.set(secKey, [])
      secList.push(secKey)
    }
    sections.get(secKey)!.push(ex)
  }

  // Construir el array de RoutineDay
  return dayOrder.map((dayKey) => {
    const sections = dayMap.get(dayKey)!
    const secList  = sectionOrder.get(dayKey)!

    const builtSections: RoutineSection[] = secList.map((secKey) => ({
      id: newId(),
      name: secKey,
      collapsed: false,
      exercises: sections.get(secKey)!,
    }))

    return {
      id: newId(),
      name: dayKey,
      collapsed: false,
      sections: builtSections,
    }
  })
}
