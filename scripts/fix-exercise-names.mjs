#!/usr/bin/env node
/**
 * Re-pasa el catálogo de ejercicios y limpia los nombres Frankenstein
 * heredados del seed original. Pensado para correr una sola vez.
 *
 * Lee la lista usando NEXT_PUBLIC_SUPABASE_ANON_KEY (no necesita service role).
 * Genera un archivo SQL listo para pegar en el SQL Editor de Supabase —
 * el coach revisa antes de aplicar. Más seguro que un UPDATE directo.
 *
 * Uso:
 *   pnpm fix:exercises      # genera supabase/scripts/exercise-name-fixes.sql
 *
 * Requiere en .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Filosofía:
 *   - Mantenemos jerga internacional cuando es estándar global
 *     (kettlebell, thruster, muscle up, front lever, sots press,
 *     z press, EMOM, AMRAP, etc.)
 *   - Traducimos todo lo demás al español rioplatense neutro.
 *   - Reordenamos prefijos sueltos ("Alterno") y limpiamos dobles espacios.
 */

import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'

// ── Cargar .env.local manualmente (sin depender de next/dotenv) ─────────────
function loadEnvLocal() {
  const path = join(process.cwd(), '.env.local')
  if (!existsSync(path)) return
  const raw = readFileSync(path, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (!m) continue
    const [, key, val] = m
    if (process.env[key]) continue
    const unquoted = val.replace(/^['"]|['"]$/g, '')
    process.env[key] = unquoted
  }
}
loadEnvLocal()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local')
  process.exit(1)
}

// ── Reglas de limpieza ───────────────────────────────────────────────────────
// El orden importa: frases largas primero, palabras sueltas al final.
// Cada par es [regex case-insensitive, reemplazo].
const RULES = [

  // ─── Frases largas (4+ palabras) ───────────────────────────────────────
  [/\b(inner heart shaped balanceo)\b/gi, 'balanceo en corazón interno'],
  [/\b(outer heart shaped balanceo)\b/gi, 'balanceo en corazón externo'],
  [/\b(heart shaped balanceo)\b/gi, 'balanceo en corazón'],
  [/\b(advanced tuck back lever)\b/gi, 'back lever agrupado avanzado'],
  [/\b(advanced tuck front lever)\b/gi, 'front lever agrupado avanzado'],
  [/\b(hanging knees to elbows)\b/gi, 'rodillas a codos colgado'],
  [/\b(hanging knees to wrists)\b/gi, 'rodillas a muñecas colgado'],
  [/\b(hanging l sit flutter kicks)\b/gi, 'L-sit colgado con patadas flutter'],
  [/\b(bent arm bent body)\b/gi, 'brazo y tronco flexionados'],
  [/\b(half kneeling)\b/gi, 'media rodilla en suelo'],
  [/\b(tall kneeling)\b/gi, 'arrodillado'],
  [/\b(knee over toe)\b/gi, 'rodilla sobre punta'],
  [/\b(low switch cossack)\b/gi, 'sentadilla cosaca con cambio bajo'],
  [/\b(pies elevados puente de glúteos)\b/gi, 'puente de glúteos con pies elevados'],
  [/\b(plate overhead)\b/gi, 'disco sobre la cabeza'],

  // ─── CrossFit / Olympic — fixes específicos ────────────────────────────
  [/\b(empuje jerk)\b/gi, 'push jerk'],
  [/\b(empuje press)\b/gi, 'push press'],
  [/\b(power cargada)\b/gi, 'cargada de fuerza'],
  [/\b(power arranque)\b/gi, 'arranque de fuerza'],
  [/\b(power jerk)\b/gi, 'jerk de fuerza'],
  [/\b(split jerk)\b/gi, 'split jerk'], // mantener
  [/\b(sentadilla jerk)\b/gi, 'jerk en sentadilla'],
  [/\b(hang cargada)\b/gi, 'cargada colgante'],
  [/\b(hang arranque)\b/gi, 'arranque colgante'],
  [/\b(arranque balance)\b/gi, 'arranque con balance'],
  [/\b(arranque grip)\b/gi, 'agarre de arranque'],
  [/\b(devil press)\b/gi, 'devil press'], // jerga estándar

  // ─── Equipamiento ──────────────────────────────────────────────────────
  [/\bdouble kettlebell\b/gi, 'doble kettlebell'],
  [/\bdouble dumbbell\b/gi, 'mancuernas'],
  [/\bdouble clubbell\b/gi, 'doble clubbell'],
  [/\bdouble macebell\b/gi, 'doble macebell'],
  [/\bdouble indian club\b/gi, 'doble indian club'],
  [/\bdouble bulgarian bag\b/gi, 'doble bulgarian bag'],
  [/\bdouble landmine\b/gi, 'doble landmine'],
  [/\bdouble\b/gi, 'doble'],
  // "bottoms up" en kettlebell se mantiene como jerga estándar global
  [/\bsandbag\b/gi, 'sandbag'],
  [/\bbulgarian bag\b/gi, 'bulgarian bag'],
  [/\bplate\b/gi, 'disco'],
  [/\bbarbell\b/gi, 'barra'],
  [/\bdumbbell\b/gi, 'mancuerna'],

  // ─── Press variations ──────────────────────────────────────────────────
  [/\b(floor press)\b/gi, 'press de suelo'],
  [/\b(incline press banca)\b/gi, 'press banca inclinado'],
  [/\b(decline press banca)\b/gi, 'press banca declinado'],
  [/\b(incline press militar)\b/gi, 'press militar inclinado'],
  [/\b(decline press militar)\b/gi, 'press militar declinado'],
  [/\b(incline press de hombros)\b/gi, 'press de hombros inclinado'],
  [/\b(decline press de hombros)\b/gi, 'press de hombros declinado'],
  [/\b(arnold press)\b/gi, 'press Arnold'],
  [/\b(flag press)\b/gi, 'press bandera'],
  [/\b(front flag press)\b/gi, 'press bandera frontal'],
  [/\b(side flag press)\b/gi, 'press bandera lateral'],
  [/\b(torch press)\b/gi, 'press antorcha'],
  [/\b(rotational press militar)\b/gi, 'press militar rotacional'],

  // ─── Curl variations ───────────────────────────────────────────────────
  [/\b(cross body hammer curl)\b/gi, 'curl martillo cruzado'],
  [/\b(hammer curl)\b/gi, 'curl martillo'],
  [/\b(zottman curl)\b/gi, 'curl Zottman'],
  [/\b(spider curl)\b/gi, 'curl spider'],
  [/\b(preacher curl)\b/gi, 'curl predicador'],
  [/\b(bicep curl)\b/gi, 'curl de bíceps'],
  [/\b(tricep extension)\b/gi, 'extensión de tríceps'],
  [/\b(ballistic curl)\b/gi, 'curl balístico'],
  [/\b(prone hammer curl)\b/gi, 'curl martillo en banco prono'],

  // ─── Remo variations ───────────────────────────────────────────────────
  [/\b(pendlay remo)\b/gi, 'remo Pendlay'],
  [/\b(prone remo)\b/gi, 'remo en banco prono'],
  [/\b(inverted remo)\b/gi, 'remo invertido'],
  [/\b(upright row)\b/gi, 'remo al mentón'],

  // ─── Banco / posición ──────────────────────────────────────────────────
  [/\b(incline bench)\b/gi, 'banco inclinado'],
  [/\b(decline bench)\b/gi, 'banco declinado'],
  [/\b(low bar)\b/gi, 'barra baja'],
  [/\b(high bar)\b/gi, 'barra alta'],
  [/\b(back rack)\b/gi, 'rack trasero'],
  [/\b(front rack)\b/gi, 'rack frontal'],

  // ─── Squat / Sentadilla ────────────────────────────────────────────────
  [/\b(pistol sentadilla)\b/gi, 'sentadilla pistola'],
  [/\b(cossack sentadilla)\b/gi, 'sentadilla cosaca'],
  [/\b(cyclist sentadilla)\b/gi, 'sentadilla ciclista'],
  [/\b(pause back sentadilla)\b/gi, 'sentadilla trasera con pausa'],
  [/\b(pause sentadilla)\b/gi, 'sentadilla con pausa'],
  [/\b(back sentadilla)\b/gi, 'sentadilla trasera'],
  [/\b(front sentadilla)\b/gi, 'sentadilla frontal'],
  [/\b(toe balance sentadilla)\b/gi, 'sentadilla en punta de pie'],

  // ─── Lunges / Zancada ──────────────────────────────────────────────────
  [/\b(curtsy zancada)\b/gi, 'zancada reverencia'],
  [/\b(forward zancada)\b/gi, 'zancada hacia adelante'],
  [/\b(reverse zancada)\b/gi, 'zancada hacia atrás'],
  [/\b(lateral zancada)\b/gi, 'zancada lateral'],
  [/\b(walking zancada)\b/gi, 'zancada caminando'],

  // ─── Step up / box jump ────────────────────────────────────────────────
  [/\b(russian subida al cajón)\b/gi, 'subida al cajón rusa'],
  [/\b(box jump)\b/gi, 'salto al cajón'],

  // ─── Posiciones / modificadores ────────────────────────────────────────
  [/\b(seated)\b/gi, 'sentado'],
  [/\b(standing)\b/gi, 'de pie'],
  [/\b(kneeling)\b/gi, 'arrodillado'],
  [/\b(eccentric)\b/gi, 'excéntrico'],
  [/\b(cyclist)\b/gi, 'ciclista'],
  [/\b(rotational)\b/gi, 'rotacional'],
  [/\b(russian)\b/gi, 'ruso'],
  [/\b(reverse)\b/gi, 'inverso'],
  [/\b(pause)\b/gi, 'con pausa'],
  [/\b(pulse)\b/gi, 'pulso'],
  [/\b(walking)\b/gi, 'caminando'],
  [/\b(strict)\b/gi, 'estricto'],
  [/\b(archer)\b/gi, 'arquero'],
  [/\b(commando)\b/gi, 'comando'],
  [/\b(scapular)\b/gi, 'escapular'],
  [/\b(oblique)\b/gi, 'oblicuo'],
  [/\b(false grip)\b/gi, 'agarre falso'],
  [/\b(freestanding)\b/gi, 'libre'],
  [/\b(half lay)\b/gi, 'medio acostado'],
  [/\b(bent arm)\b/gi, 'brazo flexionado'],
  [/\b(bent body)\b/gi, 'tronco flexionado'],
  [/\b(bent knee)\b/gi, 'rodilla flexionada'],
  [/\b(bent over)\b/gi, 'inclinado hacia adelante'],
  [/\b(barbarian)\b/gi, 'bárbaro'],
  [/\b(pivot)\b/gi, 'pivote'],
  [/\b(overhead)\b/gi, 'sobre la cabeza'],
  [/\b(foot elevated)\b/gi, 'pie elevado'],
  [/\b(feet elevated)\b/gi, 'pies elevados'],
  [/\b(suitcase)\b/gi, 'maletín'],

  // ─── Gymnastics / rings ────────────────────────────────────────────────
  [/\b(dead hang)\b/gi, 'colgado muerto'],
  [/\b(inverted hang)\b/gi, 'colgado invertido'],
  [/\b(inverted hanging crunch)\b/gi, 'crunch colgando invertido'],
  [/\b(inverted crunch)\b/gi, 'crunch invertido'],
  [/\b(german hang)\b/gi, 'colgado alemán'],
  [/\b(body saw)\b/gi, 'sierra del cuerpo'],
  [/\b(advanced tuck)\b/gi, 'agrupado avanzado'],
  [/\b(half tuck)\b/gi, 'medio agrupado'],
  [/\b(tuck)\b/gi, 'agrupado'],
  [/\b(straddle)\b/gi, 'abierto'],
  [/\b(pullout)\b/gi, 'salida'],
  [/\b(reach flexión)\b/gi, 'flexión con extensión de brazo'],
  [/\b(chest apertura)\b/gi, 'apertura de pecho'],
  [/\b(chest fly)\b/gi, 'apertura de pecho'],
  [/\b(bulgarian dominada)\b/gi, 'dominada búlgara'],
  [/\b(bulgarian l sit dominada)\b/gi, 'dominada búlgara con L-sit'],
  [/\b(bulgarian remo)\b/gi, 'remo búlgaro'],
  [/\b(gironda sternum dominada supina)\b/gi, 'dominada supina Gironda al esternón'],
  [/\b(stir the pot)\b/gi, 'stir the pot'],
  [/\b(skin the cat)\b/gi, 'skin the cat'],
  [/\b(jumping jack)\b/gi, 'salto de tijera'],

  // ─── Battle rope ───────────────────────────────────────────────────────
  [/\b(battle rope)\b/gi, 'cuerda de batalla'],
  [/\b(battle ropes)\b/gi, 'cuerdas de batalla'],
  [/\b(power slam)\b/gi, 'slam explosivo'],
  [/\b(side slam)\b/gi, 'slam lateral'],
  [/\b(alterno wave)\b/gi, 'ola alternada'],
  [/\b(double wave)\b/gi, 'doble ola'],
  [/\b(inside circle)\b/gi, 'círculo interno'],
  [/\b(outside circle)\b/gi, 'círculo externo'],
  [/\b(inward circle)\b/gi, 'círculo hacia adentro'],
  [/\b(outward circle)\b/gi, 'círculo hacia afuera'],
  [/\b(inside pendulum)\b/gi, 'péndulo interno'],
  [/\b(outside pendulum)\b/gi, 'péndulo externo'],
  [/\b(inside pullover)\b/gi, 'pullover interno'],
  [/\b(in and out)\b/gi, 'adentro y afuera'],

  // ─── Clubbell / Macebell / Indian club (mantener jerga clave) ──────────
  [/\b(reverse mill)\b/gi, 'molino inverso'],
  [/\b(\bmill\b)/gi, 'molino'],
  [/\b(hammer balanceo)\b/gi, 'balanceo martillo'],
  [/\b(side balanceo)\b/gi, 'balanceo lateral'],
  [/\b(rotational arranque)\b/gi, 'arranque rotacional'],
  [/\b(side balanceo sentadilla)\b/gi, 'balanceo lateral con sentadilla'],

  // ─── Solo cuando NO se usaron antes en una frase específica ────────────
  [/\bincline\b(?! (?:press|bench))/gi, 'inclinado'],
  [/\bdecline\b(?! (?:press|bench))/gi, 'declinado'],

  // ─── Conectores ─────────────────────────────────────────────────────────
  [/\bto\b/gi, 'a'],
  [/\bwith\b/gi, 'con'],
  [/\bjump\b/gi, 'salto'],

  // ─── Prefijo "Alterno" → "Alternado" (más correcto gramaticalmente) ────
  [/^Alterno\b/g, 'Alternado'],
  [/\balterno\b/g, 'alternado'],

  // ─── Doble espacio y limpieza final ────────────────────────────────────
  [/\s+/g, ' '],
]

function cleanName(name) {
  let out = name
  for (const [re, repl] of RULES) {
    out = out.replace(re, repl)
  }
  // Asegurar mayúscula inicial
  out = out.trim()
  if (out.length > 0) {
    out = out.charAt(0).toUpperCase() + out.slice(1)
  }
  return out
}

function sqlEscape(s) {
  return s.replace(/'/g, "''")
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\nGenerando SQL de limpieza de nombres de ejercicios…\n')

  const supabase = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await supabase
    .from('exercises')
    .select('id, name')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error leyendo exercises:', error.message)
    process.exit(1)
  }

  const changes = []
  for (const row of data) {
    const next = cleanName(row.name)
    if (next !== row.name) changes.push({ id: row.id, before: row.name, after: next })
  }

  console.log(`Total ejercicios: ${data.length}`)
  console.log(`Nombres a cambiar: ${changes.length}\n`)

  // Muestra
  const sample = changes.slice(0, 20)
  for (const c of sample) {
    console.log(`  ${c.before}\n→ ${c.after}\n`)
  }
  if (changes.length > sample.length) {
    console.log(`  … y ${changes.length - sample.length} más en el .sql\n`)
  }

  if (changes.length === 0) {
    console.log('Nada que cambiar.\n')
    return
  }

  // Generar SQL
  const outPath = join(process.cwd(), 'supabase', 'scripts', 'exercise-name-fixes.sql')
  mkdirSync(dirname(outPath), { recursive: true })

  const lines = []
  lines.push('-- Limpieza one-shot de nombres de ejercicios.')
  lines.push('-- Generado por scripts/fix-exercise-names.mjs')
  lines.push(`-- Generado: ${new Date().toISOString()}`)
  lines.push(`-- Total cambios: ${changes.length}`)
  lines.push('--')
  lines.push('-- Pegá este script completo en el SQL Editor de Supabase.')
  lines.push('-- Va dentro de una transacción: si algún UPDATE falla, se revierte todo.')
  lines.push('')
  lines.push('BEGIN;')
  lines.push('')
  for (const c of changes) {
    lines.push(`-- ${c.before}`)
    lines.push(`UPDATE public.exercises SET name = '${sqlEscape(c.after)}' WHERE id = '${c.id}';`)
  }
  lines.push('')
  lines.push('COMMIT;')
  lines.push('')

  writeFileSync(outPath, lines.join('\n'), 'utf8')
  console.log(`Archivo escrito: ${outPath}`)
  console.log(`\nPróximo paso: abrí Supabase → SQL Editor → pegá el contenido del archivo y ejecutá.\n`)
}

main().catch((err) => {
  console.error('Error fatal:', err)
  process.exit(1)
})
