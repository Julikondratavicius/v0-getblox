'use client'

import { useCallback, useEffect, useMemo, useRef, useState, use } from 'react'
import { toast } from 'sonner'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb, type BreadcrumbItem } from '@/components/shared/breadcrumb-context'
import { STATUS_CONFIG, FED_STATUS_CONFIG } from '@/components/club/brand'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
import {
  Search, Users, AlertTriangle, ShieldAlert,
  X, Plus, Loader2, ChevronDown,
  ChevronRight,
  Mail, Phone, Dumbbell, Calendar, Clock, TrendingUp, Zap, MessageCircle,
  Upload, FileSpreadsheet, Check, MoreVertical, Pencil, Trash2, Lock,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { localDateKey } from '@/lib/timezone'
import type { RosterLoadPlayer } from '@/app/api/club/roster-load/route'
import { Avatar } from '@/components/shared/avatar'
import { ListPagination, usePaginated } from '@/components/shared/list-pagination'
import { documentKey } from '@/lib/identity/document'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type Player = {
  player_id: string
  client_id: string | null
  full_name: string
  jersey_number: number | null
  playing_position: string | null
  player_status: string
  federation_status: string | null
  federation_expiry: string | null
  current_squad_id: string
  current_squad_name: string
  position_group_names: string[]
  avatar_url: string | null
}

type Squad = {
  id: string
  name: string
  parent_squad_id: string | null
  player_count: number
}

type SquadRpcRow = {
  squad_id: string
  squad_name: string
  parent_squad_id: string | null
  player_count: number | string | null
}

type ClubInfo = {
  ok: boolean
  reason?: string
  club?:       { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?:      { role: string; can_edit_roster: boolean }
}

type StatusFilter = 'todos' | 'bajas' | 'sin_ficha' | 'disponible' | 'lesionado' | 'recuperacion' | 'ficha_vencida'

// Bajas: jugadores que no podés contar para jugar (no es lo administrativo).
const BAJA_STATUSES = ['lesionado', 'recuperacion', 'suspendido']
function isPlayerBaja(p: Player): boolean {
  return BAJA_STATUSES.includes(p.player_status)
}

type AddForm = {
  full_name: string
  email: string
  country_code: string
  phone: string
  training_days: number
  goal: string
  notes: string
  document_type: string
  document_number: string
  current_squad_id: string
  jersey_number: string
  playing_position: string
  player_status: string
  federation_status: string
}

const ROLES_WITH_EDIT_ROSTER = ['head_coach', 'club_admin']

const COUNTRY_CODES = [
  { code: '+54', flag: '🇦🇷', label: 'AR +54' },
  { code: '+52', flag: '🇲🇽', label: 'MX +52' },
  { code: '+57', flag: '🇨🇴', label: 'CO +57' },
  { code: '+56', flag: '🇨🇱', label: 'CL +56' },
  { code: '+598', flag: '🇺🇾', label: 'UY +598' },
  { code: '+51', flag: '🇵🇪', label: 'PE +51' },
  { code: '+55', flag: '🇧🇷', label: 'BR +55' },
  { code: '+1', flag: '🇺🇸', label: 'US +1' },
  { code: '+34', flag: '🇪🇸', label: 'ES +34' },
]

const OBJECTIVES = ['Fuerza', 'Hipertrofia', 'Pérdida de peso', 'Resistencia', 'Rehabilitación', 'Wellness']

const RUGBY_POSITIONS = [
  {
    group: 'Forwards',
    positions: [
      '1 - Pilar izquierdo', '2 - Hooker', '3 - Pilar derecho',
      '4 - Lock', '5 - Lock', '6 - Flanker', '7 - Flanker', '8 - N°8',
    ],
  },
  {
    group: 'Tres cuartos',
    positions: [
      '9 - Medio scrum', '10 - Apertura', '11 - Wing',
      '12 - Centro', '13 - Centro', '14 - Wing', '15 - Fullback',
    ],
  },
]

const TRAINING_DAYS = [1, 2, 3, 4, 5, 6, 7]

const DEFAULT_FORM: AddForm = {
  full_name: '',
  email: '',
  country_code: '+54',
  phone: '',
  training_days: 3,
  goal: '',
  notes: '',
  document_type: 'DNI',
  document_number: '',
  current_squad_id: '',
  jersey_number: '',
  playing_position: '',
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

function normalizeSquads(data: SquadRpcRow[] | null): Squad[] {
  return (data ?? []).map((row) => ({
    id: row.squad_id,
    name: row.squad_name,
    parent_squad_id: row.parent_squad_id,
    player_count: Number(row.player_count ?? 0),
  }))
}

function assignableSquads(squads: Squad[]): Squad[] {
  const divisions = squads.filter((squad) => !!squad.parent_squad_id)
  return divisions.length > 0 ? divisions : squads
}

function playerSearchText(p: Player): string {
  return [
    p.full_name,
    p.playing_position,
    p.current_squad_name,
    p.jersey_number != null ? String(p.jersey_number) : '',
    ...p.position_group_names,
  ].filter(Boolean).join(' ').toLowerCase()
}

function isPlayerWithoutFederation(p: Player): boolean {
  return !p.federation_status || p.federation_status === 'sin_ficha'
}

function matches(p: Player, filter: StatusFilter, search: string): boolean {
  const normalizedSearch = search.trim().toLowerCase()
  if (normalizedSearch && !playerSearchText(p).includes(normalizedSearch)) return false
  if (filter === 'todos') return true
  if (filter === 'bajas') return isPlayerBaja(p)
  if (filter === 'sin_ficha') return isPlayerWithoutFederation(p)
  if (filter === 'ficha_vencida') return p.federation_status === 'vencida'
  return p.player_status === filter
}

// ── Badges ────────────────────────────────────────────────────────────────────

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

// ── Player card ───────────────────────────────────────────────────────────────

function PlayerCard({ player, onClick }: { player: Player; onClick: () => void }) {
  const level = alertLevel(player)
  const borderColor =
    level === 'alert' ? '#fecaca' : level === 'warn' ? '#fde68a' : '#edece7'
  const bgColor =
    level === 'alert' ? '#fff5f5' : level === 'warn' ? '#fffcf0' : '#ffffff'

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all hover:shadow-sm active:scale-[0.99]"
      style={{ borderColor, background: bgColor }}
    >
      {/* Avatar: foto del atleta si la cargó, si no número o iniciales */}
      <Avatar
        src={player.avatar_url}
        alt={player.full_name}
        className="size-12 rounded-xl bg-[#e8f5ee]"
      >
        {player.jersey_number != null
          ? <span className="text-[17px] font-black text-[#1a3829]">{player.jersey_number}</span>
          : <span className="text-[15px] font-black text-[#2a6b4a]">{initials(player.full_name)}</span>}
      </Avatar>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black text-[#302f2b]">{player.full_name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {player.playing_position && (
            <span className="text-[12px] text-[#726f6b]">{player.playing_position}</span>
          )}
          {player.playing_position && player.current_squad_name && (
            <span className="text-[11px] text-[#8a8985]">·</span>
          )}
          {player.current_squad_name && (
            <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-semibold text-[#6b7280]">
              {player.current_squad_name}
            </span>
          )}
        </div>
      </div>

      {/* Badges */}
      <div className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge status={player.player_status} />
        <FedBadge status={player.federation_status} />
      </div>
      <ChevronRight className="size-4 shrink-0 text-[#8a8985]" />
    </button>
  )
}

// ── Panel de perfil del jugador ───────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days === 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`
  if (days < 30) return `hace ${Math.floor(days / 7)} sem.`
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

type ProfileData = {
  player: {
    id: string
    full_name: string
    jersey_number: number | null
    playing_position: string | null
    player_status: string
    federation_status: string | null
    federation_id?: string | null
    federation_expiry?: string | null
    current_squad_id: string
    client_id: string | null
    email: string | null
    whatsapp: string | null
    training_days_per_week: number | null
    notes: string | null
    goal: string | null
    document_type?: string | null
    document_number?: string | null
    identification_number?: string | null
  }
  client: { id: string; name: string; email: string | null; whatsapp: string | null; training_days_per_week: number | null; created_at: string; current_routine_name?: string | null; notes: string | null } | null
  sessions: {
    id: string
    logged_at: string
    rpe: number | null
    duration_minutes: number | null
    comments: string | null
    source?: 'routine' | 'calendar'
    event_type?: string | null
    event_title?: string | null
    feeling?: number | null
  }[]
  assignment: { routine_id: string; assigned_at: string; routine_name: string } | null
  totalSessions: number
} | null

type PersonalForm = {
  full_name: string
  email: string
  whatsapp: string
  training_days_per_week: string
  document_type: string
  document_number: string
  jersey_number: string
  playing_position: string
  current_squad_id: string
  player_status: string
  notes: string
  goal: string
  federation_status: string
  federation_id: string
  federation_expiry: string
}

function buildPersonalForm(data: NonNullable<ProfileData>, fallback: Player): PersonalForm {
  const p = data.player
  const c = data.client
  return {
    full_name:              p.full_name ?? fallback.full_name,
    email:                  c?.email ?? p.email ?? '',
    whatsapp:               c?.whatsapp ?? p.whatsapp ?? '',
    training_days_per_week: String(c?.training_days_per_week ?? p.training_days_per_week ?? 3),
    document_type:          p.document_type ?? 'DNI',
    document_number:        p.document_number ?? '',
    jersey_number:          p.jersey_number != null ? String(p.jersey_number) : '',
    playing_position:       p.playing_position ?? '',
    current_squad_id:       p.current_squad_id ?? fallback.current_squad_id ?? '',
    player_status:          p.player_status ?? fallback.player_status ?? 'disponible',
    notes:                  c?.notes ?? p.notes ?? '',
    goal:                   p.goal ?? '',
    federation_status:      p.federation_status ?? 'sin_ficha',
    federation_id:          p.federation_id ?? '',
    federation_expiry:      p.federation_expiry ?? '',
  }
}

function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    days.push(localDateKey(d))
  }
  return days
}

function getDow(isoDate: string): number {
  const d = new Date(isoDate + 'T00:00:00')
  return (d.getDay() + 6) % 7 // 0=Lun
}

const DOW_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function rpeColor(rpe: number): string {
  if (rpe <= 4) return '#22c55e'
  if (rpe <= 6) return '#2a6b4a'
  if (rpe <= 7) return '#d97706'
  if (rpe <= 8) return '#ea580c'
  return '#dc2626'
}

function rpeBg(rpe: number): string {
  if (rpe <= 4) return '#f0fdf4'
  if (rpe <= 6) return '#f0f9f4'
  if (rpe <= 7) return '#fffbeb'
  if (rpe <= 8) return '#fff7ed'
  return '#fef2f2'
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

/**
 * Carga de la sesión (método sRPE de Foster): tiempo de trabajo × esfuerzo
 * percibido. Null si falta alguno de los dos datos — no hay UA sin ambos.
 */
function sessionUA(s: { rpe: number | null; duration_minutes: number | null }): number | null {
  if (s.rpe == null || s.duration_minutes == null || s.duration_minutes <= 0) return null
  return s.rpe * s.duration_minutes
}

/** Carga semanal (UA): "—" si no hubo sesiones con tiempo+RPE en los últimos 7 días. */
function formatWeeklyUA(ua: number): string {
  return ua > 0 ? `${ua.toLocaleString('es-AR')} UA` : '—'
}

type PlayerTabKey = 'progreso' | 'datos'

const PLAYER_TABS: { key: PlayerTabKey; label: string }[] = [
  { key: 'progreso', label: 'Progreso' },
  { key: 'datos', label: 'Datos del jugador' },
]

function PlayerRpeTrend({
  sessions,
}: {
  sessions: NonNullable<ProfileData>['sessions']
}) {
  const entries = sessions.filter((s) => s.rpe != null)
  if (entries.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#edece7] bg-white p-5 text-center">
        <Zap className="size-8 text-[#8a8985]" strokeWidth={1.5} />
        <p className="mt-2 text-[13px] font-semibold text-[#302f2b]">Sin tendencia todavía</p>
        <p className="mt-1 text-[12px] text-[#726f6b]">
          Hacen falta al menos dos sesiones con RPE cargado para ver la evolución del esfuerzo.
        </p>
      </div>
    )
  }

  return (
    <RpeTrendChart
      sessions={entries.map((s) => ({ id: s.id, rpe: s.rpe!, logged_at: s.logged_at }))}
      title="Tendencia de esfuerzo"
      showFilter
      className=""
    />
  )
}

function formatAssignedAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Asignada hoy'
  if (diff === 1) return 'Asignada ayer'
  if (diff < 7) return `Asignada hace ${diff} días`
  const weeks = Math.floor(diff / 7)
  return `Asignada hace ${weeks} semana${weeks > 1 ? 's' : ''}`
}

function PlayerProfilePanel({
  player,
  canEditPersonal,
  token,
  routineBasePath,
  squads,
  onClose,
  onDelete,
}: {
  player: Player
  canEditPersonal: boolean
  token: string
  routineBasePath: string
  squads: Squad[]
  onClose: () => void
  onDelete: () => void
}) {
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [tab, setTab] = useState<PlayerTabKey>('progreso')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showEditPersonal, setShowEditPersonal] = useState(false)
  const [personalForm, setPersonalForm] = useState<PersonalForm | null>(null)
  const [savingPersonal, setSavingPersonal] = useState(false)
  const [notesDraft, setNotesDraft] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  useEffect(() => {
    setProfileData(null)
    setProfileLoading(true)
    void fetch(`/api/club/player-profile?player_id=${player.player_id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => { setProfileData(data as ProfileData); setProfileLoading(false) })
      .catch(() => setProfileLoading(false))
  }, [player.player_id, token])


  // Datos de entrenamiento — solo cuando hay cliente vinculado
  const pd = profileData
  const client = pd?.client ?? null
  const sessions = pd?.sessions ?? []
  const assignment = pd?.assignment ?? null
  const totalSessions = pd?.totalSessions ?? 0
  const profilePlayer = pd?.player ?? null
  const displayName = profilePlayer?.full_name ?? player.full_name
  const displayJersey = profilePlayer?.jersey_number ?? player.jersey_number
  const displayPosition = profilePlayer?.playing_position ?? player.playing_position
  const displayFederationStatus = profilePlayer?.federation_status ?? player.federation_status
  const displayPlayerStatus = profilePlayer?.player_status ?? player.player_status

  // Contacto y notas del jugador (desde la tabla players, disponible siempre)
  const playerEmail    = profilePlayer?.email    ?? null
  const playerWhatsapp = profilePlayer?.whatsapp ?? null
  const playerNotes    = profilePlayer?.notes    ?? null
  const playerGoal     = profilePlayer?.goal     ?? null
  const trainingDays   = client?.training_days_per_week ?? profilePlayer?.training_days_per_week ?? 3

  // Ficha / fichaje
  const federationId     = profilePlayer?.federation_id ?? null
  const federationExpiry = profilePlayer?.federation_expiry ?? null
  const fedExpiryDays = federationExpiry
    ? Math.ceil((new Date(federationExpiry).getTime() - Date.now()) / 86_400_000)
    : null
  const fedExpired     = fedExpiryDays != null && fedExpiryDays < 0
  const fedExpiringSoon = fedExpiryDays != null && fedExpiryDays >= 0 && fedExpiryDays <= 30

  const whatsappLink = (client?.whatsapp ?? playerWhatsapp)
    ? `https://wa.me/${(client?.whatsapp ?? playerWhatsapp ?? '').replace(/\D/g, '')}`
    : null

  // Métricas de entrenamiento (requiere cliente)
  const last28      = lastNDays(28)
  const last84      = lastNDays(84)
  const sessionDays = new Set(sessions.map((s) => s.logged_at.slice(0, 10)))

  const sessionsIn28  = last28.filter((d) => sessionDays.has(d)).length
  const expected28    = trainingDays * 4
  const adherencia    = client && expected28 > 0
    ? Math.min(100, Math.round((sessionsIn28 / expected28) * 100))
    : null
  const adherenciaColor =
    adherencia == null ? '#726f6b'
    : adherencia >= 80 ? '#2a6b4a'
    : adherencia >= 50 ? '#d97706'
    : '#dc2626'
  const lastSession = sessions[0] ?? null
  const sessionsWithRpe = sessions.filter((s) => s.rpe != null).slice(0, 10)
  const avgRpe = sessionsWithRpe.length > 0
    ? (sessionsWithRpe.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / sessionsWithRpe.length).toFixed(1)
    : null

  // Carga semanal (UA = tiempo × RPE, método sRPE): suma de los últimos 7 días.
  const last7Set = new Set(last28.slice(-7))
  const weeklyUA = sessions
    .filter((s) => last7Set.has(localDateKey(s.logged_at)))
    .reduce((sum, s) => sum + (sessionUA(s) ?? 0), 0)


  // Heatmap
  const startDow    = getDow(last84[0])
  const paddedDays  = (Array(startDow).fill(null) as (string | null)[]).concat(last84)
  const heatmapWeeks: (string | null)[][] = []
  for (let i = 0; i < paddedDays.length; i += 7) heatmapWeeks.push(paddedDays.slice(i, i + 7))
  const lastHeatWeek = heatmapWeeks[heatmapWeeks.length - 1]
  if (lastHeatWeek && lastHeatWeek.length < 7) while (lastHeatWeek.length < 7) lastHeatWeek.push(null)

  useEffect(() => {
    setNotesDraft((client?.notes ?? profilePlayer?.notes ?? '') as string)
  }, [client?.id, client?.notes, profilePlayer?.notes])

  function openPersonalEditor() {
    if (!pd) return
    setPersonalForm(buildPersonalForm(pd, player))
    setShowEditPersonal(true)
  }

  function updatePersonal<K extends keyof PersonalForm>(field: K, value: PersonalForm[K]) {
    setPersonalForm((prev) => prev ? { ...prev, [field]: value } : prev)
  }

  async function savePersonalData() {
    if (!personalForm) return

    setSavingPersonal(true)
    try {
      const res = await fetch(`/api/club/player-profile?player_id=${player.player_id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profile: {
            // Nombre, email, whatsapp y documento no se envían: son solo vista
            // para el club y los edita el atleta desde su app.
            training_days_per_week: Number(personalForm.training_days_per_week) || null,
            jersey_number:          personalForm.jersey_number ? Number(personalForm.jersey_number) : null,
            playing_position:       personalForm.playing_position.trim() || null,
            current_squad_id:       personalForm.current_squad_id || null,
            player_status:          personalForm.player_status || null,
            notes:                  personalForm.notes.trim() || null,
            goal:                   personalForm.goal.trim() || null,
            federation_status:      personalForm.federation_status || 'sin_ficha',
            federation_id:          personalForm.federation_id.trim() || null,
            federation_expiry:      personalForm.federation_expiry || null,
          },
        }),
      })
      const json = await res.json().catch(() => null) as {
        error?: string
        player?: NonNullable<ProfileData>['player']
        client?: NonNullable<ProfileData>['client']
      } | null

      if (!res.ok || !json?.player) {
        toast.error(json?.error ?? 'No se pudieron guardar los datos del jugador.')
        return
      }

      setProfileData((prev) => prev ? {
        ...prev,
        player: json.player ?? prev.player,
        client: json.client ?? prev.client,
      } : prev)
      setShowEditPersonal(false)
      toast.success('Datos del jugador actualizados.')
    } catch {
      toast.error('Error de red al guardar datos.')
    } finally {
      setSavingPersonal(false)
    }
  }

  async function saveNotes() {
    setSavingNotes(true)
    try {
      const res = await fetch(`/api/club/player-profile?player_id=${player.player_id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notesDraft.trim() || null }),
      })
      const json = await res.json().catch(() => null) as { error?: string; client?: NonNullable<ProfileData>['client'] } | null
      if (!res.ok) {
        toast.error(json?.error ?? 'No se pudieron guardar las notas.')
        return
      }
      setProfileData((prev) => {
        if (!prev) return prev
        const nextClient = json?.client ?? (prev.client ? { ...prev.client, notes: notesDraft.trim() || null } : prev.client)
        return { ...prev, client: nextClient, player: { ...prev.player, notes: notesDraft.trim() || null } }
      })
      toast.success('Notas guardadas.')
    } catch {
      toast.error('Error de red al guardar las notas.')
    } finally {
      setSavingNotes(false)
    }
  }

  async function deletePlayer() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/club/players?player_id=${player.player_id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        onDelete()
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex min-h-full flex-col">

      {/* Header */}
      <div className="border-b border-[#f0efea] px-5 py-4 md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-black text-[#302f2b]">{displayName}</h1>
            {(displayPosition ?? player.current_squad_name) && (
              <p className="mt-0.5 text-[13px] text-[#726f6b]">
                {displayPosition ?? player.current_squad_name}
              </p>
            )}
          </div>
          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#22c55e] px-3.5 text-[13px] font-bold text-white transition-colors hover:bg-[#16a34a]"
            >
              <MessageCircle className="size-4" />WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* Contenido */}
      {profileLoading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-5 pb-12 md:p-6">

          {/* ── Hero ─────────────────────────────────────────────────── */}
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
            <div className="h-1.5 bg-[var(--admin-btn)]" />
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex min-w-0 items-center gap-4">
                <Avatar
                  src={player.avatar_url}
                  alt={displayName}
                  className="size-16 rounded-2xl bg-[#e8f5ee] text-[20px] font-black text-[#2a6b4a]"
                >
                  {displayJersey != null ? displayJersey : initials(displayName)}
                </Avatar>
                <div className="min-w-0">
                  <h2 className="truncate text-[20px] font-black leading-tight text-[#302f2b]">
                    {displayName}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#726f6b]">
                    {(client?.email ?? playerEmail) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3.5" />{client?.email ?? playerEmail}
                      </span>
                    )}
                    {(client?.whatsapp ?? playerWhatsapp) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5" />{client?.whatsapp ?? playerWhatsapp}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Dumbbell className="size-3.5" />{trainingDays} días/semana
                    </span>
                    {client?.created_at && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5" />Desde {fmtDate(client.created_at)}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatusBadge status={displayPlayerStatus} />
                    <FedBadge status={displayFederationStatus} />
                    {player.current_squad_name && (
                      <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6b7280]">
                        {player.current_squad_name}
                      </span>
                    )}
                    {displayPosition && (
                      <span className="rounded-full bg-[#f0f9f4] px-2.5 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">
                        {displayPosition}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Segmented control ────────────────────────────────────── */}
          <div className="overflow-x-auto">
            <div
              role="tablist"
              aria-label="Secciones del perfil"
              className="inline-flex w-max min-w-full gap-1 rounded-xl border border-[#edece7] bg-[#fafaf8] p-1 sm:w-auto sm:min-w-0"
            >
              {PLAYER_TABS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-bold transition-colors ${
                    tab === key ? 'bg-white text-[#302f2b]' : 'text-[#726f6b] hover:text-[#302f2b]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Tab: Progreso ────────────────────────────────────────── */}
          {tab === 'progreso' && (
          <div className="flex flex-col gap-4">

          {/* 4 métricas — tira compacta */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ProfileStat icon={<TrendingUp className="size-4 text-[#726f6b]" />} label="Adherencia" value={adherencia != null ? `${adherencia}%` : '—'} valueColor={adherenciaColor} hint="últimas 4 sem." />
            <ProfileStat icon={<Clock className="size-4 text-[#726f6b]" />} label="Última sesión" value={lastSession ? fmtRelative(lastSession.logged_at) : '—'} hint={lastSession ? fmtDate(lastSession.logged_at) : 'Sin registros'} />
            <ProfileStat icon={<Dumbbell className="size-4 text-[#726f6b]" />} label="Sesiones" value={String(totalSessions)} hint="totales registradas" />
            <ProfileStat icon={<Zap className="size-4 text-[#726f6b]" />} label="RPE prom." value={avgRpe ?? '—'} valueColor={avgRpe ? rpeColor(parseFloat(avgRpe)) : '#8a8985'} hint="últ. 10 sesiones" />
          </div>

          {/* Carga semanal (UA = tiempo × RPE) — número simple que acompaña la tendencia */}
          <div className="flex items-center justify-between rounded-2xl border border-[#edece7] bg-white px-5 py-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#726f6b]">Carga de la semana</p>
              <p className="text-[10px] text-[#8a8985]">UA = tiempo × RPE · últ. 7 días</p>
            </div>
            <p className="text-[22px] font-black leading-none text-[#302f2b]">
              {formatWeeklyUA(weeklyUA)}
            </p>
          </div>

          {/* Tendencia de esfuerzo + Rutina actual — vista rápida a dos columnas */}
          <div className="grid gap-4 lg:grid-cols-2">

            <PlayerRpeTrend sessions={sessions} />

            {/* Rutina actual */}
            <div className="rounded-2xl border border-[#edece7] bg-white p-5">
              <p className="mb-4 text-[13px] font-bold text-[#302f2b]">Rutina actual</p>
              {assignment ? (
                <div className="flex flex-col gap-3">
                  <div className="rounded-xl border border-[#e8f5ee] bg-[#f5fbf7] px-4 py-3">
                    <p className="text-[15px] font-bold text-[#1a3829]">{assignment.routine_name}</p>
                    <p className="mt-0.5 text-[12px] text-[#2a6b4a]">{formatAssignedAgo(assignment.assigned_at)}</p>
                  </div>
                  {assignment.routine_id && (
                    <a
                      href={`${routineBasePath}/${assignment.routine_id}`}
                      className="inline-flex items-center justify-center rounded-lg border border-[#edece7] bg-white py-2.5 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                    >
                      Ver detalle →
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Dumbbell className="mx-auto size-8 text-[#8a8985]" strokeWidth={1.5} />
                  <p className="mt-3 text-[14px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
                </div>
              )}
            </div>

          </div>

          <div className="flex flex-col gap-4">

              {/* Heatmap */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-[13px] font-bold text-[#302f2b]">Actividad — últimas 12 semanas</p>
                  <div className="flex items-center gap-3 text-[11px] text-[#726f6b]">
                    <span className="flex items-center gap-1"><span className="block size-2.5 rounded-sm bg-[var(--admin-btn)]" />Entrenó</span>
                    <span className="flex items-center gap-1"><span className="block size-2.5 rounded-sm bg-[#eeecea]" />Sin registro</span>
                  </div>
                </div>
                {!client ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <TrendingUp className="size-8 text-[#8a8985]" strokeWidth={1.5} />
                    <p className="mt-2 text-[13px] text-[#726f6b]">Sin perfil de atleta vinculado todavía</p>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-1.5">
                      {DOW_LABELS.map((label) => (
                        <div key={label} className="w-[18px] text-center text-[10px] font-semibold text-[#8a8985]">{label}</div>
                      ))}
                    </div>
                    <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
                      {heatmapWeeks.map((week, wi) => (
                        <div key={wi} className="flex flex-col gap-1.5">
                          {week.map((day, di) => (
                            <div
                              key={`${wi}-${di}`}
                              title={day ?? undefined}
                              className="size-[18px] rounded-[3px]"
                              style={{ background: !day ? 'transparent' : sessionDays.has(day) ? '#2a6b4a' : '#eeecea' }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Historial de sesiones */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <p className="mb-4 text-[13px] font-bold text-[#302f2b]">
                  Historial de sesiones
                  {sessions.length > 0 && (
                    <span className="ml-2 text-[12px] font-normal text-[#726f6b]">({sessions.length} cargadas)</span>
                  )}
                </p>
                {sessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Clock className="size-8 text-[#8a8985]" strokeWidth={1.5} />
                    <p className="mt-2 text-[13px] text-[#726f6b]">Sin sesiones registradas todavía</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {sessions.slice(0, 12).map((s) => {
                      return (
                      <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#f3f4f6] px-4 py-3 transition-colors hover:border-[#e5e5e0]">
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#302f2b]">
                            {s.source === 'calendar' ? (s.event_title ?? 'Pulse calendario') : fmtRelative(s.logged_at)}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            {s.source === 'calendar' && (
                              <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2a6b4a]">
                                Calendario
                              </span>
                            )}
                            <p className="text-[11px] text-[#726f6b]">{fmtDate(s.logged_at)}</p>
                            {s.duration_minutes != null && s.duration_minutes > 0 && (
                              <span className="flex items-center gap-1 text-[11px] text-[#726f6b]">
                                <Clock className="size-3" strokeWidth={1.75} />{formatDuration(s.duration_minutes)}
                              </span>
                            )}
                          </div>
                          {s.comments && (
                            <p className="mt-0.5 truncate text-[12px] text-[#5e5d5c]">&ldquo;{s.comments}&rdquo;</p>
                          )}
                        </div>
                        {s.rpe != null && (
                          <div className="shrink-0 rounded-xl px-3 py-1.5 text-center" style={{ background: rpeBg(s.rpe) }}>
                            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: rpeColor(s.rpe) }}>RPE</p>
                            <p className="text-[17px] font-black leading-tight" style={{ color: rpeColor(s.rpe) }}>{s.rpe}</p>
                          </div>
                        )}
                      </div>
                      )
                    })}
                  </div>
                )}
              </div>

          </div>

          </div>
          )}

          {/* ── Tab: Datos del jugador ───────────────────────────────── */}
          {tab === 'datos' && (
            <div className="grid gap-4 xl:grid-cols-2">

              {/* Datos del jugador */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-[13px] font-bold text-[#302f2b]">Datos del jugador</p>
                  {canEditPersonal && (
                    <button
                      type="button"
                      onClick={openPersonalEditor}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold text-[#2a6b4a] transition-[background-color,transform] hover:bg-[#f0f9f4] active:scale-[0.98]"
                    >
                      <Pencil className="size-3.5" />
                      Editar
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {([
                    { label: 'Email',       value: client?.email       ?? playerEmail       ?? '—' },
                    { label: 'WhatsApp',    value: client?.whatsapp    ?? playerWhatsapp    ?? '—' },
                    { label: 'Días/semana', value: `${trainingDays} días` },
                    {
                      label: 'Documento',
                      value: profilePlayer?.document_number
                        ? `${profilePlayer.document_type ?? 'DNI'} ${profilePlayer.document_number}`
                        : profilePlayer?.identification_number ?? '—',
                    },
                    { label: 'División',    value: player.current_squad_name || '—' },
                    { label: 'Posición',    value: displayPosition || '—' },
                    { label: 'N° camiseta', value: displayJersey != null ? `#${displayJersey}` : '—' },
                    { label: 'Objetivo',    value: playerGoal || '—' },
                    {
                      label: 'Estado de ficha',
                      node: (() => {
                        const cfg = FED_STATUS_CONFIG[displayFederationStatus ?? 'sin_ficha'] ?? FED_STATUS_CONFIG.sin_ficha
                        return (
                          <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color: cfg!.color, background: cfg!.bg }}>
                            {cfg!.label}
                          </span>
                        )
                      })(),
                    },
                    ...(federationId ? [{ label: 'N° de ficha', value: federationId }] : []),
                    ...(federationExpiry
                      ? [{
                          label: 'Vencimiento de ficha',
                          value: new Date(federationExpiry).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
                        }]
                      : []),
                  ] as { label: string; value?: string; node?: React.ReactNode }[]).map(({ label, value, node }) => (
                    <div key={label} className="flex items-center justify-between gap-2 border-b border-[#f5f5f3] py-1.5 last:border-0">
                      <span className="shrink-0 text-[12px] text-[#726f6b]">{label}</span>
                      {node ?? (
                        <span className="truncate text-right text-[13px] font-semibold text-[#302f2b]">{value}</span>
                      )}
                    </div>
                  ))}
                </div>

                {(fedExpired || fedExpiringSoon) && (
                  <div
                    className="mt-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold leading-snug"
                    style={fedExpired
                      ? { background: '#fef2f2', color: '#991b1b' }
                      : { background: '#fff8eb', color: '#92400e' }}
                  >
                    {fedExpired
                      ? `⚠️ La ficha venció hace ${Math.abs(fedExpiryDays!)} ${Math.abs(fedExpiryDays!) === 1 ? 'día' : 'días'}.`
                      : `⏳ La ficha vence en ${fedExpiryDays} ${fedExpiryDays === 1 ? 'día' : 'días'}.`}
                  </div>
                )}
              </div>

              {/* Notas (editable) — campo libre a disposición del coach */}
              <div className="flex flex-col rounded-2xl border border-[#edece7] bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[13px] font-bold text-[#302f2b]">Notas</p>
                  {notesDraft !== (((client?.notes ?? playerNotes) ?? '') as string) && (
                    <button
                      type="button"
                      onClick={saveNotes}
                      disabled={savingNotes}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
                    >
                      {savingNotes ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      Guardar
                    </button>
                  )}
                </div>
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={4}
                  placeholder="Comentarios del cuerpo técnico. Lo que quieras registrar de este jugador."
                  className="w-full flex-1 resize-none rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 py-3 text-[14px] leading-relaxed text-[#302f2b] outline-none placeholder:text-[#b8b7b2] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
                />
              </div>

              {/* Zona de peligro */}
              <div className="rounded-2xl border border-[#fee2e2] bg-[#fff8f8] p-5 xl:col-span-2">
                <p className="mb-1 text-[13px] font-bold text-[#dc2626]">Zona de peligro</p>
                <p className="mb-4 text-[12px] text-[#726f6b]">
                  Al eliminar al jugador lo quitás del plantel. Sus sesiones y notas quedan guardadas.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#fecaca] bg-white px-4 py-2 text-[13px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fee2e2]"
                >
                  <AlertTriangle className="size-4" />
                  Dar de baja del plantel
                </button>
              </div>

            </div>
          )}
        </div>
      )}

      {/* Modal edición de datos personales */}
      {showEditPersonal && personalForm && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingPersonal) setShowEditPersonal(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-player-title"
            className="max-h-[92dvh] w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#f0efeb] px-5 py-4 sm:px-6">
              <div>
                <h3 id="edit-player-title" className="text-[18px] font-black text-[#302f2b]">
                  Editar datos del jugador
                </h3>
                <p className="mt-1 text-[13px] text-[#726f6b]">
                  Estos datos se sincronizan con el perfil de atleta.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditPersonal(false)}
                disabled={savingPersonal}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#726f6b] transition-colors hover:bg-[#f0efea] disabled:opacity-50"
                aria-label="Cerrar"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[calc(92dvh-142px)] overflow-y-auto px-5 py-5 sm:px-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Datos personales — solo vista: los edita el atleta desde su app */}
                <div className="rounded-xl border border-[#edece7] bg-[#fafaf8] p-4 sm:col-span-2">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Lock className="size-3.5 shrink-0 text-[#726f6b]" />
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#726f6b]">
                      Datos personales
                    </span>
                    <span className="rounded-full bg-[#edece7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#726f6b]">
                      Solo vista
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {[
                      { label: 'Nombre completo', value: personalForm.full_name || '—' },
                      { label: 'Email', value: personalForm.email || '—' },
                      { label: 'WhatsApp', value: personalForm.whatsapp || '—' },
                      {
                        label: 'Documento',
                        value: personalForm.document_number
                          ? `${personalForm.document_type || 'DNI'} ${personalForm.document_number}`
                          : '—',
                      },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-baseline justify-between gap-2">
                        <span className="shrink-0 text-[12px] text-[#726f6b]">{label}</span>
                        <span className="truncate text-right text-[13px] font-semibold text-[#302f2b]">{value}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] leading-snug text-[#8a8985]">
                    Solo el atleta puede modificar esta información desde su aplicación. Si falta algún
                    dato, se lo pedimos ahí.
                  </p>
                </div>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Días por semana</span>
                  <select
                    value={personalForm.training_days_per_week}
                    onChange={(e) => updatePersonal('training_days_per_week', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  >
                    {TRAINING_DAYS.map((day) => (
                      <option key={day} value={String(day)}>{day} {day === 1 ? 'día' : 'días'}</option>
                    ))}
                  </select>
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">N° camiseta</span>
                  <input
                    type="number"
                    min={0}
                    value={personalForm.jersey_number}
                    onChange={(e) => updatePersonal('jersey_number', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none placeholder:text-[#a7a8b8] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                    placeholder="Ej: 10"
                  />
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Posición</span>
                  <select
                    value={personalForm.playing_position}
                    onChange={(e) => updatePersonal('playing_position', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  >
                    <option value="">Sin posición</option>
                    <optgroup label="Solo grupo">
                      <option value="Forwards">Forwards</option>
                      <option value="Tres cuartos">Tres cuartos</option>
                    </optgroup>
                    {RUGBY_POSITIONS.map((g) => (
                      <optgroup key={g.group} label={g.group}>
                        {g.positions.map((pos) => (
                          <option key={pos} value={pos}>{pos}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                {squads.length > 0 && (
                  <label className="sm:col-span-2">
                    <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">División</span>
                    <select
                      value={personalForm.current_squad_id}
                      onChange={(e) => updatePersonal('current_squad_id', e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                    >
                      {assignableSquads(squads).map((squad) => (
                        <option key={squad.id} value={squad.id}>{squad.name}</option>
                      ))}
                    </select>
                  </label>
                )}

                {/* ── Estado en el plantel (semáforo) ── */}
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-[#374151]">Estado en el plantel</span>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(STATUS_CONFIG).filter(([k]) => k !== 'no_seleccionado').map(([key, cfg]) => {
                      const active = personalForm.player_status === key
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updatePersonal('player_status', key)}
                          className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-[transform,background-color,border-color] active:scale-[0.98] ${
                            active ? 'shadow-sm' : 'border-[#d1d5db] bg-white hover:border-[#2a6b4a]/30'
                          }`}
                          style={active ? { background: cfg.bg, borderColor: cfg.color } : {}}
                        >
                          <span className="size-2.5 shrink-0 rounded-full" style={{ background: active ? cfg.color : '#d1d5db' }} />
                          <span className="text-[13px] font-semibold" style={{ color: active ? cfg.color : '#374151' }}>
                            {cfg.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* ── Ficha / Fichaje federativo ── */}
                <div className="mt-1 border-t border-[#f0efeb] pt-3 sm:col-span-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#726f6b]">Ficha / Fichaje</p>
                </div>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Estado de ficha</span>
                  <select
                    value={personalForm.federation_status}
                    onChange={(e) => updatePersonal('federation_status', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  >
                    <option value="sin_ficha">Sin ficha</option>
                    <option value="tramite">En trámite</option>
                    <option value="vigente">Vigente</option>
                    <option value="vencida">Vencida</option>
                  </select>
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">N° de ficha</span>
                  <input
                    value={personalForm.federation_id}
                    onChange={(e) => updatePersonal('federation_id', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none placeholder:text-[#a7a8b8] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                    placeholder="Ej: URR 12345"
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Vencimiento de la ficha</span>
                  <input
                    type="date"
                    value={personalForm.federation_expiry}
                    onChange={(e) => updatePersonal('federation_expiry', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                  />
                </label>

                <label>
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Objetivo</span>
                  <input
                    value={personalForm.goal}
                    onChange={(e) => updatePersonal('goal', e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[16px] text-[#111827] outline-none placeholder:text-[#a7a8b8] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                    placeholder="Ej: Fuerza, vuelta a competir..."
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">Notas</span>
                  <textarea
                    value={personalForm.notes}
                    onChange={(e) => updatePersonal('notes', e.target.value)}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-[#d1d5db] bg-white px-4 py-3 text-[16px] text-[#111827] outline-none placeholder:text-[#a7a8b8] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a] sm:text-[14px]"
                    placeholder="Contexto, preferencias o datos útiles para el cuerpo técnico."
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-[#f0efeb] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={() => setShowEditPersonal(false)}
                disabled={savingPersonal}
                className="min-h-[44px] rounded-lg px-5 text-[14px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void savePersonalData()}
                disabled={savingPersonal}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
              >
                {savingPersonal ? <Loader2 className="size-4 animate-spin" /> : null}
                Guardar cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmación de baja */}
      {showDeleteConfirm && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowDeleteConfirm(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-[#fee2e2]">
              <AlertTriangle className="size-6 text-[#dc2626]" />
            </div>
            <h3 className="text-[17px] font-bold text-[#302f2b]">¿Dar de baja a {displayName}?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#726f6b]">
              Se eliminará del plantel. Sus sesiones y notas quedan guardadas en el sistema.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 rounded-lg border border-[#edece7] py-2.5 text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#fafaf8] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void deletePlayer()}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#dc2626] py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#b91c1c] disabled:opacity-50"
              >
                {deleting ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : 'Sí, dar de baja'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ProfileStat({
  icon,
  label,
  value,
  hint,
  valueColor = '#302f2b',
  className = '',
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint: string
  valueColor?: string
  className?: string
}) {
  return (
    <div className={`rounded-2xl border border-[#edece7] bg-white px-3.5 py-3 ${className}`}>
      <div className="mb-1 flex items-center gap-1.5">
        {icon}
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#726f6b]">{label}</p>
      </div>
      <p className="text-[22px] font-black leading-none" style={{ color: valueColor }}>{value}</p>
      <p className="mt-1 text-[10px] text-[#b0b0a8]">{hint}</p>
    </div>
  )
}

// ── Drawer de alta (modal centrado, mismo diseño que Nuevo Cliente) ───────────

// ── Importacion de plantel por planilla ─────────────────────────────────────

type SheetRow = Record<string, unknown>

type ImportColMap = {
  full_name: string
  email: string
  phone: string
  document_type: string
  document_number: string
  identification_number: string
  squad: string
  jersey_number: string
  playing_position: string
  training_days: string
  goal: string
  notes: string
}

type ImportPlayer = {
  rowNumber: number
  full_name: string
  email: string
  phone: string
  document_type: string
  document_number: string
  identification_number: string
  current_squad_id: string
  current_squad_name: string
  jersey_number: number | null
  playing_position: string | null
  training_days: number
  goal: string | null
  notes: string | null
  errors: string[]
  duplicate: { reason: 'existing' | 'sheet'; name: string } | null
}

const IMPORT_FIELDS: { key: keyof ImportColMap; label: string; required?: boolean }[] = [
  { key: 'full_name', label: 'Nombre completo', required: true },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Teléfono', required: true },
  { key: 'document_type', label: 'Tipo de documento' },
  { key: 'document_number', label: 'N° de documento', required: true },
  { key: 'identification_number', label: 'Documento completo' },
  { key: 'squad', label: 'División' },
  { key: 'jersey_number', label: 'N° camiseta' },
  { key: 'playing_position', label: 'Posición' },
  { key: 'training_days', label: 'Días/semana' },
  { key: 'goal', label: 'Objetivo' },
  { key: 'notes', label: 'Notas' },
]

const EMPTY_IMPORT_MAP: ImportColMap = {
  full_name: '',
  email: '',
  phone: '',
  document_type: '',
  document_number: '',
  identification_number: '',
  squad: '',
  jersey_number: '',
  playing_position: '',
  training_days: '',
  goal: '',
  notes: '',
}

const IMPORT_HEADER_ALIASES: Record<keyof ImportColMap, string[]> = {
  full_name: ['nombre', 'nombre completo', 'apellido y nombre', 'nombre y apellido', 'jugador', 'alumno', 'cliente'],
  email: ['email', 'mail', 'correo', 'correo electronico', 'e-mail'],
  phone: ['telefono', 'teléfono', 'celular', 'whatsapp', 'n telefono', 'numero de telefono'],
  document_type: ['tipo documento', 'tipo de documento', 'tipo doc', 'documento tipo'],
  document_number: ['numero documento', 'n documento', 'nro documento', 'numero de documento', 'dni numero', 'dni n', 'documento numero'],
  identification_number: ['dni', 'documento', 'identificacion', 'identificación', 'n identificacion', 'numero de identificacion', 'id'],
  squad: ['division', 'división', 'plantel', 'categoria', 'categoría', 'equipo'],
  jersey_number: ['camiseta', 'numero camiseta', 'n camiseta', 'dorsal'],
  playing_position: ['posicion', 'posición', 'puesto'],
  training_days: ['dias', 'dias semana', 'dias por semana', 'entrenamientos semana'],
  goal: ['objetivo', 'objetivo principal'],
  notes: ['notas', 'observaciones', 'comentarios'],
}

function normalizeImportText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function cellText(row: SheetRow, header: string) {
  if (!header) return ''
  const value = row[header]
  if (value == null) return ''
  return String(value).trim()
}

function detectImportMap(headers: string[]): ImportColMap {
  const normalizedHeaders = headers.map((header) => ({
    raw: header,
    normalized: normalizeImportText(header),
  }))

  return IMPORT_FIELDS.reduce<ImportColMap>((map, field) => {
    const aliases = IMPORT_HEADER_ALIASES[field.key].map(normalizeImportText)
    const exact = normalizedHeaders.find((header) => aliases.includes(header.normalized))
    const partial = normalizedHeaders.find((header) =>
      aliases.some((alias) => header.normalized.includes(alias) || alias.includes(header.normalized)),
    )
    map[field.key] = exact?.raw ?? partial?.raw ?? ''
    return map
  }, { ...EMPTY_IMPORT_MAP })
}

function findSquadByName(squads: Squad[], name: string) {
  const normalized = normalizeImportText(name)
  if (!normalized) return null
  return squads.find((squad) => normalizeImportText(squad.name) === normalized) ?? null
}

function parseTrainingDays(value: string) {
  const n = Number(value.replace(',', '.'))
  if (!Number.isFinite(n)) return 3
  return Math.min(7, Math.max(1, Math.round(n)))
}

function parseJerseyNumber(value: string) {
  if (!value) return null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 999) return null
  return n
}

function parseDocumentParts(typeValue: string, numberValue: string, combinedValue: string) {
  const explicitType = typeValue.trim()
  const explicitNumber = numberValue.trim()
  if (explicitNumber) {
    return {
      type: explicitType || 'DNI',
      number: explicitNumber,
      combined: `${explicitType || 'DNI'} ${explicitNumber}`.trim(),
    }
  }

  const combined = combinedValue.trim()
  if (!combined) return { type: explicitType || 'DNI', number: '', combined: '' }
  const match = combined.match(/^([A-Za-zÁÉÍÓÚÜÑáéíóúüñ. -]{2,})\s+(.+)$/)
  if (!match) return { type: explicitType || 'DNI', number: combined, combined: `${explicitType || 'DNI'} ${combined}`.trim() }

  const parsedType = match[1]?.trim().replace(/\.$/, '') || explicitType || 'DNI'
  const parsedNumber = match[2]?.trim() ?? ''
  return { type: explicitType || parsedType, number: parsedNumber, combined: `${explicitType || parsedType} ${parsedNumber}`.trim() }
}

function buildImportPlayers(
  rows: SheetRow[],
  colMap: ImportColMap,
  squads: Squad[],
  defaultSquadId: string,
  existingDocs: Map<string, string>,
): ImportPlayer[] {
  const defaultSquad = squads.find((squad) => squad.id === defaultSquadId) ?? squads[0] ?? null
  const seenInSheet = new Map<string, number>() // docKey → rowNumber de la primera aparición

  return rows.map((row, index) => {
    const squadName = cellText(row, colMap.squad)
    const squad = findSquadByName(squads, squadName) ?? defaultSquad
    const fullName = cellText(row, colMap.full_name)
    const email = cellText(row, colMap.email).toLowerCase()
    const phone = cellText(row, colMap.phone)
    const document = parseDocumentParts(
      cellText(row, colMap.document_type),
      cellText(row, colMap.document_number),
      cellText(row, colMap.identification_number),
    )
    const errors: string[] = []

    if (!fullName) errors.push('Falta nombre')
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email inválido')
    if (!phone) errors.push('Falta teléfono')
    if (!document.number) errors.push('Falta N° de documento')
    if (!squad) errors.push(squadName ? `División no encontrada: ${squadName}` : 'Falta división default')

    // Deduplicación por documento: contra el plantel ya cargado y contra la propia planilla.
    const key = documentKey(document.type, document.number)
    let duplicate: ImportPlayer['duplicate'] = null
    if (key) {
      const existingName = existingDocs.get(key)
      if (existingName) {
        duplicate = { reason: 'existing', name: existingName }
      } else if (seenInSheet.has(key)) {
        duplicate = { reason: 'sheet', name: `fila ${seenInSheet.get(key)}` }
      } else {
        seenInSheet.set(key, index + 2)
      }
    }

    return {
      rowNumber: index + 2,
      full_name: fullName,
      email,
      phone,
      document_type: document.type,
      document_number: document.number,
      identification_number: document.combined,
      current_squad_id: squad?.id ?? '',
      current_squad_name: squad?.name ?? '',
      jersey_number: parseJerseyNumber(cellText(row, colMap.jersey_number)),
      playing_position: cellText(row, colMap.playing_position) || null,
      training_days: parseTrainingDays(cellText(row, colMap.training_days)),
      goal: cellText(row, colMap.goal) || null,
      notes: cellText(row, colMap.notes) || null,
      errors,
      duplicate,
    }
  }).filter((player) =>
    player.full_name || player.email || player.phone || player.document_number || player.identification_number,
  )
}

function downloadRosterTemplate() {
  const headers = [
    'Nombre completo',
    'Email',
    'Teléfono',
    'Tipo documento',
    'N° documento',
    'División',
    'N° camiseta',
    'Posición',
    'Días/semana',
    'Objetivo',
    'Notas',
  ]
  const sample = [
    'Juan Perez',
    '',
    '+54 341 1234567',
    'DNI',
    '30123456',
    'Primera',
    '10',
    'Apertura',
    '3',
    'Fuerza',
    'Viene de una lesion de hombro.',
  ]
  const csv = [headers, sample]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla-plantel-blox.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function ImportPlayerRosterModal({
  open,
  clubId,
  squads,
  token,
  onClose,
  onImported,
}: {
  open: boolean
  clubId: string
  squads: Squad[]
  token: string
  onClose: () => void
  onImported: () => void
}) {
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'done'>('upload')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<SheetRow[]>([])
  const [colMap, setColMap] = useState<ImportColMap>(EMPTY_IMPORT_MAP)
  const [defaultSquadId, setDefaultSquadId] = useState('')
  const [importing, setImporting] = useState(false)
  const [created, setCreated] = useState(0)
  const [failedRows, setFailedRows] = useState<{ rowNumber: number; error: string }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [existingDocs, setExistingDocs] = useState<Map<string, string>>(new Map())
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open && squads.length > 0 && !defaultSquadId) setDefaultSquadId(squads[0].id)
  }, [open, squads, defaultSquadId])

  // Documentos ya cargados en el plantel, para marcar duplicados en la planilla.
  useEffect(() => {
    if (!open) return
    void fetch(`/api/club/players?club_id=${clubId}&documents=1`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j: { documents?: { key: string; full_name: string }[] }) => {
        setExistingDocs(new Map((j.documents ?? []).map((d) => [d.key, d.full_name] as const)))
      })
      .catch(() => setExistingDocs(new Map()))
  }, [open, clubId, token])

  function reset() {
    setStep('upload')
    setHeaders([])
    setRows([])
    setColMap(EMPTY_IMPORT_MAP)
    setDefaultSquadId(squads[0]?.id ?? '')
    setImporting(false)
    setCreated(0)
    setFailedRows([])
    setError(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleFile(file: File) {
    setError(null)
    try {
      const XLSX = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]!]
      if (!sheet) throw new Error('El archivo no tiene hojas válidas.')
      const data = XLSX.utils.sheet_to_json<SheetRow>(sheet, { defval: '' })
      if (data.length === 0) throw new Error('La planilla está vacía.')
      const detectedHeaders = Object.keys(data[0] ?? {})
      setHeaders(detectedHeaders)
      setRows(data)
      setColMap(detectImportMap(detectedHeaders))
      setStep('mapping')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer la planilla.')
    }
  }

  const preview = useMemo(
    () => buildImportPlayers(rows, colMap, squads, defaultSquadId, existingDocs),
    [rows, colMap, squads, defaultSquadId, existingDocs],
  )
  const invalidCount = preview.filter((player) => player.errors.length > 0).length
  const duplicateCount = preview.filter((player) => player.errors.length === 0 && player.duplicate).length
  const readyCount = preview.length - invalidCount - duplicateCount

  async function submitImport() {
    // Solo se importan filas completas y no duplicadas. Los duplicados se saltean.
    const toImport = preview.filter((player) => player.errors.length === 0 && !player.duplicate)
    if (invalidCount > 0 || toImport.length === 0) return
    setImporting(true)
    setCreated(0)
    setFailedRows([])

    const failures: { rowNumber: number; error: string }[] = []
    let ok = 0

    for (const player of toImport) {
      const res = await fetch('/api/club/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          club_id: clubId,
          full_name: player.full_name,
          email: player.email,
          whatsapp: player.phone,
          training_days_per_week: player.training_days,
          goal: player.goal,
          notes: player.notes,
          identification_number: player.identification_number,
          document_type: player.document_type,
          document_number: player.document_number,
          jersey_number: player.jersey_number,
          playing_position: player.playing_position,
          current_squad_id: player.current_squad_id,
          player_status: 'disponible',
          federation_status: 'sin_ficha',
        }),
      })
      const json = await res.json().catch(() => ({})) as { ok?: boolean; error?: string }
      if (res.ok && json.ok) {
        ok += 1
        setCreated(ok)
      } else {
        failures.push({ rowNumber: player.rowNumber, error: json.error ?? 'No se pudo crear.' })
        setFailedRows([...failures])
      }
    }

    setImporting(false)
    setStep('done')
    if (ok > 0) onImported()
  }

  if (!open) return null

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget && !importing) handleClose() }}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      style={{ background: 'rgba(0,0,0,0.45)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-[680px] overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[#f0efeb] px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#f0f9f4]">
              <FileSpreadsheet className="size-5 text-[#2a6b4a]" />
            </div>
            <div>
              <h2 className="text-[20px] font-semibold text-[#1a1a1a]">Importar plantel</h2>
              <p className="mt-0.5 text-[13px] text-[#6b7280]">Subí un Excel, CSV o una exportación de Google Sheets.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151] disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        <div className="max-h-[calc(90dvh-148px)] overflow-y-auto px-6 py-5">
          {step === 'upload' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) void handleFile(file) }}
                onDragOver={(e) => e.preventDefault()}
                className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#d1d5db] bg-[#fafaf8] px-6 py-12 text-center transition-colors hover:border-[#2a6b4a] hover:bg-[#f4faf6]"
              >
                <Upload className="size-7 text-[#2a6b4a]" />
                <span className="text-[15px] font-bold text-[#302f2b]">Arrastra la planilla o hace click para subir</span>
                <span className="text-[13px] text-[#726f6b]">Acepta .xlsx, .xls y .csv</span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleFile(file) }}
              />

              <div className="rounded-2xl border border-[#edece7] bg-white p-4">
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
                  <div>
                    <p className="text-[13px] font-bold uppercase tracking-wider text-[#374151]">Columnas esperadas</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#726f6b]">
                      Mínimo: nombre completo, teléfono y documento. Email es opcional; si lo dejás vacío no se envía invitación.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadRosterTemplate}
                    className="w-full shrink-0 rounded-lg border border-[#d1d5db] px-3 py-2 text-[13px] font-semibold text-[#2a6b4a] hover:bg-[#f0f9f4] sm:w-auto"
                  >
                    Descargar CSV
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'mapping' && (
            <div className="space-y-4">
              <p className="text-[14px] text-[#6b7280]">
                Detectamos {rows.length} filas. Revisá que cada dato de BLOX apunte a la columna correcta.
              </p>

              <div className="rounded-2xl border border-[#edece7] bg-[#fafaf8] p-4">
                <label className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                  División default
                </label>
                <select
                  value={defaultSquadId}
                  onChange={(e) => setDefaultSquadId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none"
                >
                  {squads.map((squad) => <option key={squad.id} value={squad.id}>{squad.name}</option>)}
                </select>
                <p className="mt-2 text-[12px] text-[#726f6b]">Se usa cuando la fila no trae division o no coincide con una existente.</p>
              </div>

              <div className="space-y-3 rounded-2xl border border-[#edece7] bg-white p-4">
                {IMPORT_FIELDS.map((field) => (
                  <div key={field.key} className="grid gap-2 sm:grid-cols-[1fr_240px] sm:items-center">
                    <label className="text-[13px] font-semibold text-[#374151]">
                      {field.label}{field.required && <span className="text-[#e04a6b]"> *</span>}
                    </label>
                    <select
                      value={colMap[field.key]}
                      onChange={(e) => setColMap((map) => ({ ...map, [field.key]: e.target.value }))}
                      className="h-10 rounded-xl border border-[#d1d5db] bg-white px-3 text-[14px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none"
                    >
                      <option value="">No usar</option>
                      {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border px-4 py-3 ${invalidCount > 0 ? 'border-[#fecaca] bg-[#fff5f5]' : 'border-[#bbf7d0] bg-[#f0fdf4]'}`}>
                <p className="text-[14px] font-bold text-[#302f2b]">
                  {readyCount} listos · {duplicateCount} duplicados · {invalidCount} con errores
                </p>
                <p className="mt-1 text-[12px] text-[#6b7280]">
                  {invalidCount > 0
                    ? 'Corregí las filas con errores para poder importar.'
                    : duplicateCount > 0
                      ? 'Los duplicados (mismo documento) se saltean automáticamente.'
                      : 'Todo listo para importar.'}
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#edece7]">
                <table className="w-full min-w-[720px] text-left text-[13px]">
                  <thead className="bg-[#fafaf8] text-[11px] uppercase tracking-wider text-[#726f6b]">
                    <tr>
                      <th className="px-3 py-2">Fila</th>
                      <th className="px-3 py-2">Jugador</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Teléfono</th>
                      <th className="px-3 py-2">Documento</th>
                      <th className="px-3 py-2">División</th>
                      <th className="px-3 py-2">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 80).map((player) => (
                      <tr key={player.rowNumber} className="border-t border-[#f0efeb]">
                        <td className="px-3 py-2 text-[#726f6b]">{player.rowNumber}</td>
                        <td className="px-3 py-2 font-semibold text-[#302f2b]">{player.full_name || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.email || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.phone || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">
                          {player.document_number ? `${player.document_type} ${player.document_number}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.current_squad_name || '—'}</td>
                        <td className="px-3 py-2">
                          {player.errors.length > 0 ? (
                            <span className="text-[12px] font-semibold text-[#dc2626]">{player.errors.join(', ')}</span>
                          ) : player.duplicate ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[11px] font-bold text-[#92400e]"
                              title={player.duplicate.reason === 'existing'
                                ? `Ya cargado en el plantel: ${player.duplicate.name}`
                                : `Documento repetido en la planilla (${player.duplicate.name})`}
                            >
                              <AlertTriangle className="size-3" />
                              {player.duplicate.reason === 'existing' ? 'Ya en el plantel' : 'Repetido'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                              <Check className="size-3" /> OK
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 80 && <p className="text-[12px] text-[#726f6b]">Mostrando las primeras 80 filas.</p>}
            </div>
          )}

          {step === 'done' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-4">
                <p className="text-[16px] font-bold text-[#166534]">{created} jugadores importados</p>
                <p className="mt-1 text-[13px] text-[#4d8c6e]">El plantel se actualizó con los jugadores creados correctamente.</p>
              </div>
              {failedRows.length > 0 && (
                <div className="rounded-2xl border border-[#fecaca] bg-[#fff5f5] px-4 py-4">
                  <p className="text-[14px] font-bold text-[#dc2626]">{failedRows.length} filas no se pudieron crear</p>
                  <ul className="mt-2 space-y-1 text-[13px] text-[#991b1b]">
                    {failedRows.map((row) => <li key={row.rowNumber}>Fila {row.rowNumber}: {row.error}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {importing && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f0f9f4] px-4 py-3 text-[13px] font-semibold text-[#2a6b4a]">
              <Loader2 className="size-4 animate-spin" /> Importando {created}/{readyCount}
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#dc2626]">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#f0efeb] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={step === 'upload' || step === 'done' ? handleClose : () => setStep(step === 'preview' ? 'mapping' : 'upload')}
            disabled={importing}
            className="w-full rounded-lg px-5 py-2.5 text-[14px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40 sm:w-auto"
          >
            {step === 'upload' || step === 'done' ? 'Cerrar' : 'Volver'}
          </button>
          {step === 'mapping' && (
            <button
              type="button"
              onClick={() => setStep('preview')}
              disabled={!colMap.full_name || !colMap.phone || (!colMap.document_number && !colMap.identification_number) || rows.length === 0}
              className="w-full rounded-lg bg-[var(--admin-btn)] px-6 py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50 sm:w-auto"
            >
              Revisar filas
            </button>
          )}
          {step === 'preview' && (
            <button
              type="button"
              onClick={() => void submitImport()}
              disabled={importing || invalidCount > 0 || readyCount === 0}
              className="w-full rounded-lg bg-[var(--admin-btn)] px-6 py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50 sm:w-auto"
            >
              Importar {readyCount}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function AddPlayerDrawer({
  open, clubId, squads, token, onClose, onAdded,
}: {
  open: boolean; clubId: string; squads: Squad[]
  token: string; onClose: () => void; onAdded: () => void
}) {
  const [form, setForm]       = useState<AddForm>(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [visible, setVisible] = useState(false)
  const [dupWarning, setDupWarning] = useState<{ player_id: string; full_name: string } | null>(null)

  useEffect(() => {
    if (open) {
      setVisible(true)
      if (squads.length > 0 && !form.current_squad_id) {
        setForm((f) => ({ ...f, current_squad_id: squads[0].id }))
      }
    } else {
      const t = setTimeout(() => setVisible(false), 180)
      return () => clearTimeout(t)
    }
  }, [open, squads]) // eslint-disable-line react-hooks/exhaustive-deps

  // Chequeo de duplicado por documento, en vivo (debounced). Avisa antes de guardar
  // si el documento ya está cargado en el plantel.
  useEffect(() => {
    const number = form.document_number.trim()
    if (!open || !number) { setDupWarning(null); return }
    const t = setTimeout(() => {
      const qs = new URLSearchParams({
        club_id: clubId,
        document_type: form.document_type,
        document_number: number,
      })
      void fetch(`/api/club/players?${qs.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((j: { duplicate?: { player_id: string; full_name: string } | null }) => setDupWarning(j.duplicate ?? null))
        .catch(() => { /* el guard del submit también corre en el server */ })
    }, 400)
    return () => clearTimeout(t)
  }, [open, clubId, token, form.document_type, form.document_number])

  function reset() { setForm(DEFAULT_FORM); setError(null); setLoading(false); setDupWarning(null) }
  function handleClose() { reset(); onClose() }

  function upd<K extends keyof AddForm>(field: K, value: AddForm[K]) {
    setForm((f) => ({ ...f, [field]: value }))
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim() || !form.current_squad_id) return
    if (!form.email.trim()) { setError('El email es obligatorio.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Revisá el formato del email.')
      return
    }
    if (!form.phone.trim()) { setError('El teléfono es obligatorio.'); return }
    if (!form.document_number.trim()) { setError('El documento es obligatorio.'); return }
    if (dupWarning) {
      setError(`${dupWarning.full_name} ya está cargado en el plantel con este documento.`)
      return
    }
    setLoading(true)
    setError(null)

    const whatsapp = `${form.country_code} ${form.phone.trim()}`

    const res = await fetch('/api/club/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        club_id:                clubId,
        full_name:              form.full_name,
        email:                  form.email || null,
        whatsapp:               whatsapp || null,
        training_days_per_week: form.training_days,
        goal:                   form.goal || null,
        notes:                  form.notes || null,
        identification_number:  form.document_number ? `${form.document_type} ${form.document_number}`.trim() : null,
        document_type:          form.document_type || null,
        document_number:        form.document_number || null,
        jersey_number:          form.jersey_number ? Number(form.jersey_number) : null,
        playing_position:       form.playing_position || null,
        current_squad_id:       form.current_squad_id,
        player_status:          form.player_status,
        federation_status:      form.federation_status,
      }),
    })

    const json = await res.json() as { ok?: boolean; error?: string }
    setLoading(false)
    if (!res.ok || !json.ok) { setError(json.error ?? 'No se pudo agregar el jugador.'); return }
    reset()
    onAdded()
  }

  if (!visible && !open) return null
  const isShowing = open && visible

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      style={{ background: 'rgba(0,0,0,0.45)', transition: 'opacity 180ms ease', opacity: isShowing ? 1 : 0 }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          transition: 'opacity 180ms ease, transform 180ms ease',
          opacity: isShowing ? 1 : 0,
          transform: isShowing ? 'translateY(0)' : 'translateY(16px)',
        }}
        className="max-h-[90dvh] w-full max-w-[520px] overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 rounded-t-2xl border-b border-[#f0efeb] bg-white px-5 pb-4 pt-6 sm:px-8 sm:pt-8">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[20px] font-semibold text-[#1a1a1a]">Nuevo cliente</h2>
              <p className="mt-0.5 text-[13px] text-[#6b7280]">Completá los datos para empezar a asignarle rutinas y hacer seguimiento.</p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="ml-4 flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="flex flex-col gap-6 px-5 pt-6 pb-2 sm:px-8">

            {/* Nombre completo */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Nombre completo <span className="text-[#e04a6b]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => upd('full_name', e.target.value)}
                placeholder="Ej: Juan Pérez"
                autoFocus
                maxLength={100}
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Email <span className="text-[#e04a6b]">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => upd('email', e.target.value)}
                placeholder="Ej: juan@gmail.com"
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* WhatsApp */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                WhatsApp <span className="text-[#e04a6b]">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={form.country_code}
                  onChange={(e) => upd('country_code', e.target.value)}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[14px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
                  ))}
                </select>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => upd('phone', e.target.value)}
                  placeholder="Número sin código"
                  className="h-11 flex-1 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                />
              </div>
            </div>

            {/* Días de entrenamiento */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Días de entrenamiento por semana
              </label>
              <div className="flex gap-2">
                {TRAINING_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => upd('training_days', d)}
                    className={`h-10 w-10 rounded-lg text-[15px] font-semibold transition-colors ${
                      form.training_days === d
                        ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] shadow-sm'
                        : 'border border-[#d1d5db] bg-white text-[#374151] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Objetivo */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Objetivo principal{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">— opcional</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {OBJECTIVES.map((obj) => (
                  <button
                    key={obj}
                    type="button"
                    onClick={() => upd('goal', form.goal === obj ? '' : obj)}
                    className={`rounded-lg border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                      form.goal === obj
                        ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                        : 'border-[#d1d5db] bg-white text-[#374151] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                    }`}
                  >
                    {obj}
                  </button>
                ))}
              </div>
            </div>

            {/* Notas */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Notas iniciales{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">— contexto, preferencias</span>
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => upd('notes', e.target.value)}
                placeholder="Ej: Experiencia de 2 años en el gym. Prefiere entrenar de mañana."
                rows={3}
                maxLength={500}
                className="resize-none rounded-xl border border-[#d1d5db] bg-white px-4 py-3 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* Documento */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Documento <span className="text-[#e04a6b]">*</span>
              </label>
              <div className="grid grid-cols-[104px_1fr] gap-2 sm:grid-cols-[110px_1fr]">
                <select
                  value={form.document_type}
                  onChange={(e) => upd('document_type', e.target.value)}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[14px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                >
                  <option value="DNI">DNI</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="CI">CI</option>
                  <option value="Otro">Otro</option>
                </select>
                <input
                  type="text"
                  required
                  value={form.document_number}
                  onChange={(e) => upd('document_number', e.target.value)}
                  placeholder="Ej: 30123456"
                  maxLength={40}
                  className={`h-11 rounded-xl border bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:outline-none focus:ring-2 ${
                    dupWarning
                      ? 'border-[#f0b100] focus:border-[#f0b100] focus:ring-[#f0b100]/20'
                      : 'border-[#d1d5db] focus:border-[#2a6b4a] focus:ring-[#2a6b4a]/15'
                  }`}
                />
              </div>
              {dupWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#b45309]" />
                  <p className="text-[13px] leading-snug text-[#92400e]">
                    <span className="font-bold">{dupWarning.full_name}</span> ya está cargado en el plantel con este documento. No se puede cargar dos veces.
                  </p>
                </div>
              )}
            </div>

            {/* Datos del plantel */}
            <div>
              <p className="mb-4 text-[11px] font-bold uppercase tracking-wider text-[#9ca3af]">Datos del plantel</p>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                    División <span className="text-[#e04a6b]">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={form.current_squad_id}
                      onChange={(e) => upd('current_squad_id', e.target.value)}
                      required
                      className="h-11 w-full appearance-none rounded-xl border border-[#d1d5db] bg-white pl-4 pr-9 text-[15px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                    >
                      <option value="" disabled>Seleccioná una división</option>
                      {squads.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                      N° camiseta
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={form.jersey_number}
                      onChange={(e) => upd('jersey_number', e.target.value)}
                      placeholder="Ej: 10"
                      className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                      Posición
                    </label>
                    <select
                      value={form.playing_position}
                      onChange={(e) => upd('playing_position', e.target.value)}
                      className="h-11 rounded-xl border border-[#d1d5db] bg-white px-3 text-[15px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                    >
                      <option value="">Sin posición</option>
                      <optgroup label="Solo grupo">
                        <option value="Forwards">Forwards</option>
                        <option value="Tres cuartos">Tres cuartos</option>
                      </optgroup>
                      {RUGBY_POSITIONS.map((g) => (
                        <optgroup key={g.group} label={g.group}>
                          {g.positions.map((pos) => (
                            <option key={pos} value={pos}>{pos}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            {/* Estado del jugador */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Estado en el plantel
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(STATUS_CONFIG).filter(([k]) => k !== 'no_seleccionado').map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => upd('player_status', key)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-[transform,background-color,border-color] active:scale-[0.98] ${
                      form.player_status === key
                        ? 'shadow-sm'
                        : 'border-[#d1d5db] bg-white hover:border-[#2a6b4a]/30'
                    }`}
                    style={
                      form.player_status === key
                        ? { background: cfg.bg, borderColor: cfg.color }
                        : {}
                    }
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: form.player_status === key ? cfg.color : '#d1d5db' }}
                    />
                    <span
                      className="text-[13px] font-semibold"
                      style={{ color: form.player_status === key ? cfg.color : '#374151' }}
                    >
                      {cfg.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ficha — solo el estado; el número y el vencimiento se cargan en el perfil */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                Ficha
              </label>
              <div className="relative">
                <select
                  value={form.federation_status}
                  onChange={(e) => upd('federation_status', e.target.value)}
                  className="h-11 w-full appearance-none rounded-xl border border-[#d1d5db] bg-white pl-4 pr-9 text-[15px] text-[#111827] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                >
                  <option value="sin_ficha">Sin ficha</option>
                  <option value="tramite">En trámite</option>
                  <option value="vigente">Vigente</option>
                  <option value="vencida">Vencida</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" />
              </div>
              <p className="text-[12px] text-[#9ca3af]">El número de ficha y el vencimiento se cargan después, desde el perfil.</p>
            </div>

            {error && (
              <p className="rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#dc2626]">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-end sm:px-8 sm:py-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="w-full rounded-lg px-6 py-2.5 text-[15px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40 sm:w-auto"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !form.full_name.trim() || !form.current_squad_id || !form.email.trim() || !form.phone.trim() || !form.document_number.trim() || !!dupWarning}
              className="w-full rounded-lg bg-[var(--admin-btn)] px-7 py-2.5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50 sm:w-auto"
            >
              {loading ? 'Agregando…' : 'Agregar jugador'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Página principal ───────────────────────────────────────────────────────────

export default function PlantelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug }  = use(params)
  const { supabase, session } = useClubCtx()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [roster, setRoster]     = useState<Player[] | null>(null)
  // Último RPE + sesiones recientes por player_id, para la tabla del plantel.
  const [loadByPlayer, setLoadByPlayer] = useState<Record<string, RosterLoadPlayer>>({})
  const [squads, setSquads]     = useState<Squad[]>([])
  const [search, setSearch]     = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [showAdd, setShowAdd]   = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [playerToDelete, setPlayerToDelete] = useState<Player | null>(null)
  const [deletingPlayer, setDeletingPlayer] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const load = useCallback(async () => {
    // Resolver slug→id vía RPC SECURITY DEFINER (no depende de RLS).
    // Fallback al lookup directo por si el RPC todavía no está desplegado.
    let id: string | null = null
    const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
    if (typeof rpcId === 'string') {
      id = rpcId
    } else {
      const { data: clubRow } = await supabase
        .from('clubs').select('id').eq('slug', slug).maybeSingle()
      id = (clubRow?.id as string | undefined) ?? null
    }

    if (!id) { setClubInfo({ ok: false, reason: 'not_a_member' }); setRoster([]); return }

    const [{ data: info }, { data: players }, { data: squadsData }] = await Promise.all([
      supabase.rpc('get_club_info', { p_club_id: id }),
      supabase.rpc('get_club_roster', { p_club_id: id }),
      supabase.rpc('get_club_squads', { p_club_id: id }),
    ])

    setClubInfo((info as ClubInfo | null) ?? { ok: false })
    const rosterRows = (players as Player[] | null) ?? []
    setRoster(rosterRows)
    setSquads(normalizeSquads((squadsData as SquadRpcRow[] | null) ?? null))

    // RPE + carga semanal (UA) del plantel. Va por API server-side porque
    // session_logs tiene RLS scopeada al coach dueño: desde el browser de un
    // usuario de club la consulta directa devuelve cero filas.
    // No bloquea el render del roster.
    void fetch(`/api/club/roster-load?club_id=${id}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { load?: Record<string, RosterLoadPlayer> } | null) => {
        setLoadByPlayer(json?.load ?? {})
      })
      .catch(() => { /* es informativo; si falla, la columna muestra "—" */ })
  }, [supabase, slug, session.access_token])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    const showRoster = () => setSelectedPlayer(null)
    window.addEventListener('club:show-plantel', showRoster)
    return () => window.removeEventListener('club:show-plantel', showRoster)
  }, [])

  // Breadcrumb: Club › Plantel [› Jugador]
  const { setItems } = useBreadcrumb()
  useEffect(() => {
    const clubName = clubInfo?.club?.name
    if (!clubName) return
    const plantelHref = `/club/${slug}/plantel`
    const crumbs: BreadcrumbItem[] = [{ label: clubName, href: plantelHref }]
    if (selectedPlayer) {
      crumbs.push({ label: 'Plantel', onClick: () => setSelectedPlayer(null) })
      crumbs.push({ label: selectedPlayer.full_name })
    } else {
      crumbs.push({ label: 'Plantel' })
    }
    setItems(crumbs)
  }, [clubInfo?.club?.name, slug, selectedPlayer, setItems])

  const filtered = useMemo(
    () => (roster ?? []).filter((p) => matches(p, statusFilter, search)),
    [roster, statusFilter, search],
  )

  // Paginación (25/pág) sobre el set filtrado; vuelve a la pág. 1 al buscar/filtrar.
  const { page, setPage, pageCount, pageItems: pagedPlayers } = usePaginated(
    filtered,
    `${search}|${statusFilter}`,
  )

  const stats = useMemo(() => {
    const all = roster ?? []
    return {
      total:         all.length,
      disponibles:   all.filter((p) => p.player_status === 'disponible').length,
      bajas:         all.filter(isPlayerBaja).length,
      sinFicha:      all.filter(isPlayerWithoutFederation).length,
    }
  }, [roster])

  const rosterSquads = useMemo(() => assignableSquads(squads), [squads])

  // Últimos 7 días en fecha local — la ventana de la carga semanal (UA).
  const weekKeys = useMemo(() => new Set(lastNDays(7)), [])

  const canEdit = !!clubInfo?.staff?.can_edit_roster
    || ROLES_WITH_EDIT_ROSTER.includes(clubInfo?.membership?.role ?? '')

  function openPlayer(player: Player) {
    setSelectedPlayer(player)
  }

  async function confirmDeletePlayer() {
    if (!playerToDelete || deletingPlayer) return
    setDeletingPlayer(true)
    setDeleteError('')
    try {
      const res = await fetch(`/api/club/players?player_id=${playerToDelete.player_id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string }
        setDeleteError(data.error ?? 'No se pudo dar de baja al jugador.')
        return
      }
      setPlayerToDelete(null)
      if (selectedPlayer?.player_id === playerToDelete.player_id) setSelectedPlayer(null)
      void load()
    } catch {
      setDeleteError('Sin conexión. Probá de nuevo.')
    } finally {
      setDeletingPlayer(false)
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (clubInfo === null || roster === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  // ── Perfil de jugador (reemplaza el roster, sidebar permanece) ────────────
  if (selectedPlayer) {
    return (
      <PlayerProfilePanel
        player={selectedPlayer}
        canEditPersonal={canEdit}
        token={session.access_token}
        routineBasePath={`/club/${slug}/rutinas`}
        squads={squads}
        onClose={() => { setSelectedPlayer(null); void load() }}
        onDelete={() => { setSelectedPlayer(null); void load() }}
      />
    )
  }

  // ── Sin acceso ─────────────────────────────────────────────────────────────
  if (!clubInfo.ok) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
          <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <p className="text-[17px] font-bold text-[#302f2b]">No tenés acceso a este club</p>
        <p className="text-[14px] text-[#726f6b]">Quizá la invitación fue revocada o el club no existe.</p>
        <a href="/club" className="inline-flex h-12 items-center justify-center rounded-xl bg-[var(--admin-btn)] px-6 text-[14px] font-semibold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]">Volver</a>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      {/* Header con botón Agregar */}
      <ClubPageHeader
        title="Plantel"
        subtitle={clubInfo.club?.name ?? 'Club'}
        action={canEdit ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="flex h-12 items-center gap-2 rounded-xl border border-[#d1d5db] bg-white px-6 text-[14px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
            >
              <FileSpreadsheet className="size-4" /> Importar
            </button>
            <button
              onClick={() => setShowAdd(true)}
              className="flex h-12 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              <Plus className="size-4" /> Nuevo jugador
            </button>
          </div>
        ) : undefined}
      />

      <div className="flex-1 px-6 py-6">
        <p className="mb-5 text-[14px] text-[#9ca3af]">
          {stats.total} {stats.total === 1 ? 'jugador' : 'jugadores'}
        </p>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: 'En plantel',
              value: stats.total,
              hint: 'jugadores cargados',
              icon: <Users className="size-5" strokeWidth={1.75} />,
              accent: '#2a6b4a',
              filter: 'todos' as StatusFilter,
            },
            {
              label: 'Disponibles',
              value: stats.disponibles,
              hint: stats.total > 0 ? `${Math.round((stats.disponibles / stats.total) * 100)}% del plantel` : 'sin datos',
              icon: <Check className="size-5" strokeWidth={1.75} />,
              accent: '#0d9488',
              filter: 'disponible' as StatusFilter,
            },
            {
              label: 'Bajas',
              value: stats.bajas,
              hint: 'lesión, recup. o susp.',
              icon: <AlertTriangle className="size-5" strokeWidth={1.75} />,
              accent: stats.bajas > 0 ? '#b45309' : '#2a6b4a',
              highlight: stats.bajas > 0,
              filter: 'bajas' as StatusFilter,
            },
            {
              label: 'No fichados',
              value: stats.sinFicha,
              hint: 'pendientes administrativos',
              icon: <ShieldAlert className="size-5" strokeWidth={1.75} />,
              accent: stats.sinFicha > 0 ? '#6b7280' : '#2a6b4a',
              filter: 'sin_ficha' as StatusFilter,
            },
          ].map((card) => {
            const isActive = statusFilter === card.filter && card.filter !== 'todos'
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => setStatusFilter((prev) => (prev === card.filter ? 'todos' : card.filter))}
                aria-pressed={isActive}
                className={`min-h-[48px] rounded-xl border bg-white p-4 text-left transition-[transform,border-color,background-color] active:scale-[0.98] ${
                  isActive
                    ? 'border-[#2a6b4a] ring-1 ring-[#2a6b4a]'
                    : card.highlight
                    ? 'border-[#fde68a] bg-[#fffbeb] hover:border-[#fcd34d]'
                    : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-[#f0f9f4]" style={{ color: card.accent }}>
                    {card.icon}
                  </div>
                  <p className="text-[26px] font-black leading-none text-[#302f2b]">{card.value}</p>
                </div>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">{card.label}</p>
                <p className="mt-1 text-[12px] text-[#9ca3af]">{card.hint}</p>
              </button>
            )
          })}
        </div>

        {/* ── Controles ─────────────────────────────────────────────────────── */}
        <div className="mb-5 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8a8985]" strokeWidth={2} />
            <input
              type="text"
              placeholder="Buscar por nombre, posición o división"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#edece7] bg-white pl-10 pr-4 text-[14px] text-[#302f2b] placeholder:text-[#8a8985] focus:border-[#2a6b4a] focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a8985] hover:text-[#726f6b]">
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-10 appearance-none rounded-xl border border-[#edece7] bg-white pl-4 pr-9 text-[13px] font-semibold text-[#302f2b] focus:border-[#2a6b4a] focus:outline-none"
            >
              <option value="todos">Todos</option>
              <option value="disponible">Disponibles</option>
              <option value="lesionado">Lesionados</option>
              <option value="recuperacion">Recuperación</option>
              <option value="disponible_restriccion">Con restricción</option>
              <option value="suspendido">Suspendidos</option>
              <option value="ausente">Ausentes</option>
              <option value="ficha_vencida">Ficha vencida</option>
              <option value="bajas">Bajas</option>
              <option value="sin_ficha">Sin ficha</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#8a8985]" />
          </div>
        </div>

        {/* ── Lista ─────────────────────────────────────────────────────────── */}
        {roster.length === 0 ? (
          <EmptyPlantel canEdit={canEdit} onAdd={() => setShowAdd(true)} onImport={() => setShowImport(true)} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-14 text-center">
            <Search className="mx-auto mb-3 size-8 text-[#8a8985]" strokeWidth={1.5} />
            <p className="text-[15px] font-bold text-[#302f2b]">Sin resultados</p>
            <p className="mt-1 text-[13px] text-[#726f6b]">Probá con otro nombre o cambiá el filtro.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb] bg-white">
                    {['Jugador', 'Estado', 'División y posición', 'RPE y carga semanal', 'Ficha', 'Acciones'].map((header) => (
                      <th
                        key={header}
                        className="px-5 py-3.5 text-[13px] font-medium text-[#6b7280]"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedPlayers.map((p) => (
                    <tr
                      key={p.player_id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openPlayer(p)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          openPlayer(p)
                        }
                      }}
                      className="cursor-pointer border-b border-[#f3f4f6] transition-colors last:border-b-0 hover:bg-[#fafafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2a6b4a]"
                    >
                      <td className="px-5 py-3.5 align-middle">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={p.avatar_url}
                            alt={p.full_name}
                            className="size-10 rounded-full bg-[#eef8f2] text-[12px] font-bold text-[#2a6b4a]"
                          >
                            {p.jersey_number != null ? p.jersey_number : initials(p.full_name)}
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-medium leading-5 text-[#111827]">
                              {p.full_name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 align-middle">
                        <StatusBadge status={p.player_status} />
                      </td>
                      {/* División y posición — unificadas para que entre todo a lo ancho */}
                      <td className="px-5 py-3.5 align-middle">
                        <p className="text-[14px] font-medium leading-5 text-[#302f2b]">
                          {p.current_squad_name || '—'}
                        </p>
                        <p className="text-[13px] leading-5 text-[#9ca3af]">
                          {p.playing_position || 'Sin posición'}
                        </p>
                      </td>

                      {/* RPE del último entreno + carga semanal (UA = tiempo × RPE, últ. 7 días) */}
                      <td className="px-5 py-3.5 align-middle">
                        {(() => {
                          const s = loadByPlayer[p.player_id]
                          const rpe = s?.last_rpe ?? null
                          // Misma ventana y misma fórmula que el perfil del jugador.
                          const ua = (s?.entries ?? [])
                            .filter((e) => weekKeys.has(localDateKey(e.logged_at)))
                            .reduce((sum, e) => sum + (sessionUA(e) ?? 0), 0)
                          if (rpe == null && ua <= 0) {
                            return <span className="text-[14px] text-[#9ca3af]">—</span>
                          }
                          return (
                            <div className="flex items-center gap-2">
                              {rpe != null && (
                                <span
                                  className="shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold"
                                  style={{ background: rpeBg(rpe), color: rpeColor(rpe) }}
                                >
                                  RPE {rpe}
                                </span>
                              )}
                              <span className="text-[14px] font-medium text-[#302f2b]">
                                {formatWeeklyUA(ua)}
                              </span>
                            </div>
                          )
                        })()}
                      </td>
                      <td className="px-5 py-3.5 align-middle">
                        {p.federation_status === 'vigente' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf3] px-2.5 py-1 text-[12px] font-semibold text-[#1f7a4d]">
                            <span className="size-1.5 rounded-full bg-[#22c55e]" />
                            Vigente
                          </span>
                        ) : p.federation_status === 'vencida' ? (
                          <FedBadge status={p.federation_status} />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f6] px-2.5 py-1 text-[12px] font-semibold text-[#6b7280]">
                            <span className="size-1.5 rounded-full bg-[#d1d5db]" />
                            No fichado
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 align-middle">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openPlayer(p)
                            }}
                            className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#2a6b4a] px-6 text-[14px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                          >
                            <Users className="size-3.5" strokeWidth={2} />
                            Ver perfil
                          </button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                onClick={(event) => event.stopPropagation()}
                                className="flex size-10 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
                                aria-label="Más acciones"
                              >
                                <MoreVertical className="size-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              sideOffset={6}
                              className="w-44 rounded-xl border border-[#edece7] bg-white p-1 shadow-none"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <DropdownMenuItem
                                className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-[#302f2b] focus:bg-[#fafaf8]"
                                onSelect={() => openPlayer(p)}
                              >
                                <Users className="size-4 text-[#2a6b4a]" />
                                Ver perfil
                              </DropdownMenuItem>
                              {canEdit && (
                                <DropdownMenuItem
                                  className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-[#dc2626] focus:bg-[#fff5f5] focus:text-[#dc2626]"
                                  onSelect={() => {
                                    setDeleteError('')
                                    setPlayerToDelete(p)
                                  }}
                                >
                                  <Trash2 className="size-4" />
                                  Dar de baja
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {roster.length > 0 && (
          <ListPagination
            page={page}
            pageCount={pageCount}
            total={filtered.length}
            noun="jugadores"
            onPageChange={setPage}
          />
        )}
      </div>

      {playerToDelete && (
        <DeletePlayerDialog
          player={playerToDelete}
          loading={deletingPlayer}
          error={deleteError}
          onCancel={() => {
            if (!deletingPlayer) setPlayerToDelete(null)
          }}
          onConfirm={() => { void confirmDeletePlayer() }}
        />
      )}

      {/* Drawer de alta */}
      <AddPlayerDrawer
        open={showAdd}
        clubId={clubInfo.club?.id ?? ''}
        squads={rosterSquads}
        token={session.access_token}
        onClose={() => setShowAdd(false)}
        onAdded={() => { setShowAdd(false); void load() }}
      />

      <ImportPlayerRosterModal
        open={showImport}
        clubId={clubInfo.club?.id ?? ''}
        squads={rosterSquads}
        token={session.access_token}
        onClose={() => setShowImport(false)}
        onImported={() => { void load() }}
      />

    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyPlantel({ canEdit, onAdd, onImport }: { canEdit: boolean; onAdd: () => void; onImport: () => void }) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#d1d5db] bg-white px-6 py-16 text-center">
      <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <Users className="size-8 text-[#2a6b4a]" strokeWidth={1.5} />
      </div>
      <p className="text-[18px] font-black text-[#302f2b]">El plantel todavía está vacío</p>
      <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-[#726f6b]">
        Agregá jugadores uno por uno o importá el plantel completo desde un Excel.
      </p>
      {canEdit && (
        <div className="mt-7 flex flex-col items-center gap-2 sm:flex-row">
          <button
            onClick={onImport}
            className="flex items-center gap-2 rounded-lg border border-[#d1d5db] bg-white px-6 py-3 text-[14px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            <FileSpreadsheet className="size-4" /> Importar planilla
          </button>
          <button
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-6 py-3 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" /> Agregar primer jugador
          </button>
        </div>
      )}
    </div>
  )
}

function DeletePlayerDialog({
  player,
  loading,
  error,
  onCancel,
  onConfirm,
}: {
  player: Player
  loading: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loading, onCancel])

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-0 sm:items-center sm:p-4"
      onClick={(event) => { if (event.target === event.currentTarget && !loading) onCancel() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-player-title"
        className="w-full rounded-t-2xl border border-[#edece7] bg-white p-5 sm:max-w-md sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff5f5] text-[#dc2626]">
            <Trash2 className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p id="delete-player-title" className="text-[17px] font-black text-[#302f2b]">Dar de baja jugador</p>
            <p className="mt-1 text-[13px] leading-5 text-[#726f6b]">
              Vas a quitar a <span className="font-bold text-[#302f2b]">{player.full_name}</span> del plantel. Sus sesiones y notas quedan guardadas en el sistema.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#726f6b] transition-colors hover:bg-[#fafaf8] disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        {error && <p className="mt-4 rounded-xl bg-[#fff5f5] px-4 py-2.5 text-[13px] text-[#dc2626]">{error}</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-11 rounded-lg border border-[#edece7] text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#fafaf8] disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#dc2626] text-[14px] font-bold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : 'Dar de baja'}
          </button>
        </div>
      </div>
    </div>
  )
}
