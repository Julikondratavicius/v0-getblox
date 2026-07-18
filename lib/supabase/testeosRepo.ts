import type { SupabaseClient } from '@supabase/supabase-js'
import type { MovementRow } from './marcasRepo'

/**
 * Repo de Testeos. Usar en browser con `createBrowserSupabase()` (respeta RLS:
 * el coach ve/gestiona sus testeos; staff de club los del club; superadmin todo).
 *
 * Un testeo (test_sessions) es una jornada: nombre, fecha y una lista de
 * ejercicios (test_session_movements). Cada resultado cargado cae en el motor
 * de Marcas (test_results) con test_session_id apuntando a la jornada, así el
 * PR del atleta se deriva solo por la vista athlete_prs.
 */

export type TesteoStatus = 'draft' | 'active' | 'closed'

export type TesteoRow = {
  id: string
  trainer_id: string
  club_id: string | null
  name: string
  scheduled_date: string
  status: TesteoStatus
  discipline: string | null
  note: string | null
  created_at: string
}

export type TesteoListItem = TesteoRow & { movementCount: number; athleteCount: number }

export type TesteoAthlete = {
  id: string
  name: string
  avatar_url: string | null
}

export type TesteoResultRow = {
  id: string
  client_id: string
  movement_id: string
  value: number
  reps: number | null
  recorded_at: string
  verification: 'self_reported' | 'coach_verified' | 'official'
  entered_by_role: 'coach' | 'athlete' | 'import'
  test_session_id: string | null
}

export type TesteoDetail = {
  session: TesteoRow
  movements: MovementRow[]
  athletes: TesteoAthlete[]
  results: TesteoResultRow[]
}

const SESSION_COLS =
  'id, trainer_id, club_id, name, scheduled_date, status, discipline, note, created_at'
const RESULT_COLS =
  'id, client_id, movement_id, value, reps, recorded_at, verification, entered_by_role, test_session_id'

/** Lista los testeos de un coach (o del club si club_id), con cantidad de ejercicios. */
export async function listTesteos(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<TesteoListItem[]> {
  const { data: sessions, error } = await supabase
    .from('test_sessions')
    .select(SESSION_COLS)
    .eq('trainer_id', trainerId)
    .order('scheduled_date', { ascending: false })

  if (error) {
    console.error('[testeosRepo:listTesteos]', error)
    throw new Error(`listTesteos: ${error.message}`)
  }
  const rows = (sessions ?? []) as TesteoRow[]
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)

  const [movsRes, athRes] = await Promise.all([
    supabase.from('test_session_movements').select('session_id').in('session_id', ids),
    supabase.from('test_session_athletes').select('session_id').in('session_id', ids),
  ])

  if (movsRes.error) {
    console.error('[testeosRepo:listTesteos:movements]', movsRes.error)
    return rows.map((r) => ({ ...r, movementCount: 0, athleteCount: 0 }))
  }

  const movCounts = new Map<string, number>()
  for (const m of (movsRes.data ?? []) as { session_id: string }[]) {
    movCounts.set(m.session_id, (movCounts.get(m.session_id) ?? 0) + 1)
  }
  const athCounts = new Map<string, number>()
  for (const a of (athRes.data ?? []) as { session_id: string }[]) {
    athCounts.set(a.session_id, (athCounts.get(a.session_id) ?? 0) + 1)
  }
  return rows.map((r) => ({
    ...r,
    movementCount: movCounts.get(r.id) ?? 0,
    athleteCount: athCounts.get(r.id) ?? 0,
  }))
}

/** Crea un testeo + sus ejercicios (en orden). */
export async function createTesteo(
  supabase: SupabaseClient,
  input: {
    trainer_id: string
    club_id?: string | null
    name: string
    scheduled_date: string
    discipline?: string | null
    note?: string | null
    movementIds: string[]
    clientIds: string[]
    created_by: string
  },
): Promise<TesteoRow> {
  const { data, error } = await supabase
    .from('test_sessions')
    .insert({
      trainer_id:     input.trainer_id,
      club_id:        input.club_id ?? null,
      name:           input.name.trim(),
      scheduled_date: input.scheduled_date,
      discipline:     input.discipline ?? null,
      note:           input.note ?? null,
      status:         'active',
      created_by:     input.created_by,
    })
    .select(SESSION_COLS)
    .single()

  if (error) {
    console.error('[testeosRepo:createTesteo]', error)
    throw new Error(`createTesteo: ${error.message}`)
  }
  const session = data as TesteoRow

  if (input.movementIds.length > 0) {
    const rows = input.movementIds.map((movement_id, i) => ({
      session_id:  session.id,
      movement_id,
      sort_order:  i,
    }))
    const { error: movErr } = await supabase.from('test_session_movements').insert(rows)
    if (movErr) {
      console.error('[testeosRepo:createTesteo:movements]', movErr)
      throw new Error(`createTesteo (ejercicios): ${movErr.message}`)
    }
  }

  if (input.clientIds.length > 0) {
    const rows = input.clientIds.map((client_id) => ({ session_id: session.id, client_id }))
    const { error: athErr } = await supabase.from('test_session_athletes').insert(rows)
    if (athErr) {
      console.error('[testeosRepo:createTesteo:athletes]', athErr)
      throw new Error(`createTesteo (atletas): ${athErr.message}`)
    }
  }

  return session
}

/** Detalle de un testeo: jornada + ejercicios (ordenados) + resultados cargados. */
export async function getTesteoDetail(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<TesteoDetail> {
  const { data: sessionData, error: sErr } = await supabase
    .from('test_sessions')
    .select(SESSION_COLS)
    .eq('id', sessionId)
    .single()

  if (sErr) {
    console.error('[testeosRepo:getTesteoDetail:session]', sErr)
    throw new Error(`getTesteoDetail: ${sErr.message}`)
  }

  const { data: movLinks, error: mErr } = await supabase
    .from('test_session_movements')
    .select('movement_id, sort_order, athlete_movements(id, slug, name, category, measurement, direction, sport_tags, sort_order)')
    .eq('session_id', sessionId)
    .order('sort_order', { ascending: true })

  if (mErr) {
    console.error('[testeosRepo:getTesteoDetail:movements]', mErr)
    throw new Error(`getTesteoDetail (ejercicios): ${mErr.message}`)
  }

  const movements = ((movLinks ?? []) as unknown as { athlete_movements: MovementRow | null }[])
    .map((l) => l.athlete_movements)
    .filter((m): m is MovementRow => m !== null)

  const [athRes, resultRes] = await Promise.all([
    supabase
      .from('test_session_athletes')
      .select('added_at, clients(id, name, avatar_url)')
      .eq('session_id', sessionId)
      .order('added_at', { ascending: true }),
    supabase.from('test_results').select(RESULT_COLS).eq('test_session_id', sessionId),
  ])

  if (athRes.error) {
    console.error('[testeosRepo:getTesteoDetail:athletes]', athRes.error)
    throw new Error(`getTesteoDetail (atletas): ${athRes.error.message}`)
  }
  if (resultRes.error) {
    console.error('[testeosRepo:getTesteoDetail:results]', resultRes.error)
    throw new Error(`getTesteoDetail (resultados): ${resultRes.error.message}`)
  }

  const athletes = ((athRes.data ?? []) as unknown as { clients: TesteoAthlete | null }[])
    .map((r) => r.clients)
    .filter((c): c is TesteoAthlete => c !== null)

  return {
    session:   sessionData as TesteoRow,
    movements,
    athletes,
    results:   (resultRes.data ?? []) as TesteoResultRow[],
  }
}

/** Edita nombre / fecha / estado de un testeo. */
export async function updateTesteo(
  supabase: SupabaseClient,
  sessionId: string,
  patch: { name?: string; scheduled_date?: string; status?: TesteoStatus },
): Promise<void> {
  const { error } = await supabase.from('test_sessions').update(patch).eq('id', sessionId)
  if (error) {
    console.error('[testeosRepo:updateTesteo]', error)
    throw new Error(`updateTesteo: ${error.message}`)
  }
}

/** Elimina un testeo. Los resultados ya cargados quedan (test_session_id → null). */
export async function deleteTesteo(supabase: SupabaseClient, sessionId: string): Promise<void> {
  const { error } = await supabase.from('test_sessions').delete().eq('id', sessionId)
  if (error) {
    console.error('[testeosRepo:deleteTesteo]', error)
    throw new Error(`deleteTesteo: ${error.message}`)
  }
}

/** Suma atletas a un testeo existente (ignora los que ya están). */
export async function addTesteoAthletes(
  supabase: SupabaseClient,
  sessionId: string,
  clientIds: string[],
): Promise<void> {
  if (clientIds.length === 0) return
  const rows = clientIds.map((client_id) => ({ session_id: sessionId, client_id }))
  const { error } = await supabase
    .from('test_session_athletes')
    .upsert(rows, { onConflict: 'session_id,client_id', ignoreDuplicates: true })
  if (error) {
    console.error('[testeosRepo:addTesteoAthletes]', error)
    throw new Error(`addTesteoAthletes: ${error.message}`)
  }
}

/** Saca un atleta del testeo (sus resultados ya cargados no se borran). */
export async function removeTesteoAthlete(
  supabase: SupabaseClient,
  sessionId: string,
  clientId: string,
): Promise<void> {
  const { error } = await supabase
    .from('test_session_athletes')
    .delete()
    .eq('session_id', sessionId)
    .eq('client_id', clientId)
  if (error) {
    console.error('[testeosRepo:removeTesteoAthlete]', error)
    throw new Error(`removeTesteoAthlete: ${error.message}`)
  }
}

/**
 * Guarda el resultado (peso + reps) de un atleta en un ejercicio del testeo.
 * Una sola marca por (jornada, atleta, ejercicio): si ya existe la actualiza.
 * verification = coach_verified (lo carga el coach desde el panel).
 */
export async function saveTesteoResult(
  supabase: SupabaseClient,
  input: {
    session_id: string
    client_id: string
    club_id?: string | null
    movement_id: string
    value: number
    reps: number | null
    recorded_at: string
    entered_by: string
  },
): Promise<TesteoResultRow> {
  const { data: existing, error: findErr } = await supabase
    .from('test_results')
    .select('id')
    .eq('test_session_id', input.session_id)
    .eq('client_id', input.client_id)
    .eq('movement_id', input.movement_id)
    .maybeSingle()

  if (findErr) {
    console.error('[testeosRepo:saveTesteoResult:find]', findErr)
    throw new Error(`saveTesteoResult: ${findErr.message}`)
  }

  if (existing) {
    const { data, error } = await supabase
      .from('test_results')
      .update({
        value:       input.value,
        reps:        input.reps,
        recorded_at: input.recorded_at,
        entered_by:  input.entered_by,
      })
      .eq('id', (existing as { id: string }).id)
      .select(RESULT_COLS)
      .single()
    if (error) {
      console.error('[testeosRepo:saveTesteoResult:update]', error)
      throw new Error(`saveTesteoResult (update): ${error.message}`)
    }
    return data as TesteoResultRow
  }

  const { data, error } = await supabase
    .from('test_results')
    .insert({
      client_id:       input.client_id,
      club_id:         input.club_id ?? null,
      movement_id:     input.movement_id,
      value:           input.value,
      reps:            input.reps,
      recorded_at:     input.recorded_at,
      entered_by:      input.entered_by,
      entered_by_role: 'coach',
      verification:    'coach_verified',
      test_session_id: input.session_id,
    })
    .select(RESULT_COLS)
    .single()

  if (error) {
    console.error('[testeosRepo:saveTesteoResult:insert]', error)
    throw new Error(`saveTesteoResult (insert): ${error.message}`)
  }
  return data as TesteoResultRow
}
