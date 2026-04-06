'use client'

import * as React from 'react'
import { Plus, X } from 'lucide-react'
import type { BloxClient } from '@/lib/blox-admin/types'

type Props = {
  open: boolean
  onClose: () => void
  onSave: (client: Omit<BloxClient, 'id' | 'avatarUrl' | 'currentRoutineName'>) => void
}

export function NewClientDrawer({ open, onClose, onSave }: Props) {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [days, setDays] = React.useState<string>('3')
  const [whatsapp, setWhatsapp] = React.useState('')
  const [notes, setNotes] = React.useState('')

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
    }
  }, [open])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    const d = parseInt(days, 10)
    onSave({
      name: n,
      email: email.trim(),
      trainingDaysPerWeek: Number.isFinite(d) ? d : null,
      whatsapp: whatsapp.trim(),
      notes: notes.trim(),
    })
    onClose()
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
        <form onSubmit={submit}>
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
            <button type="button" className="blox-btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="blox-btn-primary">
              <Plus className="size-4" aria-hidden />
              Agregar cliente
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
