/**
 * Lee el Excel "Functional Fitness Exercise Database", limpia y traduce filas,
 * y opcionalmente vacía + inserta en Supabase.
 *
 * Uso:
 *   pnpm seed:exercises -- path/al/archivo.xlsx
 *   pnpm seed:exercises -- path/al/archivo.xlsx --dry-run
 *
 * Variables (.env.local o entorno):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY  (recomendado para delete + insert masivo)
 *
 * SQL previo en Supabase SQL Editor:
 *   delete from exercises;
 *
 * O ejecutá la migración en supabase/migrations/ si usás CLI de Supabase.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import XLSX from 'xlsx'
import { createClient } from '@supabase/supabase-js'
import { rowToExercise } from './exercise-seed-transform.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

function loadDotEnvLocal() {
  const p = path.join(repoRoot, '.env.local')
  if (!fs.existsSync(p)) return
  const text = fs.readFileSync(p, 'utf8')
  for (const line of text.split(/\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    if (process.env[m[1]] == null) process.env[m[1]] = v
  }
}

loadDotEnvLocal()

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run') || args.includes('-n')
const skipDelete = args.includes('--skip-delete')
const fileArg = args.filter((a) => !a.startsWith('-'))[0] || process.env.EXERCISES_XLSX_PATH

if (!fileArg) {
  console.error(
    'Indicá la ruta al .xlsx. Ejemplo:\n  pnpm seed:exercises -- ./data/Functional Fitness Exercise Database (version 2.9).xlsx',
  )
  process.exit(1)
}

const absFile = path.isAbsolute(fileArg) ? fileArg : path.join(repoRoot, fileArg)
if (!fs.existsSync(absFile)) {
  console.error('No existe el archivo:', absFile)
  process.exit(1)
}

function findHeaderRow(matrix) {
  for (let i = 0; i < Math.min(matrix.length, 80); i++) {
    const cells = (matrix[i] || []).map((c) => String(c).trim().toLowerCase())
    if (cells.some((x) => x === 'exercise') || (cells[0] && cells[0].includes('exercise'))) {
      return i
    }
  }
  return 0
}

function pickColumnIndices(headerRow) {
  const h = (headerRow || []).map((c) => String(c).trim().toLowerCase())
  let iEx = h.findIndex((x) => x === 'exercise')
  if (iEx < 0) iEx = h.findIndex((x) => x.includes('exercise') && !x.includes('target'))

  let iVid = h.findIndex((x) => x.includes('youtube') || x.includes('in-depth'))
  if (iVid < 0) iVid = 1

  let iMus = h.findIndex((x) => x.includes('target muscle') || (x.includes('muscle') && x.includes('group')))
  if (iMus < 0) iMus = 2

  return { iEx, iVid, iMus }
}

const wb = XLSX.readFile(absFile, { cellDates: false })
const sheetName = wb.SheetNames[0]
const sheet = wb.Sheets[sheetName]
const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })

const headerRowIdx = findHeaderRow(matrix)
const { iEx, iVid, iMus } = pickColumnIndices(matrix[headerRowIdx])

const rows = []
for (let r = headerRowIdx + 1; r < matrix.length; r++) {
  const line = matrix[r]
  const exercise = line[iEx]
  const colB = line[iVid]
  const colC = line[iMus]
  const ex = rowToExercise(exercise, colB, colC)
  if (ex) rows.push(ex)
}

console.info(`Hoja: "${sheetName}" · Filas válidas: ${rows.length}`)
if (dryRun) {
  console.info('Muestra (5):')
  console.info(rows.slice(0, 5))
  process.exit(0)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

if (!url || !(serviceKey || anonKey)) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (o anon key).')
  process.exit(1)
}

const key = serviceKey || anonKey
const supabase = createClient(url, key)

if (!skipDelete) {
  const { error: delErr } = await supabase.from('exercises').delete().not('name', 'is', null)
  if (delErr) {
    console.error('Error al vaciar exercises:', delErr.message)
    if (!serviceKey) {
      console.error('Probá con SUPABASE_SERVICE_ROLE_KEY en .env.local (anon suele estar bloqueado por RLS).')
    }
    process.exit(1)
  }
  console.info('Tabla exercises vaciada (delete).')
}

const chunkSize = 250
for (let i = 0; i < rows.length; i += chunkSize) {
  const part = rows.slice(i, i + chunkSize)
  const { error } = await supabase.from('exercises').insert(part)
  if (error) {
    console.error(`Error insertando lote ${i}–${i + part.length}:`, error.message)
    process.exit(1)
  }
}

console.info(`Insertadas ${rows.length} filas en exercises.`)
