'use client'

import { useState, useEffect } from 'react'
import { X, Trophy, Dumbbell, Zap, Stethoscope, Plane, Building2, CalendarPlus } from 'lucide-react'
import type { EventType, ClubEvent } from '@/lib/club/calendar-types'
import { EVENT_TYPE_LABEL } from '@/lib/club/calendar-types'

interface Squad { id: string; name: string }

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
}

const TYPE_ICON: Record<EventType, React.ReactNode> = {
  partido:       <Trophy    className="size-4" strokeWidth={2} />,
  entrenamiento: <Dumbbell  className="size-4" strokeWidth={2} />,
  gimnasio:      <Zap       className="size-4" strokeWidth={2} />,
  fisio:         <Stethoscope className="size-4" strokeWidth={2} />,
  viaje:         <Plane     className="size-4" strokeWidth={2} />,
  institucional: <Building2 className="size-4" strokeWidth={2} />,
}

const ALL_TYPES: EventType[] = ['partido', 'entrenamiento', 'gimnasio', 'fisio', 'viaje', 'institucional']

interface CreateEventModalProps {
  clubId:      string
  squads:      Squad[]
  permissions: StaffPermissions
  isSuperadmin: boolean
  token:       string
  onClose:     () => void
  onCreate:    (event: ClubEvent) => void
}

export function CreateEventModal({
  clubId, squads, permissions, isSuperadmin, token, onClose, onCreate,
}: CreateEventModalProps) {
  const availableTypes = ALL_TYPES.filter((t) => {
    if (isSuperadmin) return true
    const perm = TYPE_PERMISSION[t]
    return perm ? permissions[perm] : false
  })

  const [type, setType]           = useState<EventType>(availableTypes[0] ?? 'entrenamiento')
  const [title, setTitle]         = useState('')
  const [startsAt, setStartsAt]   = useState('')
  const [endsAt, setEndsAt]       = useState('')
  const [location, setLocation]   = useState('')
  const [squadId, setSquadId]     = useState(squads[0]?.id ?? '')
  // partido
  const [opponent, setOpponent]   = useState('')
  const [isHome, setIsHome]       = useState(true)
  const [competition, setComp]    = useState('')
  const [availDays, setAvailDays] = useState(4)
  // estado
  const [saving, setSaving]       = useState(false)
  const [error, setError]         = useState('')

  const isPartido = type === 'partido'

  // Cerrar con Escape (heurística: control y libertad del usuario)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !startsAt) return
    setSaving(true)
    setError('')
    try {
      const body: Record<string, unknown> = {
        club_id:  clubId,
        squad_id: type === 'institucional' ? null : (squadId || null),
        type,
        title:    title.trim(),
        starts_at: startsAt,
        ends_at:  endsAt || null,
        location: location.trim() || null,
      }
      if (isPartido) {
        body.opponent    = opponent.trim() || null
        body.is_home     = isHome
        body.competition = competition.trim() || null
        body.availability_window_days = availDays
      }

      const res = await fetch('/api/club/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json() as { event: ClubEvent; error?: string }
      if (!res.ok) { setError(data.error ?? 'Error al crear el evento'); return }
      onCreate(data.event)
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
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-[#e5e4df]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f0efea] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#f0f9f4]">
              <CalendarPlus className="size-[18px] text-[#2a6b4a]" strokeWidth={2} />
            </span>
            <h2 className="text-[17px] font-black text-[#302f2b]">Nuevo evento</h2>
          </div>
          <button
            type="button" onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-[#8f8e8b] transition-colors hover:bg-[#f0efea]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <form id="create-event-form" onSubmit={(e) => { void submit(e) }} className="flex-1 overflow-y-auto px-5 py-5">
          {/* Tipo */}
          <div className="mb-5">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-widest text-[#8f8e8b]">Tipo</p>
            <div className="flex flex-wrap gap-2">
              {availableTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors"
                  style={type === t
                    ? { background: '#2a6b4a', color: '#fff', borderColor: '#2a6b4a' }
                    : { background: '#fff', color: '#302f2b', borderColor: '#edece7' }
                  }
                >
                  {TYPE_ICON[t]}{EVENT_TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Título */}
          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">
              Título <span className="text-[#dc2626]">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isPartido ? 'vs. San Ignacio' : 'Ej: Entrenamiento táctico'}
              required
              className="w-full rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
            />
          </div>

          {/* Fecha y hora */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">
                Inicio <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
                className="w-full rounded-xl border border-[#edece7] bg-white px-3 py-2.5 text-[13px] text-[#302f2b] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">Fin</label>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-[#edece7] bg-white px-3 py-2.5 text-[13px] text-[#302f2b] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
              />
            </div>
          </div>

          {/* Ubicación */}
          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">Ubicación</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej: Cancha 1, Sala fuerza..."
              className="w-full rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
            />
          </div>

          {/* Squad (no aplica a institucional) */}
          {type !== 'institucional' && squads.length > 0 && (
            <div className="mb-4">
              <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">Sub-plantel</label>
              <select
                value={squadId}
                onChange={(e) => setSquadId(e.target.value)}
                className="w-full rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
              >
                {squads.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}

          {/* Campos específicos de partido */}
          {isPartido && (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">Rival</label>
                  <input
                    value={opponent}
                    onChange={(e) => setOpponent(e.target.value)}
                    placeholder="Nombre del club rival"
                    className="w-full rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">Competencia</label>
                  <input
                    value={competition}
                    onChange={(e) => setComp(e.target.value)}
                    placeholder="URR Top 12, Amistoso..."
                    className="w-full rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
                  />
                </div>
              </div>
              <div className="mb-4 flex items-center gap-4">
                <label className="text-[12px] font-bold text-[#302f2b]">Condición:</label>
                <div className="flex gap-2">
                  {[{ v: true, l: 'Local' }, { v: false, l: 'Visitante' }].map(({ v, l }) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setIsHome(v)}
                      className="rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors"
                      style={isHome === v
                        ? { background: '#2a6b4a', color: '#fff', borderColor: '#2a6b4a' }
                        : { background: '#fff', color: '#302f2b', borderColor: '#edece7' }
                      }
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="mb-1.5 block text-[12px] font-bold text-[#302f2b]">
                  Abrir disponibilidad (días antes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={availDays}
                  onChange={(e) => setAvailDays(Number(e.target.value))}
                  className="w-24 rounded-xl border border-[#edece7] bg-white px-4 py-2.5 text-[14px] text-[#302f2b] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-xl bg-[#fee2e2] px-4 py-2.5 text-[13px] text-[#dc2626]">{error}</p>
          )}
        </form>

        {/* Footer */}
        <div className="flex gap-3 border-t border-[#f0efea] px-5 py-4">
          <button
            type="button" onClick={onClose}
            className="flex-1 rounded-full border border-[#edece7] py-2.5 text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#fafaf8]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="create-event-form"
            disabled={saving || !title.trim() || !startsAt}
            className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-[14px] font-bold text-white transition-opacity disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
          >
            {saving
              ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              : 'Crear evento'}
          </button>
        </div>
      </div>
    </div>
  )
}
