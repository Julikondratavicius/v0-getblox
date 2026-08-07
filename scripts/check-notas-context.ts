/**
 * Chequeo de la detección de contexto de las Notas.
 *
 *   npx tsx scripts/check-notas-context.ts
 *
 * Es lógica pura y silenciosa: si se rompe, no falla nada visible — el coach
 * simplemente ve la nota anclada al jugador equivocado, que es peor que no
 * anclarla. De ahí que valga la pena tener los casos escritos.
 *
 * El caso que ya se rompió una vez: con dos "Matías" en el plantel, escribir el
 * nombre completo de uno etiquetaba a los dos.
 */

import { detectEvent, detectPlayers } from '../lib/club/notas-context'

const roster = [
  { id: 'a', fullName: 'Matías Rodríguez', jerseyNumber: 5 },
  { id: 'b', fullName: 'Matías Pereyra',   jerseyNumber: 8 },
  { id: 'c', fullName: 'Ana Prueba',       jerseyNumber: 1 },
  { id: 'd', fullName: 'Anabela Ferreyra', jerseyNumber: 2 },
]

let fails = 0
function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) { fails++; console.log(`FALLA  ${name}\n  esperado: ${JSON.stringify(expected)}\n  real:     ${JSON.stringify(actual)}`) }
  else console.log(`ok     ${name}`)
}

const ids = (t: string) => detectPlayers(t, roster).map((m) => `${m.player.id}${m.ambiguous ? '?' : ''}`).sort()

check('nombre completo gana',        ids('hablé con Matías Rodríguez hoy'), ['a'])
check('nombre solo = ambiguo',       ids('Matías se fue lesionado'),        ['a?', 'b?'])
check('no matchea dentro de otro',   ids('Anabela entrenó bien'),           ['d'])
check('nombre único suelto',         ids('Ana llegó tarde'),                ['c'])
check('sin nombres',                 ids('la cancha está impracticable'),   [])
check('sin acento igual matchea',    ids('matias rodriguez jugó'),          ['a'])
check('mayúsculas indiferentes',     ids('MATÍAS RODRÍGUEZ'),               ['a'])

const now = new Date('2026-08-07T20:00:00Z')
const ev = (id: string, start: string, end: string | null) => ({ id, title: id, startsAt: start, endsAt: end })

check('evento en curso',
  detectEvent([ev('x', '2026-08-07T19:00:00Z', '2026-08-07T21:00:00Z')], now)?.id, 'x')
check('antes de empezar (dentro de 60min)',
  detectEvent([ev('x', '2026-08-07T20:30:00Z', '2026-08-07T22:00:00Z')], now)?.id, 'x')
check('después de terminar (dentro de 120min)',
  detectEvent([ev('x', '2026-08-07T17:00:00Z', '2026-08-07T18:30:00Z')], now)?.id, 'x')
check('demasiado lejos = null',
  detectEvent([ev('x', '2026-08-07T05:00:00Z', '2026-08-07T07:00:00Z')], now), null)
check('sin eventos = null', detectEvent([], now), null)
check('gana el más cercano',
  detectEvent([
    ev('lejos', '2026-08-07T18:00:00Z', '2026-08-07T19:30:00Z'),
    ev('cerca', '2026-08-07T19:50:00Z', '2026-08-07T21:00:00Z'),
  ], now)?.id, 'cerca')

console.log(fails === 0 ? '\nTODO OK' : `\n${fails} FALLAS`)
process.exit(fails === 0 ? 0 : 1)
