'use client'

import { useCallback, useEffect, useMemo, useState, use } from 'react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { STATUS_CONFIG, FED_STATUS_CONFIG } from '@/components/club/brand'
import { Search, Users, HeartPulse, AlertTriangle, ShieldAlert, X, Plus, Loader2, ChevronDown } from 'lucide-react'

// ── Tipos ─────────────────────────────────────────────────────────────────────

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

type Squad = { id: string; name: string }

type ClubInfo = {
  ok: boolean
  reason?: string
  club?:       { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?:      { role: string; can_view_medical: boolean; can_edit_roster: boolean }
}

// Roles que siempre tienen permiso de editar el plantel (igual que ROLE_DEFAULTS en el API)
const ROLES_WITH_EDIT_ROSTER = ['head_coach', 'club_admin']

type StatusFilter = 'todos' | 'disponible' | 'lesionado' | 'recuperacion' | 'ficha_vencida'

type AddForm = {
  full_name: string
  jersey_number: string
  playing_position: string
  current_squad_id: string
  player_status: string
  federation_status: string
}

const DEFAULT_FORM: AddForm = {
  full_name: '',
  jersey_number: '',
  playing_position: '',
  current_squad_id: '',
  player_status: 'disponible',
  federation_status: 'sin_ficha',
}

// ── Helpers ────────────────────────────────────────────────────────────────────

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

// ── Sub-componentes ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.disponible
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
          style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  )
}

function FedBadge({ status }: { status: string | null }) {
  if (!status || status === 'vigente' || status === 'sin_ficha') return null
  const cfg = FED_STATUS_CONFIG[status]
  if (!cfg) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{ color: cfg.color, background: cfg.bg }}>
      <ShieldAlert className="size-2.5" />
      {cfg.label}
    </span>
  )
}

function MetricCard({ icon, value, label, highlight = false }: {
  icon: React.ReactNode; value: number; label: string; highlight?: boolean
}) {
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
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl font-black text-[#2a6b4a]"
            style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
        {player.jersey_number != null
          ? <span className="text-[16px] font-black text-[#1a3829]">{player.jersey_number}</span>
          : <span className="text-[15px]">{initials(player.full_name)}</span>}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black text-[#302f2b]">{player.full_name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {player.playing_position && (
            <span className="text-[12px] text-[#8f8e8b]">{player.playing_position}</span>
          )}
          {player.playing_position && player.current_squad_name && (
            <span className="text-[12px] text-[#c1c0bb]">·</span>
          )}
          {player.current_squad_name && (
            <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold text-[#6b7280]">
              {player.current_squad_name}
            </span>
          )}
          {player.position_group_names.map((pg) => (
            <span key={pg} className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">
              {pg}
            </span>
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

// ── Drawer de alta individual ──────────────────────────────────────────────────

function AddPlayerDrawer({
  open,
  clubId,
  squads,
  token,
  onClose,
  onAdded,
}: {
  open: boolean
  clubId: string
  squads: Squad[]
  token: string
  onClose: () => void
  onAdded: () => void
}) {
  const [form, setForm]       = useState<AddForm>(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  // Pre-seleccionar el primer squad disponible
  useEffect(() => {
    if (open && squads.length > 0 && !form.current_squad_id) {
      setForm((f) => ({ ...f, current_squad_id: squads[0].id }))
    }
  }, [open, squads]) // eslint-disable-line react-hooks/exhaustive-deps

  function reset() {
    setForm(DEFAULT_FORM)
    setError(null)
    setLoading(false)
  }

  function handleClose() {
    reset()
    onClose()
  }

  function set(field: keyof AddForm) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }))
      setError(null)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim() || !form.current_squad_id) return
    setLoading(true)
    setError(null)

    const res = await fetch('/api/club/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        club_id:          clubId,
        full_name:        form.full_name,
        jersey_number:    form.jersey_number ? Number(form.jersey_number) : null,
        playing_position: form.playing_position || null,
        current_squad_id: form.current_squad_id,
        player_status:    form.player_status,
        federation_status: form.federation_status,
      }),
    })

    const json = await res.json() as { ok?: boolean; error?: string }
    setLoading(false)

    if (!res.ok || !json.ok) {
      setError(json.error ?? 'No se pudo agregar el jugador.')
      return
    }

    reset()
    onAdded()
  }

  if (!open) return null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      {/* Panel */}
      <div
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[420px] flex-col bg-white shadow-2xl"
        style={{ borderLeft: '1px solid #f0efea' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f0efea] px-6 py-4">
          <div>
            <h2 className="text-[18px] font-black text-[#302f2b]">Agregar jugador</h2>
            <p className="text-[12px] text-[#8f8e8b]">Nuevo integrante del plantel</p>
          </div>
          <button
            onClick={handleClose}
            className="flex size-8 items-center justify-center rounded-full text-[#c1c0bb] transition-colors hover:bg-[#f5f5f3] hover:text-[#302f2b]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex flex-col gap-5 px-6 py-5">

            {/* Nombre */}
            <Field label="Nombre completo" required>
              <input
                type="text"
                placeholder="Ej: Juan Pérez"
                value={form.full_name}
                onChange={set('full_name')}
                className={INPUT}
                autoFocus
                autoComplete="off"
              />
            </Field>

            {/* Número y posición */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="N° de camiseta">
                <input
                  type="number"
                  min={1}
                  max={99}
                  placeholder="Ej: 10"
                  value={form.jersey_number}
                  onChange={set('jersey_number')}
                  className={INPUT}
                />
              </Field>
              <Field label="Posición">
                <input
                  type="text"
                  placeholder="Ej: Apertura"
                  value={form.playing_position}
                  onChange={set('playing_position')}
                  className={INPUT}
                  autoComplete="off"
                />
              </Field>
            </div>

            {/* División */}
            <Field label="División" required>
              <div className="relative">
                <select
                  value={form.current_squad_id}
                  onChange={set('current_squad_id')}
                  className={SELECT}
                  required
                >
                  <option value="" disabled>Seleccioná una división</option>
                  {squads.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" />
              </div>
            </Field>

            {/* Disponibilidad */}
            <Field label="Disponibilidad">
              <div className="relative">
                <select value={form.player_status} onChange={set('player_status')} className={SELECT}>
                  <option value="disponible">Disponible</option>
                  <option value="lesionado">Lesionado</option>
                  <option value="recuperacion">Recuperación</option>
                  <option value="suspendido">Suspendido</option>
                  <option value="licencia">Licencia</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" />
              </div>
            </Field>

            {/* Fichaje */}
            <Field label="Fichaje">
              <div className="relative">
                <select value={form.federation_status} onChange={set('federation_status')} className={SELECT}>
                  <option value="sin_ficha">No fichado</option>
                  <option value="vigente">Al día</option>
                  <option value="tramite">En trámite</option>
                  <option value="vencida">Vencida</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" />
              </div>
            </Field>

            {error && (
              <p className="rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#dc2626]">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="mt-auto border-t border-[#f0efea] px-6 py-4">
            <button
              type="submit"
              disabled={loading || !form.full_name.trim() || !form.current_squad_id}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
            >
              {loading
                ? <><Loader2 className="size-4 animate-spin" /> Guardando…</>
                : <><Plus className="size-4" /> Agregar jugador</>}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

// Estilos compartidos del formulario
const INPUT = 'h-10 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 text-[14px] text-[#302f2b] placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:bg-white focus:outline-none transition-colors'
const SELECT = 'h-10 w-full appearance-none rounded-xl border border-[#edece7] bg-[#fafaf8] pl-3 pr-8 text-[14px] text-[#302f2b] focus:border-[#2a6b4a] focus:bg-white focus:outline-none transition-colors'

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-bold text-[#8f8e8b]">
        {label}{required && <span className="ml-0.5 text-[#dc2626]">*</span>}
      </label>
      {children}
    </div>
  )
}

// ── Página principal ───────────────────────────────────────────────────────────

export default function PlantelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { supabase, session } = useClubCtx()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [roster, setRoster]     = useState<Player[] | null>(null)
  const [squads, setSquads]     = useState<Squad[]>([])
  const [search, setSearch]     = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [showAdd, setShowAdd]   = useState(false)

  const load = useCallback(async () => {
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

    const [{ data: info }, { data: players }, { data: squadsData }] = await Promise.all([
      supabase.rpc('get_club_info', { p_club_id: id }),
      supabase.rpc('get_club_roster', { p_club_id: id }),
      supabase.from('squads').select('id, name').eq('club_id', id).order('name'),
    ])

    setClubInfo((info as ClubInfo | null) ?? { ok: false })
    setRoster((players as Player[] | null) ?? [])
    setSquads((squadsData as Squad[] | null) ?? [])
  }, [supabase, slug])

  useEffect(() => { void load() }, [load])

  const filtered = useMemo(
    () => (roster ?? []).filter((p) => matches(p, statusFilter, search)),
    [roster, statusFilter, search],
  )

  const stats = useMemo(() => {
    const all = roster ?? []
    return {
      total:         all.length,
      disponibles:   all.filter((p) => p.player_status === 'disponible').length,
      noDisponibles: all.filter((p) => p.player_status !== 'disponible').length,
      fichaVencida:  all.filter((p) => p.federation_status === 'vencida').length,
    }
  }, [roster])

  const canEdit = !!clubInfo?.staff?.can_edit_roster
    || ROLES_WITH_EDIT_ROSTER.includes(clubInfo?.membership?.role ?? '')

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

  const authToken = session.access_token

  return (
    <div>
      <ClubPageHeader
        title={clubInfo.club?.name ?? 'Club'}
        subtitle={`Plantel · ${stats.total} ${stats.total === 1 ? 'jugador' : 'jugadores'}`}
        action={canEdit ? (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
          >
            <Plus className="size-4" /> Agregar
          </button>
        ) : undefined}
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
          <EmptyPlantel canEdit={canEdit} onAdd={() => setShowAdd(true)} />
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

      {/* Drawer de alta */}
      <AddPlayerDrawer
        open={showAdd}
        clubId={clubInfo.club?.id ?? ''}
        squads={squads}
        token={authToken}
        onClose={() => setShowAdd(false)}
        onAdded={() => { setShowAdd(false); void load() }}
      />
    </div>
  )
}

function EmptyPlantel({ canEdit, onAdd }: { canEdit: boolean; onAdd: () => void }) {
  return (
    <div className="rounded-2xl border border-[#edece7] bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
      </div>
      <p className="text-[16px] font-black text-[#302f2b]">El plantel todavía está vacío</p>
      <p className="mt-2 text-[13px] leading-relaxed text-[#8f8e8b]">
        Agregá jugadores uno por uno o importá el plantel completo desde un Excel.
      </p>
      {canEdit && (
        <button
          onClick={onAdd}
          className="mx-auto mt-5 flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-white"
          style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
        >
          <Plus className="size-4" /> Agregar primer jugador
        </button>
      )}
    </div>
  )
}
