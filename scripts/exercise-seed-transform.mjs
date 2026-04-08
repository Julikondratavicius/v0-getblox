/**
 * Transforma filas del Excel "Functional Fitness Exercise Database"
 * → columnas para Supabase (español + grupos musculares normalizados).
 */

/** @typedef {{ name: string; muscle_group: string; video_url: string | null; measurement_type: 'time'|'distance'|'reps_weight'; is_custom: boolean; description: null }} ExerciseInsert */

const MUSCLE_EN_TO_ES = {
  abdominals: 'abdominales',
  glutes: 'glúteos',
  chest: 'pecho',
  back: 'espalda',
  shoulders: 'hombros',
  legs: 'piernas',
  'hip flexors': 'flexores de cadera',
  biceps: 'bíceps',
  triceps: 'tríceps',
  hamstrings: 'isquiotibiales',
  quadriceps: 'cuádriceps',
  abductors: 'abductores',
  adductors: 'aductores',
  calves: 'gemelos',
  forearms: 'antebrazos',
  'full body': 'cuerpo completo',
  core: 'core',
  traps: 'trapecios',
  neck: 'cuello',
}

const KEEP_PHRASES = [
  'dead bug',
  'burpee',
  'hiit',
  'trx',
  'emom',
  'amrap',
  'wod',
  'l-sit',
  'v-up',
  't-bar',
  'u-boat',
]

/** Orden: frases largas primero */
const PHRASE_EN_ES = [
  ['turkish get up', 'turkish get up'],
  ['romanian deadlift', 'peso muerto rumano'],
  ['glute bridge', 'puente de glúteos'],
  ['hip thrust', 'elevación de cadera'],
  ['bench press', 'press banca'],
  ['overhead press', 'press militar'],
  ['shoulder press', 'press de hombros'],
  ['push up', 'flexión'],
  ['pull up', 'dominada'],
  ['chin up', 'dominada supina'],
  ['leg raise', 'elevación de piernas'],
  ['knee raise', 'elevación de rodillas'],
  ['mountain climber', 'escalador'],
  ['russian twist', 'giro ruso'],
  ['bird dog', 'cuadrupedia contralateral'],
  ['bear crawl', 'gateo de oso'],
  ['frog pump', 'bombeo de rana'],
  ['hip abduction', 'abducción de cadera'],
  ['hip adduction', 'aducción de cadera'],
  ['side plank', 'plancha lateral'],
  ['forearm plank', 'plancha en antebrazos'],
  ['copenhagen plank', 'plancha Copenhague'],
  ['hollow body hold', 'hollow hold'],
  ['hollow body', 'hollow'],
  ['windmill', 'molino'],
  ['windshield wiper', 'limpiaparabrisas'],
  ['cable crunch', 'crunch en polea'],
  ['face pull', 'jalón a la cara'],
  ['lat pulldown', 'jalón al pecho'],
  ['jump squat', 'sentadilla con salto'],
  ['split squat', 'sentadilla búlgara'],
  ['bulgarian split squat', 'sentadilla búlgara'],
  ['step up', 'subida al cajón'],
  ['good morning', 'good morning'],
  ['nordic curl', 'nordic curl'],
  ['nordic hamstring', 'curl nórdico de isquios'],
  ['calf raise', 'elevación de gemelos'],
  ['lateral raise', 'elevación lateral'],
  ['front raise', 'elevación frontal'],
  ['rear delt fly', 'vuelo posterior'],
  ['upright row', 'remo al mentón'],
  ['bent over row', 'remo inclinado'],
  ['single arm', 'una mano'],
  ['single leg', 'una pierna'],
  ['alternating', 'alterno'],
  ['stability ball', 'fitball'],
  ['medicine ball', 'balón medicinal'],
  ['slam ball', 'balón de golpeo'],
  ['ab wheel', 'rueda abdominal'],
  ['kettlebell', 'kettlebell'],
  ['double dumbbell', 'mancuernas'],
  ['single arm dumbbell', 'mancuerna una mano'],
  ['single leg dumbbell', 'mancuerna una pierna'],
  ['dumbbell', 'mancuerna'],
  ['bodyweight', 'peso corporal'],
  ['barbell', 'barra'],
  ['cable', 'cable'],
  ['ring', 'anillas'],
  ['parallette', 'paralelas'],
  ['suspension', 'suspensión'],
  ['trx', 'TRX'],
  ['miniband', 'minibanda'],
  ['slider', 'discos deslizantes'],
  ['feet elevated', 'pies elevados'],
  ['knee tuck', 'rodillas al pecho'],
  ['stir the pot', 'remo en fitball'],
  ['sit up', 'abdominal completo'],
  ['bicycle crunch', 'bicicleta abdominal'],
  ['toes to bar', 'pies a la barra'],
  ['wall walk', 'caminata en pared'],
  ['handstand', 'parada de manos'],
]

/** Frases largas primero para que no “coman” subcadenas incorrectas */
const PHRASE_EN_ES_SORTED = [...PHRASE_EN_ES].sort((a, b) => b[0].length - a[0].length)

const WORD_EN_ES = {
  squat: 'sentadilla',
  deadlift: 'peso muerto',
  lunge: 'zancada',
  plank: 'plancha',
  press: 'press',
  row: 'remo',
  curl: 'curl',
  fly: 'apertura',
  extension: 'extensión',
  rotation: 'rotación',
  twist: 'giro',
  crunch: 'crunch',
  bridge: 'puente',
  thrust: 'empuje de cadera',
  swing: 'balanceo',
  clean: 'cargada',
  snatch: 'arranque',
  pull: 'jalón',
  push: 'empuje',
  hover: 'flotación',
  carry: 'caminata cargada',
  walk: 'caminata',
  march: 'marchar',
  drag: 'arrastre',
  rollout: 'roll-out',
  climb: 'escalada',
  dip: 'fondos',
  snap: 'snap',
  kickback: 'patada hacia atrás',
  kick: 'patada',
  tap: 'toque',
  pass: 'pase',
  chop: 'corte',
}

function fold(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/**
 * @param {string} raw
 */
export function normalizeMuscleGroup(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return 'core'
  const key = fold(trimmed).replace(/\s+/g, ' ')
  if (Object.prototype.hasOwnProperty.call(MUSCLE_EN_TO_ES, key)) return MUSCLE_EN_TO_ES[key]
  return trimmed
}

/**
 * @param {string} nameEn
 * @param {string} nameEs
 */
export function inferMeasurementType(nameEn, nameEs) {
  const t = fold(`${nameEn} ${nameEs}`)
  if (/\b(plancha|plank|hold|hollow|isometric|mantenimiento|l-sit|lsit|wall sit|colgado isometrico)\b/.test(t)) {
    return 'time'
  }
  if (/\b(correr|caminar|jog|run|walking|running|carrera|sprint)\b/.test(t)) {
    return 'distance'
  }
  return 'reps_weight'
}

function applyPhraseMap(s) {
  let out = s
  for (const [en, es] of PHRASE_EN_ES_SORTED) {
    const re = new RegExp(`\\b${escapeRe(en)}\\b`, 'gi')
    out = out.replace(re, (m) => matchCase(es, m))
  }
  return out
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchCase(target, sample) {
  if (sample === sample.toUpperCase()) return target.toUpperCase()
  if (sample[0] === sample[0].toUpperCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1)
  }
  return target
}

function tokenTranslate(s) {
  const tokens = s.split(/(\s+|[/—–-])/).map((part) => {
    if (!part.trim() || /^[\s/—–-]+$/.test(part)) return part
    const low = part.toLowerCase()
    if (KEEP_PHRASES.some((k) => low.includes(k))) return part
    const w = WORD_EN_ES[low.replace(/[^a-z]/gi, '')]
    if (w) return matchCase(w, part)
    return part
  })
  return tokens.join('')
}

function sentenceCaseEs(s) {
  const t = s.trim()
  if (!t) return t
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/**
 * @param {string} english
 */
export function translateExerciseName(english) {
  const raw = String(english || '').trim()
  if (!raw) return ''

  let s = applyPhraseMap(raw)
  s = tokenTranslate(s)
  s = s.replace(/\s+/g, ' ').trim()
  const lower = s
    .split(' ')
    .map((w) => {
      const fl = fold(w)
      if (KEEP_PHRASES.some((k) => fl.includes(k))) return w
      return w.toLowerCase()
    })
    .join(' ')
  return sentenceCaseEs(lower)
}

function isProbablyUrl(s) {
  return /^https?:\/\//i.test(String(s || '').trim())
}

function isMuscleColumnValue(s) {
  const f = fold(String(s || '').trim())
  if (!f || f === 'video explanation' || f.startsWith('video')) return false
  return Object.prototype.hasOwnProperty.call(MUSCLE_EN_TO_ES, f)
}

/**
 * @param {string} exercise
 * @param {string} colB
 * @param {string} colC
 */
export function parseSourceColumns(exercise, colB, colC) {
  const ex = String(exercise || '').trim()
  const b = String(colB ?? '').trim()
  const c = String(colC ?? '').trim()

  let video_url = null
  if (isProbablyUrl(b)) video_url = b
  else if (isProbablyUrl(c)) video_url = c

  let muscleRaw = ''
  if (isProbablyUrl(b)) muscleRaw = c
  else if (isProbablyUrl(c)) muscleRaw = b
  else if (isMuscleColumnValue(c)) muscleRaw = c
  else if (isMuscleColumnValue(b)) muscleRaw = b
  else muscleRaw = c || b

  const fb = fold(b)
  if ((fb.includes('video explanation') || fb === '') && !video_url && isMuscleColumnValue(c)) {
    muscleRaw = c
  }

  return { exercise: ex, muscleRaw, video_url }
}

/**
 * @param {string} exercise
 * @param {string} colB
 * @param {string} colC
 * @returns {ExerciseInsert | null}
 */
export function rowToExercise(exercise, colB, colC) {
  const { exercise: ex, muscleRaw, video_url } = parseSourceColumns(exercise, colB, colC)
  if (!ex) return null

  const name = translateExerciseName(ex)
  const muscle_group = normalizeMuscleGroup(muscleRaw || 'core')
  const measurement_type = inferMeasurementType(ex, name)

  return {
    name,
    muscle_group,
    video_url: video_url || null,
    measurement_type,
    is_custom: false,
    description: null,
  }
}
