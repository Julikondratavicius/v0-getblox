'use client'

import * as React from 'react'
import { toast } from 'sonner'
import type { BloxClient } from '@/lib/blox-admin/types'
import { supabaseErrorMessage } from '@/lib/createClient'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'
import { useCoach } from '@/components/blox-admin/coach-context'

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

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (client: BloxClient) => void
}

function mapRowToBloxClient(row: {
  id: string
  name: string
  email: string | null
  training_days?: string | null
  training_days_per_week?: number | null
  whatsapp?: string | null
  notes?: string | null
}): BloxClient {
  const fromText =
    row.training_days != null && row.training_days !== '' ? parseInt(row.training_days, 10) : NaN
  const d = Number.isFinite(fromText)
    ? fromText
    : row.training_days_per_week != null
      ? row.training_days_per_week
      : NaN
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
  const { trainerId, supabase } = useCoach()
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [countryCode, setCountryCode] = React.useState('+54')
  const [phone, setPhone] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  // Controla visibilidad del DOM para animación de salida
  const [visible, setVisible] = React.useState(false)

  // Escapa con teclado
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Animación de entrada/salida: 1 tick de delay para que la transición CSS aplique
  React.useEffect(() => {
    if (open) {
      setVisible(true)
    } else {
      const t = setTimeout(() => setVisible(false), 180)
      return () => clearTimeout(t)
    }
  }, [open])

  // Reset form al cerrar
  React.useEffect(() => {
    if (!open) {
      setName('')
      setEmail('')
      setCountryCode('+54')
      setPhone('')
      setSaving(false)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    const em = email.trim()
    if (!n || !em || saving) return

    setSaving(true)
    try {
      const whatsappFull = phone.trim() ? `${countryCode} ${phone.trim()}` : ''

      const { data, error } = await insertClientAdaptive(supabase, {
        name: n,
        email: em,
        trainer_id: trainerId,
        training_days_per_week: 3,
        whatsapp: whatsappFull,
        notes: '',
      })

      if (error) throw error
      const row = Array.isArray(data) ? data[0] : data
      if (!row || typeof row !== 'object') throw new Error('No se devolvió fila al crear cliente')

      onSaved(mapRowToBloxClient(row))
      toast.success(`${n} agregado correctamente.`)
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
    // Overlay: fade in/out
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(0,0,0,0.45)',
        transition: 'opacity 180ms ease',
        opacity: isShowing ? 1 : 0,
      }}
    >
      {/* Modal card: scale + fade */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="agregar-cliente-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily: "'Satoshi', system-ui, sans-serif",
          transition: 'opacity 180ms ease, transform 180ms ease',
          opacity: isShowing ? 1 : 0,
          transform: isShowing ? 'scale(1)' : 'scale(0.96)',
        }}
        className="w-full max-w-[500px] rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="px-8 pb-2 pt-8">
          <h2 id="agregar-cliente-title" className="text-[20px] font-semibold text-[#1a1a1a]">
            Agregar cliente
          </h2>
          <p className="mt-1 text-[14px] leading-snug text-[#6b7280]">
            Completá los datos básicos y agregá tu primer cliente para empezar a
            asignar rutinas y hacer seguimiento.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-5 px-8 pt-6">
            {/* Nombre completo */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nc-name" className="text-[14px] font-medium text-[#374151]">
                Nombre completo
              </label>
              <input
                id="nc-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Escribí su nombre"
                autoFocus
                maxLength={100}
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nc-email" className="text-[14px] font-medium text-[#374151]">
                Email
              </label>
              <input
                id="nc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Escribí el email"
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* Teléfono (opcional) */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nc-phone" className="text-[14px] font-medium text-[#374151]">
                Número de teléfono{' '}
                <span className="font-normal text-[#9ca3af]">(opcional)</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[15px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Escribí su número"
                  className="h-11 flex-1 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 px-8 py-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-6 py-2.5 text-[15px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40"
            >
              Volver
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim() || !email.trim()}
              className="rounded-xl bg-[#2a6b4a] px-7 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-50"
            >
              {saving ? 'Agregando…' : 'Agregar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
