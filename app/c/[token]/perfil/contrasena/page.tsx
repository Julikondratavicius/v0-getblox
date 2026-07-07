'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { IconArrowLeft as ArrowLeft, IconCheck as Check, IconEye as Eye, IconEyeOff as EyeOff, IconLock as Lock } from '@tabler/icons-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

export default function EditarContrasenaPage() {
  const router = useRouter()
  const params = useParams<{ token: string }>()
  const { state, supabase } = useStudentProfile(params.token)

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNext, setShowNext] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  const dirty = next.length >= 6 && next === confirm
  // state ya está estrechado a 'ready' acá; lo capturamos para que el closure de
  // handleSave conserve el tipo (TS no propaga el narrowing dentro de la función).
  const userEmail = state.user.email ?? ''

  async function handleSave() {
    if (!dirty || saving) return
    setError(null)

    if (next !== confirm) {
      setError('Las contraseñas no coinciden')
      return
    }
    if (next.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setSaving(true)

    try {
      // Verificar contraseña actual re-autenticando
      const { error: reAuthErr } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: current,
      })

      if (reAuthErr) {
        setError('La contraseña actual es incorrecta')
        setSaving(false)
        return
      }

      // Actualizar contraseña
      const { error: updateErr } = await supabase.auth.updateUser({ password: next })
      if (updateErr) throw updateErr

      setSaved(true)
      setCurrent('')
      setNext('')
      setConfirm('')
      setTimeout(() => setSaved(false), 3000)
    } catch {
      setError('No se pudo cambiar la contraseña. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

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
          <h1 className="text-[20px] font-bold text-(color:--app-text)">Privacidad y datos</h1>
          <p className="text-[12px] text-(color:--app-text-muted)">Cambiar contraseña</p>
        </div>
      </div>

      {saved && (
        <div className="mx-4 mb-5 flex items-center gap-2 rounded-xl bg-(--app-accent-soft) px-4 py-3">
          <Check className="size-4 shrink-0 text-(color:--app-accent-fg)" />
          <p className="text-[13px] font-semibold text-(color:--app-accent-fg)">
            Contraseña actualizada correctamente
          </p>
        </div>
      )}

      {/* Card con los campos de contraseña */}
      <div className="mx-4 overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">

        {/* Contraseña actual */}
        <div className="px-4 py-4">
          <div className="mb-2 flex items-center gap-1.5">
            <Lock className="size-3.5 text-(color:--app-text-muted)" strokeWidth={2} />
            <label className="text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
              Contraseña actual
            </label>
          </div>
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              value={current}
              onChange={(e) => { setCurrent(e.target.value); setError(null) }}
              placeholder="Tu contraseña actual"
              autoComplete="current-password"
              className="h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-3 pr-11 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)"
            >
              {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {/* Nueva contraseña */}
        <div className="border-t border-(color:--app-border-2) px-4 py-4">
          <div className="mb-2 flex items-center gap-1.5">
            <Lock className="size-3.5 text-(color:--app-text-muted)" strokeWidth={2} />
            <label className="text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
              Nueva contraseña
            </label>
          </div>
          <div className="relative">
            <input
              type={showNext ? 'text' : 'password'}
              value={next}
              onChange={(e) => { setNext(e.target.value); setError(null) }}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              className="h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-3 pr-11 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
            />
            <button
              type="button"
              onClick={() => setShowNext(!showNext)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)"
            >
              {showNext ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          {/* Barra de fortaleza */}
          {next.length > 0 && (
            <div className="mt-2.5 flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      next.length >= i * 3
                        ? i <= 1
                          ? '#e04a6b'
                          : i <= 2
                            ? '#d4a024'
                            : i <= 3
                              ? '#5dba84'
                              : 'var(--app-accent)'
                        : 'var(--app-border)',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Confirmar contraseña */}
        <div className="border-t border-(color:--app-border-2) px-4 py-4">
          <div className="mb-2 flex items-center gap-1.5">
            <Lock className="size-3.5 text-(color:--app-text-muted)" strokeWidth={2} />
            <label className="text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
              Confirmar nueva contraseña
            </label>
          </div>
          <input
            type="password"
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setError(null) }}
            placeholder="Repetí la nueva contraseña"
            autoComplete="new-password"
            className={`h-11 w-full rounded-xl border px-3 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:outline-none focus:ring-1 ${
              confirm.length > 0 && next !== confirm
                ? 'border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-200'
                : 'border-(color:--app-border) bg-(--app-bg) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:ring-(--app-accent)'
            }`}
          />
          {confirm.length > 0 && next !== confirm && (
            <p className="mt-1.5 text-[11px] text-red-500">Las contraseñas no coinciden</p>
          )}
          {confirm.length > 0 && next === confirm && next.length >= 6 && (
            <p className="mt-1.5 text-[11px] text-(color:--app-accent-fg)">✓ Las contraseñas coinciden</p>
          )}
        </div>
      </div>

      {error && (
        <p className="mx-4 mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>
      )}

      {/* Nota de seguridad */}
      <div className="mx-4 mt-4 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-4 py-3">
        <p className="text-[12px] text-(color:--app-text-muted) leading-relaxed">
          Usamos Supabase Auth para proteger tu cuenta.
        </p>
      </div>

      {/* CTA sticky */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-(color:--app-border) bg-(--app-surface) px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || !current || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-(color:--app-btn-fg) transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ backgroundColor: 'var(--app-btn)' }}
          >
            {saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'Cambiar contraseña'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
