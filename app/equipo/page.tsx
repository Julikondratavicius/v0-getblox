'use client'

/**
 * /equipo — home del colaborador. Lista los grupos donde es colaborador activo.
 * Cada grupo enlaza al roster de atletas (/equipo/[groupId]).
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { LogOut, Users, ChevronRight, Eye, MessageSquare } from 'lucide-react'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { EquipoLogin } from '@/components/equipo/equipo-login'
import { BloxMark, EQUIPO_BG, EQUIPO_FONT } from '@/components/equipo/brand'
import { UnreadBadge } from '@/components/equipo/unread-badge'

type Collaboration = {
  group_id: string
  group_name: string
  group_color: string
  role: 'viewer' | 'commenter'
  owner_name: string
  unread_comments: number
}

export default function EquipoPage() {
  const { supabase, session, ready } = useEquipoSession()
  const [collabs, setCollabs] = useState<Collaboration[] | null>(null)

  const loadCollabs = useCallback(async () => {
    const { data } = await supabase.rpc('get_my_collaborations')
    setCollabs((data as Collaboration[] | null) ?? [])
  }, [supabase])

  useEffect(() => {
    if (session?.user) void loadCollabs()
    else setCollabs(null)
  }, [session, loadCollabs])

  async function handleLogout() {
    await supabase.auth.signOut()
    setCollabs(null)
  }

  // Cargando sesión
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  // Sin sesión → login
  if (!session?.user) {
    return (
      <div style={EQUIPO_BG} className="min-h-screen">
        <EquipoLogin supabase={supabase} />
      </div>
    )
  }

  // Cargando colaboraciones
  if (collabs === null) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fafaf8]" style={EQUIPO_FONT}>
      {/* Header */}
      <div className="relative overflow-hidden px-5 pb-7" style={{ ...EQUIPO_BG, paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.12), transparent)' }} />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BloxMark size={36} />
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-black tracking-tight text-white">BLOX</span>
              <span className="rounded-full bg-[#72e0a0]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#72e0a0]">Equipo</span>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/15">
            <LogOut className="size-3.5" /> Salir
          </button>
        </div>
        <h1 className="relative mt-5 text-[30px] font-black leading-tight text-white">Tus grupos</h1>
        <p className="mt-1 text-[14px] text-white/55">Equipos donde colaborás.</p>
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-5">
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
              <Link
                key={c.group_id}
                href={`/equipo/${c.group_id}`}
                className="group overflow-hidden rounded-2xl border border-[#edece7] bg-white transition-all hover:border-[#c8ecd8] hover:shadow-md"
              >
                <div className="h-1.5 w-full" style={{ background: c.group_color }} />
                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-[16px] font-black text-white" style={{ background: c.group_color }}>
                    {c.group_name.trim()[0]?.toUpperCase() ?? '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[16px] font-black text-[#302f2b]">{c.group_name}</p>
                      {c.unread_comments > 0 && <UnreadBadge count={c.unread_comments} />}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#8f8e8b]">
                      <span className="truncate">Invitado por {c.owner_name || 'tu entrenador'}</span>
                      <span className="text-[#d4d4cf]">·</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#2a6b4a]">
                        {c.role === 'commenter' ? <MessageSquare className="size-3" /> : <Eye className="size-3" />}
                        {c.role === 'commenter' ? 'Comentarios' : 'Vista'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-[#c1c0bb] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2a6b4a]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
