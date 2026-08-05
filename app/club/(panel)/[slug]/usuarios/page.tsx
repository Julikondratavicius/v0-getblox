'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock3, Loader2, ShieldCheck, UserRound, XCircle } from 'lucide-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'

type ClubInfo = {
  ok: boolean
  club?: { id: string; name: string; slug: string; sport: string[] }
  staff?: { role: string; can_invite_staff: boolean } | null
  is_superadmin?: boolean
}

type ClubUser = {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
  role: string
  status: string
  created_at: string
  accepted_at: string | null
  can_view_tactical: boolean
  can_edit_roster: boolean
  can_invite_staff: boolean
  can_create_match_events: boolean
  can_create_training_events: boolean
  can_create_gym_events: boolean
  can_create_travel_events: boolean
  can_create_institutional_events: boolean
}

const ROLE_LABELS: Record<string, string> = {
  head_coach: 'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach: 'Preparador Físico',
  physio: 'Kinesiólogo',
  nutritionist: 'Nutricionista',
  doctor: 'Médico',
  club_admin: 'Admin del Club',
}

const PERMISSION_LABELS: Array<[keyof ClubUser, string]> = [
  ['can_edit_roster', 'Edita plantel'],
  ['can_invite_staff', 'Invita staff'],
  ['can_view_tactical', 'Ve táctica'],
  ['can_create_match_events', 'Partidos'],
  ['can_create_training_events', 'Entrenamientos'],
  ['can_create_gym_events', 'Gym'],
  ['can_create_travel_events', 'Viajes'],
  ['can_create_institutional_events', 'Institucional'],
]

function fmtDate(iso: string | null) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function StatusBadge({ status }: { status: string }) {
  const cfg =
    status === 'accepted'
      ? { label: 'Activo', icon: CheckCircle2, bg: '#f0f9f4', text: '#2a6b4a' }
      : status === 'revoked'
        ? { label: 'Revocado', icon: XCircle, bg: '#f3f4f6', text: '#6b7280' }
        : { label: 'Pendiente', icon: Clock3, bg: '#fff7ed', text: '#c05621' }
  const Icon = cfg.icon
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: cfg.bg, color: cfg.text }}>
      <Icon className="size-3.5" />
      {cfg.label}
    </span>
  )
}

export default function ClubUsersPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [users, setUsers] = useState<ClubUser[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    setUsers(null)
    let clubId: string | null = null
    const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
    if (typeof rpcId === 'string') {
      clubId = rpcId
    } else {
      const { data: clubRow } = await supabase.from('clubs').select('id').eq('slug', slug).maybeSingle()
      clubId = (clubRow?.id as string | undefined) ?? null
    }

    if (!clubId) {
      setClubInfo({ ok: false })
      setUsers([])
      return
    }

    const { data: info } = await supabase.rpc('get_club_info', { p_club_id: clubId })
    const nextInfo = (info as ClubInfo | null) ?? { ok: false }
    setClubInfo(nextInfo)

    if (!nextInfo.ok) {
      setUsers([])
      return
    }

    const res = await fetch(`/api/club/users?club_id=${clubId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    const json = await res.json().catch(() => ({})) as { users?: ClubUser[]; error?: string }
    if (!res.ok) {
      setError(json.error ?? 'No se pudieron cargar los usuarios.')
      setUsers([])
      return
    }
    setUsers((json.users ?? []).filter((user) => user.status !== 'revoked'))
  }, [slug, supabase, session.access_token])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    const clubName = clubInfo?.club?.name
    if (!clubName) return
    setItems([
      { label: clubName, href: `/club/${slug}/plantel` },
      { label: 'Usuarios' },
    ])
  }, [clubInfo?.club?.name, setItems, slug])

  const activeCount = useMemo(() => users?.filter((user) => user.status === 'accepted').length ?? 0, [users])

  if (clubInfo === null || users === null) {
    return (
      <>
        <ClubPageHeader title="Usuarios" />
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-7 animate-spin text-[#2a6b4a]" />
        </div>
      </>
    )
  }

  if (!clubInfo.ok) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <AlertCircle className="size-8 text-[#8a8985]" />
        <p className="text-[14px] text-[#726f6b]">No tenés acceso a los usuarios de este club.</p>
      </div>
    )
  }

  return (
    <>
      <ClubPageHeader
        title="Usuarios"
        subtitle={`${activeCount} activos · ${users.length} invitaciones totales`}
      />

      <div className="px-4 py-5 md:px-6">
        {error && (
          <div className="mb-4 rounded-xl border border-[#fecaca] bg-[#fff7f7] px-4 py-3 text-[13px] text-[#dc2626]">
            {error}
          </div>
        )}

        {users.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#e5e4df] bg-white px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <UserRound className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-[16px] font-black text-[#302f2b]">Todavía no hay usuarios invitados</p>
            <p className="mt-1 max-w-[320px] text-[13px] leading-5 text-[#726f6b]">
              Cuando invites integrantes al admin del club, van a aparecer acá con su rol, estado y permisos.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
            <div className="hidden grid-cols-[1.25fr_0.8fr_0.75fr_0.9fr_1.4fr] border-b border-[#f3f4f6] bg-[#fafaf8] px-5 py-3 text-[11px] font-black uppercase tracking-wider text-[#9ca3af] md:grid">
              <span>Usuario</span>
              <span>Rol</span>
              <span>Estado</span>
              <span>Alta</span>
              <span>Permisos</span>
            </div>

            <div className="divide-y divide-[#f3f4f6]">
              {users.map((user) => {
                const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ')
                const permissions = PERMISSION_LABELS
                  .filter(([key]) => user[key] === true)
                  .map(([, label]) => label)
                return (
                  <article key={user.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1.25fr_0.8fr_0.75fr_0.9fr_1.4fr] md:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[#2a6b4a]">
                        <ShieldCheck className="size-5" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-[#302f2b]">{fullName || user.email}</p>
                        {fullName && <p className="truncate text-[12px] text-[#9ca3af]">{user.email}</p>}
                        <p className="mt-0.5 text-[12px] text-[#9ca3af] md:hidden">{ROLE_LABELS[user.role] ?? user.role}</p>
                      </div>
                    </div>
                    <p className="hidden text-[13px] font-semibold text-[#5f5e59] md:block">{ROLE_LABELS[user.role] ?? user.role}</p>
                    <StatusBadge status={user.status} />
                    <p className="text-[12px] font-semibold text-[#726f6b]">{fmtDate(user.accepted_at ?? user.created_at)}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {permissions.length > 0 ? permissions.slice(0, 4).map((permission) => (
                        <span key={permission} className="rounded-full bg-[#f5f5f3] px-2 py-1 text-[11px] font-semibold text-[#5f5e59]">
                          {permission}
                        </span>
                      )) : (
                        <span className="text-[12px] text-[#8a8985]">Sin permisos activos</span>
                      )}
                      {permissions.length > 4 && (
                        <span className="rounded-full bg-[#f0f9f4] px-2 py-1 text-[11px] font-bold text-[#2a6b4a]">
                          +{permissions.length - 4}
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
