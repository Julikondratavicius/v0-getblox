import type { SupabaseClient } from '@supabase/supabase-js'
import type { RoutineDay, RoutineSection, RoutineExercise, SavedRoutine, WeightType, ExerciseProgression, Prescription } from '@/lib/blox-admin/types'
import type { BlockConfig } from '@/lib/blox-admin/block-types'
import { collapsePrescription, isPrescription } from '@/lib/blox-admin/prescription'
import { durationToWeeks, routineDurationDays } from '@/lib/blox-admin/duration'

// ──────────────────────────────────────────────────────────────
// Tipos de fila (espejan las migraciones de Supabase)
// ──────────────────────────────────────────────────────────────

export type RoutineRow = {
  id: string
  trainer_id: string
  club_id: string | null
  name: string
  description: string | null
  duration_weeks: number
  /** Fuente de verdad de la duración. Null en las rutinas anteriores a la migración. */
  duration_days: number | null
  start_date: string | null
  share_token: string | null
  status: 'draft' | 'active' | 'archived'
  is_template: boolean
  template_category: string | null
  is_global: boolean
  has_template: boolean
  template_meta?: RoutineTemplateMeta | null
  created_at: string
  updated_at: string
  creator_name?: string | null
}

export type RoutineTemplateMeta = {
  version?: string
  subtitle?: string
  objective?: string
  level?: string
  frequency?: string
  duration?: string
  sessionDuration?: string
  equipment?: string
  progression?: string
  bestFor?: string[]
  notFor?: string[]
  inside?: string[]
  coachChecks?: string[]
}

export type RoutineDayRow = {
  id: string
  routine_id: string
  name: string
  order_index: number
}

export type RoutineSectionRow = {
  id: string
  day_id: string
  name: string
  order_index: number
  type: string | null
  config: BlockConfig | null
}

export type RoutineExerciseRow = {
  id: string
  section_id: string
  exercise_id: string | null
  name: string
  order_index: number
  sets: number | null
  reps: string | null
  weight_kg: number | null
  time_seconds: number | null
  distance_m: number | null
  rest_seconds: number | null
  sets_reps_text: string | null
  rest_text: string | null
  notes: string | null
  video_url: string | null
  progression: ExerciseProgression | null
  superset_group: number | null
  set_specs: Prescription | null
}

export type RoutineAssignmentRow = {
  id: string
  routine_id: string
  client_id: string
  assigned_at: string
  starts_on: string | null
  unassigned_at: string | null
  duration_weeks: number | null
  end_date: string | null
}

// ──────────────────────────────────────────────────────────────
// Error helper
// ──────────────────────────────────────────────────────────────

export function supabaseErr(action: string, err: unknown): Error {
  const msg =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message: unknown }).message)
      : 'error desconocido'
  return new Error(`[routinesRepo:${action}] ${msg}`)
}

// ──────────────────────────────────────────────────────────────
// CREATE: guardar una rutina completa (wizard → Supabase)
// ──────────────────────────────────────────────────────────────

export type SaveRoutineInput = {
  trainerId: string
  clubId?: string | null
  name: string
  description?: string | null
  /** Compat: se sigue escribiendo, pero el que manda es `durationDays`. */
  durationWeeks: number
  /** Duración real. Si no viene, se deriva de `durationWeeks`. */
  durationDays?: number | null
  startDateIso: string | null
  days: RoutineDay[]                 // del tipo local (wizard)
  assignedClientIds: string[]
  status?: RoutineRow['status']
  shareToken?: string | null
  isTemplate?: boolean
  templateCategory?: string | null
}

/**
 * Vencimiento de una asignación = base (fecha de inicio o hoy) + duración en
 * días. Guardar end_date en la asignación permite que la app del atleta saque
 * la rutina de la Home cuando venció (mismo criterio que el coach).
 *
 * La cuenta va en días y no en semanas justamente por la sesión suelta: la
 * rutina del miércoles vence el jueves, no el miércoles siguiente.
 */
/** Días pedidos; si el formulario todavía manda semanas, se derivan de ahí. */
function resolveDurationDays(input: Pick<SaveRoutineInput, 'durationDays' | 'durationWeeks'>): number {
  return routineDurationDays({ duration_days: input.durationDays, duration_weeks: input.durationWeeks })
}

function assignmentStartDate(startDateIso: string | null): string {
  return (startDateIso ? new Date(startDateIso) : new Date()).toISOString().slice(0, 10)
}

function computeAssignmentEndDate(startDateIso: string | null, durationDays: number | null): string {
  const base = new Date(`${assignmentStartDate(startDateIso)}T12:00:00`)
  const end = new Date(base)
  end.setDate(end.getDate() + (durationDays && durationDays > 0 ? durationDays : 28))
  return end.toISOString()
}

function assignmentIsImmediate(startDateIso: string | null): boolean {
  return assignmentStartDate(startDateIso) <= new Date().toISOString().slice(0, 10)
}

export type AssignmentTiming = {
  assigned_at: string
  starts_on: string | null
  end_date: string | null
  duration_weeks: number | null
}

export function isAssignmentCurrent(a: AssignmentTiming, today = new Date().toISOString().slice(0, 10)): boolean {
  const startsOn = a.starts_on ?? a.assigned_at.slice(0, 10)
  const endDate = a.end_date?.slice(0, 10) ?? null
  return startsOn <= today && (!endDate || endDate >= today)
}

export function isAssignmentFuture(a: AssignmentTiming, today = new Date().toISOString().slice(0, 10)): boolean {
  const startsOn = a.starts_on ?? a.assigned_at.slice(0, 10)
  return startsOn > today
}

/**
 * Guarda una rutina completa en 5 pasos secuenciales.
 * NO es transaccional (Supabase JS no expone tx) — si falla a medias,
 * `rollbackRoutine(routineId)` borra todo vía ON DELETE CASCADE.
 */
export async function saveRoutine(
  supabase: SupabaseClient,
  input: SaveRoutineInput,
): Promise<RoutineRow> {
  const trainerId = input.trainerId

  // 1) Insert routines
  const durationDays = resolveDurationDays(input)
  const routinePayload = {
    trainer_id: trainerId,
    club_id: input.clubId ?? null,
    name: input.name.trim(),
    description: input.description ?? null,
    duration_weeks: durationToWeeks(durationDays),
    duration_days: durationDays,
    start_date: input.startDateIso ? input.startDateIso.slice(0, 10) : null,
    share_token: input.shareToken ?? null,
    status: input.status ?? 'active',
    is_template: input.isTemplate ?? false,
    template_category: input.templateCategory ?? null,
  }

  let { data: routine, error: eRoutine } = await supabase
    .from('routines')
    .insert(routinePayload)
    .select()
    .single()

  // Sin la columna todavía (la migración se corre a mano), la rutina se guarda
  // igual: pierde el detalle en días y queda con las semanas redondeadas.
  if (eRoutine && isMissingDurationDaysColumn(eRoutine)) {
    const { duration_days: _omit, ...legacy } = routinePayload
    ;({ data: routine, error: eRoutine } = await supabase
      .from('routines')
      .insert(legacy)
      .select()
      .single())
  }

  if (eRoutine || !routine) throw supabaseErr('insert routine', eRoutine)
  const routineRow = routine as RoutineRow

  try {
    // 2) Insert routine_days (batch)
    if (input.days.length > 0) {
      const daysPayload = input.days.map((d, i) => ({
        routine_id: routineRow.id,
        name: d.name,
        order_index: i,
      }))
      const { data: daysRows, error: eDays } = await supabase
        .from('routine_days')
        .insert(daysPayload)
        .select()

      if (eDays || !daysRows) throw supabaseErr('insert days', eDays)

      // Mapa local_day_id (del wizard) → server_day_id (uuid real)
      const dayIdMap = new Map<string, string>()
      input.days.forEach((d, i) => {
        const serverRow = (daysRows as RoutineDayRow[])[i]
        if (serverRow) dayIdMap.set(d.id, serverRow.id)
      })

      // 3) Insert routine_sections (batch, flatten)
      const withBlockTypes = daysUseBlockTypes(input.days)
      const sectionsPayload: Array<SectionInsert> = []
      const sectionRef: Array<{ localId: string }> = []

      input.days.forEach((d) => {
        const serverDayId = dayIdMap.get(d.id)
        if (!serverDayId) return
        d.sections.forEach((s, i) => {
          sectionsPayload.push(serializeSection(s, serverDayId, i, withBlockTypes))
          sectionRef.push({ localId: s.id })
        })
      })

      const sectionIdMap = new Map<string, string>()
      if (sectionsPayload.length > 0) {
        const { data: sectionsRows, error: eSections } = await supabase
          .from('routine_sections')
          .insert(sectionsPayload)
          .select()

        if (eSections || !sectionsRows) throw supabaseErr('insert sections', eSections)
        ;(sectionsRows as RoutineSectionRow[]).forEach((row, i) => {
          const ref = sectionRef[i]
          if (ref) sectionIdMap.set(ref.localId, row.id)
        })
      }

      // 4) Insert routine_exercises (batch, flatten)
      const withSuperset = daysUseSupersets(input.days)
      const withSetSpecs = daysUseSetSpecs(input.days)
      const exercisesPayload: Array<Record<string, unknown>> = []
      input.days.forEach((d) => {
        d.sections.forEach((s) => {
          const serverSectionId = sectionIdMap.get(s.id)
          if (!serverSectionId) return
          s.exercises.forEach((ex, i) => {
            exercisesPayload.push(serializeExercise(ex, serverSectionId, i, withSuperset, withSetSpecs))
          })
        })
      })

      await insertExercises(supabase, exercisesPayload)
    }

    // 5) Insert assignments (con vencimiento: duración + end_date)
    if (input.assignedClientIds.length > 0) {
      const startsOn = assignmentStartDate(input.startDateIso)
      const endDate = computeAssignmentEndDate(input.startDateIso, durationDays)
      const assignPayload = input.assignedClientIds.map((clientId) => ({
        routine_id: routineRow.id,
        client_id: clientId,
        starts_on: startsOn,
        duration_weeks: durationToWeeks(durationDays),
        duration_days: durationDays,
        end_date: endDate,
      }))
      let { error: eAssign } = await supabase.from('routine_assignments').insert(assignPayload)
      if (eAssign && isMissingDurationDaysColumn(eAssign)) {
        const legacy = assignPayload.map(({ duration_days: _omit, ...rest }) => rest)
        ;({ error: eAssign } = await supabase.from('routine_assignments').insert(legacy))
      }
      if (eAssign) throw supabaseErr('insert assignments', eAssign)
    }

    return routineRow
  } catch (err) {
    // Rollback manual: borra la routine, CASCADE limpia el resto.
    await rollbackRoutine(supabase, routineRow.id).catch(() => {})
    throw err
  }
}

// ──────────────────────────────────────────────────────────────
// UPDATE: actualizar una rutina existente (reemplaza days/sections/exercises)
// ──────────────────────────────────────────────────────────────

/**
 * Actualiza una rutina existente (SOLO contenido):
 * 1) Actualiza el row de `routines`
 * 2–4) Borra y re-inserta days/sections/exercises (via CASCADE)
 *
 * NO toca `routine_assignments`: editar el contenido de una rutina ya asignada
 * la actualiza para todos los atletas que la tienen (leen el contenido en vivo
 * por routine_id) SIN reasignar ni re-notificar. Las asignaciones se gestionan
 * exclusivamente por `syncRoutineAssignments` (vista de asignación) y la RPC
 * `assign_routine_to_client` (per-cliente).
 */
export async function updateRoutine(
  supabase: SupabaseClient,
  routineId: string,
  input: SaveRoutineInput,
): Promise<RoutineRow> {
  const durationDays = resolveDurationDays(input)
  const routineUpdate: Record<string, unknown> = {
    name: input.name.trim(),
    description: input.description ?? null,
    duration_weeks: durationToWeeks(durationDays),
    duration_days: durationDays,
    start_date: input.startDateIso ? input.startDateIso.slice(0, 10) : null,
    share_token: input.shareToken ?? null,
    status: input.status ?? 'active',
  }

  if (input.clubId !== undefined) {
    routineUpdate.club_id = input.clubId
  }

  // 1) Update routines row
  let { data: routine, error: eRoutine } = await supabase
    .from('routines')
    .update(routineUpdate)
    .eq('id', routineId)
    .select()
    .single()

  if (eRoutine && isMissingDurationDaysColumn(eRoutine)) {
    const { duration_days: _omit, ...legacy } = routineUpdate
    ;({ data: routine, error: eRoutine } = await supabase
      .from('routines')
      .update(legacy)
      .eq('id', routineId)
      .select()
      .single())
  }

  if (eRoutine || !routine) throw supabaseErr('update routine', eRoutine)
  const routineRow = routine as RoutineRow

  // 2) Borrar todos los routine_days (CASCADE elimina sections y exercises)
  const { error: eDelDays } = await supabase
    .from('routine_days')
    .delete()
    .eq('routine_id', routineId)
  if (eDelDays) throw supabaseErr('delete days', eDelDays)

  // 3–5) Re-insertar days, sections, exercises usando la misma lógica que saveRoutine
  if (input.days.length > 0) {
    const daysPayload = input.days.map((d, i) => ({
      routine_id: routineRow.id,
      name: d.name,
      order_index: i,
    }))
    const { data: daysRows, error: eDays } = await supabase
      .from('routine_days')
      .insert(daysPayload)
      .select()

    if (eDays || !daysRows) throw supabaseErr('insert days', eDays)

    const dayIdMap = new Map<string, string>()
    input.days.forEach((d, i) => {
      const serverRow = (daysRows as RoutineDayRow[])[i]
      if (serverRow) dayIdMap.set(d.id, serverRow.id)
    })

    const withBlockTypes = daysUseBlockTypes(input.days)
    const sectionsPayload: Array<SectionInsert> = []
    const sectionRef: Array<{ localId: string }> = []

    input.days.forEach((d) => {
      const serverDayId = dayIdMap.get(d.id)
      if (!serverDayId) return
      d.sections.forEach((s, i) => {
        sectionsPayload.push(serializeSection(s, serverDayId, i, withBlockTypes))
        sectionRef.push({ localId: s.id })
      })
    })

    const sectionIdMap = new Map<string, string>()
    if (sectionsPayload.length > 0) {
      const { data: sectionsRows, error: eSections } = await supabase
        .from('routine_sections')
        .insert(sectionsPayload)
        .select()

      if (eSections || !sectionsRows) throw supabaseErr('insert sections', eSections)
      ;(sectionsRows as RoutineSectionRow[]).forEach((row, i) => {
        const ref = sectionRef[i]
        if (ref) sectionIdMap.set(ref.localId, row.id)
      })
    }

    const withSuperset = daysUseSupersets(input.days)
    const withSetSpecs = daysUseSetSpecs(input.days)
    const exercisesPayload: Array<Record<string, unknown>> = []
    input.days.forEach((d) => {
      d.sections.forEach((s) => {
        const serverSectionId = sectionIdMap.get(s.id)
        if (!serverSectionId) return
        s.exercises.forEach((ex, i) => {
          exercisesPayload.push(serializeExercise(ex, serverSectionId, i, withSuperset, withSetSpecs))
        })
      })
    })

    await insertExercises(supabase, exercisesPayload)
  }

  // Las asignaciones NO se tocan acá (ver docstring): editar contenido preserva
  // routine_assignments (y su kickoff_sent_at) para no re-notificar a nadie.
  return routineRow
}

// ──────────────────────────────────────────────────────────────
// ASSIGN: sincroniza SOLO las asignaciones (desacoplado del guardado)
// ──────────────────────────────────────────────────────────────

/**
 * Sincroniza las asignaciones de una rutina sin tocar su estructura
 * (días/secciones/ejercicios). Desacopla "asignar" de "guardar la rutina":
 * la vista de asignación llama a esto y nunca reescribe el programa. Es el
 * ÚNICO dueño de routine_assignments desde el flujo de rutinas (updateRoutine
 * ya no las toca). Diffea contra el estado activo: solo los nuevos disparan aviso.
 */
/**
 * ¿La base todavía no tiene days_of_week en routine_assignments?
 * (migración 20260803120000, que el founder corre a mano). Mientras no esté,
 * la asignación funciona igual: solo se pierde la agenda de la semana.
 */
function isMissingColumn(error: { code?: string; message?: string } | null, column: string): boolean {
  if (!error) return false
  // 42703 = undefined_column. PostgREST devuelve PGRST204 si no la encuentra.
  return (
    (error.code === '42703' || error.code === 'PGRST204') &&
    new RegExp(column, 'i').test(error.message ?? '')
  )
}

function isMissingDaysOfWeekColumn(error: { code?: string; message?: string } | null): boolean {
  return isMissingColumn(error, 'days_of_week')
}

function isMissingDurationDaysColumn(error: { code?: string; message?: string } | null): boolean {
  return isMissingColumn(error, 'duration_days')
}

export async function syncRoutineAssignments(
  supabase: SupabaseClient,
  routineId: string,
  clientIds: string[],
  opts: { durationWeeks: number; durationDays?: number | null; startDateIso: string | null; daysOfWeek?: number[] | null },
): Promise<void> {
  const startsOn = assignmentStartDate(opts.startDateIso)
  const startsImmediately = assignmentIsImmediate(opts.startDateIso)
  const now = new Date().toISOString()

  // Diff contra el estado ACTIVO actual: solo tocamos lo que cambió. Así los
  // atletas que ya tenían la rutina quedan intactos (se preserva su
  // kickoff_sent_at → el cron routine-kickoff no los re-notifica), y solo los
  // NUEVOS entran como asignación fresca.
  const { data: currentRows, error: eCur } = await supabase
    .from('routine_assignments')
    .select('client_id')
    .eq('routine_id', routineId)
    .is('unassigned_at', null)
  if (eCur) throw supabaseErr('sync assignments: load current', eCur)

  const current = new Set(((currentRows ?? []) as { client_id: string }[]).map((r) => r.client_id))
  const target = new Set(clientIds)
  const added = clientIds.filter((id) => !current.has(id))
  const removed = [...current].filter((id) => !target.has(id))

  // Removidos → soft-unassign (preserva historial; no se re-notifica).
  if (removed.length > 0) {
    const { error: eRemove } = await supabase
      .from('routine_assignments')
      .update({ unassigned_at: now })
      .eq('routine_id', routineId)
      .in('client_id', removed)
      .is('unassigned_at', null)
    if (eRemove) throw supabaseErr('sync assignments: unassign removed', eRemove)
  }

  // Nuevos → insert. Solo estos disparan aviso (arranque futuro vía cron).
  if (added.length > 0) {
    if (startsImmediately) {
      const { error: eUnassignOthers } = await supabase
        .from('routine_assignments')
        .update({ unassigned_at: now })
        .in('client_id', added)
        .neq('routine_id', routineId)
        .is('unassigned_at', null)
      if (eUnassignOthers) throw supabaseErr('sync assignments: unassign others', eUnassignOthers)
    }

    const durationDays = routineDurationDays({ duration_days: opts.durationDays, duration_weeks: opts.durationWeeks })
    const endDate = computeAssignmentEndDate(opts.startDateIso, durationDays)
    // Días de la semana elegidos por el coach (1=lunes … 7=domingo). Sin días,
    // la rutina no se ubica en la agenda: se llega por "Mi plan".
    const daysOfWeek = opts.daysOfWeek?.length
      ? [...new Set(opts.daysOfWeek)].sort((a, b) => a - b)
      : null
    const payload = added.map((clientId) => ({
      routine_id: routineId,
      client_id: clientId,
      starts_on: startsOn,
      duration_weeks: durationToWeeks(durationDays),
      duration_days: durationDays,
      end_date: endDate,
      days_of_week: daysOfWeek,
      kickoff_sent_at: startsImmediately ? now : null,
    }))
    // Las dos columnas nuevas llegan por migraciones que se corren a mano. Si
    // falta alguna, la asignación entra igual: `end_date` ya viene calculado en
    // días, así que el vencimiento es correcto aunque no se guarde el detalle.
    let { error: eIns } = await supabase.from('routine_assignments').insert(payload)
    if (eIns && isMissingDurationDaysColumn(eIns)) {
      const withoutDuration = payload.map(({ duration_days: _omit, ...rest }) => rest)
      ;({ error: eIns } = await supabase.from('routine_assignments').insert(withoutDuration))
      if (eIns && isMissingDaysOfWeekColumn(eIns)) {
        const bare = withoutDuration.map(({ days_of_week: _omit, ...rest }) => rest)
        ;({ error: eIns } = await supabase.from('routine_assignments').insert(bare))
      }
    } else if (eIns && isMissingDaysOfWeekColumn(eIns)) {
      const withoutDays = payload.map(({ days_of_week: _omit, ...rest }) => rest)
      ;({ error: eIns } = await supabase.from('routine_assignments').insert(withoutDays))
    }
    if (eIns) throw supabaseErr('sync assignments: insert', eIns)

    if (startsImmediately) {
      const { data: routine } = await supabase.from('routines').select('name').eq('id', routineId).maybeSingle()
      const routineName = (routine as { name?: string } | null)?.name
      if (routineName) {
        await supabase.from('clients').update({ current_routine_name: routineName }).in('id', added)
      }
    }
  }

  // Los días de la semana son agenda, no una asignación nueva: se actualizan
  // también en los atletas que ya tenían la rutina, sin re-notificar a nadie.
  const kept = clientIds.filter((id) => current.has(id))
  if (opts.daysOfWeek !== undefined && kept.length > 0) {
    const daysOfWeek = opts.daysOfWeek?.length
      ? [...new Set(opts.daysOfWeek)].sort((a, b) => a - b)
      : null
    const { error: eDays } = await supabase
      .from('routine_assignments')
      .update({ days_of_week: daysOfWeek })
      .eq('routine_id', routineId)
      .in('client_id', kept)
      .is('unassigned_at', null)
    // Sin la columna todavía, la agenda simplemente no se guarda.
    if (eDays && !isMissingDaysOfWeekColumn(eDays)) {
      throw supabaseErr('sync assignments: days of week', eDays)
    }
  }
}

// ──────────────────────────────────────────────────────────────
// DUPLICATE: copia completa de una rutina (sin asignaciones)
// ──────────────────────────────────────────────────────────────

export async function duplicateRoutine(
  supabase: SupabaseClient,
  routineId: string,
  trainerId: string,
  clubId?: string | null,
): Promise<RoutineRow> {
  const full = await getFullRoutine(supabase, routineId)
  if (!full) throw new Error('Rutina no encontrada')

  return saveRoutine(supabase, {
    trainerId,
    clubId: clubId ?? full.routine.club_id ?? null,
    name: `Copia de ${full.routine.name}`,
    description: full.routine.description,
    durationWeeks: full.routine.duration_weeks,
    durationDays: full.routine.duration_days,
    startDateIso: null,
    shareToken: null,
    status: 'draft',
    assignedClientIds: [],
    days: full.days.map((d) => ({
      id: crypto.randomUUID(),
      name: d.name,
      collapsed: false,
      sections: d.sections.map((s) => ({
        id: crypto.randomUUID(),
        name: s.name,
        collapsed: false,
        exercises: s.exercises.map(deserializeExercise),
        ...deserializeSectionMeta(s),
      })),
    })),
  })
}

/** Borra una rutina por id (CASCADE limpia days/sections/exercises/assignments). */
export async function rollbackRoutine(supabase: SupabaseClient, routineId: string): Promise<void> {
  await supabase.from('routines').delete().eq('id', routineId)
}

// ──────────────────────────────────────────────────────────────
// Helpers de serialización / deserialización de ejercicios
// Codifican WeightType en campos existentes sin migración de DB.
// ──────────────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Serializa un RoutineExercise a fila de DB */
type SectionInsert = Record<string, unknown>

/** ¿Alguna sección usa tipo de bloque? Si no, ni tocamos las columnas nuevas
 *  (así el guardado sigue funcionando aunque la migración no esté aplicada). */
function daysUseBlockTypes(days: RoutineDay[]): boolean {
  return days.some((d) => d.sections.some((s) =>
    (s.type && s.type !== 'strength') ||
    (s.config && Object.values(s.config).some((v) => v !== undefined && v !== null)),
  ))
}

function daysUseSupersets(days: RoutineDay[]): boolean {
  return days.some((d) => d.sections.some((s) => s.exercises.some((ex) => ex.supersetGroup != null)))
}

function daysUseSetSpecs(days: RoutineDay[]): boolean {
  return days.some((d) => d.sections.some((s) => s.exercises.some((ex) => Boolean(ex.prescription))))
}

/** La columna set_specs todavía no existe (migración 20260722130000 sin correr). */
function isMissingSetSpecs(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return (error.code === '42703' || error.code === 'PGRST204') && /set_specs/i.test(error.message ?? '')
}

/** Insert de ejercicios con degradación si falta la columna set_specs. */
async function insertExercises(
  supabase: SupabaseClient,
  payload: Record<string, unknown>[],
): Promise<void> {
  if (payload.length === 0) return
  let { error } = await supabase.from('routine_exercises').insert(payload)
  if (error && isMissingSetSpecs(error)) {
    const stripped = payload.map(({ set_specs: _omit, ...rest }) => rest)
    ;({ error } = await supabase.from('routine_exercises').insert(stripped))
  }
  if (error) throw supabaseErr('insert exercises', error)
}

// Un bloque "fuerza" (o sin tipo) se guarda con type/config null → render legacy.
// `withBlockTypes=false` omite las columnas nuevas por completo (pre-migración).
function serializeSection(s: RoutineSection, dayId: string, idx: number, withBlockTypes: boolean): SectionInsert {
  const base: SectionInsert = { day_id: dayId, name: s.name, order_index: idx }
  if (!withBlockTypes) return base
  const type = s.type && s.type !== 'strength' ? s.type : null
  const hasConfig = s.config && Object.values(s.config).some((v) => v !== undefined && v !== null)
  return { ...base, type, config: hasConfig ? (s.config as BlockConfig) : null }
}

function serializeExercise(
  ex: RoutineExercise,
  sectionId: string,
  idx: number,
  withSuperset = false,
  withSetSpecs = false,
): Record<string, unknown> {
  const restSecBase = parseInt(ex.rest, 10)
  const restSecCommon = restSecBase > 0 ? restSecBase : null

  // Builder v2: si hay prescription, es la fuente de verdad. Guardamos el objeto
  // en set_specs y poblamos las columnas colapsadas para lectores legacy/atleta.
  if (ex.prescription) {
    const c = collapsePrescription(ex.prescription)
    const notes = c.weightNotePrefix + ex.notes.trim()
    const isValidUuid = ex.libraryId && UUID_RE.test(ex.libraryId)
    return {
      section_id: sectionId,
      exercise_id: isValidUuid ? ex.libraryId : null,
      name: ex.name,
      order_index: idx,
      sets_reps_text: c.setsRepsText,
      rest_text: restSecCommon ? `${restSecCommon}s` : null,
      notes: notes.trim() || null,
      sets: c.sets,
      reps: c.reps,
      weight_kg: c.weightKg,
      time_seconds: c.timeSeconds,
      distance_m: c.distanceM,
      rest_seconds: restSecCommon,
      video_url: ex.videoUrl?.trim() || null,
      progression: ex.progression?.weeks?.length ? ex.progression : null,
      ...(withSuperset ? { superset_group: ex.supersetGroup ?? null } : {}),
      ...(withSetSpecs ? { set_specs: ex.prescription } : {}),
    }
  }

  const isValidUuid = ex.libraryId && UUID_RE.test(ex.libraryId)
  const isFree = ex.freeText != null
  const isTime = !isFree && ex.measurementType === 'time'

  // Codificamos el tipo de carga en notes con prefijo parseble.
  // Convención compatible con client-session-view.tsx:
  //   kg    → se guarda en weight_kg, notes sin prefijo
  //   %RM   → "X% RM · notes"  (extractWeight lo lee)
  //   RPE   → "RPE X · notes"
  //   BW    → "BW · notes"
  let notes = ex.notes.trim()
  let weightKg: number | null = null

  // El wizard usa `bw` para ocultar la carga en modo tiempo, pero un
  // isométrico no tiene por eso una carga de peso corporal.
  if (!isFree && !isTime) {
    if (ex.weightType === 'kg' && ex.weight) {
      weightKg = parseFloat(ex.weight) || null
    } else if (ex.weightType === 'pct_rm' && ex.weight) {
      notes = notes ? `${ex.weight}% RM · ${notes}` : `${ex.weight}% RM`
    } else if (ex.weightType === 'rpe' && ex.weight) {
      notes = notes ? `RPE ${ex.weight} · ${notes}` : `RPE ${ex.weight}`
    } else if (ex.weightType === 'bw') {
      notes = notes ? `BW · ${notes}` : 'BW'
    }
  }

  // Modo libre: el texto va a sets_reps_text; series/reps/carga quedan null.
  // Se reconoce al leer porque sets_reps_text no tiene separador "x" y sets/reps
  // son null (ver deserializeExercise).
  const setsNum = isFree ? null : (parseInt(ex.sets, 10) || null)
  const setsRepsText = isFree
    ? (ex.freeText?.trim() || null)
    : isTime
      ? null
      : (ex.sets || ex.reps ? `${ex.sets}x${ex.reps}`.replace(/^x|x$/, '') : null)
  const parsedDurationSec = parseInt(ex.durationSeconds ?? '', 10)
  const durationSec = isTime && parsedDurationSec > 0 ? parsedDurationSec : null
  const parsedRestSec = parseInt(ex.rest, 10)
  const restSec = parsedRestSec > 0 ? parsedRestSec : null

  return {
    section_id: sectionId,
    exercise_id: isValidUuid ? ex.libraryId : null,
    name: ex.name,
    order_index: idx,
    sets_reps_text: setsRepsText,
    rest_text: restSec ? `${restSec}s` : null,
    notes,
    sets: setsNum,
    reps: isFree || isTime ? null : (ex.reps || null),
    weight_kg: weightKg,
    time_seconds: durationSec,
    distance_m: null,
    rest_seconds: restSec,
    video_url: ex.videoUrl?.trim() || null,
    // Progresión: solo se persiste si tiene semanas. null = carga fija.
    progression: ex.progression?.weeks?.length ? ex.progression : null,
    // superset_group solo se incluye si alguna rutina lo usa (pre-migración safe).
    ...(withSuperset ? { superset_group: ex.supersetGroup ?? null } : {}),
    // set_specs solo si alguna rutina lo usa (pre-migración safe + degradación en insert).
    ...(withSetSpecs ? { set_specs: null } : {}),
  }
}

/** Deserializa una fila de DB a RoutineExercise */
function deserializeExercise(ex: RoutineExerciseRow): RoutineExercise {
  // Builder v2: si set_specs es un objeto Prescription, se adjunta como fuente de
  // verdad. Las columnas colapsadas se siguen reconstruyendo para el builder legacy.
  const prescription = isPrescription(ex.set_specs) ? ex.set_specs : undefined
  const restTextNumber = parseInt(ex.rest_text?.replace(/[^0-9]/g, '') ?? '', 10)
  const rest = ex.rest_seconds != null && ex.rest_seconds > 0
    ? String(ex.rest_seconds)
    : restTextNumber > 0 ? String(restTextNumber) : ''

  // El tiempo es un dato estructurado propio. Restaurarlo primero evita que
  // "3 × 30 segundos" vuelva al editor como repeticiones o como BW.
  if (ex.time_seconds != null) {
    return {
      id: ex.id,
      name: ex.name,
      sets: ex.sets != null ? String(ex.sets) : '',
      reps: '',
      durationSeconds: String(ex.time_seconds),
      measurementType: 'time',
      weight: '',
      weightType: 'bw',
      rest,
      notes: (ex.notes ?? '').replace(/^BW\s*(?:·\s*)?/i, '').trim(),
      libraryId: ex.exercise_id ?? undefined,
      videoUrl: ex.video_url ?? undefined,
      progression: ex.progression && ex.progression.weeks?.length ? ex.progression : undefined,
      supersetGroup: ex.superset_group ?? undefined,
      prescription,
    }
  }

  // Modo libre: sets_reps_text sin separador "x"/"×" y sin sets/reps estructurados.
  const srt = ex.sets_reps_text?.trim() ?? ''
  if (ex.sets == null && ex.reps == null && srt !== '' && !/[x×]/i.test(srt)) {
    return {
      id: ex.id,
      name: ex.name,
      sets: '',
      reps: '',
      weight: '',
      weightType: 'kg',
      freeText: srt,
      rest,
      notes: (ex.notes ?? '').trim(),
      libraryId: ex.exercise_id ?? undefined,
      videoUrl: ex.video_url ?? undefined,
      progression: ex.progression && ex.progression.weeks?.length ? ex.progression : undefined,
      supersetGroup: ex.superset_group ?? undefined,
      prescription,
    }
  }

  let weightType: WeightType = 'kg'
  let weight = ex.weight_kg != null ? String(ex.weight_kg) : ''
  let notes = ex.notes ?? ''

  // Detectar tipo por prefijo en notes (solo si no hay weight_kg)
  if (ex.weight_kg == null) {
    const pctMatch = /^(\d+(?:\.\d+)?)%\s*RM\s*(?:·\s*)?/.exec(notes)
    const rpeMatch = /^RPE\s*(\d+(?:\.\d+)?)\s*(?:·\s*)?/.exec(notes)
    const bwMatch = /^BW\s*(?:·\s*)?/.exec(notes)
    if (pctMatch?.[1]) {
      weightType = 'pct_rm'
      weight = pctMatch[1]
      notes = notes.slice(pctMatch[0].length)
    } else if (rpeMatch?.[1]) {
      weightType = 'rpe'
      weight = rpeMatch[1]
      notes = notes.slice(rpeMatch[0].length)
    } else if (bwMatch) {
      weightType = 'bw'
      weight = ''
      notes = notes.slice(bwMatch[0].length)
    }
  }

  // Parsear sets y reps desde sets_reps_text ("3x10") o campos estructurados
  let sets = ex.sets != null ? String(ex.sets) : ''
  let reps = ex.reps ?? ''
  if (!sets && ex.sets_reps_text) {
    const parts = ex.sets_reps_text.split(/[x×]/i)
    sets = parts[0]?.trim() ?? ''
    reps = parts[1]?.trim() ?? reps
  }

  return {
    id: ex.id,
    name: ex.name,
    sets,
    reps,
    weight,
    weightType,
    rest,
    notes: notes.trim(),
    libraryId: ex.exercise_id ?? undefined,
    videoUrl: ex.video_url ?? undefined,
    progression: ex.progression && ex.progression.weeks?.length ? ex.progression : undefined,
    supersetGroup: ex.superset_group ?? undefined,
  }
}

// Mapea el tipo/config del bloque persistido al modelo del wizard.
function deserializeSectionMeta(row: { type: string | null; config: BlockConfig | null }): Pick<RoutineSection, 'type' | 'config'> {
  return {
    type: (row.type as RoutineSection['type']) ?? undefined,
    config: row.config ?? undefined,
  }
}

// ──────────────────────────────────────────────────────────────
// READ: listar rutinas de un coach
// ──────────────────────────────────────────────────────────────

// ──────────────────────────────────────────────────────────────
// READ: asignaciones que vencen en los próximos N días
// ──────────────────────────────────────────────────────────────

export type ExpiringAssignment = {
  clientId: string
  clientName: string
  routineName: string
  assignedAt: string
  durationWeeks: number
  daysLeft: number
}

export async function listExpiringAssignments(
  supabase: SupabaseClient,
  trainerId: string,
  withinDays = 7,
): Promise<ExpiringAssignment[]> {
  // Trae assignments activos de los clientes del coach, con nombre del cliente y rutina
  const { data, error } = await supabase
    .from('routine_assignments')
    .select('client_id, assigned_at, end_date, duration_weeks, routines!inner(name, duration_weeks), clients!inner(name, trainer_id)')
    .is('unassigned_at', null)
    .not('end_date', 'is', null)
    .eq('clients.trainer_id', trainerId)

  if (error || !data) return []

  const now = Date.now()
  const results: ExpiringAssignment[] = []

  type JoinRow = {
    client_id: string
    assigned_at: string
    end_date: string | null
    duration_weeks: number | null
    routines: { name: string; duration_weeks: number }
    clients: { name: string; trainer_id: string }
  }

  for (const row of (data as unknown) as JoinRow[]) {
    const duration_weeks = row.duration_weeks ?? row.routines.duration_weeks
    if (!duration_weeks) continue
    const endMs = new Date(row.end_date as string).getTime()
    const daysLeft = Math.ceil((endMs - now) / 86_400_000)
    if (daysLeft <= withinDays) {
      results.push({
        clientId: row.client_id,
        clientName: row.clients.name,
        routineName: row.routines.name,
        assignedAt: row.assigned_at,
        durationWeeks: duration_weeks,
        daysLeft,
      })
    }
  }

  return results.sort((a, b) => a.daysLeft - b.daysLeft)
}

export async function listRoutinesByTrainer(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase
    .from('routines')
    .select('*')
    .eq('trainer_id', trainerId)
    .eq('is_template', false)
    .neq('status', 'archived')
    .order('updated_at', { ascending: false })

  if (error) throw supabaseErr('listRoutinesByTrainer', error)
  return (data ?? []) as RoutineRow[]
}

export async function listRoutinesByClub(
  supabase: SupabaseClient,
  clubId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase.rpc('list_club_routines', { p_club_id: clubId })
  if (error) throw supabaseErr('listRoutinesByClub', error)
  return (data ?? []) as RoutineRow[]
}

// ──────────────────────────────────────────────────────────────
// READ: ¿ya hay una rutina con este nombre?
// ──────────────────────────────────────────────────────────────

/** Espacios de más colapsados: "Viernes  14/8 " y "Viernes 14/8" son lo mismo. */
function squashSpaces(s: string): string {
  return s.trim().replace(/\s+/g, ' ')
}

/**
 * ¿Son el mismo nombre a ojos del coach? Ignora mayúsculas, acentos y espacios
 * de más — "viernes 14/8" y "Viernes 14/8" no se distinguen en una lista.
 *
 * `sensitivity: 'base'` hace el trabajo de acentos y mayúsculas sin tener que
 * escribir un rango de diacríticos combinantes (invisibles en el editor y fáciles
 * de romper al recodificar el archivo).
 */
function isSameRoutineName(a: string, b: string): boolean {
  return squashSpaces(a).localeCompare(squashSpaces(b), 'es', { sensitivity: 'base' }) === 0
}

/**
 * Busca una rutina activa con el mismo nombre en el espacio donde se va a
 * crear (el club, o la biblioteca personal del coach).
 *
 * Existe para avisarle al coach ANTES de crear una gemela: dos sesiones
 * parecidas son dos rutinas distintas y las dos tienen que convivir, pero dos
 * rutinas con el MISMO nombre no se distinguen en ninguna lista — ni en la del
 * panel ni en la preview del link que le llega al atleta.
 *
 * Reusa los listados que ya existen (que filtran plantillas y archivadas, y en
 * club pasan por el RPC security definer) en vez de armar un select nuevo con
 * su propia superficie de RLS.
 */
export async function findRoutineByName(
  supabase: SupabaseClient,
  opts: {
    name: string
    trainerId: string
    clubId?: string | null
    /** La rutina que se está editando: no es duplicado de sí misma. */
    excludeRoutineId?: string | null
  },
): Promise<RoutineRow | null> {
  const target = squashSpaces(opts.name)
  if (!target) return null

  const rows = opts.clubId
    ? await listRoutinesByClub(supabase, opts.clubId)
    : await listRoutinesByTrainer(supabase, opts.trainerId)

  return (
    rows.find(
      (r) => r.id !== opts.excludeRoutineId && isSameRoutineName(r.name, target),
    ) ?? null
  )
}

// ──────────────────────────────────────────────────────────────
// PLANTILLAS (mesociclos reutilizables)
// Una plantilla es una rutina con is_template=true sin asignaciones.
// ──────────────────────────────────────────────────────────────

/** Plantillas del coach + plantillas globales provistas por BLOX. */
export async function listTemplatesByTrainer(
  supabase: SupabaseClient,
  trainerId: string,
  opts?: { includeGlobal?: boolean },
): Promise<RoutineRow[]> {
  let query = supabase
    .from('routines')
    .select('*')
    .eq('is_template', true)
    .neq('status', 'archived')
    .order('is_global', { ascending: true })
    .order('updated_at', { ascending: false })

  query = opts?.includeGlobal === false
    ? query.eq('trainer_id', trainerId)
    : query.or(`trainer_id.eq.${trainerId},is_global.eq.true`)

  const { data, error } = await query

  if (error) throw supabaseErr('listTemplatesByTrainer', error)
  return (data ?? []) as RoutineRow[]
}

export async function listTemplatesByClub(
  supabase: SupabaseClient,
  clubId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase.rpc('list_club_routine_templates', { p_club_id: clubId })
  if (error) throw supabaseErr('listTemplatesByClub', error)
  return (data ?? []) as RoutineRow[]
}

/**
 * Guarda una rutina existente como plantilla reutilizable.
 * Copia el árbol completo, sin asignaciones ni share token.
 */
export async function saveAsTemplate(
  supabase: SupabaseClient,
  routineId: string,
  trainerId: string,
  opts?: { name?: string; category?: string | null; clubId?: string | null },
): Promise<RoutineRow> {
  const full = await getFullRoutine(supabase, routineId)
  if (!full) throw new Error('Rutina no encontrada')

  const template = await saveRoutine(supabase, {
    trainerId,
    clubId: opts?.clubId ?? full.routine.club_id ?? null,
    name: opts?.name?.trim() || full.routine.name,
    description: full.routine.description,
    durationWeeks: full.routine.duration_weeks,
    durationDays: full.routine.duration_days,
    startDateIso: null,
    shareToken: null,
    status: 'active',
    isTemplate: true,
    templateCategory: opts?.category ?? full.routine.template_category ?? null,
    assignedClientIds: [],
    days: fullRoutineDaysToLocal(full),
  })

  // Marca la rutina origen para que la UI sepa que ya fue guardada como plantilla
  const { error: markErr } = await supabase
    .from('routines')
    .update({ has_template: true })
    .eq('id', routineId)
  if (markErr) throw supabaseErr('saveAsTemplate:markSource', markErr)

  return template
}

/**
 * Aplica una plantilla creando una rutina nueva (no-plantilla) para el coach,
 * opcionalmente asignada a clientes y con fecha de inicio.
 */
export async function applyTemplate(
  supabase: SupabaseClient,
  templateId: string,
  trainerId: string,
  opts: { name?: string; clientIds?: string[]; startDateIso?: string | null; durationWeeks?: number | null; durationDays?: number | null; clubId?: string | null },
): Promise<RoutineRow> {
  const full = await getFullRoutine(supabase, templateId)
  if (!full) throw new Error('Plantilla no encontrada')

  return saveRoutine(supabase, {
    trainerId,
    clubId: opts.clubId ?? full.routine.club_id ?? null,
    name: opts.name?.trim() || full.routine.name,
    description: full.routine.description,
    durationWeeks: opts.durationWeeks ?? full.routine.duration_weeks,
    durationDays: opts.durationDays ?? (opts.durationWeeks ? null : full.routine.duration_days),
    startDateIso: opts.startDateIso ?? new Date().toISOString(),
    shareToken: null,
    status: 'active',
    isTemplate: false,
    assignedClientIds: opts.clientIds ?? [],
    days: fullRoutineDaysToLocal(full),
  })
}

/** Convierte el árbol de un FullRoutine a RoutineDay[] local con ids nuevos. */
function fullRoutineDaysToLocal(full: FullRoutine): RoutineDay[] {
  return full.days.map((d) => ({
    id: crypto.randomUUID(),
    name: d.name,
    collapsed: false,
    sections: d.sections.map((s) => ({
      id: crypto.randomUUID(),
      name: s.name,
      collapsed: false,
      exercises: s.exercises.map(deserializeExercise),
      ...deserializeSectionMeta(s),
    })),
  }))
}

// ──────────────────────────────────────────────────────────────
// READ: rutina completa (con días, secciones y ejercicios)
// ──────────────────────────────────────────────────────────────

export type FullRoutine = {
  routine: RoutineRow
  days: Array<
    RoutineDayRow & {
      sections: Array<
        RoutineSectionRow & {
          exercises: RoutineExerciseRow[]
        }
      >
    }
  >
  assignedClientIds: string[]
}

/**
 * Trae una rutina completa con todo su árbol.
 *
 * Camino principal: RPC `get_full_routine` (security definer) — arma el árbol en
 * una sola llamada y saltea la evaluación fila-por-fila de las policies RLS de
 * routine_exercises, que hacía timeout al leer plantillas globales de BLOX.
 *
 * Fallback: si el RPC todavía no está desplegado en la base (código PGRST202),
 * cae al camino histórico de 1 query + 3 subqueries. Ese camino funciona para
 * rutinas propias del coach, pero puede hacer timeout con plantillas globales:
 * por eso hay que correr la migración get_full_routine_rpc para que funcione
 * "Usar plantilla" sobre las plantillas BLOX.
 */
export async function getFullRoutine(
  supabase: SupabaseClient,
  routineId: string,
): Promise<FullRoutine | null> {
  const rpc = await supabase.rpc('get_full_routine', { p_routine_id: routineId })
  if (!rpc.error) {
    return (rpc.data as FullRoutine | null) ?? null
  }
  // PGRST202 = función inexistente en el schema cache → RPC no desplegado aún.
  const code = (rpc.error as { code?: string }).code
  if (code !== 'PGRST202') throw supabaseErr('getFullRoutine:rpc', rpc.error)

  return getFullRoutineLegacy(supabase, routineId)
}

/** Camino histórico (pre-RPC): 1 query + 3 subqueries desde el browser. */
async function getFullRoutineLegacy(
  supabase: SupabaseClient,
  routineId: string,
): Promise<FullRoutine | null> {
  const { data: routine, error: eR } = await supabase
    .from('routines')
    .select('*')
    .eq('id', routineId)
    .maybeSingle()

  if (eR) throw supabaseErr('getFullRoutine:routine', eR)
  if (!routine) return null

  const [daysResp, assignResp] = await Promise.all([
    supabase
      .from('routine_days')
      .select('*')
      .eq('routine_id', routineId)
      .order('order_index', { ascending: true }),
    supabase
      .from('routine_assignments')
      .select('client_id')
      .eq('routine_id', routineId)
      .is('unassigned_at', null),
  ])

  if (daysResp.error) throw supabaseErr('getFullRoutine:days', daysResp.error)
  if (assignResp.error) throw supabaseErr('getFullRoutine:assignments', assignResp.error)

  const days = (daysResp.data ?? []) as RoutineDayRow[]
  if (days.length === 0) {
    return {
      routine: routine as RoutineRow,
      days: [],
      assignedClientIds: (assignResp.data ?? []).map((a) => a.client_id as string),
    }
  }

  const dayIds = days.map((d) => d.id)
  const { data: sections, error: eS } = await supabase
    .from('routine_sections')
    .select('*')
    .in('day_id', dayIds)
    .order('order_index', { ascending: true })

  if (eS) throw supabaseErr('getFullRoutine:sections', eS)
  const sectionRows = (sections ?? []) as RoutineSectionRow[]
  const sectionIds = sectionRows.map((s) => s.id)

  let exerciseRows: RoutineExerciseRow[] = []
  if (sectionIds.length > 0) {
    const { data: exercises, error: eE } = await supabase
      .from('routine_exercises')
      .select('*')
      .in('section_id', sectionIds)
      .order('order_index', { ascending: true })

    if (eE) throw supabaseErr('getFullRoutine:exercises', eE)
    exerciseRows = (exercises ?? []) as RoutineExerciseRow[]
  }

  // Ensamblar árbol
  const exercisesBySection = new Map<string, RoutineExerciseRow[]>()
  exerciseRows.forEach((ex) => {
    const arr = exercisesBySection.get(ex.section_id) ?? []
    arr.push(ex)
    exercisesBySection.set(ex.section_id, arr)
  })

  const sectionsByDay = new Map<
    string,
    Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
  >()
  sectionRows.forEach((s) => {
    const arr = sectionsByDay.get(s.day_id) ?? []
    arr.push({ ...s, exercises: exercisesBySection.get(s.id) ?? [] })
    sectionsByDay.set(s.day_id, arr)
  })

  return {
    routine: routine as RoutineRow,
    days: days.map((d) => ({ ...d, sections: sectionsByDay.get(d.id) ?? [] })),
    assignedClientIds: (assignResp.data ?? []).map((a) => a.client_id as string),
  }
}

// ──────────────────────────────────────────────────────────────
// READ: rutinas activas de un cliente
// ──────────────────────────────────────────────────────────────

export async function listRoutinesForClient(
  supabase: SupabaseClient,
  clientId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase
    .from('routine_assignments')
    .select('routine_id, routines(*)')
    .eq('client_id', clientId)
    .is('unassigned_at', null)

  if (error) throw supabaseErr('listRoutinesForClient', error)
  const rows = (data ?? []) as unknown as Array<{ routines: RoutineRow | null }>
  return rows.map((r) => r.routines).filter((r): r is RoutineRow => r !== null)
}

// ──────────────────────────────────────────────────────────────
// DELETE: archivar o borrar una rutina
// ──────────────────────────────────────────────────────────────

export async function archiveRoutine(
  supabase: SupabaseClient,
  routineId: string,
): Promise<{ archivedCount: number }> {
  // Contar assignments activos antes de archivar
  const { count } = await supabase
    .from('routine_assignments')
    .select('*', { count: 'exact', head: true })
    .eq('routine_id', routineId)
    .is('unassigned_at', null)

  const archivedCount = count ?? 0

  // Desasignar todos los assignments activos
  if (archivedCount > 0) {
    const { error: unassignErr } = await supabase
      .from('routine_assignments')
      .update({ unassigned_at: new Date().toISOString() })
      .eq('routine_id', routineId)
      .is('unassigned_at', null)
    if (unassignErr) throw supabaseErr('archiveRoutine:unassign', unassignErr)
  }

  const { error } = await supabase
    .from('routines')
    .update({ status: 'archived' })
    .eq('id', routineId)
  if (error) throw supabaseErr('archiveRoutine', error)

  return { archivedCount }
}

export async function unarchiveRoutine(supabase: SupabaseClient, routineId: string): Promise<void> {
  const { error } = await supabase
    .from('routines')
    .update({ status: 'draft' })
    .eq('id', routineId)
  if (error) throw supabaseErr('unarchiveRoutine', error)
}

export async function listArchivedByTrainer(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase
    .from('routines')
    .select('*')
    .eq('trainer_id', trainerId)
    .eq('status', 'archived')
    .order('updated_at', { ascending: false })
  if (error) throw supabaseErr('listArchivedByTrainer', error)
  return (data ?? []) as RoutineRow[]
}

export async function listArchivedByClub(
  supabase: SupabaseClient,
  clubId: string,
): Promise<RoutineRow[]> {
  const { data, error } = await supabase.rpc('list_club_archived_routines', { p_club_id: clubId })
  if (error) throw supabaseErr('listArchivedByClub', error)
  return (data ?? []) as RoutineRow[]
}

// ──────────────────────────────────────────────────────────────
// Converter: FullRoutine → SavedRoutine (tipo local del wizard)
// Útil para hidratar el wizard con una rutina existente para editar.
// ──────────────────────────────────────────────────────────────

export function fullRoutineToSavedRoutine(full: FullRoutine): SavedRoutine {
  const days: RoutineDay[] = full.days.map((d) => {
    const sections: RoutineSection[] = d.sections.map((s) => {
      const exercises: RoutineExercise[] = s.exercises.map(deserializeExercise)
      return {
        id: s.id,
        name: s.name,
        collapsed: false,
        exercises,
        ...deserializeSectionMeta(s),
      }
    })
    return {
      id: d.id,
      name: d.name,
      collapsed: false,
      sections,
    }
  })

  return {
    id: full.routine.id,
    name: full.routine.name,
    durationWeeks: full.routine.duration_weeks,
    durationDays: full.routine.duration_days,
    createdAt: full.routine.created_at,
    days,
    assignedClientIds: full.assignedClientIds,
    startDateIso: full.routine.start_date,
    shareToken: full.routine.share_token ?? undefined,
  }
}
