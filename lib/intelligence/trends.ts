/**
 * Tendencia del plantel — cómo viene, no solo cómo está hoy.
 *
 * Un número suelto ("RPE promedio 7,2") no dice nada: no sabés si es alto para
 * este plantel, si viene subiendo, ni si el dato de hoy es raro. Lo que hace
 * decidir es la comparación contra uno mismo — el techo alcanzado, el período
 * anterior y la media.
 *
 * ─── Dos reglas que gobiernan este módulo ────────────────────────────────────
 *
 * 1. **Un día sin respuestas no es un punto.** No se interpola: la línea corta.
 *    Un gráfico que inventa continuidad dibuja caídas que nunca pasaron, y
 *    alguien decide sobre eso.
 *
 * 2. **Nada de porcentajes contra baseline.** Con pocos datos un "+38% vs. la
 *    media" explota y asusta por nada. Valores absolutos, en su unidad.
 *
 * El módulo produce la serie DIARIA completa; los cuatro números comparados se
 * calculan después, según el rango que el usuario esté mirando (`resumir`).
 */

export type TrendKey = 'esfuerzo' | 'bienestar' | 'carga' | 'respuesta'

/** Rango visible. Define qué se muestra y sobre qué se comparan los números. */
export type TrendRange = 'semana' | 'mes' | 'anio'

export const RANGE_DAYS: Record<TrendRange, number> = {
  semana: 7,
  mes: 30,
  anio: 365,
}

/** Ventana que se trae de la base. Alcanza para la vista anual. */
export const TREND_WINDOW_DAYS = 365

export type TrendSample = {
  /** ISO del día. */
  at: string
  value: number
  /** Cuántas observaciones respaldan el punto. */
  n: number
}

export type TrendTopic = {
  key: TrendKey
  label: string
  /** Cómo leer un valor alto. El esfuerzo alto no es "bueno". */
  higherIsBetter: boolean
  unit: string
  /** Escala fija del eje Y, o `null` para que se ajuste al dato. */
  domain: [number, number] | null
  /** Serie diaria. Solo días con datos. */
  samples: TrendSample[]
}

/** Los cuatro números, ya calculados para un rango. */
export type TrendSummary = {
  current: number | null
  previous: number | null
  max: number | null
  mean: number | null
  /** Observaciones dentro del rango. */
  sampleSize: number
}

const DIA_MS = 24 * 60 * 60 * 1000

/** Mínimo de observaciones en el rango para dibujar el tópico. */
const MIN_TOTAL = 4

export type TrendInput = {
  playerId: string
  rpe: number | null
  feeling: number | null
  /** Unidades de carga de la sesión (RPE × minutos). Solo sesiones de rutina. */
  units: number | null
  respondedAt: string
}

function redondear(n: number, decimales = 1): number {
  const f = 10 ** decimales
  return Math.round(n * f) / f
}

function claveDia(t: Date): string {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

/**
 * Agrupa por día calendario y aplica el reductor del tópico.
 * Los días sin dato simplemente no aparecen en la serie.
 */
function serieDiaria(
  rows: TrendInput[],
  reducir: (rows: TrendInput[]) => { value: number | null; n: number },
): TrendSample[] {
  const dias = new Map<string, TrendInput[]>()

  for (const row of rows) {
    const t = new Date(row.respondedAt)
    if (!Number.isFinite(t.getTime())) continue
    const key = claveDia(t)
    const lista = dias.get(key) ?? []
    lista.push(row)
    dias.set(key, lista)
  }

  return Array.from(dias.entries())
    .map(([key, lista]) => {
      const { value, n } = reducir(lista)
      return value == null ? null : { at: `${key}T12:00:00`, value, n }
    })
    .filter((s): s is TrendSample => s != null)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
}

function promedio(nums: number[], decimales = 1): { value: number | null; n: number } {
  if (nums.length === 0) return { value: null, n: 0 }
  return {
    value: redondear(nums.reduce((a, b) => a + b, 0) / nums.length, decimales),
    n: nums.length,
  }
}

export function buildTrends({
  checkins,
  totalAthletes,
}: {
  checkins: TrendInput[]
  totalAthletes: number
}): TrendTopic[] {
  const topics: TrendTopic[] = [
    {
      key: 'esfuerzo',
      label: 'Esfuerzo',
      higherIsBetter: false,
      unit: '/10',
      domain: [1, 10],
      samples: serieDiaria(checkins, (rows) =>
        promedio(rows.map((r) => r.rpe).filter((v): v is number => v != null))),
    },
    {
      key: 'bienestar',
      label: 'Bienestar',
      higherIsBetter: true,
      unit: '/5',
      domain: [1, 5],
      samples: serieDiaria(checkins, (rows) =>
        promedio(rows.map((r) => r.feeling).filter((v): v is number => v != null))),
    },
    {
      // Carga = RPE × minutos de la sesión (sRPE). La duración sale de lo que
      // tardó el atleta en HACER la rutina, no de lo que dura el evento en el
      // calendario: el calendario dice cuánto se planificó, la sesión dice
      // cuánto entrenó de verdad.
      key: 'carga',
      label: 'Carga',
      higherIsBetter: false,
      unit: ' UA',
      domain: null,
      samples: serieDiaria(checkins, (rows) =>
        promedio(rows.map((r) => r.units).filter((v): v is number => v != null), 0)),
    },
    {
      // El denominador es el plantel entero a propósito: es la métrica que dice
      // si el resto del Brief está mirando a todos o a una minoría.
      key: 'respuesta',
      label: 'Respuesta al Pulse',
      higherIsBetter: true,
      unit: '%',
      domain: [0, 100],
      samples: totalAthletes <= 0 ? [] : serieDiaria(checkins, (rows) => {
        const distintos = new Set(rows.map((r) => r.playerId)).size
        return { value: Math.round((distintos / totalAthletes) * 100), n: distintos }
      }),
    },
  ]

  return topics.filter((t) => t.samples.length > 0)
}

/**
 * Los cuatro números para el rango visible.
 *
 * `current` y `previous` se calculan sobre el PERÍODO, no sobre el último
 * punto: comparar el día de hoy contra el de ayer es ruido. En la vista
 * semanal se compara esta semana contra la anterior; en la anual, este mes
 * contra el anterior.
 */
export function resumir(topic: TrendTopic, range: TrendRange, now = Date.now()): TrendSummary {
  const dias = RANGE_DAYS[range]
  const desde = now - dias * DIA_MS

  const enRango = topic.samples.filter((s) => new Date(s.at).getTime() >= desde)
  if (enRango.length === 0) {
    return { current: null, previous: null, max: null, mean: null, sampleSize: 0 }
  }

  // El período de comparación: una semana, una semana; un mes, una semana;
  // un año, un mes.
  const periodo = range === 'anio' ? 30 : range === 'mes' ? 7 : 1
  const corte = now - periodo * DIA_MS
  const corteAnterior = corte - periodo * DIA_MS

  const media = (arr: TrendSample[]) =>
    arr.length === 0 ? null : redondear(arr.reduce((a, s) => a + s.value, 0) / arr.length)

  const actuales = enRango.filter((s) => new Date(s.at).getTime() >= corte)
  const anteriores = enRango.filter((s) => {
    const t = new Date(s.at).getTime()
    return t >= corteAnterior && t < corte
  })

  const valores = enRango.map((s) => s.value)

  return {
    // Si el período en curso todavía no tiene datos, vale el último dato que
    // sí hubo: un guión haría pensar que se rompió algo.
    current: media(actuales) ?? enRango[enRango.length - 1]!.value,
    previous: media(anteriores),
    max: redondear(Math.max(...valores)),
    mean: redondear(valores.reduce((a, b) => a + b, 0) / valores.length),
    sampleSize: enRango.reduce((acc, s) => acc + s.n, 0),
  }
}

/** ¿Hay suficiente en este rango para mostrar el tópico? */
export function tieneDatos(summary: TrendSummary): boolean {
  return summary.sampleSize >= MIN_TOTAL
}
