'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

type FormValues = {
  name: string
  email: string
  whatsapp: string
  notes: string
}

function hasChanges(a: FormValues, b: FormValues): boolean {
  return (
    a.name.trim() !== b.name.trim() ||
    a.email.trim() !== b.email.trim() ||
    a.whatsapp.trim() !== b.whatsapp.trim() ||
    a.notes.trim() !== b.notes.trim()
  )
}

export default function InformacionPersonalPage() {
  const router = useRouter()
  const { state, supabase, reload } = useStudentProfile()

  const [form, setForm] = useState<FormValues>({ name: '', email: '', whatsapp: '', notes: '' })
  const initialRef = useRef<FormValues>({ name: '', email: '', whatsapp: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Precargar valores cuando el perfil cargue
  useEffect(() => {
    if (state.status !== 'ready') return
    const initial: FormValues = {
      name: state.profile.name ?? '',
      email: state.profile.email ?? state.user.email ?? '',
      whatsapp: state.profile.whatsapp ?? '',
      notes: state.profile.notes ?? '',
    }
    setForm(initial)
    initialRef.current = initial
  }, [state.status]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-[#8f8e8b]">No se pudo cargar tu perfil.</p>
      </div>
    )
  }

  const dirty = hasChanges(form, initialRef.current)

  function update(field: keyof FormValues, value: string) {
    setSaved(false)
    setError(null)
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    if (!dirty || saving) return
    setSaving(true)
    setError(null)

    try {
      const { error: dbErr } = await supabase
        .from('clients')
        .update({
          name: form.name.trim(),
          email: form.email.trim() || null,
          whatsapp: form.whatsapp.trim() || null,
          notes: form.notes.trim() || null,
        })
        .eq('id', state.profile.id)

      if (dbErr) throw dbErr

      // Sincronizar email en Supabase Auth si cambió
      if (form.email.trim() && form.email.trim() !== state.user.email) {
        await supabase.auth.updateUser({ email: form.email.trim() })
      }

      await reload()
      initialRef.current = { ...form }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('No se pudieron guardar los cambios. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const FIELDS: Array<{
    key: keyof FormValues
    label: string
    placeholder: string
    type?: string
    multiline?: boolean
    hint?: string
  }> = [
    {
      key: 'name',
      label: 'Nombre completo',
      placeholder: 'Tu nombre',
      type: 'text',
    },
    {
      key: 'email',
      label: 'Email',
      placeholder: 'tu@email.com',
      type: 'email',
      hint: 'Si cambiás el email, recibirás un correo de confirmación.',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      placeholder: '+54 9 11 1234-5678',
      type: 'tel',
    },
    {
      key: 'notes',
      label: 'Notas para el entrenador',
      placeholder: 'Lesiones, objetivos, preferencias...',
      multiline: true,
    },
  ]

  return (
    <div className="min-h-screen px-4 pb-32 pt-5">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#edece7] bg-white transition-colors hover:bg-[#fafaf8]"
        >
          <ArrowLeft className="size-4 text-[#302f2b]" />
        </button>
        <h1 className="text-[20px] font-bold text-[#302f2b]">Información personal</h1>
      </div>

      {/* Formulario */}
      <div className="space-y-4">
        {FIELDS.map(({ key, label, placeholder, type, multiline, hint }) => (
          <div key={key}>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#302f2b]">
              {label}
            </label>
            {multiline ? (
              <textarea
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                placeholder={placeholder}
                rows={3}
                className="w-full resize-none rounded-xl border border-[#edece7] bg-white px-4 py-3 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
            ) : (
              <input
                type={type ?? 'text'}
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                placeholder={placeholder}
                className="h-12 w-full rounded-xl border border-[#edece7] bg-white px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
            )}
            {hint && <p className="mt-1 text-[11px] text-[#8f8e8b]">{hint}</p>}
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>
      )}

      {/* Botón guardar — sticky al fondo */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: saved ? '#16a34a' : '#2a6b4a',
            }}
          >
            {saved ? (
              <>
                <Check className="size-5" />
                ¡Guardado!
              </>
            ) : saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'Guardar cambios'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
