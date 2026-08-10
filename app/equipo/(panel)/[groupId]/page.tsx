'use client'

/**
 * /equipo/[groupId] — roster de atletas del grupo (vista del colaborador).
 * Read-only, scopeado vía RPC get_collaborator_roster. Dentro del shell admin.
 */

import { useCallback, useEffect, useState, use } from 'react'
import Link from 'next/link'
import { IconUsers as Users, IconChevronRight as ChevronRight, IconEye as Eye, IconMessage as MessageSquare, IconBarbell as Dumbbell, IconClock as Clock } from '@tabler/icons-react'
import { useEquipoCtx } from '@/components/equipo/equipo-session-context'
import { EquipoPageHeader } from '@/components/equipo/equipo-shell'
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
  const { supabase, session } = useEquipoCtx()

  const [meta, setMeta] = useState<GroupMeta | null>(null)
  const [roster, setRoster] = useState<RosterRow[] | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [tab, setTab] = useState<Tab>('atletas')

  const loadRoster = useCallback(async () => {
    const { data } = await supabase.rpc('get_collaborator_roster', { p_group_id: groupId })
    setRoster((data as RosterRow[] | null) ?? [])
  }, [supabase, groupId])

  const load = useCallback(async () => {
    const { data: collabs } = await supabase.rpc('get_my_collaborations')
    const mine = ((collabs as (GroupMeta & { group_id: string })[] | null) ?? []).find((c) => c.group_id === groupId)
    if (!mine) { setNotFound(true); return }
    setMeta({ group_name: mine.group_name, group_color: mine.group_color, role: mine.role, owner_name: mine.owner_name })
    await loadRoster()
  }, [supabase, groupId, loadRoster])

  useEffect(() => { void load() }, [load])

  if (notFound) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]"><Users className="size-7 text-[#2a6b4a]" /></div>
        <div>
          <p className="text-[17px] font-bold text-[#0A0A0A]">No tenés acceso a este grupo</p>
          <p className="mt-1 text-[14px] text-[#525252]">Quizá la invitación fue revocada.</p>
        </div>
        <Link href="/equipo" className="rounded-xl bg-[var(--color-mint)] px-5 py-2.5 text-[14px] font-semibold text-[var(--color-on-mint)]">Volver a mis grupos</Link>
      </div>
    )
  }

  if (roster === null || meta === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E5E5E5] border-t-[#2a6b4a]" />
      </div>
    )
  }

  const isCommenter = meta.role === 'commenter'
  const totalUnread = roster.reduce((sum, a) => sum + (a.unread_comments ?? 0), 0)

  return (
    <div>
      <EquipoPageHeader
        title={meta.group_name}
        subtitle={`${isCommenter ? 'Comentarios' : 'Vista'} · ${roster.length} ${roster.length === 1 ? 'atleta' : 'atletas'}`}
        back={{ href: '/equipo', label: 'Grupos' }}
      />

      <div className="mx-auto max-w-2xl px-4 py-5 md:px-6">
        {/* Tabs */}
        <div className="mb-5 flex gap-1 rounded-2xl bg-[#f3f3ef] p-1">
          <button onClick={() => setTab('atletas')} className={`flex-1 rounded-xl px-3 py-2 text-[13px] font-bold transition-colors ${tab === 'atletas' ? 'bg-white text-[#1a3829] shadow-sm' : 'text-[#525252] hover:text-[#0A0A0A]'}`}>
            Atletas
          </button>
          <button onClick={() => setTab('actividad')} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-bold transition-colors ${tab === 'actividad' ? 'bg-white text-[#1a3829] shadow-sm' : 'text-[#525252] hover:text-[#0A0A0A]'}`}>
            Actividad
            {totalUnread > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-mint)] px-1.5 text-[11px] font-bold text-[var(--color-on-mint)]">{totalUnread}</span>
            )}
          </button>
        </div>

        {tab === 'actividad' ? (
          <GroupActivityFeed supabase={supabase} groupId={groupId} currentUserId={session.user.id} onRead={loadRoster} />
        ) : roster.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E5E5] bg-white px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4]"><Users className="size-6 text-[#2a6b4a]" strokeWidth={1.75} /></div>
            <p className="text-[15px] font-bold text-[#0A0A0A]">Este grupo no tiene atletas todavía</p>
            <p className="mt-1 text-[13px] text-[#525252]">Cuando el coach agregue atletas, los vas a ver acá.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {roster.map((a) => (
              <Link key={a.client_id} href={`/equipo/${groupId}/atleta/${a.client_id}`} className="group flex items-center gap-3 rounded-2xl border border-[#E5E5E5] bg-white px-4 py-3.5 transition-all hover:border-[#c8ecd8] hover:shadow-md">
                {a.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.avatar_url} alt={a.name} className="size-12 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-[15px] font-black text-[#2a6b4a]" style={{ background: '#e8f5ee' }}>{initials(a.name)}</span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-black text-[#0A0A0A]">{a.name}</p>
                    <UnreadBadge count={a.unread_comments} total={a.total_comments} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#525252]">
                    <span className="inline-flex items-center gap-1"><Dumbbell className="size-3 shrink-0" />{a.current_routine_name ?? 'Sin rutina'}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="size-3 shrink-0" />{formatRelative(a.last_session_at)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-[15px] font-black leading-none text-[#2a6b4a]">{a.sessions_28}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#737373]">4 sem</span>
                </div>
                <ChevronRight className="size-5 shrink-0 text-[#737373] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2a6b4a]" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
