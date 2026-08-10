'use client'

/**
 * SessionSheet — edición de una sesión de la agenda del programa.
 * Bottom-sheet en mobile, modal centrado en desktop. Igual que la agenda,
 * es agnóstico del origen: recibe la sesión y devuelve parches por callback,
 * sirve tanto para el editor (estado local) como para el detalle (Supabase).
 */

import * as React from 'react'
import {
  IconExternalLink,
  IconLink,
  IconLoader2,
  IconSearch,
  IconTrash,
  IconUnlink,
  IconX,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import {
  sessionTypeLabel,
  type Intensity,
  type SessionType,
} from '@/lib/blox-admin/program-templates'
import type { FullRoutine, RoutineRow } from '@/lib/supabase/routinesRepo'
import type { SessionPatch } from '@/lib/supabase/programsRepo'
import { SessionTypeIcon } from './ui'
import { agendaDayLabel, type AgendaSession, type AgendaWeek } from './programa-agenda'

const SESSION_TYPES: SessionType[] = [
  'strength',
  'running',
  'hybrid',
  'skill',
  'recovery',
  'test',
  'competition',
  'rest',
]

const INTENSITY_LABELS: Record<Intensity, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  taper: 'Taper',
}

export function SessionSheet({
  session,
  week,
  routines,
  loadFullRoutine,
  onClose,
  onPatch,
  onDelete,
  onLinkRoutine,
}: {
  session: AgendaSession
  week: AgendaWeek | null
  routines: RoutineRow[]
  /** Carga lazy del árbol de la rutina vinculada, para el resumen de contenido. */
  loadFullRoutine?: (routineId: string) => Promise<FullRoutine | null>
  onClose: () => void
  onPatch: (patch: SessionPatch) => void
  onDelete: () => void
  onLinkRoutine: (routineId: string | null) => void
}) {
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)
  const [picking, setPicking] = React.useState(false)

  React.useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const linked = session.routine_id
    ? routines.find((r) => r.id === session.routine_id) ?? null
    : null

  const inputCls =
    'h-11 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[16px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a] lg:text-[14px]'
  const selectCls =
    'h-11 w-full rounded-xl border border-[#E5E5E5] bg-white px-2.5 text-[16px] font-semibold text-[#0A0A0A] outline-none focus:border-[#2a6b4a] lg:text-[13px]'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white sm:max-w-lg sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a]">
              <SessionTypeIcon type={session.session_type} className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-[#0A0A0A]">{session.title}</p>
              {week && (
                <p className="text-[12px] text-[#737373]">
                  Semana {week.week_index}
                  {session.day_of_week ? ` · ${agendaDayLabel(week.starts_on, session.day_of_week)}` : ' · Sin día'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-[#525252] transition-colors hover:bg-[#FAFAFA]"
          >
            <IconX className="size-5" strokeWidth={2} />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <label className="block">
            <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Título</span>
            <input
              key={`title-${session.id}`}
              defaultValue={session.title}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (v && v !== session.title) onPatch({ title: v })
              }}
              className={inputCls}
            />
          </label>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Tipo</span>
              <select
                value={session.session_type}
                onChange={(e) => onPatch({ session_type: e.target.value as SessionType })}
                className={selectCls}
              >
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {sessionTypeLabel(t)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Intensidad</span>
              <select
                value={session.intensity ?? ''}
                onChange={(e) => onPatch({ intensity: (e.target.value || null) as Intensity | null })}
                className={selectCls}
              >
                <option value="">—</option>
                {(Object.keys(INTENSITY_LABELS) as Intensity[]).map((i) => (
                  <option key={i} value={i}>
                    {INTENSITY_LABELS[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block sm:col-span-1">
              <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Día</span>
              <select
                value={session.day_of_week ?? ''}
                onChange={(e) =>
                  onPatch({ day_of_week: e.target.value ? Number(e.target.value) : null })
                }
                className={selectCls}
              >
                <option value="">Sin día</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {week ? agendaDayLabel(week.starts_on, d) : `Día ${d}`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="mt-3 block">
            <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">
              Notas <span className="font-normal text-[#737373]">— opcional</span>
            </span>
            <textarea
              key={`notes-${session.id}`}
              defaultValue={session.notes ?? ''}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (v !== (session.notes ?? '')) onPatch({ notes: v || null })
              }}
              rows={2}
              placeholder="Indicaciones para la sesión…"
              className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
            />
          </label>

          {/* Contenido: rutina vinculada */}
          <div className="mt-4">
            <p className="text-[12px] font-bold uppercase tracking-wide text-[#737373]">Contenido</p>
            {picking ? (
              <RoutinePicker
                routines={routines}
                onPick={(id) => {
                  setPicking(false)
                  onLinkRoutine(id)
                }}
                onCancel={() => setPicking(false)}
              />
            ) : linked ? (
              <LinkedRoutineCard
                routine={linked}
                loadFullRoutine={loadFullRoutine}
                onChange={() => setPicking(true)}
                onUnlink={() => onLinkRoutine(null)}
              />
            ) : (
              <div className="mt-2 rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] p-3">
                <p className="text-[13px] text-[#525252]">
                  Esta sesión todavía no tiene rutina. Vinculá una para que el atleta vea el
                  trabajo completo.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPicking(true)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
                  >
                    <IconLink className="size-4" strokeWidth={2.25} />
                    Vincular rutina
                  </button>
                  <a
                    href="/blox/admin/rutinas/nueva"
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                  >
                    Crear rutina nueva
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between gap-2 border-t border-[#E5E5E5] px-5 pt-3.5"
          style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {confirmingDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[#b91c1c] px-3 text-[13px] font-bold text-white"
              >
                <IconTrash className="size-4" strokeWidth={2.25} />
                Eliminar sesión
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#525252]"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-bold text-[#b91c1c] transition-colors hover:bg-[#fef2f2]"
            >
              <IconTrash className="size-4" strokeWidth={2} />
              Eliminar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Rutina vinculada ─────────────────────────────────────────────────────────

function LinkedRoutineCard({
  routine,
  loadFullRoutine,
  onChange,
  onUnlink,
}: {
  routine: RoutineRow
  loadFullRoutine?: (routineId: string) => Promise<FullRoutine | null>
  onChange: () => void
  onUnlink: () => void
}) {
  const [summary, setSummary] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (!loadFullRoutine) return
    let cancelled = false
    setLoading(true)
    setSummary(null)
    loadFullRoutine(routine.id)
      .then((full) => {
        if (cancelled || !full) return
        const days = full.days.length
        const exercises = full.days.reduce(
          (acc, d) => acc + d.sections.reduce((a, sec) => a + sec.exercises.length, 0),
          0,
        )
        setSummary(
          `${days} ${days === 1 ? 'día' : 'días'} · ${exercises} ${exercises === 1 ? 'ejercicio' : 'ejercicios'}`,
        )
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [routine.id, loadFullRoutine])

  return (
    <div className="mt-2 rounded-xl border border-[#E5E5E5] bg-white p-3">
      <div className="flex items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f0f9f4] text-[#2a6b4a]">
          <IconLink className="size-4" strokeWidth={2.25} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{routine.name}</p>
            {routine.is_global && <BloxAIBadge />}
          </div>
          <p className="text-[12px] text-[#737373]">
            {loading ? 'Cargando contenido…' : summary ?? (routine.is_template ? 'Plantilla' : 'Rutina')}
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a
          href={`/blox/admin/rutinas/${routine.id}`}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
        >
          <IconExternalLink className="size-4" strokeWidth={2} />
          Abrir rutina
        </a>
        <button
          type="button"
          onClick={onChange}
          className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#525252] transition-colors hover:bg-[#FAFAFA]"
        >
          Cambiar
        </button>
        <button
          type="button"
          onClick={onUnlink}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-bold text-[#737373] transition-colors hover:bg-[#FAFAFA] hover:text-[#0A0A0A]"
        >
          <IconUnlink className="size-4" strokeWidth={2} />
          Quitar
        </button>
      </div>
    </div>
  )
}

// ── Picker de rutinas ────────────────────────────────────────────────────────

function RoutinePicker({
  routines,
  onPick,
  onCancel,
}: {
  routines: RoutineRow[]
  onPick: (routineId: string) => void
  onCancel: () => void
}) {
  const [query, setQuery] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q ? routines.filter((r) => r.name.toLowerCase().includes(q)) : routines
    // Rutinas propias primero, plantillas al final.
    return [...base].sort((a, b) => Number(a.is_template) - Number(b.is_template))
  }, [routines, query])

  return (
    <div className="mt-2 rounded-xl border border-[#2a6b4a] bg-[#f7fcf9] p-3">
      <div className="relative">
        <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#737373]" strokeWidth={2} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar rutina o plantilla…"
          autoFocus
          className="h-11 w-full rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-3 text-[16px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a] lg:text-[13px]"
        />
      </div>
      <div className="mt-2 max-h-[220px] space-y-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="p-2 text-[12px] text-[#737373]">Sin resultados para “{query}”.</p>
        ) : (
          filtered.map((r) => (
            <button
              key={r.id}
              type="button"
              disabled={busy}
              onClick={() => {
                setBusy(true)
                onPick(r.id)
              }}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-2 text-left transition-[border-color] hover:border-[#2a6b4a] disabled:opacity-50"
            >
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0A0A0A]">
                {r.name}
              </span>
              {r.is_global ? (
                <BloxAIBadge />
              ) : r.is_template ? (
                <span className="rounded-full bg-[#FAFAFA] px-2 py-0.5 text-[10px] font-bold uppercase text-[#737373] ring-1 ring-[#E5E5E5]">
                  Plantilla
                </span>
              ) : null}
              {busy && <IconLoader2 className="size-4 animate-spin text-[#737373]" />}
            </button>
          ))
        )}
      </div>
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] font-bold text-[#525252]"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
