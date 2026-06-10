/**
 * Datos de salud estructurados del alumno.
 *
 * Vive en la columna `clients.health_data` (jsonb). Tres listas estructuradas
 * + un campo de texto libre para lo que no entra en las categorías.
 *
 * El coach es el responsable del registro (exposición legal). El alumno
 * NO ve estos datos en V1.
 */

export type HealthInjury = {
  id: string
  zona: string             // "rodilla derecha", "L4-L5"
  descripcion: string      // "menisco interno"
  activa: boolean
  fecha_inicio?: string    // YYYY-MM-DD opcional
}

export type HealthCondition = {
  id: string
  tipo: string             // "Hipertensión", "Diabetes II", "Asma"
  detalle: string          // contexto adicional
}

export type HealthMedication = {
  id: string
  nombre: string           // "Enalapril 10mg"
  notas: string            // "antes del entreno evitar AINEs"
}

export type HealthData = {
  lesiones: HealthInjury[]
  condiciones: HealthCondition[]
  medicacion: HealthMedication[]
  observaciones: string
}

export function emptyHealthData(): HealthData {
  return {
    lesiones: [],
    condiciones: [],
    medicacion: [],
    observaciones: '',
  }
}

/**
 * Normaliza un valor recibido desde la DB. Tolera nulls, formatos viejos,
 * o campos faltantes — siempre devuelve una HealthData válida.
 */
export function parseHealthData(raw: unknown): HealthData {
  if (!raw || typeof raw !== 'object') return emptyHealthData()
  const r = raw as Record<string, unknown>
  return {
    lesiones:    Array.isArray(r.lesiones)    ? (r.lesiones as HealthInjury[])      : [],
    condiciones: Array.isArray(r.condiciones) ? (r.condiciones as HealthCondition[]) : [],
    medicacion:  Array.isArray(r.medicacion)  ? (r.medicacion as HealthMedication[]) : [],
    observaciones: typeof r.observaciones === 'string' ? r.observaciones : '',
  }
}

/** Genera un id corto y único para items nuevos del cliente. */
export function newHealthItemId(): string {
  return Math.random().toString(36).slice(2, 10)
}

/** Devuelve true si no hay nada registrado. */
export function isHealthDataEmpty(h: HealthData): boolean {
  return (
    h.lesiones.length === 0 &&
    h.condiciones.length === 0 &&
    h.medicacion.length === 0 &&
    h.observaciones.trim() === ''
  )
}

/**
 * Resumen para mostrar colapsado en el perfil del cliente.
 * Ej: "2 lesiones activas · 1 condición · 1 medicación"
 */
export function summarizeHealth(h: HealthData): string {
  const parts: string[] = []
  const lesionesActivas = h.lesiones.filter((l) => l.activa).length
  if (lesionesActivas > 0) {
    parts.push(`${lesionesActivas} lesión${lesionesActivas > 1 ? 'es' : ''} activa${lesionesActivas > 1 ? 's' : ''}`)
  }
  if (h.condiciones.length > 0) {
    parts.push(`${h.condiciones.length} condición${h.condiciones.length > 1 ? 'es' : ''}`)
  }
  if (h.medicacion.length > 0) {
    parts.push(`${h.medicacion.length} medicación${h.medicacion.length > 1 ? 'es' : ''}`)
  }
  if (parts.length === 0 && h.observaciones.trim()) {
    parts.push('observaciones cargadas')
  }
  return parts.join(' · ')
}
