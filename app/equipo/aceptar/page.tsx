'use client'

/**
 * /equipo/aceptar — el colaborador invitado crea su acceso y queda vinculado
 * al grupo. Reusa el patrón de captura de hash de /auth/set-password.
 */

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

// Capturar el hash ANTES de que Supabase lo limpie (corre al cargar el módulo).
const INITIAL_HASH = typeof window !== 'undefined' ? window.location.hash : ''

const BG = {
  background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
} as const

function AceptarInner() {
  const router = useRouter()
  const params = useSearchParams()
  const inviteToken = params.get('token')

  const [ready, setReady]       = useState(false)
  const [expired, setExpired]   = useState(false)
  const [groupName, setGroupName] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState<string | null>(null)

  const supabase = createBrowserSupabase()

  useEffect(() => {
    if (INITIAL_HASH.includes('error=access_denied') || INITIAL_HASH.includes('otp_expired')) {
      setExpired(true)
      return
    }

    const hashParams   = new URLSearchParams(INITIAL_HASH.replace(/^#/, ''))
    const accessToken  = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')

    async function vincular() {
      // Aceptar la invitación (link user_id al grupo) y traer el nombre del grupo
      if (inviteToken) {
        const { data } = await supabase.rpc('accept_collaborator_invite', { p_token: inviteToken })
        const row = Array.isArray(data) ? data[0] : data
        if (row?.group_name) setGroupName(row.group_name as string)
      }
      setReady(true)
    }

    if (accessToken && refreshToken) {
      void supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ data: { session }, error: e }) => {
          if (e || !session) { setExpired(true); return }
          void vincular()
        })
      return
    }

    // Sin tokens en hash → quizá ya hay sesión
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) void vincular()
      else {
        const timeout = setTimeout(() => setExpired(true), 8000)
        return () => clearTimeout(timeout)
      }
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return }
    setSaving(true)
    setError(null)
    const { error: upErr } = await supabase.auth.updateUser({ password })
    if (upErr) { setError('No se pudo guardar la contraseña. Intentá de nuevo.'); setSaving(false); return }
    router.replace('/equipo')
  }

  if (expired) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-5" style={BG}>
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#fff7ed]">
            <span className="text-3xl">⏰</span>
          </div>
          <p className="text-[20px] font-bold text-[#302f2b]">Este link venció</p>
          <p className="mt-2 text-[14px] leading-relaxed text-[#8f8e8b]">
            Pedile a quien te invitó que te reenvíe la invitación al equipo.
          </p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4" style={BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Verificando tu invitación…</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-12" style={BG}>
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-2xl">🤝</div>
          <p className="text-[24px] font-bold text-white">Sumate al equipo</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
            {groupName
              ? <>Te invitaron a colaborar en <span className="font-bold text-white">{groupName}</span>.<br />Creá tu acceso para entrar.</>
              : <>Creá tu acceso para entrar al equipo.</>}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Contraseña</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null) }}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                  className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]">
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Confirmar contraseña</label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(null) }}
                placeholder="Repetí la contraseña"
                autoComplete="new-password"
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving || !password || !confirm}
              className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
            >
              {saving ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Entrar al equipo →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default function AceptarPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center" style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)' }}><div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" /></div>}>
      <AceptarInner />
    </Suspense>
  )
}
