'use client'

/**
 * HealthSection — sección reutilizable de datos de salud del alumno.
 *
 * Componente controlado: el padre maneja el estado y persistencia.
 * Se usa en:
 *   - Alta de cliente (NewClientDrawer): colapsable, opcional
 *   - Perfil del cliente (ClientePerfilClient): expandible
 *
 * V1 deliberadamente simple — 3 listas + observaciones.
 */

import * as React from 'react'
import {
  ChevronDown, ChevronUp, Plus, Trash2,
  HeartPulse, Pill, Stethoscope, AlertCircle,
} from 'lucide-react'
import {
  type HealthData,
  type HealthInjury,
  type HealthCondition,
  type HealthMedication,
  emptyHealthData,
  isHealthDataEmpty,
  newHealthItemId,
  summarizeHealth,
} from '@/lib/blox-admin/health'

type Props = {
  value: HealthData
  onChange: (next: HealthData) => void
  /** Si true, arranca colapsada (uso en alta). Default false (uso en perfil). */
  collapsibleByDefault?: boolean
  /** Variante visual: 'drawer' (form de alta) o 'card' (sección del perfil). */
  variant?: 'drawer' | 'card'
}

export function HealthSection({
  value,
  onChange,
  collapsibleByDefault = false,
  variant = 'card',
}: Props) {
  // Si arranca colapsable, comienza cerrada. Si no, abierta.
  const [open, setOpen] = React.useState(!collapsibleByDefault)

  const v = value ?? emptyHealthData()
  const empty = isHealthDataEmpty(v)
  const summary = summarizeHealth(v)

  // ── Mutaciones inmutables ────────────────────────────────────────────────
  function addInjury() {
    onChange({
      ...v,
      lesiones: [
        ...v.lesiones,
        { id: newHealthItemId(), zona: '', descripcion: '', activa: true },
      ],
    })
  }

  function updateInjury(id: string, patch: Partial<HealthInjury>) {
    onChange({
      ...v,
      lesiones: v.lesiones.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    })
  }

  function removeInjury(id: string) {
    onChange({ ...v, lesiones: v.lesiones.filter((l) => l.id !== id) })
  }

  function addCondition() {
    onChange({
      ...v,
      condiciones: [
        ...v.condiciones,
        { id: newHealthItemId(), tipo: '', detalle: '' },
      ],
    })
  }

  function updateCondition(id: string, patch: Partial<HealthCondition>) {
    onChange({
      ...v,
      condiciones: v.condiciones.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })
  }

  function removeCondition(id: string) {
    onChange({ ...v, condiciones: v.condiciones.filter((c) => c.id !== id) })
  }

  function addMedication() {
    onChange({
      ...v,
      medicacion: [
        ...v.medicacion,
        { id: newHealthItemId(), nombre: '', notas: '' },
      ],
    })
  }

  function updateMedication(id: string, patch: Partial<HealthMedication>) {
    onChange({
      ...v,
      medicacion: v.medicacion.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    })
  }

  function removeMedication(id: string) {
    onChange({ ...v, medicacion: v.medicacion.filter((m) => m.id !== id) })
  }

  function updateObservaciones(text: string) {
    onChange({ ...v, observaciones: text })
  }

  const inputSmall =
    'h-9 rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-[13px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/15'

  const containerCls =
    variant === 'drawer'
      ? 'rounded-xl border border-[#e5e7eb] bg-white'
      : 'rounded-2xl border border-[#edece7] bg-white'

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={containerCls}>
      {/* Header — clickeable para expandir/colapsar */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3.5 text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-[#f0f9f4]">
            <HeartPulse className="size-4 text-[#2a6b4a]" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[13px] font-bold text-[#302f2b]">
              Datos de salud{' '}
              {collapsibleByDefault && (
                <span className="text-[12px] font-normal text-[#9ca3af]">— opcional</span>
              )}
            </p>
            <p className="mt-0.5 text-[12px] text-[#8f8e8b]">
              {empty
                ? 'Lesiones, condiciones, medicación'
                : summary || 'Sin datos relevantes registrados'}
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="size-4 shrink-0 text-[#9ca3af]" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-[#9ca3af]" />
        )}
      </button>

      {open && (
        <div className="border-t border-[#f0efeb] px-4 pb-4 pt-4">
          {/* Disclaimer legal */}
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-[#fff8eb] px-3 py-2.5">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-[#b54708]" />
            <p className="text-[11.5px] leading-relaxed text-[#92400e]">
              Datos declarados por el alumno. No reemplazan una evaluación
              médica profesional.
            </p>
          </div>

          {/* ── Lesiones ──────────────────────────────────────────────────── */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Lesiones
              </p>
              <button
                type="button"
                onClick={addInjury}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                <Plus className="size-3.5" /> Agregar
              </button>
            </div>

            {v.lesiones.length === 0 ? (
              <p className="text-[12px] italic text-[#c1c0bb]">
                Sin lesiones registradas.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {v.lesiones.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-lg border border-[#e5e7eb] bg-[#fafaf8] p-2.5"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={l.zona}
                        onChange={(e) => updateInjury(l.id, { zona: e.target.value })}
                        placeholder="Zona (ej: rodilla derecha)"
                        className={`flex-1 ${inputSmall}`}
                        maxLength={60}
                      />
                      <button
                        type="button"
                        onClick={() => removeInjury(l.id)}
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#fee2e2] hover:text-[#dc2626]"
                        aria-label="Eliminar lesión"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={l.descripcion}
                      onChange={(e) => updateInjury(l.id, { descripcion: e.target.value })}
                      placeholder="Descripción (ej: menisco interno)"
                      className={`mt-2 ${inputSmall}`}
                      maxLength={120}
                    />
                    <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px] text-[#374151]">
                      <input
                        type="checkbox"
                        checked={l.activa}
                        onChange={(e) => updateInjury(l.id, { activa: e.target.checked })}
                        className="size-3.5 accent-[#2a6b4a]"
                      />
                      Activa
                      <span className="text-[11px] text-[#9ca3af]">
                        — destildá si ya está resuelta
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Condiciones ──────────────────────────────────────────────── */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                <Stethoscope className="mr-1 inline size-3.5" />
                Condiciones médicas
              </p>
              <button
                type="button"
                onClick={addCondition}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                <Plus className="size-3.5" /> Agregar
              </button>
            </div>

            {v.condiciones.length === 0 ? (
              <p className="text-[12px] italic text-[#c1c0bb]">
                Sin condiciones registradas. Ej: hipertensión, diabetes, asma.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {v.condiciones.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[#e5e7eb] bg-[#fafaf8] p-2.5"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={c.tipo}
                        onChange={(e) => updateCondition(c.id, { tipo: e.target.value })}
                        placeholder="Tipo (ej: Hipertensión)"
                        className={`flex-1 ${inputSmall}`}
                        maxLength={60}
                      />
                      <button
                        type="button"
                        onClick={() => removeCondition(c.id)}
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#fee2e2] hover:text-[#dc2626]"
                        aria-label="Eliminar condición"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={c.detalle}
                      onChange={(e) => updateCondition(c.id, { detalle: e.target.value })}
                      placeholder="Detalle (ej: controlada con medicación)"
                      className={`mt-2 ${inputSmall}`}
                      maxLength={160}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Medicación ───────────────────────────────────────────────── */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                <Pill className="mr-1 inline size-3.5" />
                Medicación
              </p>
              <button
                type="button"
                onClick={addMedication}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                <Plus className="size-3.5" /> Agregar
              </button>
            </div>

            {v.medicacion.length === 0 ? (
              <p className="text-[12px] italic text-[#c1c0bb]">
                Sin medicación registrada.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {v.medicacion.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-[#e5e7eb] bg-[#fafaf8] p-2.5"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={m.nombre}
                        onChange={(e) => updateMedication(m.id, { nombre: e.target.value })}
                        placeholder="Nombre y dosis (ej: Enalapril 10mg)"
                        className={`flex-1 ${inputSmall}`}
                        maxLength={80}
                      />
                      <button
                        type="button"
                        onClick={() => removeMedication(m.id)}
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#fee2e2] hover:text-[#dc2626]"
                        aria-label="Eliminar medicación"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={m.notas}
                      onChange={(e) => updateMedication(m.id, { notas: e.target.value })}
                      placeholder="Notas relevantes para el entrenamiento"
                      className={`mt-2 ${inputSmall}`}
                      maxLength={160}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Observaciones libres ─────────────────────────────────────── */}
          <div>
            <label
              htmlFor="health-observaciones"
              className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
            >
              Observaciones
              <span className="ml-1 text-[11px] font-normal normal-case text-[#9ca3af]">
                — presión arterial, estudios, lo que no entra arriba
              </span>
            </label>
            <textarea
              id="health-observaciones"
              value={v.observaciones}
              onChange={(e) => updateObservaciones(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Ej: PA 130/85 controlada. ECG normal en 2026-03."
              className={`w-full resize-none rounded-lg border border-[#e5e7eb] bg-white px-3 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15`}
            />
          </div>
        </div>
      )}
    </div>
  )
}
