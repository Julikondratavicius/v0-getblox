/**
 * Chequeo del motor de señales — `lib/intelligence/signal-rules.ts`.
 *
 *   npx tsx scripts/check-intelligence-rules.ts
 *
 * Por qué existe: `buildDecisionCases` es lógica pura que decide qué atleta
 * aparece primero en el panel de atención del club. Si se rompe, no falla nada
 * visible — el coach simplemente no ve el caso que tenía que ver, que es
 * bastante peor que un error en pantalla.
 *
 * Es además la red que permite tocar el motor sin miedo: las fases que vienen
 * agregan reglas nuevas (ficha federativa, baja prolongada, wellness previo) y
 * cada una cambia el ranking y la `signature` de casos existentes.
 *
 * Ojo con `signature`: es la clave del veredicto útil/ruido que ya está
 * persistido en `intelligence_case_feedback`. Si cambia sin querer, el
 * aprendizaje guardado deja de matchear en silencio.
 */

import { buildDecisionCases } from '../lib/intelligence/signal-rules'
import type {
  IntelligenceAvailability,
  IntelligenceCheckin,
  IntelligencePlayer,
} from '../lib/intelligence/signal-rules'
import { commentSignal } from '../lib/feedback/athlete-comments'
import { RULES_VERSION } from '../lib/intelligence/types'
import { buildTrends, type TrendInput } from '../lib/intelligence/trends'
import { defaultOpenThemes, groupCases, themeOfCase } from '../lib/intelligence/grouping'
import { buildNarrative } from '../lib/intelligence/narrative'
import {
  ACTIONS,
  MAX_ACTIONS,
  accionesPara,
  dejaMemoria,
  esSoloAdministrativo,
  requiereAprobacion,
  resumenParaCopiar,
} from '../lib/intelligence/actions'
import {
  BAJA_PROLONGADA_DIAS,
  FICHA_AVISO_DIAS,
  FICHA_CRITICA_DIAS,
  LOW_FEELING,
  RPE_ALTO,
  RPE_MUY_ALTO,
  esBaja,
} from '../lib/intelligence/thresholds'

let fails = 0
function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) {
    fails++
    console.log(`FALLA  ${name}\n  esperado: ${JSON.stringify(expected)}\n  real:     ${JSON.stringify(actual)}`)
  } else {
    console.log(`ok     ${name}`)
  }
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

const T0 = '2026-08-10T12:00:00Z'
const NOW = new Date(T0).getTime()

/** Un ISO a N días de NOW. Negativo = pasado. */
const dias = (n: number) => new Date(NOW + n * 24 * 60 * 60 * 1000).toISOString()

function player(
  id: string,
  status = 'disponible',
  extra: Partial<IntelligencePlayer> = {},
): IntelligencePlayer {
  return {
    id,
    fullName: `Atleta ${id}`,
    playerStatus: status,
    squadName: 'Primera',
    updatedAt: T0,
    ...extra,
  }
}

function pulse(
  playerId: string,
  vals: { rpe?: number | null; feeling?: number | null; note?: string | null },
  respondedAt = T0,
  id = `c-${playerId}-${respondedAt}`,
): IntelligenceCheckin {
  return {
    id,
    playerId,
    eventId: 'e1',
    eventTitle: 'Entrenamiento',
    eventType: 'entrenamiento',
    rpe: vals.rpe ?? null,
    feeling: vals.feeling ?? null,
    note: vals.note ?? null,
    respondedAt,
  }
}

function availability(
  playerId: string,
  declared: string,
  startsAt = '2026-08-12T18:00:00Z',
  eventType = 'partido',
  eventTitle = 'vs Rival',
): IntelligenceAvailability {
  return {
    id: `a-${playerId}`,
    playerId,
    eventId: 'e2',
    eventTitle,
    eventType,
    eventStartsAt: startsAt,
    declared,
    note: null,
    declaredAt: T0,
  }
}

const build = (
  players: IntelligencePlayer[],
  checkins: IntelligenceCheckin[] = [],
  avail: IntelligenceAvailability[] = [],
) => buildDecisionCases({ players, checkins, availability: avail, now: NOW })

/** Los tipos de señal que elevó el caso, ordenados. */
const tipos = (cases: ReturnType<typeof build>) =>
  (cases[0]?.signals ?? []).map((s) => s.type).sort()

/** Un pulse para un atleta, como lista, para componer fixtures de varios. */
const pulseDe = (
  id: string,
  vals: { rpe?: number | null; feeling?: number | null; note?: string | null },
) => [pulse(id, vals)]

// ─── Umbrales: los cortes son los que decimos que son ────────────────────────

check('feeling en el umbral eleva caso',
  build([player('p1')], [pulse('p1', { feeling: LOW_FEELING })]).length, 1)
check('feeling justo arriba del umbral NO eleva',
  build([player('p1')], [pulse('p1', { feeling: LOW_FEELING + 1 })]).length, 0)

check('rpe en el umbral alto eleva caso',
  build([player('p1')], [pulse('p1', { rpe: RPE_MUY_ALTO })]).length, 1)
check('rpe justo abajo del umbral NO eleva por sí solo',
  build([player('p1')], [pulse('p1', { rpe: RPE_MUY_ALTO - 1 })]).length, 0)

// ─── Atleta sin señales no genera caso ───────────────────────────────────────

check('atleta limpio no aparece',
  build([player('p1')], [pulse('p1', { rpe: 5, feeling: 4 })]).length, 0)
check('plantel vacío no rompe', build([]).length, 0)
check('atleta sin datos no aparece', build([player('p1')]).length, 0)

// ─── Prioridad y orden ───────────────────────────────────────────────────────

check('lesionado es prioridad alta',
  build([player('p1', 'lesionado')])[0]?.priority, 'alta')
check('ausente es seguimiento',
  build([player('p1', 'ausente')])[0]?.priority, 'seguimiento')

{
  // El de prioridad alta va primero aunque venga después en la lista.
  const cases = build(
    [player('bajo', 'ausente'), player('alto', 'lesionado')],
  )
  check('alta ordena antes que seguimiento', cases.map((c) => c.athlete.id), ['alto', 'bajo'])
}

{
  // Sensación mínima pesa más que sensación 2.
  const peor = build([player('p1')], [pulse('p1', { feeling: 1 })])[0]
  const leve = build([player('p2')], [pulse('p2', { feeling: 2 })])[0]
  check('feeling 1 es alta', peor?.priority, 'alta')
  check('feeling 2 es media', leve?.priority, 'media')
}

// ─── sustained_rpe: la regla del "else" ──────────────────────────────────────

{
  // Con el último RPE muy alto gana `high_rpe` y NO se evalúa la sostenida.
  const c = build([player('p1')], [
    pulse('p1', { rpe: RPE_MUY_ALTO }, '2026-08-10T12:00:00Z', 'x1'),
    pulse('p1', { rpe: RPE_ALTO },     '2026-08-09T12:00:00Z', 'x2'),
  ])[0]
  check('high_rpe excluye sustained_rpe', c?.signals.map((s) => s.type), ['high_rpe'])
}

{
  // Dos de tres por encima de RPE_ALTO, sin ninguno muy alto → sostenida.
  const c = build([player('p1')], [
    pulse('p1', { rpe: RPE_ALTO }, '2026-08-10T12:00:00Z', 'y1'),
    pulse('p1', { rpe: RPE_ALTO }, '2026-08-09T12:00:00Z', 'y2'),
    pulse('p1', { rpe: 4 },        '2026-08-08T12:00:00Z', 'y3'),
  ])[0]
  check('sustained_rpe con 2 de 3', c?.signals.map((s) => s.type), ['sustained_rpe'])
}

{
  // Uno solo no alcanza.
  const c = build([player('p1')], [
    pulse('p1', { rpe: RPE_ALTO }, '2026-08-10T12:00:00Z', 'z1'),
    pulse('p1', { rpe: 3 },        '2026-08-09T12:00:00Z', 'z2'),
  ])
  check('un solo RPE alto no eleva', c.length, 0)
}

// ─── Orden de los check-ins: se lee el más reciente ──────────────────────────

{
  // Llegan desordenados a propósito: el motor tiene que ordenarlos él.
  const c = build([player('p1')], [
    pulse('p1', { feeling: 5 }, '2026-08-05T12:00:00Z', 'viejo'),
    pulse('p1', { feeling: 1 }, '2026-08-10T12:00:00Z', 'nuevo'),
  ])[0]
  check('gana el check-in más reciente', c?.priority, 'alta')
}

// ─── Disponibilidad: el evento más próximo manda ─────────────────────────────

check('avisó lesionado para el próximo evento',
  build([player('p1')], [], [availability('p1', 'lesionado')])[0]?.priority, 'alta')
check('"disponible" no es señal',
  build([player('p1')], [], [availability('p1', 'disponible')]).length, 0)

{
  // Dos eventos: manda el que arranca antes, no el que se declaró después.
  const c = build([player('p1')], [], [
    { ...availability('p1', 'duda', '2026-08-20T18:00:00Z'), id: 'lejos' },
    { ...availability('p1', 'no_disponible', '2026-08-12T18:00:00Z'), id: 'cerca' },
  ])[0]
  check('gana el evento más próximo', c?.signals[0]?.evidence[0]?.id, 'availability:cerca')
}

// ─── Signature: estable y ordenada ───────────────────────────────────────────

{
  const c = build([player('p1', 'lesionado')], [pulse('p1', { feeling: 1, note: 'me duele' })])[0]
  check('signature ordenada alfabéticamente',
    c?.signature, 'athlete_note+low_feeling+player_status')
}

{
  // La misma combinación de reglas da la misma firma aunque cambie el orden
  // de entrada — es lo que hace que el veredicto guardado siga matcheando.
  const a = build([player('p1', 'lesionado')], [pulse('p1', { feeling: 1 })])[0]
  const b = build([player('p1', 'lesionado')], [pulse('p1', { feeling: 1 })])[0]
  check('signature estable entre corridas', a?.signature, b?.signature)
  check('una sola señal = firma simple',
    build([player('p1', 'lesionado')])[0]?.signature, 'player_status')
}

// ─── Una tarjeta por atleta, no una por señal ────────────────────────────────

{
  const cases = build([player('p1', 'lesionado')], [pulse('p1', { feeling: 1, rpe: 10, note: 'mal' })])
  check('un atleta = un caso', cases.length, 1)
  check('el caso agrupa todas sus señales', cases[0]?.signals.length, 4)
}

// ─── Umbrales compartidos con el feed de comentarios ─────────────────────────

check('feed: bienestar bajo es alert',
  commentSignal({ rpe: null, feeling: LOW_FEELING })?.tone, 'alert')
check('feed: RPE muy alto es alert',
  commentSignal({ rpe: RPE_MUY_ALTO, feeling: null })?.tone, 'alert')
check('feed: RPE alto es warn',
  commentSignal({ rpe: RPE_ALTO, feeling: null })?.tone, 'warn')
check('feed: RPE normal no destaca',
  commentSignal({ rpe: RPE_ALTO - 1, feeling: null }), null)
check('feed: bienestar gana sobre esfuerzo',
  commentSignal({ rpe: RPE_MUY_ALTO, feeling: 1 })?.label, 'Bienestar bajo')

// ─── Bajas ───────────────────────────────────────────────────────────────────

check('lesionado es baja',    esBaja('lesionado'), true)
check('disponible no es baja', esBaja('disponible'), false)
check('null no es baja',       esBaja(null), false)

// ═══ v2: ficha federativa ════════════════════════════════════════════════════

const conFicha = (id: string, expiry: string) => player(id, 'disponible', { federationExpiry: expiry })

check('ficha vencida es alta',
  build([conFicha('p1', dias(-3))])[0]?.priority, 'alta')
check('ficha vence hoy es alta',
  build([conFicha('p1', dias(0))])[0]?.priority, 'alta')
check('ficha en el corte crítico es alta',
  build([conFicha('p1', dias(FICHA_CRITICA_DIAS))])[0]?.priority, 'alta')
check('ficha apenas pasado el corte crítico es media',
  build([conFicha('p1', dias(FICHA_CRITICA_DIAS + 1))])[0]?.priority, 'media')
check('ficha en el corte de aviso todavía eleva',
  build([conFicha('p1', dias(FICHA_AVISO_DIAS))]).length, 1)
check('ficha más allá del aviso no eleva',
  build([conFicha('p1', dias(FICHA_AVISO_DIAS + 1))]).length, 0)
check('sin ficha cargada no eleva',
  build([player('p1', 'disponible', { federationExpiry: null })]).length, 0)
check('ficha usa la fuente propia',
  build([conFicha('p1', dias(-1))])[0]?.signals[0]?.evidence[0]?.source, 'ficha')

// La lesión pesa más que el papel: un lesionado con la ficha vencida encabeza
// el caso con la lesión, no con el trámite.
check('lesión encabeza sobre ficha vencida',
  build([player('p1', 'lesionado', { federationExpiry: dias(-5) })])[0]?.signals[0]?.type,
  'player_status')

// ═══ v2: baja prolongada ═════════════════════════════════════════════════════

check('baja sin fecha de inicio NO agrega señal',
  tipos(build([player('p1', 'lesionado')])), ['player_status'])

check('baja larga agrega señal',
  tipos(build([player('p1', 'lesionado', { statusSince: dias(-BAJA_PROLONGADA_DIAS - 1) })])),
  ['player_status', 'prolonged_absence'])

check('baja reciente no agrega señal',
  tipos(build([player('p1', 'lesionado', { statusSince: dias(-2) })])), ['player_status'])

check('disponible nunca dispara baja prolongada',
  build([player('p1', 'disponible', { statusSince: dias(-90) })]).length, 0)

// ═══ legacySignature: no invalidar los veredictos ya guardados ═══════════════

{
  // Solo reglas v1 → la firma no cambió, no hace falta fallback.
  const c = build([player('p1', 'lesionado')])[0]
  check('caso puro v1: sin legacySignature', c?.legacySignature, null)
  check('caso puro v1: firma intacta', c?.signature, 'player_status')
}

{
  // Mezcla v1 + v2 → la firma cambió, y el fallback apunta a la vieja.
  const c = build([player('p1', 'lesionado', { federationExpiry: dias(-1) })])[0]
  check('caso mixto: firma nueva',
    c?.signature, 'federation_expiry+player_status')
  check('caso mixto: legacy apunta a la firma v1',
    c?.legacySignature, 'player_status')
}

{
  // Solo reglas v2 → no hay veredicto viejo que pueda corresponderle.
  const c = build([conFicha('p1', dias(-1))])[0]
  check('caso puro v2: firma nueva', c?.signature, 'federation_expiry')
  check('caso puro v2: sin legacy que rescatar', c?.legacySignature, null)
}

check('verdictStale arranca en false',
  build([player('p1', 'lesionado')])[0]?.verdictStale, false)

// La versión de reglas viaja en cada señal: es lo que después permite
// interpretar un veredicto guardado hace meses.
check('las señales declaran la versión de reglas',
  build([player('p1', 'lesionado')])[0]?.signals[0]?.rule.version, RULES_VERSION)

// ═══ Señales autosuficientes ═════════════════════════════════════════════════
//
// La regla: el titular tiene que poder decidirse SIN abrir el caso. Si dice
// "dejó un comentario" o "el próximo evento", obliga a ir a buscar justo el
// dato que hacía falta — y eso es exactamente lo que rompe "no me hagas
// pensar". Estos chequeos existen para que no vuelva a pasar.

const titular = (cases: ReturnType<typeof build>) => cases[0]?.headline ?? ''

{
  // El comentario ES el titular, no un aviso de que existe uno.
  const t = titular(build([player('p1')], [pulse('p1', { note: 'me tira el isquio' })]))
  check('el comentario se lee en el titular', t.includes('me tira el isquio'), true)
  check('el titular no anuncia el comentario', /dejó un comentario/i.test(t), false)
}

{
  // Comentario largo: se recorta sin partir palabras y sin perder el sentido.
  const largo = 'vengo con una molestia en el aductor desde el martes y no me deja acelerar tranquilo en los cambios de dirección'
  const t = titular(build([player('p1')], [pulse('p1', { note: largo })]))
  check('el comentario largo se recorta', t.length < 110, true)
  check('el recorte no parte palabras', / …|…\w/.test(t), false)
  check('el recorte conserva el arranque', t.includes('vengo con una molestia'), true)
}

{
  // Disponibilidad: qué evento, contra quién y cuándo. Nunca "el próximo evento".
  const t = titular(build([player('p1')], [], [
    availability('p1', 'no_disponible', '2026-08-12T18:00:00Z', 'partido', 'vs Racing'),
  ]))
  check('nombra el tipo de evento', t.includes('partido'), true)
  check('nombra el rival',          t.includes('vs Racing'), true)
  check('no dice "el próximo evento"', /próximo evento/i.test(t), false)
}

{
  // El día se dice en palabras: el staff piensa en días, no en fechas.
  const hoy = titular(build([player('p1')], [], [
    availability('p1', 'no_disponible', '2026-08-10T20:00:00Z', 'entrenamiento', 'Entrenamiento'),
  ]))
  check('evento de hoy dice "hoy"', hoy.includes('hoy'), true)
  // "Entrenamiento" como título no agrega nada sobre "el entrenamiento".
  check('no repite el tipo como título', /entrenamiento entrenamiento/i.test(hoy), false)
}

{
  const manana = titular(build([player('p1')], [], [
    availability('p1', 'duda', '2026-08-11T18:00:00Z', 'partido', 'vs River'),
  ]))
  check('evento de mañana dice "mañana"', manana.includes('mañana'), true)
}

{
  // El motivo que dejó el atleta viaja en el resumen, no se pierde.
  const caso = build([player('p1')], [], [
    { ...availability('p1', 'no_disponible'), note: 'tengo final de la facultad' },
  ])[0]
  check('el motivo declarado se conserva',
    caso?.summary.includes('tengo final de la facultad'), true)
}

// ═══ Relato del caso ═════════════════════════════════════════════════════════
//
// El párrafo tiene que leerse como algo que un coach le diría a otro. Y sobre
// todo NO puede afirmar nada que el atleta no haya reportado: es texto sobre
// la salud de una persona.

{
  const caso = build([player('p1')], [pulse('p1', { feeling: 1, note: 'me tira el isquio' })])[0]!
  const n = buildNarrative(caso)
  check('arranca con el nombre', n.startsWith('Atleta'), true)
  check('cuenta la sensación',   n.includes('1/5'), true)
  check('cita el comentario',    n.includes('me tira el isquio'), true)
  check('encadena con conector', n.includes('Además') || n.includes('Y '), true)
  check('cierra las oraciones',  n.trim().endsWith('.'), true)
}

{
  // Una sola señal no puede quedar con conectores colgando.
  const n = buildNarrative(build([player('p1', 'lesionado')])[0]!)
  check('una sola señal no lleva conector', /Además|También/.test(n), false)
}

{
  // Más de cuatro señales dejaría de ser un relato y volvería a ser la lista
  // de la que veníamos.
  const caso = build(
    [player('p1', 'lesionado', { federationExpiry: dias(-1), statusSince: dias(-40) })],
    [pulse('p1', { feeling: 1, rpe: 10, note: 'me duele' })],
    [availability('p1', 'no_disponible')],
  )[0]!
  const oraciones = buildNarrative(caso).split('.').filter((s) => s.trim())
  check('el relato se corta en 4 oraciones', oraciones.length <= 4, true)
}

{
  // El motivo declarado entra al relato: es lo que el titular no puede llevar.
  const caso = build([player('p1')], [], [
    { ...availability('p1', 'no_disponible'), note: 'tengo final' },
  ])[0]!
  check('el relato incluye el motivo', buildNarrative(caso).includes('tengo final'), true)
}

// ═══ Agrupación por motivo ═══════════════════════════════════════════════════
//
// El escalón intermedio del Brief. Lo que se chequea acá es que el motivo se
// decida por la señal QUE ELEVÓ el caso, y que lo urgente nunca quede
// escondido detrás de un clic.

{
  // Un atleta con bienestar bajo Y ficha vencida es un caso de bienestar que
  // además tiene un trámite, no medio caso de cada cosa.
  const mixto = build(
    [player('p1', 'disponible', { federationExpiry: dias(-1) })],
    [pulse('p1', { feeling: 1 })],
  )[0]!
  check('el motivo lo decide la señal que elevó', themeOfCase(mixto), 'bienestar')
}

check('RPE alto es carga',
  themeOfCase(build([player('p1')], [pulse('p1', { rpe: 10 })])[0]!), 'carga')
check('la ficha sola es fichas',
  themeOfCase(build([conFicha('p1', dias(-1))])[0]!), 'fichas')
check('la disponibilidad es su propio motivo',
  themeOfCase(build([player('p1')], [], [availability('p1', 'no_disponible')])[0]!),
  'disponibilidad')

{
  const casos = build(
    [
      player('a'),
      player('b'),
      conFicha('c', dias(2)),
      conFicha('d', dias(3)),
    ],
    [
      ...pulseDe('a', { feeling: 1 }),
      ...pulseDe('b', { rpe: 10 }),
    ],
  )
  const g = groupCases(casos)

  check('agrupa sin perder casos',
    g.reduce((acc, x) => acc + x.cases.length, 0), casos.length)
  check('no crea grupos vacíos', g.every((x) => x.cases.length > 0), true)

  // Dentro de la misma urgencia manda el TEMA, no la cantidad: dos fichas por
  // vencer NO pueden quedar arriba de alguien que reporta sentirse 1/5.
  check('el bienestar manda sobre lo administrativo', g[0]?.theme, 'bienestar')
  check('las fichas quedan últimas', g[g.length - 1]?.theme, 'fichas')

  // Y arrancan abiertos: si Blox dice que es urgente, no puede además pedir
  // un clic para mostrarlo.
  const abiertos = defaultOpenThemes(g)
  check('lo urgente arranca abierto',
    g.filter((x) => x.altaCount > 0).every((x) => abiertos.has(x.theme)), true)
}

{
  // Sin nada urgente la pantalla no puede aparecer toda cerrada.
  const g = groupCases(build([conFicha('c', dias(20)), conFicha('d', dias(25))]))
  check('sin urgentes abre el primero', defaultOpenThemes(g).size, 1)
}

check('sin casos no hay grupos', groupCases([]).length, 0)

// ═══ Tendencia del plantel ═══════════════════════════════════════════════════
//
// Un gráfico puede mentir sin que se note: si interpola una semana vacía,
// dibuja una caída que nunca pasó y el coach decide sobre eso. Estos chequeos
// existen para que la línea corte donde no hay datos.

const DIA = 24 * 60 * 60 * 1000
const SEM = 7 * DIA

/** n check-ins de distintos atletas en la semana `atras`. */
function semana(atras: number, n: number, rpe: number, feeling = 3): TrendInput[] {
  return Array.from({ length: n }, (_, i) => ({
    playerId: `pl-${atras}-${i}`,
    rpe,
    feeling,
    respondedAt: new Date(NOW - atras * SEM - DIA).toISOString(),
  }))
}

const trends = (checkins: TrendInput[], totalAthletes = 20) =>
  buildTrends({ checkins, totalAthletes, now: NOW })

const esfuerzoDe = (checkins: TrendInput[]) =>
  trends(checkins).find((t) => t.key === 'esfuerzo')

{
  // Sin volumen no hay tendencia: se devuelve vacío en vez de un gráfico de
  // dos puntos que afirma cosas que no puede sostener.
  check('poca muestra no genera tópicos', trends(semana(0, 2, 7)).length, 0)
}

{
  const t = esfuerzoDe([...semana(2, 4, 6), ...semana(1, 4, 7), ...semana(0, 4, 8)])
  check('el actual es el último período', t?.current, 8)
  check('el anterior es el previo',       t?.previous, 7)
  check('el techo es el máximo',          t?.max, 8)
  check('la media promedia los períodos', t?.mean, 7)
}

{
  // Una semana con dos respuestas no representa al plantel: el punto queda en
  // null y la línea se corta ahí.
  const t = esfuerzoDe([...semana(2, 4, 6), ...semana(1, 2, 10), ...semana(0, 4, 6)])
  const vacios = t?.points.filter((p) => p.value == null).length ?? 0
  check('el período flojo no genera punto', vacios > 0, true)
  check('el pico flojo no contamina el techo', t?.max, 6)
}

{
  // Si esta semana todavía nadie contestó, el vigente es el último que sí
  // tuvo datos — no un "—" que hace pensar que se rompió algo.
  const t = esfuerzoDe([...semana(3, 4, 5), ...semana(2, 4, 9)])
  check('sin datos esta semana, vale el último', t?.current, 9)
}

{
  const t = trends([...semana(2, 4, 7), ...semana(1, 4, 7), ...semana(0, 4, 7)])
  check('esfuerzo: más alto NO es mejor',
    t.find((x) => x.key === 'esfuerzo')?.higherIsBetter, false)
  check('bienestar: más alto SÍ es mejor',
    t.find((x) => x.key === 'bienestar')?.higherIsBetter, true)
}

{
  // Respuesta al Pulse: el denominador es el plantel entero, que es lo que
  // dice si el Brief está mirando a todos o a una minoría.
  const t = trends([...semana(1, 5, 7), ...semana(0, 5, 7)], 10)
    .find((x) => x.key === 'respuesta')
  check('la respuesta se mide sobre el plantel', t?.current, 50)
}

// ═══ Catálogo de acciones ════════════════════════════════════════════════════

const TODO_PERMITIDO = { canEditRoster: true, notasEnabled: true }

/** Un caso de bienestar: el atleta reportó sensación mínima. */
const casoBienestar = build([player('p1')], [pulse('p1', { feeling: 1 })])[0]!
/** Un caso puramente administrativo: solo se le vence la ficha. */
const casoFicha = build([conFicha('p2', dias(-1))])[0]!

const labels = (c: typeof casoBienestar, ctx = TODO_PERMITIDO) =>
  accionesPara(c, ctx).map((a) => a.id)

check('caso de ficha es solo administrativo', esSoloAdministrativo(casoFicha), true)
check('caso de bienestar no es administrativo', esSoloAdministrativo(casoBienestar), false)

// Lo que evita el menú genérico: pedirle un check-in a alguien porque se le
// vence la ficha no tiene sentido.
check('ficha no ofrece cambiar estado ni pedir check-in',
  labels(casoFicha), ['dejar_nota', 'avisar_al_staff', 'copiar_resumen'])

check('bienestar ofrece las acciones sobre el atleta',
  labels(casoBienestar), ['cambiar_estado', 'pedir_checkin', 'dejar_nota'])

check('sin permiso de plantel no se ofrece cambiar estado',
  labels(casoBienestar, { canEditRoster: false, notasEnabled: true }),
  ['pedir_checkin', 'dejar_nota', 'avisar_al_staff'])

check('con Notas apagadas no se ofrece dejar nota',
  labels(casoBienestar, { canEditRoster: true, notasEnabled: false }),
  ['cambiar_estado', 'pedir_checkin', 'avisar_al_staff'])

check('nunca más de MAX_ACTIONS',
  accionesPara(casoBienestar, TODO_PERMITIDO).length <= MAX_ACTIONS, true)

check('copiar resumen no pide aprobación',
  requiereAprobacion(ACTIONS.copiar_resumen), false)
check('cambiar estado sí pide aprobación',
  requiereAprobacion(ACTIONS.cambiar_estado), true)
check('copiar resumen no deja memoria',
  dejaMemoria(ACTIONS.copiar_resumen), false)
check('pedir check-in deja memoria',
  dejaMemoria(ACTIONS.pedir_checkin), true)
check('cambiar estado exige permiso de plantel',
  ACTIONS.cambiar_estado.requiere, 'can_edit_roster')

// El resumen se pega en WhatsApp, en un mail o en un parte médico: markdown y
// emojis ahí son basura.
{
  const texto = resumenParaCopiar(casoBienestar)
  check('el resumen no lleva markdown', /[*_#`]/.test(texto), false)
  check('el resumen nombra al atleta', texto.startsWith('Atleta p1'), true)
  check('el resumen incluye la evidencia', texto.includes('Sensación'), true)
}

console.log(fails === 0 ? '\nTODO OK' : `\n${fails} FALLAS`)
process.exit(fails === 0 ? 0 : 1)
