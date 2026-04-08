'use client'

import * as React from 'react'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import type { BloxClient } from '@/lib/blox-admin/types'
import { createClient as insertClientRow } from '@/lib/createClient'
import { getSupabaseBrowser } from '@/lib/supabaseClient'

type Props = {
  open: boolean
  onClose: () => void
  /** Se llama al guardar OK en Supabase para actualizar la tabla local. */
  onSaved: (client: BloxClient) => void
}

function mapRowToBloxClient(row: {
  id: string
  name: string
  email: string | null
  training_days: string | null
  whatsapp: string | null
  notes: string | null
}): BloxClient {
  const d = row.training_days != null && row.training_days !== '' ? parseInt(row.training_days, 10) : NaN
  return {
    id: row.id,
    name: row.name,
    email: row.email?.trim() ?? '',
    trainingDaysPerWeek: Number.isFinite(d) ? d : null,
    whatsapp: row.whatsapp?.trim() ?? '',
    notes: row.notes?.trim() ?? '',
    currentRoutineName: null,
  }
}

export function NewClientDrawer({ open, onClose, onSaved }: Props) {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [days, setDays] = React.useState<string>('3')
  const [whatsapp, setWhatsapp] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  React.useEffect(() => {
    if (!open) {
      setName('')
      setEmail('')
      setDays('3')
      setWhatsapp('')
      setNotes('')
      setSaving(false)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n || saving) return

    setSaving(true)
    try {
      const supabase = getSupabaseBrowser()
      if (!supabase) {
        toast.error(
          'Supabase no está configurado. En Vercel: Settings → Environment Variables → NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (o publishable), luego redeploy.',
        )
        return
      }

      const { data: userData, error: authError } = await supabase.auth.getUser()
      if (authError || !userData.user) {
        toast.error('No hay sesión de entrenador. Iniciá sesión con Supabase Auth.')
        return
      }

      const trainer_id = userData.user.id

      const row = await insertClientRow({
        name: n,
        email: email.trim(),
        trainer_id,
        training_days: days,
        whatsapp: whatsapp.trim(),
        notes: notes.trim(),
      })

      onSaved(mapRowToBloxClient(row))
      toast.success('Cliente creado correctamente')
      onClose()
    } catch (err) {
      console.error(err)
      toast.error('Error al crear cliente')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className={`side-modal-overlay${open ? ' open' : ''}`}
      role="presentation"
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="side-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-client-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-modal-header flex items-start justify-between gap-3">
          <h2 id="new-client-title" className="text-lg font-semibold text-[var(--text-title)]">
            Nuevo cliente
          </h2>
          <button
            type="button"
            className="blox-btn-ghost !h-9 !w-9 !min-w-9 !p-0"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="side-modal-body">
            <div className="space-y-1.5">
              <label htmlFor="nc-name" className="text-sm font-semibold text-[var(--text-title)]">
                Nombre completo <span className="text-red-600">*</span>
              </label>
              <input
                id="nc-name"
                className="blox-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="ej. Martina Gómez"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nc-email" className="text-sm font-semibold text-[var(--text-title)]">
                Email
              </label>
              <input
                id="nc-email"
                type="email"
                className="blox-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alumno@email.com"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nc-days" className="text-sm font-semibold text-[var(--text-title)]">
                Días de entrenamiento
              </label>
              <select
                id="nc-days"
                className="blox-select"
                value={days}
                onChange={(e) => setDays(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} {n === 1 ? 'día' : 'días'} por semana
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nc-wa" className="text-sm font-semibold text-[var(--text-title)]">
                WhatsApp
              </label>
              <input
                id="nc-wa"
                type="tel"
                className="blox-input"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+54 11 1234-5678"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nc-notes" className="text-sm font-semibold text-[var(--text-title)]">
                Notas / Patologías
              </label>
              <textarea
                id="nc-notes"
                className="blox-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ej. Escoliosis leve, evitar carga axial alta…"
              />
            </div>
          </div>
          <div className="side-modal-footer">
            <button type="button" className="blox-btn-ghost" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="blox-btn-primary" disabled={saving}>
              <Plus className="size-4" aria-hidden />
              {saving ? 'Guardando…' : 'Agregar cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
