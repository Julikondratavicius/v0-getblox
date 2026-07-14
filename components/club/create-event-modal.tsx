'use client'

import { useEffect, useState } from 'react'
import { IconX as X, IconTrophy as Trophy, IconBarbell as Dumbbell, IconBolt as Zap, IconStethoscope as Stethoscope, IconPlane as Plane, IconBuilding as Building2, IconCalendarPlus as CalendarPlus, IconPlus as Plus, IconTrash as Trash2, IconPlayerPlay as PlayCircle } from '@tabler/icons-react'
import type { ClubEvent, EventPlanItem, EventType } from '@/lib/club/calendar-types'
import { EVENT_TYPE_LABEL } from '@/lib/club/calendar-types'
import {
  dateTimeLocalToUtcIso,
  formatDateTimeLocalInput,
  getLocalTimeZone,
  getTimezoneOffsetForDateTimeLocal,
} from '@/lib/timezone'

interface Squad {
  id: string
  name: string
  parent_squad_id?: string | null
  player_count?: number
}

interface StaffPermissions {
  can_create_match_events:        boolean
  can_create_training_events:     boolean
  can_create_gym_events:          boolean
  can_create_travel_events:       boolean
  can_create_institutional_events: boolean
}

const TYPE_PERMISSION: Record<EventType, keyof StaffPermissions | null> = {
  partido:       'can_create_match_events',
  entrenamiento: 'can_create_training_events',
  gimnasio:      'can_create_gym_events',
  fisio:         'can_create_training_events',
  viaje:         'can_create_travel_events',
  institucional: 'can_create_institutional_events',
  reunion:       'can_create_institutional_events',
  evaluacion:    'can_create_training_events',
  recuperacion:  'can_create_training_events',
  medica:        'can_create_training_events',
  personalizado: 'can_create_institutional_events',
}

const TYPE_ICON: Record<EventType, React.ReactNode> = {
  partido:       <Trophy className="size-4" strokeWidth={2} />,
  entrenamiento: <Dumbbell className="size-4" strokeWidth={2} />,
  gimnasio:      <Zap className="size-4" strokeWidth={2} />,
  fisio:         <Stethoscope className="size-4" strokeWidth={2} />,
  viaje:         <Plane className="size-4" strokeWidth={2} />,
  institucional: <Building2 className="size-4" strokeWidth={2} />,
  reunion:       <Building2 className="size-4" strokeWidth={2} />,
  evaluacion:    <Zap className="size-4" strokeWidth={2} />,
  recuperacion:  <Stethoscope className="size-4" strokeWidth={2} />,
  medica:        <Stethoscope className="size-4" strokeWidth={2} />,
  personalizado: <CalendarPlus className="size-4" strokeWidth={2} />,
}

const ALL_TYPES: EventType[] = ['partido', 'entrenamiento', 'gimnasio', 'fisio', 'viaje', 'institucional', 'reunion', 'evaluacion', 'recuperacion', 'medica', 'personalizado']
const ALL_SQUADS_VALUE = '__all__'

interface CreateEventModalProps {
  clubId:       string
  squads:       Squad[]
  permissions:  StaffPermissions
  isSuperadmin: boolean
  token:        string
  event?:       ClubEvent | null
  onClose:      () => void
  onCreate?:    (event: ClubEvent) => void
  onUpdate?:    (event: ClubEvent) => void
}

function newPlanItem(): EventPlanItem {
  return { id: crypto.randomUUID(), duration: '', activity: '', group: '', notes: '', video_url: '' }
}

export function CreateEventModal({
  clubId, squads, permissions, isSuperadmin, token, event, onClose, onCreate, onUpdate,
}: CreateEventModalProps) {
  const availableTypes = ALL_TYPES.filter((t) => {
    if (isSuperadmin) return true
    const perm = TYPE_PERMISSION[t]
    return perm ? permissions[perm] : false
  })
  const editing = !!event
  const divisionSquads = squads.filter((squad) => !!squad.parent_squad_id)
  const targetSquads = divisionSquads.length > 0 ? divisionSquads : squads
  const selectedSquadIsListed = event?.squad_id ? targetSquads.some((squad) => squad.id === event.squad_id) : true
  const extraSelectedSquad = event?.squad_id && !selectedSquadIsListed
    ? squads.find((squad) => squad.id === event.squad_id) ?? null
    : null

  const [type, setType] = useState<EventType>(event?.type ?? availableTypes[0] ?? 'entrenamiento')
  const [title, setTitle] = useState(event?.title ?? '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [startsAt, setStartsAt] = useState(formatDateTimeLocalInput(event?.starts_at))
  const [endsAt, setEndsAt] = useState(formatDateTimeLocalInput(event?.ends_at))
  const [location, setLocation] = useState(event?.location ?? '')
  const [squadId, setSquadId] = useState(event?.squad_id ?? ALL_SQUADS_VALUE)
  const [planItems, setPlanItems] = useState<EventPlanItem[]>(event?.plan_items?.length ? event.plan_items : [])
  const [opponent, setOpponent] = useState(event?.opponent ?? '')
  const [isHome, setIsHome] = useState(event?.is_home ?? true)
  const [competition, setCompetition] = useState(event?.competition ?? '')
  const [availDays, setAvailDays] = useState(event?.availability_window_days ?? 2)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isPartido = type === 'partido'
  const supportsPlan = type === 'entrenamiento' || type === 'gimnasio'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (type === 'institucional') return
    if (!squadId) setSquadId(ALL_SQUADS_VALUE)
  }, [squadId, type])

  function updatePlanItem(index: number, patch: Partial<EventPlanItem>) {
    setPlanItems((prev) => prev.map((item, i) => i === index ? { ...item, ...patch } : item))
  }

  function removePlanItem(index: number) {
    setPlanItems((prev) => prev.filter((_, i) => i !== index))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !startsAt) return
    const startsAtIso = dateTimeLocalToUtcIso(startsAt)
    const endsAtIso = dateTimeLocalToUtcIso(endsAt)
    if (!startsAtIso) {
      setError('Revisá la fecha y hora de inicio.')
      return
    }
    if (endsAt && !endsAtIso) {
      setError('Revisá la fecha y hora de fin.')
      return
    }
    if (endsAtIso && new Date(endsAtIso).getTime() < new Date(startsAtIso).getTime()) {
      setError('La hora de fin no puede ser anterior al inicio.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const body: Record<string, unknown> = {
        club_id: clubId,
        squad_id: type === 'institucional' || squadId === ALL_SQUADS_VALUE ? null : (squadId || null),
        type,
        title: title.trim(),
        description: description.trim() || null,
        starts_at: startsAtIso,
        ends_at: endsAtIso,
        time_zone: getLocalTimeZone(),
        starts_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(startsAt),
        ends_at_offset_minutes: getTimezoneOffsetForDateTimeLocal(endsAt),
        location: location.trim() || null,
        plan_items: supportsPlan ? planItems : [],
      }

      if (isPartido) {
        body.opponent = opponent.trim() || null
        body.is_home = isHome
        body.competition = competition.trim() || null
        body.availability_window_days = availDays
      }

      const url = editing ? `/api/club/events?event_id=${event.id}` : '/api/club/events'
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json() as { event: ClubEvent; error?: string }
      if (!res.ok) {
        setError(data.error ?? (editing ? 'Error al guardar el evento' : 'Error al crear el evento'))
        return
      }
      if (editing) onUpdate?.(data.event)
      else onCreate?.(data.event)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white sm:max-w-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-[#e5e4df]" />
        </div>

        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4]">
              <CalendarPlus className="size-[18px] text-[#2a6b4a]" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[17px] font-black text-[#0C0E0C]">
                {editing ? 'Editar evento' : 'Nuevo evento'}
              </h2>
              <p className="text-[12px] text-[#667069]">
                {editing ? 'Ajustá la planificación y los datos visibles.' : 'Creá una planificación clara para el plantel.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#667069] transition-[background-color,transform] hover:bg-[#E7EAE6] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
          >
            <X className="size-4" />
          </button>
        </div>

        <form id="create-event-form" onSubmit={(e) => { void submit(e) }} className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <div className="mb-5">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-widest text-[#667069]">Tipo</p>
            <div className="flex flex-wrap gap-2">
              {availableTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
                  style={type === t
                    ? { background: '#2a6b4a', color: '#fff', borderColor: '#2a6b4a' }
                    : { background: '#fff', color: '#0C0E0C', borderColor: '#E7EAE6' }}
                >
                  {TYPE_ICON[t]}{EVENT_TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">
              Título <span className="text-[#dc2626]">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isPartido ? 'vs. San Ignacio' : 'Ej: Entrenamiento táctico'}
              required
              className="w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Descripción</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objetivo, consigna general o contexto para el plantel."
              rows={3}
              className="w-full resize-none rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
            />
          </div>

          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">
                Inicio <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
                className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Fin</label>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[13px]"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Ubicación</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej: Cancha 1, sala de fuerza..."
              className="w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
            />
          </div>

          {type !== 'institucional' && (
            <div className="mb-4">
              <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Alcance</label>
              <select
                value={squadId}
                onChange={(e) => setSquadId(e.target.value)}
                className="w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
              >
                <option value={ALL_SQUADS_VALUE}>Todo el club</option>
                {targetSquads.length > 0 && (
                  <optgroup label={divisionSquads.length > 0 ? 'Divisiones' : 'Plantel'}>
                    {targetSquads.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}{typeof s.player_count === 'number' ? ` (${s.player_count})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {extraSelectedSquad && (
                  <option value={extraSelectedSquad.id}>{extraSelectedSquad.name}</option>
                )}
              </select>
              <p className="mt-1.5 text-[12px] leading-5 text-[#667069]">
                Usá todo el club para anuncios generales o una división para entrenamientos y partidos específicos.
              </p>
            </div>
          )}

          {supportsPlan && (
            <div className="mb-5 rounded-2xl border border-[#E7EAE6] bg-[#FAFBF8] p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-black uppercase tracking-widest text-[#2a6b4a]">Planificación</p>
                  <p className="mt-1 text-[12px] leading-5 text-[#667069]">
                    Bloques tipo planilla: tiempo, actividad, grupo, video y notas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlanItems((prev) => [...prev, newPlanItem()])}
                  className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25"
                >
                  <Plus className="size-3.5" /> Bloque
                </button>
              </div>

              {planItems.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setPlanItems([newPlanItem()])}
                  className="w-full rounded-lg border border-dashed border-[#d8d7d2] bg-white px-4 py-5 text-center text-[13px] font-semibold text-[#667069] transition-[border-color,color,transform] hover:border-[#2a6b4a] hover:text-[#2a6b4a] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
                >
                  Agregar el primer bloque del entrenamiento
                </button>
              ) : (
                <div className="flex flex-col gap-3">
                  {planItems.map((item, index) => (
                    <PlanItemEditor
                      key={item.id ?? index}
                      item={item}
                      index={index}
                      onChange={(patch) => updatePlanItem(index, patch)}
                      onRemove={() => removePlanItem(index)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {isPartido && (
            <>
              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Rival</label>
                  <input
                    value={opponent}
                    onChange={(e) => setOpponent(e.target.value)}
                    placeholder="Nombre del club rival"
                    className="w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">Competencia</label>
                  <input
                    value={competition}
                    onChange={(e) => setCompetition(e.target.value)}
                    placeholder="URR Top 12, amistoso..."
                    className="w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  />
                </div>
              </div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="text-[12px] font-bold text-[#0C0E0C]">Condición</span>
                {[{ v: true, l: 'Local' }, { v: false, l: 'Visitante' }].map(({ v, l }) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setIsHome(v)}
                    className="min-h-[36px] rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
                    style={isHome === v
                      ? { background: '#2a6b4a', color: '#fff', borderColor: '#2a6b4a' }
                      : { background: '#fff', color: '#0C0E0C', borderColor: '#E7EAE6' }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div className="mb-4">
                <label className="mb-1.5 block text-[12px] font-bold text-[#0C0E0C]">
                  Abrir disponibilidad (días antes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={availDays}
                  onChange={(e) => setAvailDays(Number(e.target.value))}
                  className="w-28 rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-xl bg-[#fee2e2] px-4 py-2.5 text-[13px] text-[#dc2626]">{error}</p>
          )}
        </form>

        <div
          className="flex gap-3 border-t border-[#E7EAE6] px-5 py-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-lg border border-[#E7EAE6] py-2.5 text-[14px] font-semibold text-[#0C0E0C] transition-[background-color,transform] hover:bg-[#FAFBF8] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="create-event-form"
            disabled={saving || !title.trim() || !startsAt}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--admin-btn)] py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-50"
          >
            {saving
              ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              : editing ? 'Guardar cambios' : 'Crear evento'}
          </button>
        </div>
      </div>
    </div>
  )
}

function PlanItemEditor({
  item, index, onChange, onRemove,
}: {
  item: EventPlanItem
  index: number
  onChange: (patch: Partial<EventPlanItem>) => void
  onRemove: () => void
}) {
  return (
    <div className="rounded-xl border border-[#E7EAE6] bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-[12px] font-black text-[#0C0E0C]">Bloque {index + 1}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Eliminar bloque"
          className="flex size-8 items-center justify-center rounded-lg text-[#dc2626] transition-[background-color,transform] hover:bg-[#fee2e2] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc2626]/20"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[100px_minmax(0,1fr)_130px]">
        <input
          value={item.duration ?? ''}
          onChange={(e) => onChange({ duration: e.target.value })}
          placeholder="10 min"
          className="min-h-[44px] rounded-xl border border-[#E7EAE6] px-3 py-2.5 text-[16px] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
        />
        <input
          value={item.activity}
          onChange={(e) => onChange({ activity: e.target.value })}
          placeholder="Actividad o ejercicio"
          className="min-h-[44px] rounded-xl border border-[#E7EAE6] px-3 py-2.5 text-[16px] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
        />
        <input
          value={item.group ?? ''}
          onChange={(e) => onChange({ group: e.target.value })}
          placeholder="Grupo"
          className="min-h-[44px] rounded-xl border border-[#E7EAE6] px-3 py-2.5 text-[16px] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
        />
      </div>
      <textarea
        value={item.notes ?? ''}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Notas o consignas puntuales"
        rows={2}
        className="mt-2 w-full resize-none rounded-xl border border-[#E7EAE6] px-3 py-2.5 text-[16px] outline-none placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
      />
      <div className="mt-2 flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E7EAE6] px-3 py-2.5 focus-within:border-[#2a6b4a] focus-within:ring-1 focus-within:ring-[#2a6b4a]">
        <PlayCircle className="size-4 shrink-0 text-[#2a6b4a]" />
        <input
          type="url"
          inputMode="url"
          pattern="https://.*"
          title="Pegá una URL HTTPS."
          value={item.video_url ?? ''}
          onChange={(e) => onChange({ video_url: e.target.value })}
          placeholder="https:// video o jugada"
          className="min-w-0 flex-1 border-0 p-0 text-[16px] outline-none placeholder:text-[#8A928C] sm:text-[14px]"
        />
      </div>
    </div>
  )
}
