'use client'

/**
 * Modal de asignación de rutina.
 *
 * Extraído de clientes-page-client.tsx para que pueda reusarse desde el
 * perfil del cliente (botón "Cambiar rutina").
 */

import * as React from 'react'
import Link from 'next/link'
import { IconBook as BookOpen, IconPlus as Plus, IconX as X } from '@tabler/icons-react'
import type { RoutineRow } from '@/lib/supabase/routinesRepo'
import { BloxDatePicker } from '@/components/blox-admin/blox-date-picker'
import { durationShort, routineDurationDays } from '@/lib/blox-admin/duration'

export type AssignClient = {
  id: string
  name: string
}

type Props = {
  client: AssignClient
  routines: RoutineRow[] | null
  loading: boolean
  selectedId: string
  onSelect: (id: string) => void
  durationWeeks: number
  onDurationChange: (weeks: number) => void
  startDate: string
  onStartDateChange: (date: string) => void
  onConfirm: () => void
  onClose: () => void
  assigning: boolean
  /** Texto opcional del título — default "Asignar rutina". */
  title?: string
  /** Subtítulo — default "Seleccioná la rutina para {name}". */
  subtitleOverride?: React.ReactNode
}

export function AssignRoutineModal({
  client,
  routines,
  loading,
  selectedId,
  onSelect,
  durationWeeks,
  onDurationChange,
  startDate,
  onStartDateChange,
  onConfirm,
  onClose,
  assigning,
  title = 'Asignar rutina',
  subtitleOverride,
}: Props) {
  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  // Cerrar con Escape
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const hasRoutines = routines !== null && routines.length > 0
  const noRoutines = routines !== null && routines.length === 0

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-routine-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-lg bg-white shadow-2xl"
        style={font}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pb-3 pt-6">
          <div>
            <h2 id="assign-routine-title" className="text-[18px] font-semibold text-[#1a1a1a]">
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6b7280]">
              {subtitleOverride ?? (
                <>
                  Seleccioná la rutina para{' '}
                  <span className="font-medium text-[#0A0A0A]">{client.name}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-4 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        {/* Contenido */}
        <div className="px-6 pb-6 pt-2">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#2a6b4a]" />
            </div>
          )}

          {noRoutines && !loading && (
            <div className="rounded-xl bg-[#FAFAFA] px-5 py-6 text-center">
              <BookOpen className="mx-auto size-8 text-[#9ca3af]" strokeWidth={1.5} />
              <p className="mt-3 text-[15px] font-semibold text-[#0A0A0A]">
                Todavía no creaste ninguna rutina
              </p>
              <p className="mt-1 text-[13px] text-[#6b7280]">
                Primero tenés que crear una rutina y después podés asignársela a este atleta.
              </p>
              <Link
                href="/blox/admin/rutinas/nueva"
                onClick={onClose}
                className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
              >
                <Plus className="size-4" strokeWidth={2.5} />
                Crear rutina
              </Link>
            </div>
          )}

          {hasRoutines && !loading && (
            <>
              <ul className="space-y-2">
                {routines.map((r) => (
                  <li key={r.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 transition-colors ${
                        selectedId === r.id
                          ? 'border-[#2a6b4a] bg-[#f0f9f4]'
                          : 'border-[#e5e7eb] bg-white hover:border-[#d1fae5]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="routine"
                        value={r.id}
                        checked={selectedId === r.id}
                        onChange={() => onSelect(r.id)}
                        className="mt-0.5 accent-[#2a6b4a]"
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#111827]">{r.name}</p>
                        <p className="text-[12px] text-[#6b7280]">
                          {durationShort(routineDurationDays(r))}{' '}
                          <span
                            className={`inline-block rounded-full px-1.5 py-0.5 text-[11px] font-medium ${
                              r.status === 'active'
                                ? 'bg-[#dcfce7] text-[#166534]'
                                : 'bg-[#f3f4f6] text-[#6b7280]'
                            }`}
                          >
                            {r.status === 'active' ? 'Activa' : 'Borrador'}
                          </span>
                        </p>
                      </div>
                    </label>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#FAFAFA] px-4 py-3">
                <label className="block text-[13px] font-medium text-[#374151]">
                  Fecha de inicio
                </label>
                <div className="mt-1.5">
                  <BloxDatePicker
                    value={startDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={onStartDateChange}
                    label="Fecha de inicio"
                  />
                </div>
                <p className="mt-1 text-[12px] text-[#9ca3af]">
                  Si elegís una fecha futura, no se cambia la rutina que el atleta ve hoy.
                </p>
              </div>

              <div className="mt-3 rounded-xl border border-[#e5e7eb] bg-[#FAFAFA] px-4 py-3">
                <label htmlFor="duration-weeks" className="block text-[13px] font-medium text-[#374151]">
                  Duración (semanas)
                </label>
                <input
                  id="duration-weeks"
                  type="number"
                  min={1}
                  max={52}
                  value={durationWeeks}
                  onChange={(e) => onDurationChange(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 text-[14px] text-[#0A0A0A] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/25"
                />
                <p className="mt-1 text-[12px] text-[#9ca3af]">
                  Recibirás una alerta 3 días antes del vencimiento.
                </p>
              </div>

              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={assigning}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-[14px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40"
                >
                  <X className="size-4" strokeWidth={2} />
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={!selectedId || assigning}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95 disabled:opacity-50"
                >
                  <BookOpen className="size-4" strokeWidth={2} />
                  {assigning ? 'Asignando…' : 'Asignar rutina'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
