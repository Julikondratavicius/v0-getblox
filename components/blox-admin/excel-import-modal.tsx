'use client'

/**
 * Modal de importación de Excel en 3 pasos:
 *   1. Upload del archivo
 *   2. Mapeo de columnas
 *   3. Preview y confirmación
 */

import * as React from 'react'
import { IconX as X, IconUpload as Upload, IconChevronDown as ChevronDown, IconCheck as Check, IconFileSpreadsheet as FileSpreadsheet, IconAlertCircle as AlertCircle } from '@tabler/icons-react'
import type { RoutineDay } from '@/lib/blox-admin/types'
import { autoDetectColMap, parseRowsToRoutineDays } from '@/lib/blox-admin/excel-import'
import type { ColMap, ExcelRow } from '@/lib/blox-admin/excel-import'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Props = {
  open: boolean
  onClose: () => void
  onImport: (days: RoutineDay[]) => void
}

type Step = 'upload' | 'mapping' | 'preview'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ColSelect({
  label,
  value,
  headers,
  onChange,
  required,
}: {
  label: string
  value: string
  headers: string[]
  onChange: (v: string) => void
  required?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="min-w-0 flex-1 text-sm font-medium text-[#0A0A0A]">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      <div className="relative w-48 shrink-0">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 pr-8 text-sm text-[#0A0A0A] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
        >
          <option value="">— no usar —</option>
          {headers.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[#525252]" />
      </div>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function ExcelImportModal({ open, onClose, onImport }: Props) {
  const [step, setStep] = React.useState<Step>('upload')
  const [headers, setHeaders] = React.useState<string[]>([])
  const [rows, setRows] = React.useState<ExcelRow[]>([])
  const [previewRows, setPreviewRows] = React.useState<ExcelRow[]>([])
  const [colMap, setColMap] = React.useState<ColMap>({ exercise: '' })
  const [days, setDays] = React.useState<RoutineDay[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  function reset() {
    setStep('upload')
    setHeaders([])
    setRows([])
    setPreviewRows([])
    setColMap({ exercise: '' })
    setDays([])
    setError(null)
    setLoading(false)
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleFile(file: File) {
    setLoading(true)
    setError(null)
    try {
      // Cargamos xlsx dinámicamente para no pesar en el bundle inicial
      const XLSX = await import('xlsx')
      const buf = await file.arrayBuffer()
      const wb  = XLSX.read(buf, { type: 'array' })
      const ws  = wb.Sheets[wb.SheetNames[0]!]
      if (!ws) throw new Error('El archivo no tiene hojas válidas')
      const data = XLSX.utils.sheet_to_json<ExcelRow>(ws, { defval: '' })
      if (data.length === 0) throw new Error('El archivo está vacío')

      const hdrs = Object.keys(data[0]!)
      const detected = autoDetectColMap(hdrs)

      setHeaders(hdrs)
      setRows(data)
      setPreviewRows(data.slice(0, 5))
      setColMap(detected)
      setStep('mapping')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo')
    } finally {
      setLoading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) void handleFile(file)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) void handleFile(file)
  }

  function buildPreview() {
    if (!colMap.exercise) {
      setError('Seleccioná la columna de ejercicios')
      return
    }
    setError(null)
    const built = parseRowsToRoutineDays(rows, colMap)
    if (built.length === 0) {
      setError('No se encontraron ejercicios en el archivo')
      return
    }
    setDays(built)
    setStep('preview')
  }

  function handleConfirm() {
    onImport(days)
    handleClose()
  }

  if (!open) return null

  const totalEx  = days.reduce((n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0), 0)
  const totalSec = days.reduce((n, d) => n + d.sections.length, 0)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(48,47,43,0.45)', backdropFilter: 'blur(2px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
        style={{ maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="size-5 text-[#2a6b4a]" />
            <div>
              <h2 className="text-[16px] font-bold text-[#0A0A0A]">Importar desde Excel</h2>
              <p className="text-[12px] text-[#525252]">
                {step === 'upload'  && 'Subí tu planilla de entrenamiento'}
                {step === 'mapping' && 'Paso 2 de 3 — Mapeá las columnas'}
                {step === 'preview' && 'Paso 3 de 3 — Confirmá la importación'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#525252] transition-colors hover:bg-[#FAFAFA]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">

          {/* ── Paso 1: Upload ─────────────────────────────────────────── */}
          {step === 'upload' && (
            <div className="space-y-4">
              <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => inputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-[#E5E5E5] bg-[#FAFAFA] px-6 py-12 transition-colors hover:border-[#2a6b4a] hover:bg-[#f4faf6]"
              >
                <div className="flex size-14 items-center justify-center rounded-lg bg-[#f0f9f4]">
                  <Upload className="size-6 text-[#2a6b4a]" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-[#0A0A0A]">
                    {loading ? 'Procesando...' : 'Arrastrá o hacé click para subir'}
                  </p>
                  <p className="mt-1 text-sm text-[#525252]">Acepta .xlsx y .xls</p>
                </div>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Formato esperado */}
              <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#525252]">
                  Formato sugerido (columnas)
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-[#0A0A0A]">
                    <thead>
                      <tr className="border-b border-[#E5E5E5]">
                        {['Día', 'Sección', 'Ejercicio', 'Series', 'Reps', 'Descanso', 'Notas'].map((h) => (
                          <th key={h} className="pb-1 pr-4 text-left font-semibold text-[#2a6b4a]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="text-[#525252]">
                        <td className="pr-4 pt-1.5">Día A</td>
                        <td className="pr-4">Entrada en calor</td>
                        <td className="pr-4">Trote suave</td>
                        <td className="pr-4">1</td>
                        <td className="pr-4">10 min</td>
                        <td className="pr-4">—</td>
                        <td></td>
                      </tr>
                      <tr className="text-[#525252]">
                        <td className="pr-4 pt-1">Día A</td>
                        <td className="pr-4">Principal</td>
                        <td className="pr-4">Sentadilla</td>
                        <td className="pr-4">4</td>
                        <td className="pr-4">8</td>
                        <td className="pr-4">90s</td>
                        <td>Barra libre</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-[#a8a7a3]">
                  Solo <strong>Ejercicio</strong> es obligatorio. Las demás columnas son opcionales.
                </p>
              </div>
            </div>
          )}

          {/* ── Paso 2: Mapeo de columnas ──────────────────────────────── */}
          {step === 'mapping' && (
            <div className="space-y-4">
              <p className="text-sm text-[#525252]">
                Detectamos <strong className="text-[#0A0A0A]">{rows.length} filas</strong> y{' '}
                <strong className="text-[#0A0A0A]">{headers.length} columnas</strong>. Verificá el mapeo:
              </p>

              {/* Preview de primeras filas */}
              <div className="overflow-x-auto rounded-xl border border-[#E5E5E5] bg-[#FAFAFA]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E5E5]">
                      {headers.map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-semibold text-[#525252]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, i) => (
                      <tr key={i} className="border-b border-[#f0efe9] last:border-none">
                        {headers.map((h) => (
                          <td key={h} className="px-3 py-1.5 text-[#0A0A0A]">
                            {String(row[h] ?? '—').slice(0, 25)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mapeo */}
              <div className="space-y-3 rounded-xl border border-[#E5E5E5] bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">
                  Columna de BLOX → columna de tu Excel
                </p>
                <ColSelect label="Ejercicio" value={colMap.exercise} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, exercise: v }))} required />
                <ColSelect label="Día"       value={colMap.day ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, day: v || undefined }))} />
                <ColSelect label="Sección / Bloque" value={colMap.section ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, section: v || undefined }))} />
                <ColSelect label="Series"    value={colMap.sets ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, sets: v || undefined }))} />
                <ColSelect label="Reps"      value={colMap.reps ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, reps: v || undefined }))} />
                <ColSelect label="Descanso"  value={colMap.rest ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, rest: v || undefined }))} />
                <ColSelect label="Notas"     value={colMap.notes ?? ''} headers={headers} onChange={(v) => setColMap((p) => ({ ...p, notes: v || undefined }))} />
              </div>
            </div>
          )}

          {/* ── Paso 3: Preview ────────────────────────────────────────── */}
          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-[#f4faf6] px-4 py-3">
                <Check className="size-5 text-[#2a6b4a]" />
                <div>
                  <p className="text-sm font-semibold text-[#0A0A0A]">
                    {days.length} {days.length === 1 ? 'día' : 'días'} · {totalSec} secciones · {totalEx} ejercicios
                  </p>
                  <p className="text-xs text-[#4d8c6e]">
                    Vas a poder editar todo en el builder antes de guardar
                  </p>
                </div>
              </div>

              <div className="space-y-3 overflow-y-auto" style={{ maxHeight: '40vh' }}>
                {days.map((day) => (
                  <div key={day.id} className="rounded-xl border border-[#E5E5E5] overflow-hidden">
                    <div className="bg-[#f4faf6] px-4 py-2.5">
                      <p className="text-sm font-bold text-[#2a6b4a]">{day.name}</p>
                    </div>
                    {day.sections.map((sec) => (
                      <div key={sec.id} className="border-t border-[#E5E5E5] px-4 py-2">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#525252]">
                          {sec.name}
                        </p>
                        <ul className="space-y-0.5">
                          {sec.exercises.map((ex) => (
                            <li key={ex.id} className="flex items-center justify-between text-sm text-[#0A0A0A]">
                              <span>{ex.name}</span>
                              {(ex.sets || ex.reps) && (
                                <span className="text-xs font-semibold text-[#2a6b4a]">
                                  {[ex.sets, ex.reps].filter(Boolean).join('×')}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E5E5E5] px-5 py-4">
          <button
            type="button"
            onClick={step === 'upload' ? handleClose : () => {
              if (step === 'mapping') setStep('upload')
              if (step === 'preview') setStep('mapping')
            }}
            className="rounded-xl border border-[#E5E5E5] bg-white px-5 py-2 text-sm font-medium text-[#525252] transition-colors hover:bg-[#FAFAFA]"
          >
            {step === 'upload' ? 'Cancelar' : '← Volver'}
          </button>
          {step === 'mapping' && (
            <button
              type="button"
              disabled={!colMap.exercise}
              onClick={buildPreview}
              className="rounded-xl bg-[var(--admin-btn)] px-6 py-2 text-sm font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Vista previa →
            </button>
          )}
          {step === 'preview' && (
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded-xl bg-[var(--admin-btn)] px-6 py-2 text-sm font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              Importar al builder →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
