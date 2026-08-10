'use client'

/**
 * /equipo/aceptar — landing de invitación al equipo.
 *
 * Personalizada: muestra branding BLOX, quién te invitó, a qué grupo y con qué
 * rol, y qué vas a poder hacer. El colaborador llega ya autenticado (el magic
 * link de la invitación trae tokens en el hash). Acá:
 *   1. Vincula la invitación al usuario (accept_collaborator_invite).
 *   2. Ofrece crear una contraseña (OPCIONAL — también puede entrar luego con
 *      Google o un link a su mail).
 */

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { IconEye as Eye, IconEyeOff as EyeOff, IconEye as EyeIcon, IconMessage as MessageSquare, IconCheck as Check } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { BloxTeamLockup, EQUIPO_BG } from '@/components/equipo/brand'

// Capturar el hash ANTES de que Supabase lo limpie (corre al cargar el módulo).
const INITIAL_HASH = typeof window !== 'undefined' ? window.location.hash : ''

type InviteInfo = {
  group_name: string
  group_color: string
  coach_name: string
  role: 'viewer' | 'commenter'
  status: string
}

function AceptarInner() {
  const router = useRouter()
  const params = useSearchParams()
  const inviteToken = params.get('token')

  const [supabase] = useState(() => createBrowserSupabase())
  const [ready, setReady]       = useState(false)
  const [expired, setExpired]   = useState(false)
  const [info, setInfo]         = useState<InviteInfo | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState<string | null>(null)

  useEffect(() => {
    if (INITIAL_HASH.includes('error=access_denied') || INITIAL_HASH.includes('otp_expired')) {
      setExpired(true)
      return
    }

    const hashParams   = new URLSearchParams(INITIAL_HASH.replace(/^#/, ''))
    const accessToken  = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')

    async function vincular() {
      if (inviteToken) {
        // Info de la invitación (para personalizar) — anon-callable
        const { data: infoData } = await supabase.rpc('get_invite_info', { p_token: inviteToken })
        const infoRow = Array.isArray(infoData) ? infoData[0] : infoData
        if (infoRow) setInfo(infoRow as InviteInfo)

        // Vincular al usuario logueado
        await supabase.rpc('accept_collaborator_invite', { p_token: inviteToken })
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
      else setTimeout(() => setExpired(true), 8000)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Contraseña opcional: si la dejó vacía, entra directo.
    if (!password && !confirm) {
      router.replace('/equipo')
      return
    }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres.'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return }
    setSaving(true)
    setError(null)
    const { error: upErr } = await supabase.auth.updateUser({ password })
    if (upErr) { setError('No se pudo guardar la contraseña. Intentá de nuevo.'); setSaving(false); return }
    router.replace('/equipo')
  }

  function skip() {
    router.replace('/equipo')
  }

  if (expired) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-5" style={EQUIPO_BG}>
        <div className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#fff7ed]">
            <span className="text-3xl">⏰</span>
          </div>
          <p className="text-[20px] font-bold text-[#0A0A0A]">Este link venció</p>
          <p className="mt-2 text-[14px] leading-relaxed text-[#525252]">
            Pedile a quien te invitó que te reenvíe la invitación al equipo.
          </p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Verificando tu invitación…</p>
      </div>
    )
  }

  const who = info?.coach_name?.trim() || 'Tu entrenador'
  const isCommenter = info?.role === 'commenter'
  const inputCls =
    'h-11 w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 text-[14px] text-[#0A0A0A] placeholder:text-[#525252] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-12" style={EQUIPO_BG}>
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <BloxTeamLockup />
        </div>

        {/* Hero personalizado */}
        <div className="mb-4 overflow-hidden rounded-3xl bg-white shadow-xl shadow-black/10">
          <div className="h-1.5 w-full" style={{ background: info?.group_color ?? '#2a6b4a' }} />
          <div className="px-6 pt-6 text-center">
            <p className="text-[13px] font-semibold text-[#525252]">
              <span className="font-bold text-[#0A0A0A]">{who}</span> te invitó a colaborar en
            </p>
            <p className="mt-1 text-[24px] font-black leading-tight text-[#0A0A0A]">
              {info?.group_name ?? 'tu equipo'}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#f0f9f4] px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a]">
              {isCommenter ? <MessageSquare className="size-3.5" /> : <EyeIcon className="size-3.5" />}
              {isCommenter ? 'Podés ver y comentar' : 'Acceso de solo lectura'}
            </div>
            <p className="mx-auto mt-3 max-w-[15rem] text-[13px] leading-relaxed text-[#525252]">
              {isCommenter
                ? 'Vas a poder ver el progreso de los atletas del grupo y dejar comentarios.'
                : 'Vas a poder ver el progreso y las rutinas de los atletas del grupo.'}
            </p>
          </div>

          {/* Contraseña opcional */}
          <form onSubmit={handleSubmit} className="px-6 pb-6 pt-5">
            <p className="mb-2 text-[12px] font-semibold text-[#0A0A0A]">
              Creá una contraseña <span className="font-normal text-[#a8a7a3]">(opcional)</span>
            </p>
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null) }}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                  className={`${inputCls} pr-11`}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525252]">
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <input
                  type={showPass ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(null) }}
                  placeholder="Repetí la contraseña"
                  autoComplete="new-password"
                  className={inputCls}
                />
              )}
            </div>
            {error && <p className="mt-2 rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-mint)] text-[15px] font-bold text-[var(--color-on-mint)] transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {saving ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : (
                <><Check className="size-4" /> Entrar al equipo</>
              )}
            </button>
            {password.length === 0 && (
              <button
                type="button"
                onClick={skip}
                className="mt-2.5 w-full text-center text-[12px] text-[#525252] hover:text-[#0A0A0A]"
              >
                Prefiero entrar con Google o un link la próxima vez
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}

export default function AceptarPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}><div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" /></div>}>
      <AceptarInner />
    </Suspense>
  )
}
