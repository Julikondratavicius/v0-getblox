'use client'

/**
 * /equipo — vista del colaborador. F1: muestra los grupos donde es colaborador
 * activo, con un placeholder (la vista real del roster es F2).
 */

import { useCallback, useEffect, useState } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { Eye, EyeOff, LogOut, Users, Lock } from 'lucide-react'

type Collaboration = {
  group_id: string
  group_name: string
  group_color: string
  role: 'viewer' | 'commenter'
  owner_name: string
}

const BG = {
  background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
} as const

export default function EquipoPage() {
  const [supabase] = useState(() => createBrowserSupabase())
  const [phase, setPhase] = useState<'loading' | 'login' | 'ready'>('loading')
  const [collabs, setCollabs] = useState<Collaboration[]>([])

  // Login state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [signing, setSigning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCollabs = useCallback(async () => {
    const { data } = await supabase.rpc('get_my_collaborations')
    setCollabs((data as Collaboration[] | null) ?? [])
    setPhase('ready')
  }, [supabase])

  useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) void loadCollabs()
      else setPhase('login')
    })
  }, [supabase, loadCollabs])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (signing) return
    setSigning(true)
    setError(null)
    const { error: e2 } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (e2) { setError('Email o contraseña incorrectos.'); setSigning(false); return }
    await loadCollabs()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setPhase('login')
    setCollabs([])
  }

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center" style={BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  if (phase === 'login') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4" style={BG}>
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-2xl">🤝</div>
            <p className="text-[22px] font-bold text-white">Equipo BLOX</p>
            <p className="mt-1 text-[14px] text-white/60">Ingresá para ver tu equipo.</p>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <form onSubmit={handleLogin} className="flex flex-col gap-3">
              <input
                type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }}
                placeholder="tu@email.com" autoComplete="email" required
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(null) }}
                  placeholder="Contraseña" autoComplete="current-password" required
                  className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]">
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {error && <p className="text-[13px] text-red-600">{error}</p>}
              <button type="submit" disabled={signing} className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60">
                {signing ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Ingresar'}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // ── ready ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#fafaf8]" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      {/* Header */}
      <div className="relative overflow-hidden px-5 pb-7" style={{ ...BG, paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.12), transparent)' }} />
        <div className="relative flex items-center justify-between">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-white/40">Equipo</p>
          <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/15">
            <LogOut className="size-3.5" /> Salir
          </button>
        </div>
        <h1 className="relative mt-2 text-[30px] font-black leading-tight text-white">Tus grupos</h1>
      </div>

      <div className="px-4 pt-5">
        {collabs.length === 0 ? (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <Users className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <p className="text-[15px] font-bold text-[#302f2b]">Todavía no tenés grupos</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">Cuando te inviten a colaborar, los vas a ver acá.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {collabs.map((c) => (
              <div key={c.group_id} className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
                <div className="h-1.5 w-full" style={{ background: c.group_color }} />
                <div className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-[16px] font-black text-white" style={{ background: c.group_color }}>
                      {c.group_name.trim()[0]?.toUpperCase() ?? '?'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-black text-[#302f2b]">{c.group_name}</p>
                      <p className="truncate text-[12px] text-[#8f8e8b]">
                        Invitado por {c.owner_name || 'tu entrenador'} · {c.role === 'commenter' ? 'Comentarios' : 'Vista'}
                      </p>
                    </div>
                  </div>
                  {/* Placeholder F1: el roster real llega en F2 */}
                  <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-[#fafaf8] px-3.5 py-3">
                    <Lock className="size-4 shrink-0 text-[#8f8e8b]" />
                    <p className="text-[12px] leading-snug text-[#8f8e8b]">
                      Pronto vas a ver y comentar a los atletas de este grupo.
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
