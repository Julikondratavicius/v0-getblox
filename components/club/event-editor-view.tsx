'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ClipboardList,
  Copy,
  Dumbbell,
  HelpCircle,
  Link2,
  Loader2,
  MapPin,
  Plus,
  Stethoscope,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { useFeatures } from '@/hooks/useFeatures'
import { cn } from '@/lib/utils'
import {
  dateTimeLocalToUtcIso,
  formatDateTimeLocalInput,
  getLocalTimeZone,
  getTimezoneOffsetForDateTimeLocal,
} from '@/lib/timezone'
import type { ClubEvent, EventPlanItem, EventType, RoutineAudience } from '@/lib/club/calendar-types'
import { EVENT_TYPE_LABEL } from '@/lib/club/calendar-types'

type StaffPerms = {
  can_create_match_events: boolean
  can_create_training_events: boolean
  can_create_gym_events: boolean
  can_create_travel_events: boolean
  can_create_institutional_events: boolean
}

type ClubInfo = {
  ok: boolean
  is_superadmin?: boolean
  club?: { id: string; name: string; slug: string }
  staff?: (StaffPerms & { role: string }) | null
}

type Squad = {
  id: string
  name: string
  parent_squad_id: string | null
  player_count: number
}

type SquadRpcRow = {
  squad_id: string
  squad_name: string
  parent_squad_id: string | null
  player_count: number | string | null
}

type ProgramEvent = {
  id: string
  name: string
  vertical: string
  event_date: string
  city: string | null
}

type Program = {
  id: string
  name: string
  event_id: string | null
  status: string
}

type Routine = {
  id: string
  name: string
}

type PositionGroup = {
  id: string
  name: string
}

type RoutineAssignmentDraft = {
  id: string
  routineId: string
  audience: RoutineAudience
  positionGroupId: string
}

type FormState = {
  type: EventType
  title: string
  description: string
  startsAt: string
  endsAt: string
  location: string
  meetingPoint: string
  squadId: string
  instructions: string
  shareMessage: string
  opponent: string
  competition: string
  isHome: boolean
  programEventId: string
  programId: string
  routineAssignments: RoutineAssignmentDraft[]
  recurrence: 'none' | 'weekly'
  recurrenceUntil: string
  recurrenceWeekdays: number[]
  planItems: EventPlanItem[]
  // Partido multi-categoría: fecha compartida + un horario por categoría.
  matchDate: string
  matchTime: string
  matchCategories: MatchCategoryDraft[]
}

/** Una categoría que juega el partido, con su horario propio. */
type MatchCategoryDraft = { squadId: string; time: string }
type FieldErrors = Partial<Record<'title' | 'matchDate' | 'startsAt' | 'recurrenceUntil' | 'routineAssignments', string>>

const ALL_SQUADS_VALUE = '__all__'

const TYPE_PERMISSION: Record<EventType, keyof StaffPerms | null> = {
  partido:       'can_create_match_events',
  entrenamiento: 'can_create_training_events',
  gimnasio:      'can_create_gym_events',
  fisio:         'can_create_training_events',
  viaje:         'can_create_travel_events',
  institucional: 'can_create_institutional_events',
}

const EVENT_TYPES: EventType[] = [
  'entrenamiento',
  'partido',
  'gimnasio',
  'fisio',
  'viaje',
  'institucional',
]

const WEEKDAYS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
]

function defaultShareMessage(type: EventType): string {
  if (type === 'partido') {
    return 'Ya está disponible la convocatoria y la información del próximo partido. Confirmá tu disponibilidad.'
  }
  if (type === 'entrenamiento' || type === 'gimnasio') {
    return 'Este es el entrenamiento de hoy. Revisá la información y marcá si estás disponible.'
  }
  return 'Ya está disponible la información del evento. Revisala en Blox.'
}

function defaultForm(): FormState {
  return {
    type: 'entrenamiento',
    title: '',
    description: '',
    startsAt: '',
    endsAt: '',
    location: '',
    meetingPoint: '',
    squadId: ALL_SQUADS_VALUE,
    instructions: '',
    shareMessage: defaultShareMessage('entrenamiento'),
    opponent: '',
    competition: '',
    isHome: true,
    programEventId: '',
    programId: '',
    routineAssignments: [],
    recurrence: 'none',
    recurrenceUntil: '',
    recurrenceWeekdays: [],
    planItems: [],
    matchDate: '',
    matchTime: '',
    matchCategories: [],
  }
}

function formFromEvent(event: ClubEvent): FormState {
  return {
    type: event.type,
    title: event.title,
    description: event.description ?? '',
    startsAt: formatDateTimeLocalInput(event.starts_at),
    endsAt: formatDateTimeLocalInput(event.ends_at),
    location: event.location ?? '',
    meetingPoint: event.meeting_point ?? '',
    squadId: event.squad_id ?? ALL_SQUADS_VALUE,
    instructions: event.instructions ?? '',
    shareMessage: event.share_message ?? defaultShareMessage(event.type),
    opponent: event.opponent ?? '',
    competition: event.competition ?? '',
    isHome: event.is_home ?? true,
    programEventId: event.program_event_id ?? '',
    programId: event.program_id ?? '',
    routineAssignments: event.routine_assignments?.length
      ? event.routine_assignments.map((assignment) => ({
          id: assignment.id,
          routineId: assignment.routine_id,
          audience: assignment.audience,
          positionGroupId: assignment.position_group_id ?? '',
        }))
      : event.linked_routine_id
        ? [{
            id: crypto.randomUUID(),
            routineId: event.linked_routine_id,
            audience: 'all',
            positionGroupId: '',
          }]
        : [],
    recurrence: 'none',
    recurrenceUntil: '',
    recurrenceWeekdays: [],
    planItems: event.plan_items?.length ? event.plan_items : [],
    // Al editar se trabaja sobre un evento concreto: el multi-categoría es solo
    // para la creación (cada categoría ya es su propio evento).
    matchDate: formatDateTimeLocalInput(event.starts_at).slice(0, 10),
    matchTime: event.time_tbd ? '' : formatDateTimeLocalInput(event.starts_at).slice(11, 16),
    matchCategories: [],
  }
}

function normalizeSquads(data: SquadRpcRow[] | null): Squad[] {
  return (data ?? []).map((row) => ({
    id: row.squad_id,
    name: row.squad_name,
    parent_squad_id: row.parent_squad_id,
    player_count: Number(row.player_count ?? 0),
  }))
}

function newPlanItem(): EventPlanItem {
  return { id: crypto.randomUUID(), duration: '', activity: '', group: '', notes: '', video_url: '' }
}

function sanitizeMinutes(value: string) {
  return value.replace(/\D/g, '').slice(0, 3)
}

type RoutineAudienceOption = {
  value: string
  label: string
  audience: RoutineAudience
  positionGroupId: string
}

function isBuiltInPositionGroup(name: string) {
  return ['forwards', 'fw', 'fws', 'tres cuartos', '3/4', 'backs'].includes(name.trim().toLowerCase())
}

function routineAudienceValue(assignment: RoutineAssignmentDraft) {
  return assignment.audience === 'position_group'
    ? `position_group:${assignment.positionGroupId}`
    : assignment.audience
}

function eventIcon(type: EventType) {
  if (type === 'partido') return Trophy
  if (type === 'fisio') return Stethoscope
  if (type === 'institucional') return Users
  if (type === 'viaje') return MapPin
  return Dumbbell
}

export function EventEditorView({
  slug,
  eventId,
}: {
  slug: string
  eventId?: string
}) {
  const router = useRouter()
  const { supabase, session } = useClubCtx()
  const features = useFeatures()
  const { setItems } = useBreadcrumb()
  const editing = Boolean(eventId)

  const [clubInfo, setClubInfo] = React.useState<ClubInfo | null>(null)
  const [squads, setSquads] = React.useState<Squad[]>([])
  const [programEvents, setProgramEvents] = React.useState<ProgramEvent[]>([])
  const [programs, setPrograms] = React.useState<Program[]>([])
  const [routines, setRoutines] = React.useState<Routine[]>([])
  const [positionGroups, setPositionGroups] = React.useState<PositionGroup[]>([])
  const [form, setForm] = React.useState<FormState>(() => defaultForm())
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState('')
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [createdMatchId, setCreatedMatchId] = React.useState<string | null>(null)
  // Fila recién creada: se le manda el foco para poder seguir tipeando.
  const [focusItemId, setFocusItemId] = React.useState<string | null>(null)

  React.useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        let clubId: string | null = null
        const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
        if (typeof rpcId === 'string') {
          clubId = rpcId
        } else {
          const { data: clubRow } = await supabase.from('clubs').select('id').eq('slug', slug).maybeSingle()
          clubId = (clubRow?.id as string | undefined) ?? null
        }
        if (!clubId) {
          if (alive) setError('No encontramos este club.')
          return
        }

        const [infoRes, squadsRes, programEventsRes, programsRes, routinesRes, positionGroupsRes, eventRes] = await Promise.all([
          supabase.rpc('get_club_info', { p_club_id: clubId }),
          supabase.rpc('get_club_squads', { p_club_id: clubId }),
          supabase
            .from('program_events')
            .select('id, name, vertical, event_date, city')
            .neq('status', 'archived')
            .gte('event_date', new Date().toISOString().slice(0, 10))
            .order('event_date', { ascending: true })
            .limit(40),
          supabase
            .from('programs')
            .select('id, name, event_id, status')
            .eq('club_id', clubId)
            .neq('status', 'archived')
            .order('created_at', { ascending: false })
            .limit(40),
          supabase
            .from('routines')
            .select('id, name')
            .eq('club_id', clubId)
            .eq('is_template', false)
            .neq('status', 'archived')
            .order('created_at', { ascending: false })
            .limit(80),
          supabase
            .from('position_groups')
            .select('id, name, squads!inner(club_id)')
            .eq('squads.club_id', clubId)
            .order('name', { ascending: true }),
          eventId
            ? fetch(`/api/club/events?event_id=${eventId}`, {
                headers: { Authorization: `Bearer ${session.access_token}` },
              })
            : Promise.resolve(null),
        ])

        if (!alive) return

        const info = (infoRes.data as ClubInfo | null) ?? { ok: false }
        setClubInfo(info)
        setSquads(normalizeSquads(squadsRes.data as SquadRpcRow[] | null))
        setProgramEvents((programEventsRes.data ?? []) as ProgramEvent[])
        setPrograms((programsRes.data ?? []) as Program[])
        setRoutines((routinesRes.data ?? []) as Routine[])
        setPositionGroups((positionGroupsRes.data ?? []).map((group) => ({
          id: group.id as string,
          name: group.name as string,
        })))

        if (eventRes) {
          const payload = await eventRes.json() as { event?: ClubEvent; error?: string }
          if (!eventRes.ok || !payload.event) {
            setError(payload.error ?? 'No pudimos cargar el evento.')
            return
          }
          setForm(formFromEvent(payload.event))
        }

        if (info.club?.name) {
          setItems([
            { label: info.club.name, href: `/club/${slug}/plantel` },
            { label: 'Calendario', href: `/club/${slug}/calendario` },
            { label: editing ? 'Editar evento' : 'Nuevo evento' },
          ])
        }
      } catch {
        if (alive) setError('Sin conexión. Probá de nuevo.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [editing, eventId, session.access_token, setItems, slug, supabase])

  const perms = clubInfo?.staff ?? null
  const isSuperadmin = clubInfo?.is_superadmin === true
  const availableTypes = React.useMemo(
    () => EVENT_TYPES.filter((type) => {
      if (isSuperadmin) return true
      const permission = TYPE_PERMISSION[type]
      return Boolean(permission && perms?.[permission])
    }),
    [isSuperadmin, perms],
  )

  React.useEffect(() => {
    if (availableTypes.length === 0) return
    if (!availableTypes.includes(form.type)) {
      setForm((cur) => ({ ...cur, type: availableTypes[0]!, shareMessage: defaultShareMessage(availableTypes[0]!) }))
    }
  }, [availableTypes, form.type])

  const divisionSquads = squads.filter((squad) => Boolean(squad.parent_squad_id))
  const targetSquads = divisionSquads.length > 0 ? divisionSquads : squads
  const selectedProgramEvent = programEvents.find((event) => event.id === form.programEventId) ?? null
  const selectedProgram = programs.find((program) => program.id === form.programId) ?? null
  // El partido tiene su propio formulario, depurado, para todo el staff del club:
  // sin agenda, sin recurrencia, sin mensaje libre y sin los textos largos. Eso no
  // se gatea por rol — es la forma del partido. Los demás tipos no cambian.
  //
  // Vive solo acá, en el panel de club: el admin del coach (planes free/pro) no
  // tiene calendario ni partidos.
  const matchV2 = form.type === 'partido'
  // Multi-categoría solo al crear y si el club tiene categorías cargadas. Sin
  // categorías no habría a quién asignarle el horario, así que cae al formulario
  // clásico de un solo evento.
  const multiCategory = matchV2 && !editing && targetSquads.length > 0
  const supportsAgenda = form.type !== 'institucional' && !matchV2
  const supportsRoutineLink = form.type === 'entrenamiento' || form.type === 'gimnasio'
  const supportsOperationalLinks = (isSuperadmin || features.programas) && !matchV2
  const backHref = `/club/${slug}/calendario`
  const routineAudienceOptions = React.useMemo<RoutineAudienceOption[]>(() => [
    { value: 'all', label: 'Todo el plantel', audience: 'all', positionGroupId: '' },
    { value: 'forwards', label: 'Forwards', audience: 'forwards', positionGroupId: '' },
    { value: 'tres_cuartos', label: 'Tres cuartos', audience: 'tres_cuartos', positionGroupId: '' },
    ...positionGroups
      .filter((group) => !isBuiltInPositionGroup(group.name))
      .map((group) => ({
        value: `position_group:${group.id}`,
        label: group.name,
        audience: 'position_group' as const,
        positionGroupId: group.id,
      })),
  ], [positionGroups])
  const usedRoutineAudiences = new Set(form.routineAssignments.map(routineAudienceValue))
  const canAddRoutineAudience = routineAudienceOptions.some((option) => !usedRoutineAudiences.has(option.value))

  function patchForm(patch: Partial<FormState>) {
    setForm((cur) => ({ ...cur, ...patch }))
  }

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((cur) => {
      if (!cur[field]) return cur
      const next = { ...cur }
      delete next[field]
      return next
    })
  }

  function failValidation(field: keyof FieldErrors, message: string) {
    setError('')
    setFieldErrors({ [field]: message })
    requestAnimationFrame(() => {
      const target = document.getElementById(`event-${field}`)
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      target?.focus({ preventScroll: true })
    })
  }

  function addRoutineAssignment() {
    const used = new Set(form.routineAssignments.map(routineAudienceValue))
    const option = routineAudienceOptions.find((candidate) => !used.has(candidate.value))
    if (!option) return
    patchForm({
      routineAssignments: [
        ...form.routineAssignments,
        {
          id: crypto.randomUUID(),
          routineId: '',
          audience: option.audience,
          positionGroupId: option.positionGroupId,
        },
      ],
    })
  }

  function updateRoutineAssignment(id: string, patch: Partial<RoutineAssignmentDraft>) {
    setForm((cur) => ({
      ...cur,
      routineAssignments: cur.routineAssignments.map((assignment) =>
        assignment.id === id ? { ...assignment, ...patch } : assignment),
    }))
  }

  function changeRoutineAudience(id: string, value: string) {
    const option = routineAudienceOptions.find((candidate) => candidate.value === value)
    if (!option) return
    updateRoutineAssignment(id, {
      audience: option.audience,
      positionGroupId: option.positionGroupId,
    })
  }

  function removeRoutineAssignment(id: string) {
    patchForm({ routineAssignments: form.routineAssignments.filter((assignment) => assignment.id !== id) })
  }

  function toggleMatchCategory(squadId: string) {
    setForm((cur) => ({
      ...cur,
      matchCategories: cur.matchCategories.some((category) => category.squadId === squadId)
        ? cur.matchCategories.filter((category) => category.squadId !== squadId)
        : [...cur.matchCategories, { squadId, time: '' }],
    }))
  }

  function setMatchCategoryTime(squadId: string, time: string) {
    setForm((cur) => ({
      ...cur,
      matchCategories: cur.matchCategories.map((category) =>
        category.squadId === squadId ? { ...category, time } : category),
    }))
  }

  function updatePlanItem(index: number, patch: Partial<EventPlanItem>) {
    setForm((cur) => ({
      ...cur,
      planItems: cur.planItems.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
    }))
  }

  function removePlanItem(index: number) {
    setForm((cur) => ({ ...cur, planItems: cur.planItems.filter((_, itemIndex) => itemIndex !== index) }))
  }

  /**
   * Agrega una fila debajo y le manda el foco. Sin el foco automático el coach
   * tiene que volver al mouse en cada bloque, que es justo lo que hace lento
   * cargar una agenda de ocho bloques.
   */
  function addPlanItemAfter(index: number) {
    const item = newPlanItem()
    setForm((cur) => {
      const next = [...cur.planItems]
      next.splice(index + 1, 0, item)
      return { ...cur, planItems: next }
    })
    setFocusItemId(item.id ?? null)
  }

  /** Duplicar es el atajo real: la mayoría de los bloques son variaciones del anterior. */
  function duplicatePlanItem(index: number) {
    const source = form.planItems[index]
    if (!source) return
    const copy = { ...source, id: crypto.randomUUID() }
    setForm((cur) => {
      const next = [...cur.planItems]
      next.splice(index + 1, 0, copy)
      return { ...cur, planItems: next }
    })
    setFocusItemId(copy.id)
  }

  function toggleWeekday(day: number) {
    setForm((cur) => ({
      ...cur,
      recurrenceWeekdays: cur.recurrenceWeekdays.includes(day)
        ? cur.recurrenceWeekdays.filter((value) => value !== day)
        : [...cur.recurrenceWeekdays, day],
    }))
  }

  /** Única salida al backend: la usan tanto el partido multi-categoría como el resto. */
  async function save(body: Record<string, unknown>) {
    setSaving(true)
    setError('')
    setFieldErrors({})
    try {
      const url = editing ? `/api/club/events?event_id=${eventId}` : '/api/club/events'
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(body),
      })
      const payload = await res.json().catch(() => ({})) as {
        error?: string
        event?: { id?: string }
        events?: { id?: string }[]
      }
      if (!res.ok) {
        setError(payload.error ?? 'No pudimos guardar el evento.')
        return
      }
      const created = Array.isArray(payload.events) ? payload.events.length : 1
      toast.success(
        editing
          ? 'Evento actualizado'
          : created > 1
            ? `Partido creado · ${created} categorías`
            : 'Evento creado',
      )

      // Crear o editar termina en el mismo lugar: el link manual es la puerta de
      // entrada a la disponibilidad, no una programación automática.
      const firstEvent = (payload.events?.[0] ?? payload.event) as { id?: string } | undefined
      if (form.type === 'partido' && firstEvent?.id) {
        setCreatedMatchId(firstEvent.id)
        return
      }

      router.push(backHref)
      router.refresh()
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function submit() {
    if (saving) return
    setFieldErrors({})
    if (!clubInfo?.club?.id) {
      setError('No encontramos el club para guardar el evento.')
      return
    }
    // ── Partido ───────────────────────────────────────────────────────────────
    // Solo nombre y fecha son obligatorios. Categoría y hora se pueden completar
    // después; hasta entonces el evento queda visible como "A definir".
    if (matchV2 && !editing) {
      if (!form.title.trim()) {
        failValidation('title', 'Poné un nombre para el partido.')
        return
      }
      if (!form.matchDate) {
        failValidation('matchDate', 'Elegí la fecha del partido.')
        return
      }

      const categories = form.matchCategories.map((category) => {
        const local = `${form.matchDate}T${category.time || '23:59'}`
        return {
          squad_id: category.squadId,
          starts_at: dateTimeLocalToUtcIso(local),
          starts_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(local),
          time_tbd: !category.time,
        }
      })
      if (categories.some((category) => !category.starts_at)) {
        setError('Revisá los horarios de las categorías.')
        return
      }

      const fallbackLocal = `${form.matchDate}T23:59`
      const earliest = categories
        .map((category) => category.starts_at as string)
        .sort()[0] ?? dateTimeLocalToUtcIso(fallbackLocal)
      if (!earliest) {
        failValidation('matchDate', 'Revisá la fecha del partido.')
        return
      }

      const body: Record<string, unknown> = {
        club_id: clubInfo.club.id,
        squad_id: null,
        type: 'partido',
        title: form.title.trim(),
        description: null,
        starts_at: earliest,
        ends_at: null,
        time_zone: getLocalTimeZone(),
        starts_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(fallbackLocal),
        location: form.location.trim() || null,
        meeting_point: form.meetingPoint.trim() || null,
        instructions: null,
        share_message: null,
        recurrence_rule: { frequency: 'none' },
        plan_items: [],
        opponent: form.opponent.trim() || null,
        competition: null,
        is_home: form.isHome,
        availability_via_link: true,
        time_tbd: categories.length === 0,
      }
      if (categories.length > 0) body.match_categories = categories
      await save(body)
      return
    }


    if (matchV2 && editing) {
      if (!form.title.trim()) {
        failValidation('title', 'Poné un nombre para el partido.')
        return
      }
      if (!form.matchDate) {
        failValidation('matchDate', 'Elegí la fecha del partido.')
        return
      }
      const local = `${form.matchDate}T${form.matchTime || '23:59'}`
      const startsAtIso = dateTimeLocalToUtcIso(local)
      if (!startsAtIso) {
        failValidation('matchDate', 'Revisá la fecha del partido.')
        return
      }
      await save({
        club_id: clubInfo.club.id,
        squad_id: form.squadId === ALL_SQUADS_VALUE ? null : form.squadId,
        type: 'partido',
        title: form.title.trim(),
        starts_at: startsAtIso,
        ends_at: null,
        time_zone: getLocalTimeZone(),
        starts_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(local),
        location: form.location.trim() || null,
        meeting_point: form.meetingPoint.trim() || null,
        opponent: form.opponent.trim() || null,
        competition: form.competition.trim() || null,
        is_home: form.isHome,
        availability_via_link: true,
        time_tbd: !form.matchTime,
      })
      return
    }

    if (!form.title.trim() || !form.startsAt) {
      if (!form.title.trim()) failValidation('title', 'Poné un nombre para el evento.')
      else failValidation('startsAt', 'Elegí la fecha y hora de inicio.')
      return
    }
    const startsAtIso = dateTimeLocalToUtcIso(form.startsAt)
    const endsAtIso = dateTimeLocalToUtcIso(form.endsAt)
    if (!startsAtIso) {
      setError('Revisá la fecha de inicio.')
      return
    }
    if (form.endsAt && !endsAtIso) {
      setError('Revisá la fecha de fin.')
      return
    }
    if (endsAtIso && new Date(endsAtIso).getTime() < new Date(startsAtIso).getTime()) {
      setError('La hora de fin no puede ser anterior al inicio.')
      return
    }
    if (!editing && form.recurrence === 'weekly' && !form.recurrenceUntil) {
      failValidation('recurrenceUntil', 'Elegí hasta qué fecha se repite el evento.')
      return
    }
    if (supportsRoutineLink && form.routineAssignments.some((assignment) => !assignment.routineId)) {
      failValidation('routineAssignments', 'Elegí una rutina para cada grupo o eliminá la fila incompleta.')
      return
    }

    const recurrenceRule = !editing && form.recurrence === 'weekly'
      ? {
          frequency: 'weekly',
          interval: 1,
          weekdays: form.recurrenceWeekdays,
          until: form.recurrenceUntil || null,
          count: null,
        }
      : { frequency: 'none' }

    await save({
      club_id: clubInfo.club.id,
      squad_id: form.squadId === ALL_SQUADS_VALUE ? null : form.squadId,
      type: form.type,
      title: form.title.trim(),
      description: form.description.trim() || null,
      starts_at: startsAtIso,
      ends_at: endsAtIso,
      time_zone: getLocalTimeZone(),
      starts_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(form.startsAt),
      ends_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(form.endsAt),
      location: form.location.trim() || null,
      meeting_point: form.meetingPoint.trim() || null,
      instructions: form.instructions.trim() || null,
      share_message: form.shareMessage.trim() || null,
      program_event_id: supportsOperationalLinks ? form.programEventId || null : null,
      program_id: supportsOperationalLinks ? form.programId || null : null,
      routine_assignments: supportsRoutineLink
        ? form.routineAssignments.map((assignment) => ({
            routine_id: assignment.routineId,
            audience: assignment.audience,
            position_group_id: assignment.positionGroupId || null,
          }))
        : [],
      recurrence_rule: recurrenceRule,
      plan_items: supportsAgenda ? form.planItems : [],
      opponent: form.type === 'partido' ? form.opponent.trim() || null : null,
      competition: form.type === 'partido' ? form.competition.trim() || null : null,
      is_home: form.type === 'partido' ? form.isHome : null,
    })
  }

  /** Link a la app del jugador. El staff está en club.*, el jugador en el dominio principal. */
  function playerLink(matchId: string) {
    if (typeof window === 'undefined') return `/e/${matchId}`
    const host = window.location.host
    const origin = host.startsWith('club.')
      ? `${window.location.protocol}//${host.slice(5)}`
      : window.location.origin
    return `${origin}/e/${matchId}`
  }

  if (createdMatchId) {
    const link = playerLink(createdMatchId)
    return (
      <>
        <ClubPageHeader title={editing ? 'Partido actualizado' : 'Partido creado'} />
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-10">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
              <Check className="size-7" strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[17px] font-black text-[#0A0A0A]">
                {editing ? 'Ya guardamos los cambios' : 'Ya está el partido'}
              </p>
              <p className="mt-1 text-[13px] leading-5 text-[#525252]">
                Pasale este link al plantel para que respondan si están. Si todavía
                no definiste categoría u horario, podés completarlos más adelante.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <code className="truncate rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-[12px] text-[#525252]">
              {link}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(link)
                  .then(() => toast.success('Link copiado'))
                  .catch(() => toast.error('No pudimos copiar el link'))
              }}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
            >
              <Link2 className="size-4" /> Copiar link
            </button>
          </div>

          <div className="mt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => router.push(`/club/${slug}/calendario/${createdMatchId}/convocatoria`)}
              className="min-h-11 rounded-lg border border-[#E5E5E5] text-[14px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#f0efea]"
            >
              Ir a la convocatoria
            </button>
            <button
              type="button"
              onClick={() => { router.push(backHref); router.refresh() }}
              className="text-[13px] font-semibold text-[#525252] transition-colors hover:text-[#0A0A0A]"
            >
              Volver al calendario
            </button>
          </div>
        </div>
      </>
    )
  }

  if (loading) {
    return (
      <>
        <ClubPageHeader title={editing ? 'Editar evento' : 'Nuevo evento'} />
        <div className="flex min-h-[60vh] items-center justify-center gap-2 text-[14px] font-semibold text-[#525252]">
          <Loader2 className="size-5 animate-spin text-[#2a6b4a]" />
          Cargando evento...
        </div>
      </>
    )
  }

  if (!clubInfo?.ok || availableTypes.length === 0) {
    return (
      <>
        <ClubPageHeader title="Calendario" />
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-16 text-center">
          <CalendarClock className="size-8 text-[#737373]" />
          <p className="text-[15px] font-black text-[#0A0A0A]">No tenés permiso para crear eventos</p>
          <p className="text-[13px] leading-5 text-[#525252]">{error || 'Pedile al admin del club que revise tus permisos.'}</p>
        </div>
      </>
    )
  }

  return (
    <>
      <ClubPageHeader
        title={editing ? 'Editar evento' : 'Nuevo evento'}
        subtitle={editing ? 'Ajustá la información del calendario.' : 'Creá una actividad clara para el plantel.'}
        action={
          <button
            type="button"
            onClick={() => { void submit() }}
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            {editing ? 'Guardar cambios' : 'Crear evento'}
          </button>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-5 md:px-6">
        {error && (
          <div className="rounded-lg border border-[#fecaca] bg-[#fff7f7] px-4 py-3 text-[13px] font-semibold text-[#dc2626]">
            {error}
          </div>
        )}

        <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
          <SectionTitle icon={<CalendarPlus className="size-4" />} title="Tipo y datos principales" />
          <div className="mt-4 flex flex-wrap gap-2">
            {availableTypes.map((type) => {
              const Icon = eventIcon(type)
              const active = form.type === type
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => patchForm({ type, shareMessage: defaultShareMessage(type) })}
                  className={cn(
                    'inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-[13px] font-bold transition-[border-color,background-color,transform] active:scale-[0.98]',
                    active
                      ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                      : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#cfd8cf]',
                  )}
                >
                  <Icon className="size-4" />
                  {EVENT_TYPE_LABEL[type]}
                </button>
              )
            })}
          </div>

          {matchV2 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" required error={fieldErrors.title}>
                <input
                  id="event-title"
                  value={form.title}
                  onChange={(e) => { patchForm({ title: e.target.value }); clearFieldError('title') }}
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={cn(inputClass, fieldErrors.title && invalidInputClass)}
                  placeholder="Fecha 12 vs Hindú"
                />
              </Field>
              <Field label="Fecha" required error={fieldErrors.matchDate}>
                <input
                  id="event-matchDate"
                  type="date"
                  value={form.matchDate}
                  onChange={(e) => { patchForm({ matchDate: e.target.value }); clearFieldError('matchDate') }}
                  aria-invalid={Boolean(fieldErrors.matchDate)}
                  className={cn(inputClass, fieldErrors.matchDate && invalidInputClass)}
                />
              </Field>
              {editing && (
                <>
                  <Field label="Plantel o categoría" hint="Opcional">
                    <select value={form.squadId} onChange={(e) => patchForm({ squadId: e.target.value })} className={inputClass}>
                      <option value={ALL_SQUADS_VALUE}>Todo el plantel</option>
                      {targetSquads.map((squad) => (
                        <option key={squad.id} value={squad.id}>{squad.name}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Hora" hint="Opcional">
                    <input
                      type="time"
                      value={form.matchTime}
                      onChange={(e) => patchForm({ matchTime: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </>
              )}
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" required error={fieldErrors.title}>
                <input
                  id="event-title"
                  value={form.title}
                  onChange={(e) => { patchForm({ title: e.target.value }); clearFieldError('title') }}
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={cn(inputClass, fieldErrors.title && invalidInputClass)}
                  placeholder="Entrenamiento táctico"
                />
              </Field>
              <Field label="Plantel o grupo">
                <select value={form.squadId} onChange={(e) => patchForm({ squadId: e.target.value })} className={inputClass}>
                  <option value={ALL_SQUADS_VALUE}>Todo el club</option>
                  {targetSquads.map((squad) => (
                    <option key={squad.id} value={squad.id}>
                      {squad.name}{typeof squad.player_count === 'number' ? ` (${squad.player_count})` : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Inicio" required error={fieldErrors.startsAt}>
                <input
                  id="event-startsAt"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => { patchForm({ startsAt: e.target.value }); clearFieldError('startsAt') }}
                  aria-invalid={Boolean(fieldErrors.startsAt)}
                  className={cn(inputClass, fieldErrors.startsAt && invalidInputClass)}
                />
              </Field>
              <Field label="Fin">
                <input type="datetime-local" value={form.endsAt} onChange={(e) => patchForm({ endsAt: e.target.value })} className={inputClass} />
              </Field>
            </div>
          )}
        </section>

        {supportsAgenda && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              {/* El botón de agregar vive al final de las filas, que es donde está
                  la mano del coach cuando termina de escribir la última. */}
              <SectionTitle icon={<ClipboardList className="size-4" />} title="Agenda del evento" />
            </div>
            {supportsRoutineLink && (
              <div id="event-routineAssignments" tabIndex={-1} className="mt-4 rounded-xl border border-[#c8ecd8] bg-[#f0f9f4] p-3.5 outline-none">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[12px] font-black text-[#0A0A0A]">
                    <Dumbbell className="size-4 text-[#2a6b4a]" />
                    Rutinas por grupo <span className="font-semibold text-[#525252]">(opcional)</span>
                  </span>
                  <button
                    type="button"
                    onClick={addRoutineAssignment}
                    disabled={!canAddRoutineAudience}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#b9dfca] bg-white px-3 text-[12px] font-bold text-[#2a6b4a] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus className="size-3.5" />
                    Asignar
                  </button>
                </div>

                {form.routineAssignments.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-[#b9dfca] bg-white/70 px-3 py-3 text-[12px] text-[#525252]">
                    Todavía no hay una rutina incluida en este evento.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {form.routineAssignments.map((assignment) => {
                      const currentAudience = routineAudienceValue(assignment)
                      return (
                        <div
                          key={assignment.id}
                          className="grid gap-2 rounded-lg border border-[#dcebe2] bg-white p-3 sm:grid-cols-[minmax(150px,0.65fr)_minmax(220px,1.35fr)_40px] sm:items-end"
                        >
                          <label className="block">
                            <span className="mb-1.5 block text-[11px] font-bold text-[#525252]">Quién la ve</span>
                            <select
                              value={currentAudience}
                              onChange={(event) => changeRoutineAudience(assignment.id, event.target.value)}
                              className={cn(inputClass, 'bg-white')}
                            >
                              {routineAudienceOptions.map((option) => (
                                <option
                                  key={option.value}
                                  value={option.value}
                                  disabled={option.value !== currentAudience && usedRoutineAudiences.has(option.value)}
                                >
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1.5 block text-[11px] font-bold text-[#525252]">Rutina</span>
                            <select
                              value={assignment.routineId}
                              onChange={(event) => updateRoutineAssignment(assignment.id, { routineId: event.target.value })}
                              className={cn(inputClass, 'bg-white')}
                            >
                              <option value="">Elegí una rutina</option>
                              {routines.map((routine) => (
                                <option key={routine.id} value={routine.id}>{routine.name}</option>
                              ))}
                            </select>
                          </label>
                          <button
                            type="button"
                            onClick={() => removeRoutineAssignment(assignment.id)}
                            aria-label="Quitar asignación de rutina"
                            className="inline-flex size-10 items-center justify-center justify-self-end rounded-lg border border-[#f0d5d1] text-[#c24134] transition-[background-color,transform] hover:bg-[#fff4f2] active:scale-95 sm:justify-self-auto"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}

                <p className="mt-2 text-[12px] leading-5 text-[#525252]">
                  Cada atleta abre una sola rutina. La de su grupo tiene prioridad; usá Todo el plantel como respaldo.
                </p>
                {fieldErrors.routineAssignments && (
                  <p className="mt-2 text-[12px] font-bold text-[#dc2626]">{fieldErrors.routineAssignments}</p>
                )}
              </div>
            )}
            <div className="mt-4">
              {form.planItems.length === 0 ? (
                <button
                  type="button"
                  onClick={() => patchForm({ planItems: [newPlanItem()] })}
                  className="w-full rounded-lg border border-dashed border-[#d8d7d2] px-4 py-6 text-[13px] font-bold text-[#525252] hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
                >
                  Agregar el primer bloque
                </button>
              ) : (
                <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">
                  <div className="hidden grid-cols-[86px_minmax(180px,1.1fr)_minmax(120px,0.55fr)_minmax(180px,1fr)_96px_88px] gap-2 border-b border-[#E5E5E5] px-3 py-2 text-[11px] font-black uppercase tracking-widest text-[#525252] lg:grid">
                    <span>Min</span>
                    <span>Actividad</span>
                    <span>Grupo</span>
                    <span>Notas</span>
                    <span>Video</span>
                    <span />
                  </div>
                  <div className="divide-y divide-[#E5E5E5]">
                    {form.planItems.map((item, index) => (
                      <PlanItemEditor
                        key={item.id ?? index}
                        item={item}
                        index={index}
                        autoFocus={item.id === focusItemId}
                        onChange={(patch) => updatePlanItem(index, patch)}
                        onRemove={() => removePlanItem(index)}
                        onDuplicate={() => duplicatePlanItem(index)}
                        onAddAfter={() => addPlanItemAfter(index)}
                      />
                    ))}
                  </div>
                  {/* Fila para sumar la siguiente, pegada al final de la tabla. */}
                  <button
                    type="button"
                    onClick={() => addPlanItemAfter(form.planItems.length - 1)}
                    className="flex w-full items-center gap-2 border-t border-[#E5E5E5] px-3 py-2.5 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                  >
                    <Plus className="size-4" /> Agregar bloque
                    <span className="ml-auto text-[11px] font-semibold text-[#737373]">
                      o apretá Enter en cualquier fila
                    </span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {form.type === 'partido' && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
            <SectionTitle icon={<Trophy className="size-4" />} title="Partido" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Rival">
                <input value={form.opponent} onChange={(e) => patchForm({ opponent: e.target.value })} className={inputClass} placeholder="San Ignacio" />
              </Field>
              <Field label="Condición">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: true, label: 'Local' },
                    { value: false, label: 'Visitante' },
                  ].map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => patchForm({ isHome: option.value })}
                      className={cn(
                        'h-11 rounded-lg border text-[13px] font-bold',
                        form.isHome === option.value ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]' : 'border-[#E5E5E5] text-[#525252]',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </Field>
              {matchV2 && (
                <>
                  <Field label="Cancha">
                    <input value={form.location} onChange={(e) => patchForm({ location: e.target.value })} className={inputClass} placeholder="Cancha 1" />
                  </Field>
                  <Field label="Citación">
                    <input value={form.meetingPoint} onChange={(e) => patchForm({ meetingPoint: e.target.value })} className={inputClass} placeholder="Portón principal" />
                  </Field>
                </>
              )}
              {!matchV2 && (
                <Field label="Competencia">
                  <input value={form.competition} onChange={(e) => patchForm({ competition: e.target.value })} className={inputClass} placeholder="URR Top 12, amistoso..." />
                </Field>
              )}
            </div>

            {multiCategory && (
              <div className="mt-5 border-t border-[#E5E5E5] pt-4">
                <div className="flex items-center gap-1.5">
                  <p className="text-[13px] font-black text-[#0A0A0A]">
                    Categorías y horarios <span className="font-semibold text-[#525252]">(opcional)</span>
                  </p>
                  <IconTooltip label="Podés crear el partido sin definir categorías ni horarios y completarlos más adelante.">
                    <button type="button" aria-label="Cómo funcionan las categorías" className="text-[#737373] hover:text-[#2a6b4a]">
                      <HelpCircle className="size-3.5" />
                    </button>
                  </IconTooltip>
                </div>
                <p className="mt-1 text-[12px] text-[#525252]">
                  Si lo dejás vacío, el link funciona para todo el plantel. También podés elegir una categoría sin saber todavía la hora.
                </p>
                <ul className="mt-3 flex flex-col gap-2">
                  {targetSquads.map((squad) => {
                    const selected = form.matchCategories.find((category) => category.squadId === squad.id)
                    return (
                      <li
                        key={squad.id}
                        className={cn(
                          'flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2.5 transition-[border-color,background-color] sm:flex-nowrap',
                          selected ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E5E5E5] bg-white',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => toggleMatchCategory(squad.id)}
                          aria-pressed={Boolean(selected)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span
                            className={cn(
                              'flex size-5 shrink-0 items-center justify-center rounded border-2',
                              selected ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'border-[#d6d5d0] bg-white',
                            )}
                          >
                            {selected && <Check className="size-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-bold text-[#0A0A0A]">{squad.name}</span>
                            <span className="block text-[11px] text-[#525252]">{squad.player_count} jugadores</span>
                          </span>
                        </button>
                        <input
                          type="time"
                          value={selected?.time ?? ''}
                          disabled={!selected}
                          onChange={(e) => setMatchCategoryTime(squad.id, e.target.value)}
                          aria-label={`Horario de ${squad.name}`}
                          className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#0A0A0A] outline-none focus:border-[#2a6b4a] disabled:bg-[#F4F4F2] disabled:text-[#b8b7b2] sm:w-[118px] sm:shrink-0"
                        />
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-[#c8ecd8] bg-[#f0f9f4] px-3.5 py-3">
              <p className="text-[12px] font-black text-[#2a6b4a]">La disponibilidad se comparte por link</p>
              <p className="mt-1 text-[12px] leading-5 text-[#525252]">
                Al guardar te damos un link para enviar por WhatsApp. El plantel no recibe una pregunta automática por crear el evento.
              </p>
            </div>
          </section>
        )}

        {/* En el partido no hay recurrencia: cada fecha se carga aparte. */}
        {!editing && !matchV2 && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
            <SectionTitle icon={<CalendarClock className="size-4" />} title="Recurrencia" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Repetición">
                <select value={form.recurrence} onChange={(e) => patchForm({ recurrence: e.target.value as FormState['recurrence'] })} className={inputClass}>
                  <option value="none">No se repite</option>
                  <option value="weekly">Semanalmente</option>
                </select>
              </Field>
              {form.recurrence === 'weekly' && (
                <Field label="Hasta" error={fieldErrors.recurrenceUntil}>
                  <input
                    id="event-recurrenceUntil"
                    type="date"
                    value={form.recurrenceUntil}
                    onChange={(e) => { patchForm({ recurrenceUntil: e.target.value }); clearFieldError('recurrenceUntil') }}
                    aria-invalid={Boolean(fieldErrors.recurrenceUntil)}
                    className={cn(inputClass, fieldErrors.recurrenceUntil && invalidInputClass)}
                  />
                </Field>
              )}
            </div>
            {form.recurrence === 'weekly' && (
              <div className="mt-3 flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleWeekday(day.value)}
                    className={cn(
                      'h-10 rounded-lg border px-3 text-[13px] font-bold',
                      form.recurrenceWeekdays.includes(day.value)
                        ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                        : 'border-[#E5E5E5] bg-white text-[#525252]',
                    )}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* El partido comunica por convocatoria, no por mensaje libre del evento. */}
        {!matchV2 && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
            <SectionTitle icon={<ClipboardList className="size-4" />} title="Mensaje para compartir" />
            <Field label="Texto sugerido para WhatsApp" className="mt-4">
              <textarea value={form.shareMessage} onChange={(e) => patchForm({ shareMessage: e.target.value })} rows={3} className={textareaClass} />
            </Field>
          </section>
        )}

        {/* En el partido, cancha y citación viven en el bloque de arriba. */}
        {!matchV2 && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
            <SectionTitle icon={<MapPin className="size-4" />} title="Información opcional" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Lugar">
                <input value={form.location} onChange={(e) => patchForm({ location: e.target.value })} className={inputClass} placeholder="Cancha 1, gimnasio, consultorio..." />
              </Field>
              <Field label="Punto de encuentro">
                <input value={form.meetingPoint} onChange={(e) => patchForm({ meetingPoint: e.target.value })} className={inputClass} placeholder="Portón principal, vestuario local..." />
              </Field>
            </div>
            <Field label="Descripción" className="mt-3">
              <textarea value={form.description} onChange={(e) => patchForm({ description: e.target.value })} rows={3} className={textareaClass} placeholder="Objetivo, contexto o consigna general." />
            </Field>
            <Field label="Indicaciones adicionales" className="mt-3">
              <textarea value={form.instructions} onChange={(e) => patchForm({ instructions: e.target.value })} rows={3} className={textareaClass} placeholder="Qué traer, cómo llegar, materiales, documentación..." />
            </Field>
          </section>
        )}

        {supportsOperationalLinks && (
          <section className="rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-5">
          <SectionTitle icon={<Link2 className="size-4" />} title="Vínculos operativos" />
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <Field label="Evento objetivo">
              <select
                value={form.programEventId}
                onChange={(e) => {
                  const programEventId = e.target.value
                  const linked = programEvents.find((event) => event.id === programEventId)
                  patchForm({
                    programEventId,
                    title: form.title || linked?.name || '',
                  })
                }}
                className={inputClass}
              >
                <option value="">Sin evento objetivo</option>
                {programEvents.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} · {event.event_date}{event.city ? ` · ${event.city}` : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Programa">
              <select value={form.programId} onChange={(e) => patchForm({ programId: e.target.value })} className={inputClass}>
                <option value="">Sin programa asociado</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>{program.name}</option>
                ))}
              </select>
            </Field>
          </div>
          {(selectedProgramEvent || selectedProgram) && (
            <p className="mt-3 rounded-lg bg-[#f0f9f4] px-3 py-2 text-[12px] font-semibold text-[#2a6b4a]">
              Este evento queda conectado con {selectedProgramEvent?.name ?? selectedProgram?.name}. Después se puede usar como entrada para asistencia, RPE y carga.
            </p>
          )}
          </section>
        )}
      </div>
    </>
  )
}

const inputClass = 'h-11 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[15px] text-[#0A0A0A] outline-none transition-colors placeholder:text-[#737373] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]'
const invalidInputClass = 'border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]'
const textareaClass = 'w-full resize-none rounded-lg border border-[#E5E5E5] bg-white px-3 py-3 text-[15px] text-[#0A0A0A] outline-none transition-colors placeholder:text-[#737373] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]'

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-[#f0f9f4] text-[#2a6b4a]">{icon}</span>
      <h2 className="text-[15px] font-black text-[#0A0A0A]">{title}</h2>
    </div>
  )
}

function Field({
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[12px] font-black text-[#0A0A0A]">
        {label}{required && <span className="text-[#dc2626]"> *</span>}
        {hint && <span className="ml-1 font-semibold text-[#525252]">({hint})</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-[12px] font-bold text-[#dc2626]">{error}</span>}
    </label>
  )
}

function PlanItemEditor({
  item,
  index,
  autoFocus = false,
  onChange,
  onRemove,
  onDuplicate,
  onAddAfter,
}: {
  item: EventPlanItem
  index: number
  autoFocus?: boolean
  onChange: (patch: Partial<EventPlanItem>) => void
  onRemove: () => void
  onDuplicate: () => void
  onAddAfter: () => void
}) {
  const [showVideo, setShowVideo] = React.useState(Boolean(item.video_url))
  const activityRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (autoFocus) activityRef.current?.focus()
  }, [autoFocus])

  function handleEnter(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    onAddAfter()
  }

  return (
    <div className="p-3">
      <div className="grid gap-2 lg:grid-cols-[86px_minmax(180px,1.1fr)_minmax(120px,0.55fr)_minmax(180px,1fr)_96px_88px] lg:items-center">
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#525252] lg:hidden">Min</span>
          <div className="relative">
            <input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={item.duration ?? ''}
              onChange={(e) => onChange({ duration: sanitizeMinutes(e.target.value) })}
              onKeyDown={handleEnter}
              className={cn(inputClass, 'pr-10 tabular-nums')}
              placeholder="10"
              aria-label={`Minutos del bloque ${index + 1}`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-[#737373]">min</span>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#525252] lg:hidden">Actividad</span>
          <input ref={activityRef} value={item.activity} onChange={(e) => onChange({ activity: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder={`Bloque ${index + 1}`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#525252] lg:hidden">Grupo</span>
          <input value={item.group ?? ''} onChange={(e) => onChange({ group: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder="Todos" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#525252] lg:hidden">Notas</span>
          <input value={item.notes ?? ''} onChange={(e) => onChange({ notes: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder="Consigna breve" />
        </label>
        <button
          type="button"
          onClick={() => setShowVideo((current) => !current)}
          className={cn(
            'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-[12px] font-black transition-[background-color,border-color,color,transform] active:scale-[0.98]',
            item.video_url || showVideo
              ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
              : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#cfd8cf]',
          )}
        >
          <Link2 className="size-4" />
          Video
        </button>
        <div className="flex items-center">
          <IconTooltip label="Duplicar bloque">
            <button type="button" onClick={onDuplicate} aria-label="Duplicar bloque" className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-[#525252] hover:bg-[#f0efea] hover:text-[#0A0A0A]">
              <Copy className="size-4" />
            </button>
          </IconTooltip>
          <IconTooltip label="Eliminar bloque">
            <button type="button" onClick={onRemove} aria-label="Eliminar bloque" className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-[#dc2626] hover:bg-[#fee2e2]">
              <Trash2 className="size-4" />
            </button>
          </IconTooltip>
        </div>
      </div>
      {showVideo && (
        <div className="mt-2 lg:ml-[88px]">
          <input
            type="url"
            value={item.video_url ?? ''}
            onChange={(e) => onChange({ video_url: e.target.value })}
            className={inputClass}
            placeholder="https://youtube.com/... o https://vimeo.com/..."
          />
          <p className="mt-1 text-[11px] font-bold text-[#737373]">Solo links de video. Si no hay video, dejalo vacío.</p>
        </div>
      )}
    </div>
  )
}
