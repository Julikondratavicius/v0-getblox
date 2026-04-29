'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ChevronDown, User, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCoach } from '@/components/blox-admin/coach-context'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type FormValues = {
  firstName: string
  lastName: string
  email: string
  documentType: string
  documentNumber: string
  birthDate: string
  phone: string
  gender: string
}

const EMPTY_FORM: FormValues = {
  firstName: '',
  lastName: '',
  email: '',
  documentType: '',
  documentNumber: '',
  birthDate: '',
  phone: '',
  gender: '',
}

const DOC_TYPES = ['DNI', 'Pasaporte', 'CUIL', 'CUIT', 'Otro']
const GENDERS   = ['Masculino', 'Femenino', 'No binario', 'Prefiero no decir']

// ─── Subcomponentes ───────────────────────────────────────────────────────────

function FloatingInput({
  label,
  value,
  onChange,
  type = 'text',
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <div className="relative rounded-xl border border-[#edece7] bg-white px-4 pb-3 pt-[22px] focus-within:border-[#2a6b4a] focus-within:ring-1 focus-within:ring-[#2a6b4a] transition-colors">
        <span className="absolute left-3 top-0 -translate-y-1/2 bg-white px-1 text-[13px] font-medium leading-4 text-[#8f8e8b]">
          {label}
        </span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-[17px] font-medium leading-6 text-[#302f2b] outline-none placeholder:text-[#c1c0bb]"
        />
      </div>
    </div>
  )
}

function FloatingSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <div className="relative rounded-xl border border-[#edece7] bg-white px-4 pb-3 pt-[22px] focus-within:border-[#2a6b4a] focus-within:ring-1 focus-within:ring-[#2a6b4a] transition-colors">
        <span className="absolute left-3 top-0 -translate-y-1/2 bg-white px-1 text-[13px] font-medium leading-4 text-[#8f8e8b]">
          {label}
        </span>
        <div className="flex items-center gap-2">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 appearance-none bg-transparent text-[17px] font-medium leading-6 text-[#302f2b] outline-none"
          >
            <option value="">—</option>
            {options.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <ChevronDown className="size-5 shrink-0 text-[#8f8e8b] pointer-events-none" aria-hidden />
        </div>
      </div>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function BloxAdminPerfilClient() {
  const { trainerId, supabase } = useCoach()

  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  const initialRef = useRef<FormValues>(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Carga inicial ──────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase
          .from('trainers')
          .select('name, email, phone, document_type, document_number, birth_date, gender')
          .eq('id', trainerId)
          .maybeSingle()

        if (data) {
          const raw = data as Record<string, string | null>
          const parts = (raw.name ?? '').trim().split(/\s+/)
          const initial: FormValues = {
            firstName:      parts[0] ?? '',
            lastName:       parts.slice(1).join(' '),
            email:          raw.email           ?? '',
            documentType:   raw.document_type   ?? '',
            documentNumber: raw.document_number ?? '',
            birthDate:      raw.birth_date      ?? '',
            phone:          raw.phone           ?? '',
            gender:         raw.gender          ?? '',
          }
          setForm(initial)
          initialRef.current = initial
        }
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [trainerId, supabase])

  // ── Helpers ────────────────────────────────────────────────────────────────
  function update(field: keyof FormValues, value: string) {
    setSaved(false)
    setError(null)
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const dirty = (Object.keys(form) as (keyof FormValues)[]).some(
    (k) => form[k] !== initialRef.current[k],
  )

  // ── Guardar ────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!dirty || saving) return
    setSaving(true)
    setError(null)
    try {
      const fullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(' ')

      const { error: dbErr } = await supabase
        .from('trainers')
        .update({
          name:            fullName || null,
          email:           form.email.trim()          || null,
          phone:           form.phone.trim()           || null,
          document_type:   form.documentType           || null,
          document_number: form.documentNumber.trim()  || null,
          birth_date:      form.birthDate              || null,
          gender:          form.gender                 || null,
        })
        .eq('id', trainerId)

      if (dbErr) throw dbErr

      initialRef.current = { ...form }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('No se pudieron guardar los cambios. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const displayName = [form.firstName, form.lastName].filter(Boolean).join(' ') || '—'

  return (
    <div
      className="flex flex-col gap-6 px-6 py-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      <h1 className="text-2xl font-medium leading-normal text-[#302f2b]">Perfil</h1>

      {/* ── Avatar + nombre ─────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-[#edece7] bg-white px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="relative size-20 shrink-0">
            <div
              className="flex size-20 items-end justify-center overflow-hidden rounded-full"
              style={{ background: '#f4f9f4' }}
            >
              <UserRound className="mb-1 size-16 text-[#2a6b4a]" strokeWidth={1.75} aria-hidden />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-2xl bg-white shadow-[0px_2px_2px_0px_rgba(70,76,74,0.04)]">
              <Camera className="size-5 text-[#5e5d5c]" strokeWidth={2} />
            </div>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-medium leading-[22px] text-[#5e5d5c]">
              {displayName}
            </p>
            <p className="truncate text-[15px] font-medium leading-5 text-[#8f8e8b]">
              {form.email || '—'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Formulario ──────────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[#edece7]">
        <div className="flex items-center gap-2 border-b border-[#edeeee] px-6 py-4">
          <User className="size-5 shrink-0 text-[#302f2b]" strokeWidth={2} aria-hidden />
          <span className="text-[17px] font-bold leading-[22px] text-[#302f2b]">
            Información personal
          </span>
        </div>

        <div className="flex flex-col gap-3 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingInput label="Nombre/s"   value={form.firstName} onChange={(v) => update('firstName', v)} />
            <FloatingInput label="Apellido/s"  value={form.lastName}  onChange={(v) => update('lastName', v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingSelect
              label="Tipo de documento"
              value={form.documentType}
              onChange={(v) => update('documentType', v)}
              options={DOC_TYPES}
            />
            <FloatingInput label="Número de documento" value={form.documentNumber} onChange={(v) => update('documentNumber', v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingInput label="Email"               value={form.email}     onChange={(v) => update('email', v)}     type="email" />
            <FloatingInput label="Fecha de nacimiento" value={form.birthDate}  onChange={(v) => update('birthDate', v)}  type="date" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingInput label="Número de teléfono" value={form.phone}   onChange={(v) => update('phone', v)}   type="tel" />
            <FloatingSelect
              label="Género"
              value={form.gender}
              onChange={(v) => update('gender', v)}
              options={GENDERS}
            />
          </div>
        </div>

        {error && (
          <p className="mx-6 mb-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {error}
          </p>
        )}

        {/* ── Botón guardar ─────────────────────────────────────────────────── */}
        <div className="border-t border-[#edece7] px-6 py-4">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-8 text-[15px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ backgroundColor: saved ? '#16a34a' : '#2a6b4a' }}
          >
            {saved ? (
              <><Check className="size-4" />¡Guardado!</>
            ) : saving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'Guardar cambios'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
