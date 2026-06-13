'use client'

/**
 * /equipo/[groupId] — roster de atletas del grupo (vista del colaborador).
 * Read-only, scopeado vía RPC get_collaborator_roster (valida colaboración).
 */

import { useCallback, useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Users, ChevronRight, Eye, MessageSquare, Dumbbell, Clock } from 'lucide-react'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { EquipoLogin } from '@/components/equipo/equipo-login'
import { BloxMark, EQUIPO_BG, EQUIPO_FONT } from '@/components/equipo/brand'
import { UnreadBadge } from '@/components/equipo/unread-badge'
import { GroupActivityFeed } from '@/components/equipo/group-activity-feed'
import { initials, formatRelative } from '@/lib/equipo/format'

type RosterRow = {
  client_id: string
  name: string
  avatar_url: string | null
  current_routine_name: string | null
  last_session_at: string | null
  sessions_28: number
  total_sessions: number
  training_days: number
  total_comments: number
  unread_comments: number
}

type GroupMeta = { group_name: string; group_color: string; role: 'viewer' | 'commenter'; owner_name: string }
type Tab = 'atletas' | 'actividad'

export default function GroupRosterPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params)
  const router = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const [meta, setMeta] = useState<GroupMeta | null>(null)
  const [roster, setRoster] = useState<RosterRow[] | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [tab, setTab] = useState<Tab>('atletas')

  const loadRoster = useCallback(async () => {
    const { data } = await supabase.rpc('get_collaborator_roster', { p_group_id: groupId })
    setRoster((data as RosterRow[] | null) ?? [])
  }, [supabase, groupId])

  const load = useCallback(async () => {
    // Meta del grupo (valida que soy colaborador) desde get_my_collaborations
    const { data: collabs } = await supabase.rpc('get_my_collaborations')
    const mine = ((collabs as (GroupMeta & { group_id: string })[] | null) ?? [])
      .find((c) => c.group_id === groupId)
    if (!mine) { setNotFound(true); return }
    setMeta({ group_name: mine.group_name, group_color: mine.group_color, role: mine.role, owner_name: mine.owner_name })
    await loadRoster()
  }, [supabase, groupId, loadRoster])

  useEffect(() => {
    if (session?.user) void load()
  }, [session, load])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div style={EQUIPO_BG} className="min-h-screen">
        <EquipoLogin supabase={supabase} redirectPath={`/equipo/${groupId}`} />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center" style={EQUIPO_BG}>
        <div className="flex size-14 items-center justify-center rounded-2xl bg-white/10"><Users className="size-7 text-white/70" /></div>
        <div>
          <p className="text-[18px] font-bold text-white">No tenés acceso a este grupo</p>
          <p className="mt-1 text-[14px] text-white/55">Quizá la invitación fue revocada.</p>
        </div>
        <Link href="/equipo" className="rounded-xl bg-white/10 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/15">
          Volver a mis grupos
        </Link>
      </div>
    )
  }

  if (roster === null || meta === null) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  const isCommenter = meta.role === 'commenter'
  const totalUnread = roster.reduce((sum, a) => sum + (a.unread_comments ?? 0), 0)

  return (
    <div className="min-h-screen bg-[#fafaf8]" style={EQUIPO_FONT}>
      {/* Header */}
      <div className="relative overflow-hidden px-5 pb-7" style={{ ...EQUIPO_BG, paddingTop: 'max(28px, env(safe-area-inset-top, 28px))' }}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.12), transparent)' }} />
        <div className="relative flex items-center justify-between">
          <button onClick={() => router.push('/equipo')} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/15">
            <ArrowLeft className="size-3.5" /> Grupos
          </button>
          <div className="flex items-center gap-1.5">
            <BloxMark size={30} />
            <span className="text-[13px] font-black tracking-tight text-white">BLOX</span>
          </div>
        </div>

        <div className="relative mt-5 flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-[18px] font-black text-white shadow-sm" style={{ background: meta.group_color }}>
            {meta.group_name.trim()[0]?.toUpperCase() ?? '?'}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[26px] font-black leading-tight text-white">{meta.group_name}</h1>
            <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-white/55">
              <span className="inline-flex items-center gap-1 font-semibold text-[#72e0a0]">
                {isCommenter ? <MessageSquare className="size-3" /> : <Eye className="size-3" />}
                {isCommenter ? 'Comentarios' : 'Vista'}
              </span>
              <span className="text-white/30">·</span>
              <span>{roster.length} {roster.length === 1 ? 'atleta' : 'atletas'}</span>
            </div>
          </div>
        </div>

        {/* Tabs Atletas / Actividad */}
        <div className="relative mt-5 flex gap-1 rounded-2xl bg-white/10 p-1">
          <button
            onClick={() => setTab('atletas')}
            className={`flex-1 rounded-xl px-3 py-2 text-[13px] font-bold transition-colors ${tab === 'atletas' ? 'bg-white text-[#1a3829]' : 'text-white/70 hover:text-white'}`}
          >
            Atletas
          </button>
          <button
            onClick={() => setTab('actividad')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-bold transition-colors ${tab === 'actividad' ? 'bg-white text-[#1a3829]' : 'text-white/70 hover:text-white'}`}
          >
            Actividad
            {totalUnread > 0 && (
              <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${tab === 'actividad' ? 'bg-[#2a6b4a] text-white' : 'bg-[#72e0a0] text-[#0c1e14]'}`}>
                {totalUnread}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div className="mx-auto max-w-2xl px-4 pt-5">
        {tab === 'actividad' ? (
          <GroupActivityFeed
            supabase={supabase}
            groupId={groupId}
            currentUserId={session.user.id}
            onRead={loadRoster}
          />
        ) : roster.length === 0 ? (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <Users className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <p className="text-[15px] font-bold text-[#302f2b]">Este grupo no tiene atletas todavía</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">Cuando el coach agregue atletas, los vas a ver acá.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {roster.map((a) => (
              <Link
                key={a.client_id}
                href={`/equipo/${groupId}/atleta/${a.client_id}`}
                className="group flex items-center gap-3 rounded-2xl border border-[#edece7] bg-white px-4 py-3.5 transition-all hover:border-[#c8ecd8] hover:shadow-md"
              >
                {a.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.avatar_url} alt={a.name} className="size-12 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-[15px] font-black text-[#2a6b4a]" style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
                    {initials(a.name)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-black text-[#302f2b]">{a.name}</p>
                    <UnreadBadge count={a.unread_comments} total={a.total_comments} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#8f8e8b]">
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="size-3 shrink-0" />
                      {a.current_routine_name ?? 'Sin rutina'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3 shrink-0" />
                      {formatRelative(a.last_session_at)}
                    </span>
                  </div>
                </div>
                {/* Mini badge de actividad 4 sem */}
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-[15px] font-black leading-none text-[#2a6b4a]">{a.sessions_28}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#c1c0bb]">4 sem</span>
                </div>
                <ChevronRight className="size-5 shrink-0 text-[#c1c0bb] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2a6b4a]" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
