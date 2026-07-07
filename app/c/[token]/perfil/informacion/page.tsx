'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { IconArrowLeft as ArrowLeft, IconCheck as Check, IconDeviceFloppy as Save, IconUser as User, IconMail as Mail, IconPhone as Phone, IconMessage as MessageSquare } from '@tabler/icons-react'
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
  const params = useParams<{ token: string }>()
  const { state, supabase, reload } = useStudentProfile(params.token)

  const [form, setForm] = useState<FormValues>({ name: '', email: '', whatsapp: '', notes: '' })
  const initialRef = useRef<FormValues>({ name: '', email: '', whatsapp: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-(color:--app-text-muted)">No se pudo cargar tu perfil.</p>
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
    if (state.status !== 'ready') return
    if (!dirty || saving) return
    setSaving(true)
    setError(null)

    try {
      // Guardar por RPC (resuelve el cliente por token). Fallback al update
      // directo si el RPC aún no está desplegado → no rompe el guardado.
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('update_client_info', {
        p_token:    state.profile.client_token,
        p_name:     form.name.trim(),
        p_email:    form.email.trim(),
        p_whatsapp: form.whatsapp.trim(),
        p_notes:    form.notes.trim(),
      })

      const rpcMissing = !!rpcErr && /update_client_info|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')

      if (rpcMissing) {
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
      } else if (rpcErr) {
        throw rpcErr
      } else if (!(rpcRes as { ok?: boolean } | null)?.ok) {
        throw new Error('No se pudo guardar')
      }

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

  type FieldDef = {
    key: keyof FormValues
    label: string
    placeholder: string
    icon: React.ElementType
    type?: string
    multiline?: boolean
    hint?: string
  }

  const FIELDS: FieldDef[] = [
    {
      key: 'name',
      label: 'Nombre completo',
      placeholder: 'Tu nombre',
      icon: User,
      type: 'text',
    },
    {
      key: 'email',
      label: 'Email',
      placeholder: 'tu@email.com',
      icon: Mail,
      type: 'email',
      hint: 'Si cambiás el email, recibirás un correo de confirmación.',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      placeholder: '+54 9 11 1234-5678',
      icon: Phone,
      type: 'tel',
    },
    {
      key: 'notes',
      label: 'Notas para el entrenador',
      placeholder: 'Objetivos, preferencias, comentarios...',
      icon: MessageSquare,
      multiline: true,
    },
  ]

  return (
    <div
      className="min-h-screen pb-32 pt-5"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Header */}
      <div className="mb-6 flex items-center gap-3 px-4">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) transition-colors hover:bg-(--app-bg) active:bg-(--app-border)"
        >
          <ArrowLeft className="size-4 text-(color:--app-text)" />
        </button>
        <div>
          <h1 className="text-[20px] font-bold text-(color:--app-text)">Información personal</h1>
          <p className="text-[12px] text-(color:--app-text-muted)">Nombre, teléfono y más</p>
        </div>
      </div>

      {/* Card con todos los campos */}
      <div className="mx-4 overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">
        {FIELDS.map(({ key, label, placeholder, icon: Icon, type, multiline, hint }, idx) => (
          <div
            key={key}
            className={`px-4 py-4 ${idx > 0 ? 'border-t border-(color:--app-border-2)' : ''}`}
          >
            {/* Label con ícono */}
            <div className="mb-2 flex items-center gap-1.5">
              <Icon className="size-3.5 text-(color:--app-text-muted)" strokeWidth={2} />
              <label className="text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
                {label}
              </label>
            </div>

            {multiline ? (
              <textarea
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                placeholder={placeholder}
                rows={3}
                className="w-full resize-none rounded-xl border border-(color:--app-border) bg-(--app-bg) px-3 py-2.5 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
              />
            ) : (
              <input
                type={type ?? 'text'}
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                placeholder={placeholder}
                className="h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-3 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
              />
            )}
            {hint && <p className="mt-1.5 text-[11px] text-(color:--app-text-muted)">{hint}</p>}
          </div>
        ))}
      </div>

      {error && (
        <p className="mx-4 mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>
      )}

      {/* Botón guardar — sticky al fondo */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-(color:--app-border) bg-(--app-surface) px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-(color:--app-btn-fg) transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: saved ? '#16a34a' : 'var(--app-btn)',
            }}
          >
            {saved ? (
              <>
                <Check className="size-5" />
                ¡Guardado!
              </>
            ) : saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-(color:--app-btn-fg) border-t-transparent" />
            ) : (
              <>
                <Save className="size-4" strokeWidth={2} />
                Guardar cambios
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
