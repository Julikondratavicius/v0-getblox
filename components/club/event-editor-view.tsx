'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ClipboardList,
  Dumbbell,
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
import type { ClubEvent, EventPlanItem, EventType } from '@/lib/club/calendar-types'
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
  availabilityWindowDays: number
  programEventId: string
  programId: string
  linkedRoutineId: string
  recurrence: 'none' | 'weekly'
  recurrenceUntil: string
  recurrenceWeekdays: number[]
  planItems: EventPlanItem[]
}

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
    availabilityWindowDays: 2,
    programEventId: '',
    programId: '',
    linkedRoutineId: '',
    recurrence: 'none',
    recurrenceUntil: '',
    recurrenceWeekdays: [],
    planItems: [],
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
    availabilityWindowDays: event.availability_window_days ?? 2,
    programEventId: event.program_event_id ?? '',
    programId: event.program_id ?? '',
    linkedRoutineId: event.linked_routine_id ?? '',
    recurrence: 'none',
    recurrenceUntil: '',
    recurrenceWeekdays: [],
    planItems: event.plan_items?.length ? event.plan_items : [],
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
  const [form, setForm] = React.useState<FormState>(() => defaultForm())
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState('')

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

        const [infoRes, squadsRes, programEventsRes, programsRes, routinesRes, eventRes] = await Promise.all([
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
            .neq('status', 'archived')
            .order('created_at', { ascending: false })
            .limit(80),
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
  const supportsAgenda = form.type !== 'institucional'
  const supportsOperationalLinks = isSuperadmin || features.programas
  const backHref = `/club/${slug}/calendario`

  function patchForm(patch: Partial<FormState>) {
    setForm((cur) => ({ ...cur, ...patch }))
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

  function toggleWeekday(day: number) {
    setForm((cur) => ({
      ...cur,
      recurrenceWeekdays: cur.recurrenceWeekdays.includes(day)
        ? cur.recurrenceWeekdays.filter((value) => value !== day)
        : [...cur.recurrenceWeekdays, day],
    }))
  }

  async function submit() {
    if (saving) return
    if (!clubInfo?.club?.id) {
      setError('No encontramos el club para guardar el evento.')
      return
    }
    if (!form.title.trim() || !form.startsAt) {
      setError('Completá nombre, fecha y hora de inicio.')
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
      setError('Elegí hasta qué fecha se repite el evento.')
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

    const body = {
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
      linked_routine_id: supportsOperationalLinks ? form.linkedRoutineId || null : null,
      recurrence_rule: recurrenceRule,
      plan_items: supportsAgenda ? form.planItems : [],
      opponent: form.type === 'partido' ? form.opponent.trim() || null : null,
      competition: form.type === 'partido' ? form.competition.trim() || null : null,
      is_home: form.type === 'partido' ? form.isHome : null,
      availability_window_days: form.availabilityWindowDays,
    }

    setSaving(true)
    setError('')
    try {
      const url = editing ? `/api/club/events?event_id=${eventId}` : '/api/club/events'
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(body),
      })
      const payload = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) {
        setError(payload.error ?? 'No pudimos guardar el evento.')
        return
      }
      toast.success(editing ? 'Evento actualizado' : 'Evento creado')
      router.push(backHref)
      router.refresh()
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <>
        <ClubPageHeader title={editing ? 'Editar evento' : 'Nuevo evento'} />
        <div className="flex min-h-[60vh] items-center justify-center gap-2 text-[14px] font-semibold text-[#667069]">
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
          <CalendarClock className="size-8 text-[#8A928C]" />
          <p className="text-[15px] font-black text-[#0C0E0C]">No tenés permiso para crear eventos</p>
          <p className="text-[13px] leading-5 text-[#667069]">{error || 'Pedile al admin del club que revise tus permisos.'}</p>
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

        <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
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
                      : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#cfd8cf]',
                  )}
                >
                  <Icon className="size-4" />
                  {EVENT_TYPE_LABEL[type]}
                </button>
              )
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Nombre" required>
              <input value={form.title} onChange={(e) => patchForm({ title: e.target.value })} className={inputClass} placeholder="Entrenamiento táctico" />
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
            <Field label="Inicio" required>
              <input type="datetime-local" value={form.startsAt} onChange={(e) => patchForm({ startsAt: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Fin">
              <input type="datetime-local" value={form.endsAt} onChange={(e) => patchForm({ endsAt: e.target.value })} className={inputClass} />
            </Field>
          </div>
        </section>

        {supportsAgenda && (
          <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <SectionTitle icon={<ClipboardList className="size-4" />} title="Agenda del evento" />
              <button
                type="button"
                onClick={() => patchForm({ planItems: [...form.planItems, newPlanItem()] })}
                className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#f0f9f4] px-3 text-[12px] font-bold text-[#2a6b4a]"
              >
                <Plus className="size-4" />
                Bloque
              </button>
            </div>
            <div className="mt-4">
              {form.planItems.length === 0 ? (
                <button
                  type="button"
                  onClick={() => patchForm({ planItems: [newPlanItem()] })}
                  className="w-full rounded-lg border border-dashed border-[#d8d7d2] px-4 py-6 text-[13px] font-bold text-[#667069] hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
                >
                  Agregar el primer bloque
                </button>
              ) : (
                <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-[#FAFBF8]">
                  <div className="hidden grid-cols-[86px_minmax(180px,1.1fr)_minmax(120px,0.55fr)_minmax(180px,1fr)_96px_44px] gap-2 border-b border-[#E7EAE6] px-3 py-2 text-[11px] font-black uppercase tracking-widest text-[#667069] lg:grid">
                    <span>Min</span>
                    <span>Actividad</span>
                    <span>Grupo</span>
                    <span>Notas</span>
                    <span>Video</span>
                    <span />
                  </div>
                  <div className="divide-y divide-[#E7EAE6]">
                    {form.planItems.map((item, index) => (
                      <PlanItemEditor
                        key={item.id ?? index}
                        item={item}
                        index={index}
                        onChange={(patch) => updatePlanItem(index, patch)}
                        onRemove={() => removePlanItem(index)}
                        onAddAfter={() => {
                          const nextItems = [...form.planItems]
                          nextItems.splice(index + 1, 0, newPlanItem())
                          patchForm({ planItems: nextItems })
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {form.type === 'partido' && (
          <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
            <SectionTitle icon={<Trophy className="size-4" />} title="Partido y disponibilidad" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Rival">
                <input value={form.opponent} onChange={(e) => patchForm({ opponent: e.target.value })} className={inputClass} placeholder="San Ignacio" />
              </Field>
              <Field label="Competencia">
                <input value={form.competition} onChange={(e) => patchForm({ competition: e.target.value })} className={inputClass} placeholder="URR Top 12, amistoso..." />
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
                        form.isHome === option.value ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]' : 'border-[#E7EAE6] text-[#667069]',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Abrir disponibilidad">
                <input type="number" min={1} max={14} value={form.availabilityWindowDays} onChange={(e) => patchForm({ availabilityWindowDays: Number(e.target.value) })} className={inputClass} />
              </Field>
            </div>
          </section>
        )}

        {!editing && (
          <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
            <SectionTitle icon={<CalendarClock className="size-4" />} title="Recurrencia" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Repetición">
                <select value={form.recurrence} onChange={(e) => patchForm({ recurrence: e.target.value as FormState['recurrence'] })} className={inputClass}>
                  <option value="none">No se repite</option>
                  <option value="weekly">Semanalmente</option>
                </select>
              </Field>
              {form.recurrence === 'weekly' && (
                <Field label="Hasta">
                  <input type="date" value={form.recurrenceUntil} onChange={(e) => patchForm({ recurrenceUntil: e.target.value })} className={inputClass} />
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
                        : 'border-[#E7EAE6] bg-white text-[#667069]',
                    )}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
          <SectionTitle icon={<ClipboardList className="size-4" />} title="Mensaje para compartir" />
          <Field label="Texto sugerido para WhatsApp" className="mt-4">
            <textarea value={form.shareMessage} onChange={(e) => patchForm({ shareMessage: e.target.value })} rows={3} className={textareaClass} />
          </Field>
        </section>

        <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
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

        {supportsOperationalLinks && (
          <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
          <SectionTitle icon={<Link2 className="size-4" />} title="Vínculos operativos" />
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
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
            <Field label="Rutina asociada">
              <select value={form.linkedRoutineId} onChange={(e) => patchForm({ linkedRoutineId: e.target.value })} className={inputClass}>
                <option value="">Sin rutina</option>
                {routines.map((routine) => (
                  <option key={routine.id} value={routine.id}>{routine.name}</option>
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

const inputClass = 'h-11 w-full rounded-lg border border-[#E7EAE6] bg-white px-3 text-[15px] text-[#0C0E0C] outline-none transition-colors placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]'
const textareaClass = 'w-full resize-none rounded-lg border border-[#E7EAE6] bg-white px-3 py-3 text-[15px] text-[#0C0E0C] outline-none transition-colors placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]'

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-[#f0f9f4] text-[#2a6b4a]">{icon}</span>
      <h2 className="text-[15px] font-black text-[#0C0E0C]">{title}</h2>
    </div>
  )
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string
  required?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[12px] font-black text-[#0C0E0C]">
        {label}{required && <span className="text-[#dc2626]"> *</span>}
      </span>
      {children}
    </label>
  )
}

function PlanItemEditor({
  item,
  index,
  onChange,
  onRemove,
  onAddAfter,
}: {
  item: EventPlanItem
  index: number
  onChange: (patch: Partial<EventPlanItem>) => void
  onRemove: () => void
  onAddAfter: () => void
}) {
  const [showVideo, setShowVideo] = React.useState(Boolean(item.video_url))

  function handleEnter(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    onAddAfter()
  }

  return (
    <div className="p-3">
      <div className="grid gap-2 lg:grid-cols-[86px_minmax(180px,1.1fr)_minmax(120px,0.55fr)_minmax(180px,1fr)_96px_44px] lg:items-center">
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#667069] lg:hidden">Min</span>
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
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-[#8A928C]">min</span>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#667069] lg:hidden">Actividad</span>
          <input value={item.activity} onChange={(e) => onChange({ activity: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder={`Bloque ${index + 1}`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#667069] lg:hidden">Grupo</span>
          <input value={item.group ?? ''} onChange={(e) => onChange({ group: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder="Todos" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-[#667069] lg:hidden">Notas</span>
          <input value={item.notes ?? ''} onChange={(e) => onChange({ notes: e.target.value })} onKeyDown={handleEnter} className={inputClass} placeholder="Consigna breve" />
        </label>
        <button
          type="button"
          onClick={() => setShowVideo((current) => !current)}
          className={cn(
            'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-[12px] font-black transition-[background-color,border-color,color,transform] active:scale-[0.98]',
            item.video_url || showVideo
              ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
              : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#cfd8cf]',
          )}
        >
          <Link2 className="size-4" />
          Video
        </button>
        <IconTooltip label="Eliminar bloque">
          <button type="button" onClick={onRemove} aria-label="Eliminar bloque" className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-[#dc2626] hover:bg-[#fee2e2]">
            <Trash2 className="size-4" />
          </button>
        </IconTooltip>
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
          <p className="mt-1 text-[11px] font-bold text-[#8A928C]">Solo links de video. Si no hay video, dejalo vacío.</p>
        </div>
      )}
    </div>
  )
}
