'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { IconX as X } from '@tabler/icons-react'
import type { BloxClient } from '@/lib/blox-admin/types'
import { supabaseErrorMessage } from '@/lib/createClient'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useDraftStorage } from '@/hooks/useDraftStorage'

// ── Borrador persistente en localStorage ─────────────────────────────────────
// Si el coach llena datos y navega a otra ruta del admin (o cierra el drawer),
// al volver encuentra todo como lo dejó. Se limpia al guardar o al hacer click
// en "Descartar borrador".
type DraftClient = {
  name: string
  email: string
  countryCode: string
  phone: string
  documentType: string
  documentNumber: string
  trainingDays: number
  objective: string
  notes: string
}

const DRAFT_KEY = 'blox.draft.new-client'

const EMPTY_DRAFT: DraftClient = {
  name: '',
  email: '',
  countryCode: '+54',
  phone: '',
  documentType: 'DNI',
  documentNumber: '',
  trainingDays: 3,
  objective: '',
  notes: '',
}

function isDraftEmpty(d: DraftClient): boolean {
  return (
    !d.name.trim() &&
    !d.email.trim() &&
    !d.phone.trim() &&
    !d.documentNumber.trim() &&
    !d.objective &&
    !d.notes.trim()
  )
}

// ── Códigos de país (foco LATAM) ─────────────────────────────────────────────
const COUNTRY_CODES = [
  { code: '+54', flag: '🇦🇷', label: 'AR +54' },
  { code: '+52', flag: '🇲🇽', label: 'MX +52' },
  { code: '+57', flag: '🇨🇴', label: 'CO +57' },
  { code: '+56', flag: '🇨🇱', label: 'CL +56' },
  { code: '+598', flag: '🇺🇾', label: 'UY +598' },
  { code: '+51', flag: '🇵🇪', label: 'PE +51' },
  { code: '+55', flag: '🇧🇷', label: 'BR +55' },
  { code: '+58', flag: '🇻🇪', label: 'VE +58' },
  { code: '+593', flag: '🇪🇨', label: 'EC +593' },
  { code: '+595', flag: '🇵🇾', label: 'PY +595' },
  { code: '+591', flag: '🇧🇴', label: 'BO +591' },
  { code: '+1', flag: '🇺🇸', label: 'US +1' },
  { code: '+34', flag: '🇪🇸', label: 'ES +34' },
]

const OBJECTIVES = [
  'Fuerza',
  'Hipertrofia',
  'Pérdida de peso',
  'Resistencia',
  'Rehabilitación',
  'Wellness',
]

const DAYS = [1, 2, 3, 4, 5, 6, 7]

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (client: BloxClient) => void
}

function mapRowToBloxClient(row: Record<string, unknown>): BloxClient {
  const fromText =
    typeof row.training_days === 'string' && row.training_days !== ''
      ? parseInt(row.training_days, 10)
      : NaN
  const d = Number.isFinite(fromText)
    ? fromText
    : typeof row.training_days_per_week === 'number'
      ? row.training_days_per_week
      : NaN
  return {
    id: row.id as string,
    name: row.name as string,
    email: (row.email as string | null)?.trim() ?? '',
    trainingDaysPerWeek: Number.isFinite(d) ? (d as number) : null,
    whatsapp: (row.whatsapp as string | null)?.trim() ?? '',
    notes: (row.notes as string | null)?.trim() ?? '',
    currentRoutineName: null,
    clientToken: (row.client_token as string | null) ?? null,
  }
}

export function NewClientDrawer({ open, onClose, onSaved }: Props) {
  const { trainerId, supabase } = useCoach()
  const [draft, setDraft, clearDraft] = useDraftStorage<DraftClient>(DRAFT_KEY, EMPTY_DRAFT)
  const [saving, setSaving] = React.useState(false)
  const [visible, setVisible] = React.useState(false)

  // Helpers para actualizar campos individuales sin tocar el resto
  const updateDraft = React.useCallback(
    <K extends keyof DraftClient>(key: K, value: DraftClient[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }))
    },
    [setDraft],
  )

  // Aliases para hacer el JSX más legible (menos invasivo en el rename)
  const { name, email, countryCode, phone, documentType, documentNumber, trainingDays, objective, notes } = draft

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  React.useEffect(() => {
    if (open) {
      setVisible(true)
    } else {
      const t = setTimeout(() => setVisible(false), 180)
      return () => clearTimeout(t)
    }
  }, [open])

  // Al cerrar el drawer no reseteamos — el borrador queda persistido.
  // Solo se limpia explícitamente al guardar (handleSubmit) o con
  // el botón "Descartar borrador".
  React.useEffect(() => {
    if (!open) setSaving(false)
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    const cleanEmail = email.trim()
    if (!n || saving) return
    if (!cleanEmail) {
      toast.error('El email es obligatorio para enviarle la rutina al alumno.')
      return
    }
    // Validación simple de formato — el browser ya valida con type="email"+required
    // pero acá lo blindamos por si el form se envía vía JS
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error('Revisá el formato del email.')
      return
    }
    if (!phone.trim()) {
      toast.error('El teléfono es obligatorio.')
      return
    }
    const cleanDocument = documentNumber.trim()
    if (!cleanDocument) {
      toast.error('El número de documento es obligatorio.')
      return
    }

    setSaving(true)
    try {
      const whatsappFull = `${countryCode} ${phone.trim()}`
      const notesValue = [objective ? `Objetivo: ${objective}` : '', notes.trim()]
        .filter(Boolean)
        .join('\n')

      const insertRow: Record<string, unknown> = {
        name: n,
        email: cleanEmail,
        trainer_id: trainerId,
        training_days_per_week: trainingDays,
        whatsapp: whatsappFull,
        notes: notesValue,
        document_type: documentType,
        document_number: cleanDocument,
      }
      const { data, error } = await insertClientAdaptive(supabase, insertRow)

      if (error) throw error
      const row = Array.isArray(data) ? data[0] : data
      if (!row || typeof row !== 'object') throw new Error('No se devolvió fila al crear cliente')

      const savedClient = mapRowToBloxClient(row as Record<string, unknown>)
      onSaved(savedClient)

      // El email al atleta se envía automáticamente cuando el coach le asigna una rutina.
      // No se manda invitación al crear el cliente para evitar que el atleta acceda
      // antes de tener una rutina asignada.
      toast.success(`${n} agregado correctamente.`)
      clearDraft()  // limpia el localStorage del borrador
      onClose()
    } catch (err) {
      console.error(err)
      toast.error(supabaseErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!visible && !open) return null
  const isShowing = open && visible

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      style={{
        background: 'rgba(0,0,0,0.45)',
        transition: 'opacity 180ms ease',
        opacity: isShowing ? 1 : 0,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="agregar-cliente-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily: "var(--font-dm-sans), system-ui, sans-serif",
          transition: 'opacity 180ms ease, transform 180ms ease',
          opacity: isShowing ? 1 : 0,
          transform: isShowing ? 'translateY(0)' : 'translateY(16px)',
        }}
        className="max-h-[90dvh] w-full max-w-[520px] overflow-y-auto rounded-lg bg-white shadow-2xl"
      >
        {/* Header pegajoso */}
        <div className="sticky top-0 z-10 rounded-t-2xl border-b border-[#f0efeb] bg-white px-8 pb-4 pt-8">
          <div className="flex items-start justify-between">
            <div>
              <h2
                id="agregar-cliente-title"
                className="text-[20px] font-semibold text-[#1a1a1a]"
              >
                Nuevo atleta
              </h2>
              <p className="mt-0.5 text-[13px] text-[#6b7280]">
                Completá los datos para empezar a asignarle rutinas y hacer seguimiento.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ml-4 flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
              aria-label="Cerrar"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-6 px-8 pt-6">

            {/* Nombre completo */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="nc-name"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
              >
                Nombre completo{' '}
                <span className="text-[#e04a6b]">*</span>
              </label>
              <input
                id="nc-name"
                type="text"
                required
                value={name}
                onChange={(e) => updateDraft('name', e.target.value)}
                placeholder="Ej: Sofía Martínez"
                autoFocus
                maxLength={100}
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* Email (obligatorio) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="nc-email"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
              >
                Email <span className="text-[#e04a6b]">*</span>{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">
                  — necesario para enviarle la rutina
                </span>
              </label>
              <input
                id="nc-email"
                type="email"
                required
                value={email}
                onChange={(e) => updateDraft('email', e.target.value)}
                placeholder="Ej: sofia@gmail.com"
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* WhatsApp (opcional) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="nc-phone"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
              >
                WhatsApp <span className="text-[#dc2626]">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => updateDraft('countryCode', e.target.value)}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[14px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                  aria-label="Código de país"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.label}
                    </option>
                  ))}
                </select>
                <input
                  id="nc-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => updateDraft('phone', e.target.value)}
                  placeholder="Escribí su número"
                  className="h-11 flex-1 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                />
              </div>
            </div>

            {/* Documento (obligatorio) — habilita el acceso del atleta por DNI */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="nc-document"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
              >
                Documento <span className="text-[#dc2626]">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={documentType}
                  onChange={(e) => updateDraft('documentType', e.target.value)}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[14px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                  aria-label="Tipo de documento"
                >
                  <option value="DNI">DNI</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="CI">CI</option>
                  <option value="Otro">Otro</option>
                </select>
                <input
                  id="nc-document"
                  required
                  value={documentNumber}
                  onChange={(e) => updateDraft('documentNumber', e.target.value)}
                  placeholder="Ej: 40123456"
                  className="h-11 flex-1 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                />
              </div>
              <p className="text-[12px] text-[#9ca3af]">
                Con el documento el atleta accede a su app
              </p>
            </div>

            {/* Días de entrenamiento */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Días de entrenamiento por semana
              </label>
              <div className="flex gap-2">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateDraft('trainingDays', d)}
                    className={`h-10 w-10 rounded-xl text-[15px] font-semibold transition-colors ${
                      trainingDays === d
                        ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] shadow-sm'
                        : 'border border-[#d1d5db] bg-white text-[#374151] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <p className="text-[12px] text-[#9ca3af]">
                Se usa para calcular la adherencia real del atleta
              </p>
            </div>

            {/* Objetivo principal */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Objetivo principal{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">
                  — opcional
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                {OBJECTIVES.map((obj) => (
                  <button
                    key={obj}
                    type="button"
                    onClick={() => updateDraft('objective', objective === obj ? '' : obj)}
                    className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                      objective === obj
                        ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                        : 'border-[#d1d5db] bg-white text-[#374151] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                    }`}
                  >
                    {obj}
                  </button>
                ))}
              </div>
            </div>

            {/* Notas iniciales */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="nc-notes"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]"
              >
                Notas iniciales{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">
                  — contexto, preferencias
                </span>
              </label>
              <textarea
                id="nc-notes"
                value={notes}
                onChange={(e) => updateDraft('notes', e.target.value)}
                placeholder="Ej: Experiencia de 2 años en el gym. Prefiere entrenar de mañana."
                rows={3}
                maxLength={500}
                className="resize-none rounded-xl border border-[#d1d5db] bg-white px-4 py-3 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 px-8 py-6">
            {/* Botón sutil para descartar el borrador — solo si hay algo cargado */}
            {!isDraftEmpty(draft) ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm('¿Descartar el borrador? Se va a perder lo que cargaste.')) {
                    clearDraft()
                  }
                }}
                disabled={saving}
                className="text-[12px] font-medium text-[#9ca3af] underline-offset-2 transition-colors hover:text-[#dc2626] hover:underline disabled:opacity-40"
              >
                Descartar borrador
              </button>
            ) : <span />}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl px-6 py-2.5 text-[15px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || !name.trim() || !email.trim() || !phone.trim() || !documentNumber.trim()}
                className="rounded-xl bg-[var(--admin-btn)] px-7 py-2.5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
              >
                {saving ? 'Agregando…' : 'Agregar atleta'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
