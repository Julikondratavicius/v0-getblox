#!/usr/bin/env node
/**
 * Clasifica los ejercicios por measurement_type según heurística sobre el nombre.
 * Genera un .sql con UPDATEs para pegar en el SQL Editor de Supabase.
 *
 * Uso:
 *   pnpm classify:exercises
 *
 * Lógica:
 *   - 'time'        → isométricos: planchas, L-sit, hollow, hold, dead hang, etc.
 *   - 'distance'    → running, sprints, caminatas cargadas
 *   - 'reps_weight' → todo lo demás (default razonable para fuerza)
 */

import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'

// Cargar .env.local
function loadEnvLocal() {
  const path = join(process.cwd(), '.env.local')
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (!m) continue
    const [, key, val] = m
    if (process.env[key]) continue
    process.env[key] = val.replace(/^['"]|['"]$/g, '')
  }
}
loadEnvLocal()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local')
  process.exit(1)
}

/**
 * Determina measurement_type según el nombre del ejercicio.
 *
 * Reglas en orden de prioridad:
 *   1. Si contiene jerga de DISTANCIA → 'distance'
 *   2. Si contiene jerga ISOMÉTRICA y NO contiene jerga de movimiento → 'time'
 *   3. Default → 'reps_weight'
 */
function classify(name) {
  const n = name.toLowerCase()

  // ── DISTANCE: correr, caminar, sprintar, caminata cargada ──────────────
  const DISTANCE = [
    /\b(run|running|carrera|sprint|jog|jogging)\b/,
    /\bcaminata cargada\b/,
    /\bfarmer'?s? (walk|carry)\b/,
    /\bsled (push|drag|pull)\b/,
    /\barrastre de trineo\b/,
  ]
  if (DISTANCE.some((re) => re.test(n))) return 'distance'

  // ── Modificadores que DESCALIFICAN un isométrico ───────────────────────
  // Si el ejercicio tiene cualquiera de esto, es MOVIMIENTO con reps,
  // aunque el sustantivo principal sea "plancha", "hollow", etc.
  const MOVEMENT_OVERRIDES = [
    /\b(flexión|push up|push-up|dip|fondos)\b/,        // plancha → flexión
    /\b(dominada|pull up|pull-up|chin up)\b/,          // L-sit dominada
    /\b(remo|row)\b/,                                  // remo invertido (con barra/anillas)
    /\b(salto|jump|jumping|hop)\b/,                    // plancha jack, etc
    /\b(crunch|sit up|sit-up|abdominal)\b/,
    /\b(jalón|jalon|pull through|through)\b/,          // plancha jalón through
    /\b(elevación|raise|lift|leg lift|knee raise)\b/,  // L-sit con elevación
    /\b(escalad|climber|mountain climber)\b/,          // mountain climber
    /\b(toque|tap|pat)\b/,                             // shoulder tap, hip tap
    /\b(rotación|rotation|twist|giro)\b/,
    /\b(reach|extens|extension)\b/,                    // plancha con extensión
    /\b(jacks?\b|jack)\b/,                             // plancha jack
    /\b(walk|caminar|caminando|walking)\b/,            // bear walk, etc.
    /\b(pase|pass|drag|arrastre)\b/,
    /\b(superman)\b/,                                  // superman = reps
    /\b(devil|burpee|burpees)\b/,
  ]

  // Si tiene un override de movimiento, NO es isométrico
  const hasMovementOverride = MOVEMENT_OVERRIDES.some((re) => re.test(n))

  // ── TIME: ejercicios isométricos puros ──────────────────────────────────
  const ISOMETRIC = [
    /\bplancha(?!\s+(?:lateral con|cerrada con|alta|baja))\b/,  // plancha (varios subtipos)
    /\bplank\b/,
    /\bhold\b/,                                                  // anything "hold"
    /\bhollow\b/,                                                // hollow body, hollow hold
    /\bl[\s-]?sit\b/,                                            // l-sit, L sit
    /\bv[\s-]?sit\b/,                                            // v-sit
    /\bwall sit\b/,
    /\bsentadilla en pared\b/,
    /\bdead hang\b/,
    /\bcolgado (muerto|isométrico)\b/,
    /\binverted hang\b/,
    /\bcolgado invertido\b/,
    /\bcolgado alemán\b/,
    /\bisometric/,
    /\bisométric/,
    /\bsuperman hold\b/,
    /\bglute bridge hold\b/,
    /\bpuente.*hold\b/,
    /\bsquat hold\b/,
    /\bsentadilla.*hold\b/,
    /\bhanging hold\b/,
    /\bcolgado isométrico\b/,
    /\bcopenhagen plank\b/,
    /\bcopenhague\b/,
    /\bside plank\b/,
    /\bplancha lateral\b/,
    /\bforearm plank\b/,
    /\bplancha en antebrazos\b/,
    /\bfront lever(?!\s+(?:salida|jalón|dominada))\b/,           // front lever (sin movimiento)
    /\bback lever(?!\s+(?:salida|jalón))\b/,                     // back lever (sin movimiento)
    /\bplanche(?!\s+(?:flexión|push))\b/,                        // planche (sin push-up)
    /\bhandstand hold\b/,
    /\bparada de manos\s+(hold|isométric)/,
    /\bcrow (hold|stand)\b/,
    /\bfrog stand\b/,
    /\bbridge hold\b/,
    /\bhip thrust hold\b/,
    /\bglute bridge\s+(hold|isometric)/,
    /\bhanging l[\s-]?sit\b/,
    /\bhanging tuck\b/,
    /\bhanging hold\b/,
    /\bdead bug hold\b/,
    /\bbird dog hold\b/,
    /\bdragon flag hold\b/,
    /\bskin the cat\b/,                                          // gimnasia isométrica
  ]

  const isIsometric = ISOMETRIC.some((re) => re.test(n))

  if (isIsometric && !hasMovementOverride) return 'time'

  // ── Default ────────────────────────────────────────────────────────────
  return 'reps_weight'
}

function sqlEscape(s) {
  return s.replace(/'/g, "''")
}

async function main() {
  console.log('\nClasificando ejercicios por measurement_type…\n')

  const supabase = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await supabase
    .from('exercises')
    .select('id, name, measurement_type')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error leyendo exercises:', error.message)
    process.exit(1)
  }

  const stats = { time: 0, distance: 0, reps_weight: 0, unchanged: 0 }
  const changes = []
  for (const row of data) {
    const next = classify(row.name)
    if (next === row.measurement_type) {
      stats.unchanged++
    } else {
      stats[next]++
      changes.push({ id: row.id, name: row.name, before: row.measurement_type, after: next })
    }
  }

  console.log(`Total: ${data.length}`)
  console.log(`Sin cambios:    ${stats.unchanged}`)
  console.log(`→ time:         ${stats.time}`)
  console.log(`→ distance:     ${stats.distance}`)
  console.log(`→ reps_weight:  ${stats.reps_weight}\n`)

  // Sample
  const timeSample = changes.filter((c) => c.after === 'time').slice(0, 30)
  const distSample = changes.filter((c) => c.after === 'distance').slice(0, 10)
  console.log('── Muestra → time (isométricos) ──')
  timeSample.forEach((c) => console.log(`  ${c.name}`))
  console.log('\n── Muestra → distance ──')
  distSample.forEach((c) => console.log(`  ${c.name}`))

  if (changes.length === 0) {
    console.log('\nNada que cambiar.')
    return
  }

  // SQL
  const outPath = join(process.cwd(), 'supabase', 'scripts', 'exercise-measurement-type-fixes.sql')
  mkdirSync(dirname(outPath), { recursive: true })

  const lines = []
  lines.push('-- Clasificación de ejercicios por measurement_type.')
  lines.push('-- Generado por scripts/classify-exercise-measurement.mjs')
  lines.push(`-- Generado: ${new Date().toISOString()}`)
  lines.push(`-- Total cambios: ${changes.length}`)
  lines.push(`--   → time:        ${stats.time}`)
  lines.push(`--   → distance:    ${stats.distance}`)
  lines.push(`--   → reps_weight: ${stats.reps_weight}`)
  lines.push('--')
  lines.push('-- Pegá este script completo en el SQL Editor de Supabase.')
  lines.push('-- Va dentro de una transacción: si falla un UPDATE, revierte todo.')
  lines.push('')
  lines.push('BEGIN;')
  lines.push('')
  for (const c of changes) {
    lines.push(`-- ${c.name} (${c.before ?? 'null'} → ${c.after})`)
    lines.push(`UPDATE public.exercises SET measurement_type = '${c.after}' WHERE id = '${c.id}';`)
  }
  lines.push('')
  lines.push('COMMIT;')
  lines.push('')

  writeFileSync(outPath, lines.join('\n'), 'utf8')
  console.log(`\nArchivo escrito: ${outPath}`)
  console.log(`Próximo paso: pegá el contenido en Supabase SQL Editor y ejecutá.\n`)
}

main().catch((err) => {
  console.error('Error fatal:', err)
  process.exit(1)
})
