'use client'

import { useState } from 'react'
import { IconLogout as LogOut, IconLogin as LogIn, IconUsers as Users, IconSearch as Search, IconChevronRight as ChevronRight, IconBarbell as Dumbbell } from '@tabler/icons-react'
type Props = {
  userName: string | null
  onSignOut: () => void
}

export function CoachlessDashboard({ userName, onSignOut }: Props) {
  const [showJoin, setShowJoin]     = useState(false)
  const [joinCode, setJoinCode]     = useState('')
  const [joining, setJoining]       = useState(false)
  const [joinMsg, setJoinMsg]       = useState<string | null>(null)
  const [joinIsError, setJoinIsError] = useState(false)

  const firstName = userName?.split(/\s+/)[0] ?? 'Atleta'

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    if (!joinCode.trim()) return
    setJoining(true)
    setJoinMsg(null)
    // TODO: cuando exista la tabla routine_invites, implementar aquí
    await new Promise(r => setTimeout(r, 600))
    setJoinIsError(true)
    setJoinMsg('Función disponible muy pronto. Por ahora pedile el link directo a tu entrenador.')
    setJoining(false)
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: 'var(--app-bg)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* ── Hero (light) ──────────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-8"
        style={{ paddingTop: 'max(32px, env(safe-area-inset-top, 32px))' }}
      >
        <div className="flex items-start justify-between">
          <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-accent-fg)">BLOX</p>
          <button
            onClick={onSignOut}
            className="flex size-8 items-center justify-center rounded-full text-(color:--app-text-faint) transition-colors hover:text-(color:--app-text-soft) active:bg-(--app-surface-4)"
            aria-label="Cerrar sesión"
          >
            <LogOut className="size-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-3">
          <h1 className="text-[34px] font-black leading-none tracking-tight text-(color:--app-text)">
            {firstName}
          </h1>
          <p className="mt-2 text-[14px] text-(color:--app-text-muted)">Bienvenido a BLOX</p>
        </div>
      </div>

      {/* ── Contenido ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 px-4 pb-10 pt-4">

        {/* Sin entrenador — info card */}
        <div className="rounded-lg border border-(color:--app-border) bg-(--app-surface) px-5 py-7 text-center">
          <div
            className="mx-auto mb-3 flex size-12 items-center justify-center rounded-lg"
            style={{ background: 'var(--app-accent-soft)' }}
          >
            <Dumbbell className="size-6 text-(color:--app-accent-fg)" strokeWidth={1.75} />
          </div>
          <p className="text-[15px] font-bold text-(color:--app-text)">Todavía no tenés entrenador</p>
          <p className="mt-1.5 max-w-[260px] mx-auto text-[13px] leading-relaxed text-(color:--app-text-muted)">
            Para ver tu plan necesitás que un coach te asigne una rutina, o podés buscar uno en el marketplace.
          </p>
        </div>

        {/* Marketplace de coaches */}
        <div
          className="overflow-hidden rounded-lg"
          style={{ background: '#1a3829' }}
        >
          <div className="px-5 py-5">
            <span className="inline-block rounded-full bg-[#72e0a0]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#72e0a0]">
              Próximamente
            </span>
            <p className="mt-2 text-[17px] font-black text-white">Marketplace de coaches</p>
            <p className="mt-1 text-[13px] leading-relaxed text-white/50">
              Explorá coaches verificados de BLOX, mirá sus especialidades y planes, y conectate directamente.
            </p>
            <button
              disabled
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-6 text-[14px] font-semibold text-white/40 cursor-not-allowed"
            >
              <Search className="size-4" />
              Explorar coaches
            </button>
          </div>
        </div>

        {/* Unirme a una rutina */}
        <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">
          <button
            onClick={() => { setShowJoin(v => !v); setJoinMsg(null) }}
            className="flex w-full items-center gap-3 px-5 py-4 transition-colors active:bg-(--app-surface-2)"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
              <Users className="size-5 text-blue-500" strokeWidth={1.75} />
            </div>
            <div className="flex-1 text-left">
              <p className="text-[14px] font-semibold text-(color:--app-text)">Unirme a una rutina</p>
              <p className="text-[12px] text-(color:--app-text-muted)">Tengo un código de invitación</p>
            </div>
            <ChevronRight
              className="size-4 shrink-0 text-(color:--app-text-faint) transition-transform duration-200"
              style={{ transform: showJoin ? 'rotate(90deg)' : 'none' }}
            />
          </button>

          {showJoin && (
            <div className="border-t border-(color:--app-border-2) px-5 pb-5 pt-4">
              <form onSubmit={handleJoin} className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">
                    Código de invitación
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={e => { setJoinCode(e.target.value.toUpperCase()); setJoinMsg(null) }}
                    placeholder="Ej: ABC-1234"
                    className="h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 text-[14px] font-semibold tracking-widest text-(color:--app-text) placeholder:font-normal placeholder:text-(color:--app-text-muted) placeholder:tracking-normal focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                  />
                </div>
                {joinMsg && (
                  <p className={`rounded-xl px-4 py-2.5 text-[13px] ${joinIsError ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'}`}>
                    {joinMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={!joinCode.trim() || joining}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[14px] font-bold text-(color:--app-btn-fg) disabled:opacity-50"
                  style={{ background: 'var(--app-btn)' }}
                >
                  {joining
                    ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    : (<><LogIn className="size-4" strokeWidth={2} /> Unirme</>)}
                </button>
              </form>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
