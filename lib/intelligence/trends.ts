/**
 * Tendencia del plantel — cómo viene, no solo cómo está hoy.
 *
 * Un número suelto ("RPE promedio 7,2") no dice nada: no sabés si es alto para
 * este plantel, si viene subiendo, ni si el dato de hoy es raro. Lo que hace
 * decidir es la comparación contra uno mismo — el máximo alcanzado, la semana
 * anterior y la media de la ventana.
 *
 * ─── Dos reglas que gobiernan este módulo ────────────────────────────────────
 *
 * 1. **Un punto con pocas respuestas no es un punto.** Si una semana tuvo dos
 *    check-ins, el promedio de esas dos no representa al plantel. Se devuelve
 *    `null` y el gráfico corta la línea, en vez de dibujar una caída que no
 *    existió. Un gráfico que inventa continuidad es peor que no tenerlo.
 *
 * 2. **Nada de porcentajes contra baseline.** Con pocos datos, un "+38% vs. la
 *    media" explota y asusta por nada. Se muestran valores absolutos: el número
 *    de hoy, el de antes, el techo y la media, todos en su unidad original.
 */

export type TrendKey = 'esfuerzo' | 'bienestar' | 'respuesta'

export type TrendPoint = {
  /** ISO del inicio del período que resume el punto. */
  from: string
  /** Promedio del período. `null` = no hubo respuestas suficientes. */
  value: number | null
  /** Cuántas observaciones respaldan el punto. */
  n: number
}

/** Una observación del plantel en un día concreto, lista para graficar. */
export type TrendSample = {
  at: string
  value: number
}

export type TrendTopic = {
  key: TrendKey
  label: string
  /** Cómo leer un valor alto. El esfuerzo alto no es "bueno". */
  higherIsBetter: boolean
  unit: string
  /** Mínimo y máximo de la escala, para el eje Y. */
  domain: [number, number]
  /**
   * Serie diaria para el gráfico. Un punto por día CON datos: los días sin
   * respuestas no aparecen, así la línea corta en vez de inventar continuidad.
   */
  samples: TrendSample[]
  /** Resumen semanal — los cuatro números que se comparan entre sí. */
  points: TrendPoint[]
  current: number | null
  previous: number | null
  max: number | null
  mean: number | null
  /** Observaciones totales en la ventana. */
  sampleSize: number
}

/** Mínimo de observaciones para que un período cuente como punto. */
const MIN_POR_PERIODO = 3

/** Mínimo total para dibujar el tópico. Debajo de esto no hay tendencia, hay ruido. */
const MIN_TOTAL = 6

/** Cuántos períodos (semanas) mira la franja. */
export const TREND_BUCKETS = 6

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000

export type TrendInput = {
  playerId: string
  rpe: number | null
  feeling: number | null
  respondedAt: string
}

function redondear(n: number): number {
  return Math.round(n * 10) / 10
}

/**
 * Reparte las observaciones en `TREND_BUCKETS` semanas hacia atrás desde `now`.
 * El último bucket es la semana en curso.
 */
function bucketizar(rows: TrendInput[], now: number): TrendInput[][] {
  const buckets: TrendInput[][] = Array.from({ length: TREND_BUCKETS }, () => [])

  for (const row of rows) {
    const t = new Date(row.respondedAt).getTime()
    if (!Number.isFinite(t)) continue

    const atras = Math.floor((now - t) / SEMANA_MS)
    if (atras < 0 || atras >= TREND_BUCKETS) continue

    // `atras = 0` es la semana en curso → último bucket.
    buckets[TREND_BUCKETS - 1 - atras]!.push(row)
  }

  return buckets
}

/** Agrupa por día calendario, para la serie que se grafica. */
function porDia(
  rows: TrendInput[],
  valorDe: (rows: TrendInput[]) => { value: number | null; n: number },
): TrendSample[] {
  const dias = new Map<string, TrendInput[]>()

  for (const row of rows) {
    const t = new Date(row.respondedAt)
    if (!Number.isFinite(t.getTime())) continue
    const key = `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`
    const lista = dias.get(key) ?? []
    lista.push(row)
    dias.set(key, lista)
  }

  return Array.from(dias.entries())
    .map(([, lista]) => {
      const { value } = valorDe(lista)
      // El día se ancla al primer registro, no al `key`, para no reconstruir
      // la fecha a mano.
      const at = lista
        .map((r) => r.respondedAt)
        .sort()[0]!
      return value == null ? null : { at, value }
    })
    .filter((s): s is TrendSample => s != null)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
}

function resumir(
  key: TrendKey,
  label: string,
  higherIsBetter: boolean,
  unit: string,
  domain: [number, number],
  buckets: TrendInput[][],
  now: number,
  valorDe: (rows: TrendInput[]) => { value: number | null; n: number },
): TrendTopic {
  const points: TrendPoint[] = buckets.map((rows, i) => {
    const { value, n } = valorDe(rows)
    return {
      from: new Date(now - (TREND_BUCKETS - 1 - i) * SEMANA_MS).toISOString(),
      value: n >= MIN_POR_PERIODO ? value : null,
      n,
    }
  })

  const conDato = points.filter((p) => p.value != null).map((p) => p.value!)
  const sampleSize = points.reduce((acc, p) => acc + p.n, 0)

  // `current` es el último período CON dato, no necesariamente el último
  // período: si esta semana todavía nadie respondió, el número de la semana
  // pasada sigue siendo el vigente.
  const current = conDato.length > 0 ? conDato[conDato.length - 1]! : null
  const previous = conDato.length > 1 ? conDato[conDato.length - 2]! : null

  return {
    key,
    label,
    higherIsBetter,
    unit,
    domain,
    samples: porDia(buckets.flat(), valorDe),
    points,
    current,
    previous,
    max:  conDato.length > 0 ? redondear(Math.max(...conDato)) : null,
    mean: conDato.length > 0 ? redondear(conDato.reduce((a, b) => a + b, 0) / conDato.length) : null,
    sampleSize,
  }
}

function promedio(nums: number[]): { value: number | null; n: number } {
  if (nums.length === 0) return { value: null, n: 0 }
  return { value: redondear(nums.reduce((a, b) => a + b, 0) / nums.length), n: nums.length }
}

/**
 * Arma la franja de tendencia del plantel.
 *
 * Devuelve solo los tópicos con datos suficientes: una tarjeta vacía ocupa el
 * mismo lugar que una llena y no dice nada.
 */
export function buildTrends({
  checkins,
  totalAthletes,
  now = Date.now(),
}: {
  checkins: TrendInput[]
  totalAthletes: number
  now?: number
}): TrendTopic[] {
  const buckets = bucketizar(checkins, now)

  const esfuerzo = resumir(
    'esfuerzo', 'Esfuerzo', false, '/10', [1, 10], buckets, now,
    (rows) => promedio(rows.map((r) => r.rpe).filter((v): v is number => v != null)),
  )

  const bienestar = resumir(
    'bienestar', 'Bienestar', true, '/5', [1, 5], buckets, now,
    (rows) => promedio(rows.map((r) => r.feeling).filter((v): v is number => v != null)),
  )

  // Respuesta: cuántos atletas distintos contestaron, sobre el plantel. El
  // denominador es el plantel entero a propósito — es la métrica que dice si
  // el resto del Brief está mirando a todos o a una minoría.
  const respuesta = resumir(
    'respuesta', 'Respuesta al Pulse', true, '%', [0, 100], buckets, now,
    (rows) => {
      if (totalAthletes <= 0) return { value: null, n: 0 }
      const distintos = new Set(rows.map((r) => r.playerId)).size
      return {
        value: Math.round((distintos / totalAthletes) * 100),
        // El respaldo del punto es la gente que contestó, no las respuestas:
        // diez check-ins de una persona no son una semana representativa.
        n: distintos,
      }
    },
  )

  return [esfuerzo, bienestar, respuesta].filter((t) => t.sampleSize >= MIN_TOTAL)
}
