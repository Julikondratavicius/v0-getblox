'use client'

/**
 * /club/[slug]/plantel — Vista semáforo del plantel.
 *
 * `slug` es legible (ej: loscaranchos). Se resuelve a club_id en la primera
 * carga via la tabla clubs (la RLS ya filtra por membresía del usuario).
 */

import { useCallback, useEffect, useMemo, useState, use } from 'react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { STATUS_CONFIG, FED_STATUS_CONFIG } from '@/components/club/brand'
import { Search, Users, HeartPulse, AlertTriangle, ShieldAlert, X } from 'lucide-react'

type Player = {
  player_id: string
  full_name: string
  jersey_number: number | null
  playing_position: string | null
  player_status: string
  federation_status: string | null
  federation_expiry: string | null
  current_squad_id: string
  current_squad_name: string
  position_group_names: string[]
}

type ClubInfo = {
  ok: boolean
  reason?: string
  club?: { id: string; name: string; slug: string; sport: string[] }
  staff?: { role: string; can_view_medical: boolean; can_edit_roster: boolean }
}

type StatusFilter = 'todos' | 'disponible' | 'lesionado' | 'recuperacion' | 'ficha_vencida'

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
}

function alertLevel(p: Player): 'ok' | 'warn' | 'alert' {
  if (p.player_status === 'lesionado') return 'alert'
  if (p.player_status === 'recuperacion' || p.player_status === 'suspendido') return 'warn'
  if (p.federation_status === 'vencida') return 'warn'
  return 'ok'
}

function matches(p: Player, filter: StatusFilter, search: string): boolean {
  if (!p.full_name.toLowerCase().includes(search.toLowerCase())) return false
  if (filter === 'todos') return true
  if (filter === 'ficha_vencida') return p.federation_status === 'vencida'
  return p.player_status === filter
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.disponible
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  )
}

function FedBadge({ status }: { status: string | null }) {
  if (!status || status === 'vigente' || status === 'sin_ficha') return null
  const cfg = FED_STATUS_CONFIG[status]
  if (!cfg) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ color: cfg.color, background: cfg.bg }}>
      <ShieldAlert className="size-2.5" />
      {cfg.label}
    </span>
  )
}

function MetricCard({ icon, value, label, highlight = false }: { icon: React.ReactNode; value: number; label: string; highlight?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border p-4 ${highlight ? 'border-[#fde68a] bg-[#fffbeb]' : 'border-[#edece7] bg-white'}`}>
      {icon}
      <div>
        <p className="text-[28px] font-black leading-none text-[#302f2b]">{value}</p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">{label}</p>
      </div>
    </div>
  )
}

function PlayerCard({ player }: { player: Player }) {
  const level = alertLevel(player)
  return (
    <div className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition-all hover:shadow-md ${
      level === 'alert' ? 'border-[#fecaca] bg-[#fff5f5]'
      : level === 'warn' ? 'border-[#fde68a] bg-[#fffcf0]'
      : 'border-[#edece7] bg-white hover:border-[#c8ecd8]'
    }`}>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl font-black text-[#2a6b4a]" style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
        {player.jersey_number != null
          ? <span className="text-[16px] font-black text-[#1a3829]">{player.jersey_number}</span>
          : <span className="text-[15px]">{initials(player.full_name)}</span>}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black text-[#302f2b]">{player.full_name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {player.playing_position && <span className="text-[12px] text-[#8f8e8b]">{player.playing_position}</span>}
          {player.playing_position && player.current_squad_name && <span className="text-[12px] text-[#c1c0bb]">·</span>}
          {player.current_squad_name && (
            <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold text-[#6b7280]">{player.current_squad_name}</span>
          )}
          {player.position_group_names.map((pg) => (
            <span key={pg} className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">{pg}</span>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge status={player.player_status} />
        <FedBadge status={player.federation_status} />
      </div>
    </div>
  )
}

export default function PlantelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { supabase } = useClubCtx()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [roster, setRoster] = useState<Player[] | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')

  const load = useCallback(async () => {
    // Resolver slug → club_id (RLS de clubs ya filtra por membresía)
    const { data: clubRow } = await supabase
      .from('clubs')
      .select('id')
      .eq('slug', slug)
      .maybeSingle()

    if (!clubRow) {
      setClubInfo({ ok: false, reason: 'not_a_member' })
      setRoster([])
      return
    }

    const id = clubRow.id as string

    const [{ data: info }, { data: players }] = await Promise.all([
      supabase.rpc('get_club_info', { p_club_id: id }),
      supabase.rpc('get_club_roster', { p_club_id: id }),
    ])

    setClubInfo((info as ClubInfo | null) ?? { ok: false })
    setRoster((players as Player[] | null) ?? [])
  }, [supabase, slug])

  useEffect(() => { void load() }, [load])

  const filtered = useMemo(
    () => (roster ?? []).filter((p) => matches(p, statusFilter, search)),
    [roster, statusFilter, search],
  )

  const stats = useMemo(() => {
    const all = roster ?? []
    return {
      total: all.length,
      disponibles: all.filter((p) => p.player_status === 'disponible').length,
      noDisponibles: all.filter((p) => p.player_status !== 'disponible').length,
      fichaVencida: all.filter((p) => p.federation_status === 'vencida').length,
    }
  }, [roster])

  if (clubInfo === null || roster === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (!clubInfo.ok) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
          <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <p className="text-[17px] font-bold text-[#302f2b]">No tenés acceso a este club</p>
        <p className="text-[14px] text-[#8f8e8b]">Quizá la invitación fue revocada o el club no existe.</p>
        <a href="/club" className="rounded-xl bg-[#2a6b4a] px-5 py-2.5 text-[14px] font-semibold text-white">Volver</a>
      </div>
    )
  }

  return (
    <div>
      <ClubPageHeader
        title={clubInfo.club?.name ?? 'Club'}
        subtitle={`Plantel · ${stats.total} ${stats.total === 1 ? 'jugador' : 'jugadores'}`}
      />

      <div className="mx-auto max-w-2xl px-4 py-5 md:px-6">

        {/* Métricas */}
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricCard icon={<Users className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />} value={stats.total} label="En plantel" />
          <MetricCard icon={<HeartPulse className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />} value={stats.disponibles} label="Disponibles" />
          <MetricCard
            icon={<AlertTriangle className={`size-5 ${stats.noDisponibles > 0 ? 'text-[#dc2626]' : 'text-[#c1c0bb]'}`} strokeWidth={1.75} />}
            value={stats.noDisponibles} label="No disponibles" highlight={stats.noDisponibles > 0}
          />
          <MetricCard
            icon={<ShieldAlert className={`size-5 ${stats.fichaVencida > 0 ? 'text-[#d97706]' : 'text-[#c1c0bb]'}`} strokeWidth={1.75} />}
            value={stats.fichaVencida} label="Ficha vencida" highlight={stats.fichaVencida > 0}
          />
        </div>

        {/* Controles */}
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" strokeWidth={2} />
            <input
              type="text"
              placeholder="Buscar jugador…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#edece7] bg-white pl-9 pr-3 text-[14px] text-[#302f2b] placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c1c0bb] hover:text-[#8f8e8b]">
                <X className="size-4" />
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="h-10 rounded-xl border border-[#edece7] bg-white px-3 text-[13px] font-semibold text-[#302f2b] focus:border-[#2a6b4a] focus:outline-none"
          >
            <option value="todos">Todos</option>
            <option value="disponible">Disponibles</option>
            <option value="lesionado">Lesionados</option>
            <option value="recuperacion">Recuperación</option>
            <option value="ficha_vencida">Ficha vencida</option>
          </select>
        </div>

        {/* Lista */}
        {roster.length === 0 ? (
          <EmptyPlantel />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-10 text-center">
            <Search className="mx-auto mb-3 size-8 text-[#c1c0bb]" strokeWidth={1.5} />
            <p className="text-[15px] font-bold text-[#302f2b]">Sin resultados</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">Probá con otro nombre o cambiá el filtro.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filtered.map((p) => <PlayerCard key={p.player_id} player={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyPlantel() {
  return (
    <div className="rounded-2xl border border-[#edece7] bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
      </div>
      <p className="text-[16px] font-black text-[#302f2b]">El plantel todavía está vacío</p>
      <p className="mt-2 text-[13px] leading-relaxed text-[#8f8e8b]">Los jugadores aparecen acá una vez que se cargue el plantel desde la planilla del club.</p>
      <div className="mx-auto mt-5 max-w-xs rounded-xl border border-dashed border-[#c8ecd8] bg-[#f0f9f4] p-4 text-left text-[12px] leading-relaxed text-[#2a6b4a]">
        <p className="font-bold">Próximo paso: importar jugadores</p>
        <p className="mt-1 text-[#4b7a60]">El plantel se carga desde el Excel existente con un script puntual. Coordinar con el área técnica.</p>
      </div>
    </div>
  )
}
