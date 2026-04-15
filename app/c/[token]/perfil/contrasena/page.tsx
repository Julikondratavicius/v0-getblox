'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

export default function EditarContrasenaPage() {
  const router = useRouter()
  const { state, supabase } = useStudentProfile()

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

  const dirty = next.length >= 6 && next === confirm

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
        email: state.user.email ?? '',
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
    <div className="min-h-screen px-4 pb-32 pt-5">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#edece7] bg-white transition-colors hover:bg-[#fafaf8]"
        >
          <ArrowLeft className="size-4 text-[#302f2b]" />
        </button>
        <div>
          <h1 className="text-[20px] font-bold text-[#302f2b]">Editar contraseña</h1>
          <p className="text-[12px] text-[#8f8e8b]">Mínimo 6 caracteres</p>
        </div>
      </div>

      {saved && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-[#f0f9f4] px-4 py-3">
          <Check className="size-4 shrink-0 text-[#2a6b4a]" />
          <p className="text-[13px] font-semibold text-[#2a6b4a]">
            Contraseña actualizada correctamente
          </p>
        </div>
      )}

      <div className="space-y-4">
        {/* Contraseña actual */}
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#302f2b]">
            Contraseña actual
          </label>
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              value={current}
              onChange={(e) => { setCurrent(e.target.value); setError(null) }}
              placeholder="Tu contraseña actual"
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-[#edece7] bg-white px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]"
            >
              {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {/* Nueva contraseña */}
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#302f2b]">
            Nueva contraseña
          </label>
          <div className="relative">
            <input
              type={showNext ? 'text' : 'password'}
              value={next}
              onChange={(e) => { setNext(e.target.value); setError(null) }}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              className="h-12 w-full rounded-xl border border-[#edece7] bg-white px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
            <button
              type="button"
              onClick={() => setShowNext(!showNext)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]"
            >
              {showNext ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          {/* Barra de fortaleza */}
          {next.length > 0 && (
            <div className="mt-2 flex gap-1">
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
                              : '#2a6b4a'
                        : '#edece7',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Confirmar */}
        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[#302f2b]">
            Confirmar nueva contraseña
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setError(null) }}
            placeholder="Repetí la nueva contraseña"
            autoComplete="new-password"
            className={`h-12 w-full rounded-xl border px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:outline-none focus:ring-1 ${
              confirm.length > 0 && next !== confirm
                ? 'border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-200'
                : 'border-[#edece7] bg-white focus:border-[#2a6b4a] focus:ring-[#2a6b4a]'
            }`}
          />
          {confirm.length > 0 && next !== confirm && (
            <p className="mt-1 text-[11px] text-red-500">Las contraseñas no coinciden</p>
          )}
          {confirm.length > 0 && next === confirm && next.length >= 6 && (
            <p className="mt-1 text-[11px] text-[#2a6b4a]">✓ Las contraseñas coinciden</p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>
      )}

      {/* CTA sticky */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || !current || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ backgroundColor: '#2a6b4a' }}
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
