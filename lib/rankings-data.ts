// ================================================================
// RANKINGS HYROX — modelo de datos
//
// Los RESULTADOS reales por categoría viven en ./rankings-ba2026 (re-exportados
// abajo). Este archivo conserva además la lógica del "percentil" (herramienta
// "¿Dónde quedás vos?", hoy oculta) por si se reactiva más adelante.
// ================================================================

// ── Re-export del dataset real de resultados ────────────────────────────────
export type {
  CategoriaId,
  CategoriaGrupo,
  Categoria,
  AthleteResult,
  StationSplit,
} from './rankings-ba2026'
export {
  CATEGORIAS,
  RESULTADOS_BA2026,
  ESTACIONES_ORDEN,
  FUENTE_OFICIAL_URL,
  FUENTE_HYRESULT_URL,
  getCategoria,
  tieneResultados,
} from './rankings-ba2026'

// ════════════════════════════════════════════════════════════════════════════
// HERRAMIENTA DE PERCENTIL (oculta) — divisiones base + bandas de nivel
// ════════════════════════════════════════════════════════════════════════════

export type Division = 'open-h' | 'open-m' | 'pro-h' | 'pro-m'

export type DivisionInfo = {
  id:        Division
  label:     string
  short:     string
  genero:    'H' | 'M'
  tipo:      'open' | 'pro'
}

export const DIVISIONS: DivisionInfo[] = [
  { id: 'open-h', label: 'Open Hombres', short: 'Open H', genero: 'H', tipo: 'open' },
  { id: 'open-m', label: 'Open Mujeres', short: 'Open M', genero: 'M', tipo: 'open' },
  { id: 'pro-h',  label: 'Pro Hombres',  short: 'Pro H',  genero: 'H', tipo: 'pro' },
  { id: 'pro-m',  label: 'Pro Mujeres',  short: 'Pro M',  genero: 'M', tipo: 'pro' },
]

export function getDivision(id: string): DivisionInfo | undefined {
  return DIVISIONS.find((d) => d.id === id)
}

// ── Podios (para la herramienta de percentil) ───────────────────────────────
export type PodiumEntry = {
  puesto:  number
  nombre:  string
  pais:    string
  bandera: string
  tiempo:  string
  esArgentino?: boolean
}

export const PODIOS_BA2026: Record<Division, PodiumEntry[]> = {
  'pro-h': [
    { puesto: 1, nombre: 'Pelayo Menéndez Fernández', pais: 'España', bandera: '🇪🇸', tiempo: '57:01' },
    { puesto: 2, nombre: 'Alfons Deu Ruiz',           pais: 'España', bandera: '🇪🇸', tiempo: '1:00:30' },
    { puesto: 3, nombre: 'Marcus Moreira',            pais: 'Brasil', bandera: '🇧🇷', tiempo: '1:02:52' },
  ],
  'pro-m': [
    { puesto: 1, nombre: 'Terra Jackson',     pais: 'EE.UU.',    bandera: '🇺🇸', tiempo: '1:04:30' },
    { puesto: 2, nombre: 'Agustina Monopoli', pais: 'Argentina', bandera: '🇦🇷', tiempo: '1:06:56', esArgentino: true },
    { puesto: 3, nombre: 'Elena Rouco Chas',  pais: 'España',    bandera: '🇪🇸', tiempo: '1:08:46' },
  ],
  'open-h': [],
  'open-m': [],
}

// ── Récords argentinos del debut BA 2026 ────────────────────────────────────
export type RecordArg = {
  division: Division
  nombre:   string
  tiempo:   string
  detalle:  string
}

export const RECORDS_ARG: RecordArg[] = [
  { division: 'pro-h', nombre: 'Lago Guiraldes',    tiempo: '1:03:27', detalle: 'Mejor argentino — 5° en Pro Hombres, a 10s del 4° puesto.' },
  { division: 'pro-m', nombre: 'Agustina Monopoli',  tiempo: '1:06:56', detalle: 'Subcampeona — 2° en Pro Mujeres, podio internacional en el debut.' },
]

// ── Bandas de nivel por división ────────────────────────────────────────────
export type Nivel = 'principiante' | 'intermedio' | 'avanzado' | 'elite'

export type NivelBand = {
  nivel:   Nivel
  label:   string
  tagline: string
  color:   string
  minSeg:  number
  maxSeg:  number
}

function bandas(elite: number, avanzado: number, intermedio: number, principiante: number): NivelBand[] {
  return [
    { nivel: 'elite',        label: 'Élite',        tagline: 'Nivel clasificación a Championships', color: '#2a6b4a', minSeg: 0,          maxSeg: elite },
    { nivel: 'avanzado',     label: 'Avanzado',     tagline: 'Atleta competitivo',                  color: '#3db870', minSeg: elite,      maxSeg: avanzado },
    { nivel: 'intermedio',   label: 'Intermedio',   tagline: 'Entrena de forma regular',            color: '#7cc59a', minSeg: avanzado,   maxSeg: intermedio },
    { nivel: 'principiante', label: 'Principiante', tagline: 'Primera o segunda carrera',           color: '#b8d8c5', minSeg: intermedio, maxSeg: principiante },
  ]
}

function hms(h: number, m: number, s = 0): number {
  return h * 3600 + m * 60 + s
}

export const NIVELES: Record<Division, NivelBand[]> = {
  'open-h': bandas(hms(1, 5), hms(1, 25), hms(1, 45), hms(2, 30)),
  'open-m': bandas(hms(1, 15), hms(1, 35), hms(1, 55), hms(2, 40)),
  'pro-h':  bandas(hms(1, 0), hms(1, 10), hms(1, 25), hms(1, 50)),
  'pro-m':  bandas(hms(1, 8), hms(1, 20), hms(1, 35), hms(2, 0)),
}

const PERCENTIL_ANCLAS: Record<Division, [number, number][]> = {
  'open-h': [
    [hms(0, 57), 99.9], [hms(1, 5), 98], [hms(1, 15), 90], [hms(1, 25), 76],
    [hms(1, 35), 55], [hms(1, 45), 35], [hms(2, 0), 13], [hms(2, 10), 6], [hms(2, 30), 1],
  ],
  'open-m': [
    [hms(1, 4), 99.9], [hms(1, 15), 98], [hms(1, 25), 90], [hms(1, 35), 75],
    [hms(1, 45), 54], [hms(1, 55), 34], [hms(2, 10), 13], [hms(2, 20), 6], [hms(2, 40), 1],
  ],
  'pro-h': [
    [hms(0, 57), 99.9], [hms(1, 0), 98], [hms(1, 5), 88], [hms(1, 10), 72],
    [hms(1, 18), 50], [hms(1, 25), 30], [hms(1, 35), 12], [hms(1, 50), 2],
  ],
  'pro-m': [
    [hms(1, 4), 99.9], [hms(1, 8), 97], [hms(1, 14), 87], [hms(1, 20), 70],
    [hms(1, 27), 50], [hms(1, 35), 28], [hms(1, 45), 10], [hms(2, 0), 2],
  ],
}

// ── Helpers de tiempo y percentil ───────────────────────────────────────────
/** "1:32:00" o "92:00" o "57:01" → segundos. Devuelve null si no parsea. */
export function parseTime(input: string): number | null {
  const clean = input.trim().replace(/\s/g, '')
  if (!clean) return null
  const parts = clean.split(':').map((p) => p.trim())
  if (parts.some((p) => p === '' || !/^\d+$/.test(p))) return null
  let h = 0, m = 0, s = 0
  if (parts.length === 3) [h, m, s] = parts.map(Number)
  else if (parts.length === 2) [m, s] = parts.map(Number)
  else if (parts.length === 1) m = Number(parts[0])
  else return null
  if (s >= 60 || (parts.length === 3 && m >= 60)) return null
  const total = h * 3600 + m * 60 + s
  return total > 0 ? total : null
}

/** segundos → "1:32:05" (con horas si >= 1h, sino "MM:SS") */
export function formatTime(seg: number): string {
  const h = Math.floor(seg / 3600)
  const m = Math.floor((seg % 3600) / 60)
  const s = Math.floor(seg % 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

export function nivelPara(seg: number, division: Division): NivelBand {
  const bands = NIVELES[division]
  return bands.find((b) => seg >= b.minSeg && seg < b.maxSeg) ?? bands[bands.length - 1]
}

export function estimarPercentil(seg: number, division: Division): number {
  const anclas = PERCENTIL_ANCLAS[division]
  if (seg <= anclas[0][0]) return anclas[0][1]
  if (seg >= anclas[anclas.length - 1][0]) return Math.max(0.5, anclas[anclas.length - 1][1])
  for (let i = 0; i < anclas.length - 1; i++) {
    const [t0, p0] = anclas[i]
    const [t1, p1] = anclas[i + 1]
    if (seg >= t0 && seg <= t1) {
      const ratio = (seg - t0) / (t1 - t0)
      return Math.round((p0 + (p1 - p0) * ratio) * 10) / 10
    }
  }
  return 50
}

export function curvaDistribucion(division: Division): { seg: number; percentil: number }[] {
  return PERCENTIL_ANCLAS[division].map(([seg, percentil]) => ({ seg, percentil }))
}

export function rangoTiempos(division: Division): { min: number; max: number } {
  const anclas = PERCENTIL_ANCLAS[division]
  return { min: anclas[0][0], max: anclas[anclas.length - 1][0] }
}
