'use client'

import { useCallback, useEffect, useMemo, useRef, useState, use } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { STATUS_CONFIG, FED_STATUS_CONFIG } from '@/components/club/brand'
import { HealthSection } from '@/components/blox-admin/health-section'
import { emptyHealthData, isHealthDataEmpty, parseHealthData, type HealthData } from '@/lib/blox-admin/health'
import {
  Search, Users, HeartPulse, AlertTriangle, ShieldAlert,
  X, Plus, Loader2, ChevronDown,
  FileText, Stethoscope, ChevronRight,
  Mail, Phone, Dumbbell, Calendar, Clock, TrendingUp, Zap, MessageCircle,
  Upload, FileSpreadsheet, Check,
} from 'lucide-react'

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
}

type Squad = { id: string; name: string }

type ClubInfo = {
  ok: boolean
  reason?: string
  club?:       { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?:      { role: string; can_view_medical: boolean; can_edit_roster: boolean }
}

type StatusFilter = 'todos' | 'disponible' | 'lesionado' | 'recuperacion' | 'ficha_vencida'

type MedicalRecord = {
  id: string
  record_type: string
  description: string
  status: string | null
  date: string
  estimated_return: string | null
}

type AddForm = {
  full_name: string
  email: string
  country_code: string
  phone: string
  training_days: number
  goal: string
  notes: string
  health_data: HealthData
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

const TRAINING_DAYS = [1, 2, 3, 4, 5, 6, 7]

const DEFAULT_FORM: AddForm = {
  full_name: '',
  email: '',
  country_code: '+54',
  phone: '',
  training_days: 3,
  goal: '',
  notes: '',
  health_data: emptyHealthData(),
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

function matches(p: Player, filter: StatusFilter, search: string): boolean {
  if (!p.full_name.toLowerCase().includes(search.toLowerCase())) return false
  if (filter === 'todos') return true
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
      {/* Avatar / número */}
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-xl"
        style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}
      >
        {player.jersey_number != null
          ? <span className="text-[17px] font-black text-[#1a3829]">{player.jersey_number}</span>
          : <span className="text-[15px] font-black text-[#2a6b4a]">{initials(player.full_name)}</span>}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black text-[#302f2b]">{player.full_name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {player.playing_position && (
            <span className="text-[12px] text-[#8f8e8b]">{player.playing_position}</span>
          )}
          {player.playing_position && player.current_squad_name && (
            <span className="text-[11px] text-[#c1c0bb]">·</span>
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
      <ChevronRight className="size-4 shrink-0 text-[#c1c0bb]" />
    </button>
  )
}

// ── Panel de perfil del jugador ───────────────────────────────────────────────

const MEDICAL_TYPE_LABELS: Record<string, string> = {
  lesion:        'Lesión',
  apto_fisico:   'Apto físico',
  alergia:       'Alergia',
  medicacion:    'Medicación',
  nota_clinica:  'Nota clínica',
}

const MEDICAL_STATUS_COLORS: Record<string, { text: string; bg: string } | undefined> = {
  activo:      { text: '#991b1b', bg: '#fee2e2' },
  en_curso:    { text: '#92400e', bg: '#fef3c7' },
  resuelto:    { text: '#166534', bg: '#dcfce7' },
  vigente:     { text: '#166534', bg: '#dcfce7' },
  vencido:     { text: '#92400e', bg: '#fef3c7' },
}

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
  player: { id: string; full_name: string; jersey_number: number | null; playing_position: string | null; player_status: string; federation_status: string | null; current_squad_id: string; client_id: string | null }
  client: { id: string; name: string; email: string | null; whatsapp: string | null; training_days_per_week: number | null; created_at: string; current_routine_name?: string | null; notes: string | null; health_data?: unknown } | null
  sessions: { id: string; logged_at: string; rpe: number | null; duration_minutes: number | null; comments: string | null }[]
  assignment: { routine_id: string; assigned_at: string; routine_name: string } | null
  totalSessions: number
} | null

function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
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
  canViewMedical,
  supabase,
  token,
  onClose,
}: {
  player: Player
  canViewMedical: boolean
  supabase: SupabaseClient
  token: string
  onClose: () => void
}) {
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[] | null>(null)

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

  useEffect(() => {
    if (!canViewMedical) return
    void supabase
      .from('player_medical_records')
      .select('id, record_type, description, status, date, estimated_return')
      .eq('player_id', player.player_id)
      .order('date', { ascending: false })
      .then(({ data }) => setMedicalRecords((data as MedicalRecord[] | null) ?? []))
  }, [player.player_id, canViewMedical, supabase])

  const statusCfg = STATUS_CONFIG[player.player_status] ?? STATUS_CONFIG.disponible
  const fedCfg = player.federation_status ? FED_STATUS_CONFIG[player.federation_status] : null

  // ── Métricas de entrenamiento ─────────────────────────────────────────────
  const clientStats = (() => {
    const pd = profileData
    if (!pd?.client) return null
    const sessions = pd.sessions
    const trainingDays = pd.client.training_days_per_week ?? 3

    const last28 = new Set(lastNDays(28))
    const sessionDays = new Set(sessions.map((s) => s.logged_at.slice(0, 10)))
    const sessionsIn28 = [...last28].filter((d) => sessionDays.has(d)).length
    const expected28 = trainingDays * 4
    const adherencia = expected28 > 0
      ? Math.min(100, Math.round((sessionsIn28 / expected28) * 100))
      : null

    const sessionsWithRpe = sessions.filter((s) => s.rpe != null).slice(0, 10)
    const avgRpe = sessionsWithRpe.length > 0
      ? (sessionsWithRpe.reduce((a, s) => a + (s.rpe ?? 0), 0) / sessionsWithRpe.length).toFixed(1)
      : null

    const last84 = lastNDays(84)
    const startDow = getDow(last84[0])
    const padded: (string | null)[] = Array(startDow).fill(null).concat(last84 as (string | null)[])
    const weeks: (string | null)[][] = []
    for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))
    const lw = weeks[weeks.length - 1]
    if (lw && lw.length < 7) while (lw.length < 7) lw.push(null)

    const adherenciaColor = adherencia == null ? '#8f8e8b' : adherencia >= 80 ? '#2a6b4a' : adherencia >= 50 ? '#d97706' : '#dc2626'

    return { adherencia, adherenciaColor, avgRpe, sessionDays, weeks, lastSession: sessions[0] ?? null }
  })()

  if (!profileLoading && profileData?.client && clientStats) {
    const client = profileData.client
    const sessions = profileData.sessions
    const health = parseHealthData(client.health_data)
    const healthCount =
      health.lesiones.filter((l) => l.activa).length +
      health.condiciones.length +
      health.medicacion.length +
      (health.observaciones.trim() ? 1 : 0)
    const whatsappLink = client.whatsapp
      ? `https://wa.me/${client.whatsapp.replace(/\D/g, '')}`
      : null

    return (
      <div
        role="presentation"
        className="fixed inset-0 z-50 overflow-y-auto bg-[#fbfaf7]"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#edece7] bg-white/95 px-5 py-3 backdrop-blur">
          <p className="text-[15px] font-bold text-[#302f2b]">Perfil del jugador</p>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-xl text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151] active:scale-[0.97]"
            aria-label="Cerrar"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white shadow-sm">
            <div className="h-2 bg-gradient-to-r from-[#2a6b4a] via-[#3db870] to-[#72e0a0]" />
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex min-w-0 items-center gap-5">
                <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e8f5ee] to-[#c8ecd8] sm:size-24">
                  <span className="text-[24px] font-black text-[#2a6b4a] sm:text-[30px]">
                    {player.jersey_number != null ? player.jersey_number : initials(client.name)}
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-[28px] font-black leading-tight text-[#111827] sm:text-[34px]">
                    {client.name}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-[#8f8e8b]">
                    {client.email && <span className="inline-flex items-center gap-1.5"><Mail className="size-4" />{client.email}</span>}
                    {client.whatsapp && <span className="inline-flex items-center gap-1.5"><Phone className="size-4" />{client.whatsapp}</span>}
                    <span className="inline-flex items-center gap-1.5"><Dumbbell className="size-4" />{client.training_days_per_week ?? 3} días/semana</span>
                    <span className="inline-flex items-center gap-1.5"><Calendar className="size-4" />Desde {fmtDate(client.created_at)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <StatusBadge status={player.player_status} />
                    <FedBadge status={player.federation_status} />
                    {player.current_squad_name && (
                      <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6b7280]">
                        {player.current_squad_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#22c55e] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#16a34a] active:scale-[0.97]"
                >
                  <MessageCircle className="size-4" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <ProfileStat icon={<TrendingUp className="size-5 text-[#8f8e8b]" />} label="Adherencia" value={clientStats.adherencia != null ? `${clientStats.adherencia}%` : '—'} valueColor={clientStats.adherenciaColor} hint="últimas 4 sem." />
            <ProfileStat icon={<Clock className="size-5 text-[#8f8e8b]" />} label="Última sesión" value={clientStats.lastSession ? fmtRelative(clientStats.lastSession.logged_at) : '—'} hint={clientStats.lastSession ? fmtDate(clientStats.lastSession.logged_at) : 'Sin registros'} />
            <ProfileStat icon={<Dumbbell className="size-5 text-[#8f8e8b]" />} label="Sesiones" value={String(profileData.totalSessions)} hint="totales registradas" />
            <ProfileStat icon={<Zap className="size-5 text-[#8f8e8b]" />} label="RPE prom." value={clientStats.avgRpe ?? '—'} valueColor="#2a6b4a" hint="últ. 10 sesiones" />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.95fr)]">
            <div className="flex flex-col gap-5">
              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <p className="text-[15px] font-bold text-[#302f2b]">Actividad — últimas 12 semanas</p>
                  <div className="flex items-center gap-3 text-[12px] text-[#8f8e8b]">
                    <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#2a6b4a]" />Entrenó</span>
                    <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#eeecea]" />Sin registro</span>
                  </div>
                </div>
                <div className="overflow-x-auto pb-1">
                  <div className="flex min-w-max gap-2">
                    <div className="flex flex-col gap-[6px] pt-[24px]">
                      {DOW_LABELS.map((d) => <span key={d} className="h-5 text-center text-[11px] font-semibold text-[#b0b0a8]">{d}</span>)}
                    </div>
                    <div className="flex gap-[6px]">
                      {clientStats.weeks.map((week, wi) => (
                        <div key={wi} className="flex flex-col gap-[6px]">
                          {week.map((day, di) => (
                            <div
                              key={`${wi}-${di}`}
                              title={day ?? ''}
                              className="size-5 rounded-[5px]"
                              style={{ background: !day ? 'transparent' : clientStats.sessionDays.has(day) ? '#2a6b4a' : '#eeecea' }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <p className="mb-4 text-[15px] font-bold text-[#302f2b]">
                  Historial de sesiones <span className="font-normal text-[#8f8e8b]">({sessions.length} cargadas)</span>
                </p>
                {sessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Clock className="size-8 text-[#c1c0bb]" strokeWidth={1.5} />
                    <p className="mt-2 text-[13px] text-[#8f8e8b]">Sin sesiones registradas todavía</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {sessions.slice(0, 12).map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#f3f4f6] px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-[#302f2b]">{fmtRelative(s.logged_at)}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[#8f8e8b]">
                            <span>{fmtDate(s.logged_at)}</span>
                            {s.duration_minutes != null && s.duration_minutes > 0 && <span>{formatDuration(s.duration_minutes)}</span>}
                          </div>
                          {s.comments && <p className="mt-1 truncate text-[13px] text-[#5e5d5c]">“{s.comments}”</p>}
                        </div>
                        {s.rpe != null && (
                          <div className="shrink-0 rounded-2xl px-4 py-2 text-center" style={{ background: rpeBg(s.rpe) }}>
                            <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: rpeColor(s.rpe) }}>RPE</p>
                            <p className="text-[20px] font-black leading-tight" style={{ color: rpeColor(s.rpe) }}>{s.rpe}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <p className="mb-4 text-[15px] font-bold text-[#302f2b]">Rutina actual</p>
                {profileData.assignment ? (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-2xl border border-[#e8f5ee] bg-[#f5fbf7] px-5 py-4">
                      <p className="text-[17px] font-bold text-[#1a3829]">{profileData.assignment.routine_name}</p>
                      <p className="mt-1 text-[13px] text-[#2a6b4a]">{formatAssignedAgo(profileData.assignment.assigned_at)}</p>
                    </div>
                    <a
                      href={profileData.assignment.routine_id ? `/blox/admin/rutinas/${profileData.assignment.routine_id}` : '#'}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-[#edece7] text-[14px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                    >
                      Ver detalle →
                    </a>
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <Dumbbell className="mx-auto size-8 text-[#c1c0bb]" />
                    <p className="mt-2 text-[14px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <p className="mb-3 text-[15px] font-bold text-[#302f2b]">Datos del cliente</p>
                <div className="flex flex-col gap-2">
                  {[
                    { label: 'Email', value: client.email || '—' },
                    { label: 'WhatsApp', value: client.whatsapp || '—' },
                    { label: 'Días/semana', value: `${client.training_days_per_week ?? 3} días` },
                    { label: 'Cliente desde', value: fmtDate(client.created_at) },
                    { label: 'División', value: player.current_squad_name || '—' },
                    { label: 'Posición', value: player.playing_position || '—' },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-baseline justify-between gap-2 border-b border-[#f5f5f3] py-2 last:border-0">
                      <span className="shrink-0 text-[13px] text-[#8f8e8b]">{label}</span>
                      <span className="truncate text-right text-[14px] font-semibold text-[#302f2b]">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#edece7] bg-white p-5">
                <p className="mb-3 text-[15px] font-bold text-[#302f2b]">Notas del coach</p>
                {client.notes ? (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#5e5d5c]">{client.notes}</p>
                ) : (
                  <p className="text-[13px] italic text-[#c1c0bb]">Sin notas. Escribí objetivos, preferencias, contexto...</p>
                )}
              </div>

              <div className="rounded-2xl border border-[#edece7] bg-white">
                <div className="flex items-center gap-3 border-b border-[#f0efeb] px-5 py-4">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-[#f0f9f4]">
                    <HeartPulse className="size-4 text-[#2a6b4a]" />
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-[#302f2b]">Datos de salud</p>
                    <p className="text-[12px] text-[#8f8e8b]">
                      {isHealthDataEmpty(health) ? 'Sin datos cargados' : `${healthCount} registro${healthCount === 1 ? '' : 's'}`}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-4">
                  {isHealthDataEmpty(health) ? (
                    <div className="rounded-xl border border-dashed border-[#edece7] py-8 text-center">
                      <FileText className="mx-auto mb-2 size-5 text-[#c1c0bb]" />
                      <p className="text-[13px] text-[#c1c0bb]">Sin datos de salud registrados</p>
                    </div>
                  ) : (
                    <HealthSummary health={health} />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f5f4f0] px-5 py-4">
          <p className="text-[15px] font-black text-[#302f2b]">Perfil del jugador</p>
          <button onClick={onClose} className="text-[#c1c0bb] hover:text-[#8f8e8b]">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">

          {/* ── Hero ────────────────────────────────────────────────────────── */}
          <div className="flex items-center gap-4">
            <div
              className="flex size-16 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}
            >
              {player.jersey_number != null
                ? <span className="text-[22px] font-black text-[#1a3829]">{player.jersey_number}</span>
                : <span className="text-[18px] font-black text-[#2a6b4a]">{initials(player.full_name)}</span>}
            </div>
            <div className="min-w-0">
              <p className="text-[18px] font-black text-[#302f2b]">{player.full_name}</p>
              {player.playing_position && (
                <p className="text-[13px] text-[#8f8e8b]">{player.playing_position}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-1">
                <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ color: statusCfg.color, background: statusCfg.bg }}>
                  {statusCfg.label}
                </span>
                {fedCfg && (
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ color: fedCfg.color, background: fedCfg.bg }}>
                    {fedCfg.label}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ── Loading perfil ───────────────────────────────────────────────── */}
          {profileLoading && (
            <div className="flex justify-center py-6">
              <Loader2 className="size-5 animate-spin text-[#c1c0bb]" />
            </div>
          )}

          {/* ── CON CLIENTE VINCULADO: vista rica ────────────────────────────── */}
          {!profileLoading && profileData?.client && clientStats && (
            <>
              {/* Stats 2×2 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#edece7] bg-white p-4 text-center">
                  <p className="text-[22px] font-black" style={{ color: clientStats.adherenciaColor }}>
                    {clientStats.adherencia != null ? `${clientStats.adherencia}%` : '—'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c1c0bb]">Adherencia</p>
                </div>
                <div className="rounded-2xl border border-[#edece7] bg-white p-4 text-center">
                  <p className="text-[22px] font-black text-[#302f2b]">
                    {profileData.totalSessions}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c1c0bb]">Sesiones</p>
                </div>
                <div className="rounded-2xl border border-[#edece7] bg-white p-4 text-center">
                  <p className="text-[13px] font-bold text-[#302f2b]">
                    {clientStats.lastSession ? fmtRelative(clientStats.lastSession.logged_at) : '—'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c1c0bb]">Última sesión</p>
                </div>
                <div className="rounded-2xl border border-[#edece7] bg-white p-4 text-center">
                  <p className="text-[22px] font-black text-[#302f2b]">
                    {clientStats.avgRpe ?? '—'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c1c0bb]">RPE prom.</p>
                </div>
              </div>

              {/* Heatmap 12 semanas */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Actividad — 12 semanas</p>
                <div className="flex gap-[3px]">
                  {clientStats.weeks.map((week, wi) => (
                    <div key={wi} className="flex flex-col gap-[3px]">
                      {week.map((day, di) => (
                        <div
                          key={di}
                          title={day ?? ''}
                          style={{
                            width: 18, height: 8, borderRadius: 2,
                            background: !day ? 'transparent'
                              : clientStats.sessionDays.has(day) ? '#2a6b4a'
                              : '#eeecea',
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Rutina actual */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Rutina actual</p>
                {profileData.assignment ? (
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-[#f0f9f4]">
                      <Dumbbell className="size-4 text-[#2a6b4a]" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-[#302f2b]">
                        {profileData.assignment.routine_name}
                      </p>
                      <p className="text-[11px] text-[#c1c0bb]">
                        Desde {fmtDate(profileData.assignment.assigned_at)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13px] text-[#c1c0bb]">Sin rutina asignada</p>
                )}
              </div>

              {/* Contacto */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Contacto</p>
                <div className="flex items-center gap-2.5">
                  <Mail className="size-4 shrink-0 text-[#2a6b4a]" strokeWidth={1.75} />
                  {profileData.client.email
                    ? <a href={`mailto:${profileData.client.email}`} className="text-[13px] text-[#302f2b] hover:underline truncate">{profileData.client.email}</a>
                    : <span className="text-[13px] text-[#c1c0bb]">Sin email</span>}
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="size-4 shrink-0 text-[#2a6b4a]" strokeWidth={1.75} />
                  {profileData.client.whatsapp
                    ? <a href={`https://wa.me/${profileData.client.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-[13px] text-[#302f2b] hover:underline">{profileData.client.whatsapp}</a>
                    : <span className="text-[13px] text-[#c1c0bb]">Sin teléfono</span>}
                </div>
              </div>

              {/* Datos del jugador */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Info del plantel</p>

                {player.current_squad_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">División</span>
                    <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6b7280]">
                      {player.current_squad_name}
                    </span>
                  </div>
                )}
                {player.jersey_number != null && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">Número</span>
                    <span className="text-[13px] font-bold text-[#302f2b]">#{player.jersey_number}</span>
                  </div>
                )}
                {profileData.client.training_days_per_week && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">Días/semana</span>
                    <span className="text-[13px] font-bold text-[#302f2b]">{profileData.client.training_days_per_week}</span>
                  </div>
                )}
                {player.position_group_names.length > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[13px] text-[#8f8e8b]">Grupos</span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {player.position_group_names.map((g) => (
                        <span key={g} className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">{g}</span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[#8f8e8b]">Cliente desde</span>
                  <span className="text-[13px] text-[#302f2b]">{fmtDate(profileData.client.created_at)}</span>
                </div>
              </div>

              {/* Notas */}
              {profileData.client.notes && (
                <div className="rounded-2xl border border-[#edece7] bg-white p-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Notas</p>
                  <p className="text-[13px] leading-relaxed text-[#5e5d5c] whitespace-pre-line">{profileData.client.notes}</p>
                </div>
              )}

              {/* Historial de sesiones (últimas 5) */}
              {profileData.sessions.length > 0 && (
                <div className="rounded-2xl border border-[#edece7] bg-white p-4">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Últimas sesiones</p>
                  <div className="space-y-2">
                    {profileData.sessions.slice(0, 5).map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-xl bg-[#fafaf8] px-3 py-2.5">
                        <span className="text-[12px] text-[#5e5d5c]">{fmtDate(s.logged_at)}</span>
                        {s.rpe != null && (
                          <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                            RPE {s.rpe}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── SIN CLIENTE VINCULADO: vista básica ──────────────────────────── */}
          {!profileLoading && !profileData?.client && (
            <>
              {/* Contacto */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Contacto</p>
                <div className="flex items-center gap-2.5">
                  <Mail className="size-4 shrink-0 text-[#2a6b4a]" strokeWidth={1.75} />
                  {profileData?.player?.client_id === null ? (
                    <span className="text-[13px] text-[#c1c0bb]">Sin perfil vinculado</span>
                  ) : (
                    <span className="text-[13px] text-[#c1c0bb]">Sin email</span>
                  )}
                </div>
              </div>

              {/* Info del plantel */}
              <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Info del plantel</p>
                {player.current_squad_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">División</span>
                    <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6b7280]">
                      {player.current_squad_name}
                    </span>
                  </div>
                )}
                {player.jersey_number != null && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">Número</span>
                    <span className="text-[13px] font-bold text-[#302f2b]">#{player.jersey_number}</span>
                  </div>
                )}
                {player.position_group_names.length > 0 && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[13px] text-[#8f8e8b]">Grupos</span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {player.position_group_names.map((g) => (
                        <span key={g} className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">{g}</span>
                      ))}
                    </div>
                  </div>
                )}
                {player.federation_status && fedCfg && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">Ficha</span>
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ color: fedCfg.color, background: fedCfg.bg }}>
                      {fedCfg.label}
                    </span>
                  </div>
                )}
                {player.federation_expiry && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#8f8e8b]">Vencimiento</span>
                    <span className="text-[13px] text-[#302f2b]">{fmtDate(player.federation_expiry)}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── Datos médicos (siempre al final si tiene permiso) ─────────────── */}
          {canViewMedical && (
            <div className="rounded-2xl border border-[#edece7] bg-white p-4">
              <div className="mb-3 flex items-center gap-2">
                <Stethoscope className="size-4 text-[#2a6b4a]" strokeWidth={1.75} />
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Datos médicos</p>
              </div>

              {medicalRecords === null ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="size-5 animate-spin text-[#c1c0bb]" />
                </div>
              ) : medicalRecords.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#edece7] py-6 text-center">
                  <FileText className="mx-auto mb-2 size-5 text-[#c1c0bb]" strokeWidth={1.5} />
                  <p className="text-[12px] text-[#c1c0bb]">Sin registros médicos</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {medicalRecords.map((rec) => {
                    const statusStyle = rec.status ? MEDICAL_STATUS_COLORS[rec.status] : undefined
                    return (
                      <div key={rec.id} className="rounded-xl border border-[#f3f4f2] bg-[#fafaf8] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12px] font-bold text-[#302f2b]">
                            {MEDICAL_TYPE_LABELS[rec.record_type] ?? rec.record_type}
                          </p>
                          {rec.status && statusStyle && (
                            <span
                              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                              style={{ color: statusStyle.text, background: statusStyle.bg }}
                            >
                              {rec.status}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[12px] text-[#5e5d5c]">{rec.description}</p>
                        <p className="mt-1 text-[10px] text-[#c1c0bb]">{fmtDate(rec.date)}</p>
                        {rec.estimated_return && (
                          <p className="mt-0.5 text-[10px] text-[#8f8e8b]">
                            Retorno estimado: {fmtDate(rec.estimated_return)}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function ProfileStat({
  icon,
  label,
  value,
  hint,
  valueColor = '#302f2b',
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint: string
  valueColor?: string
}) {
  return (
    <div className="rounded-2xl border border-[#edece7] bg-white p-5">
      <div className="mb-2 flex items-center gap-2">
        {icon}
        <p className="text-[12px] font-bold uppercase tracking-wider text-[#8f8e8b]">{label}</p>
      </div>
      <p className="text-[28px] font-black leading-tight" style={{ color: valueColor }}>{value}</p>
      <p className="mt-1 text-[12px] text-[#b0b0a8]">{hint}</p>
    </div>
  )
}

function HealthSummary({ health }: { health: HealthData }) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#fff8eb] px-4 py-3">
        <p className="text-[12px] leading-relaxed text-[#92400e]">
          Datos declarados por el alumno. No reemplazan una evaluación médica profesional.
        </p>
      </div>

      <HealthSummaryGroup title="Lesiones" empty="Sin lesiones registradas.">
        {health.lesiones.map((l) => (
          <div key={l.id} className="rounded-xl border border-[#e5e7eb] bg-[#fafaf8] p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13px] font-semibold text-[#302f2b]">{l.zona || 'Sin zona'}</p>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${l.activa ? 'bg-[#fee2e2] text-[#991b1b]' : 'bg-[#dcfce7] text-[#166534]'}`}>
                {l.activa ? 'Activa' : 'Resuelta'}
              </span>
            </div>
            {l.descripcion && <p className="mt-1 text-[12px] text-[#5e5d5c]">{l.descripcion}</p>}
          </div>
        ))}
      </HealthSummaryGroup>

      <HealthSummaryGroup title="Condiciones médicas" empty="Sin condiciones registradas.">
        {health.condiciones.map((c) => (
          <div key={c.id} className="rounded-xl border border-[#e5e7eb] bg-[#fafaf8] p-3">
            <p className="text-[13px] font-semibold text-[#302f2b]">{c.tipo || 'Sin tipo'}</p>
            {c.detalle && <p className="mt-1 text-[12px] text-[#5e5d5c]">{c.detalle}</p>}
          </div>
        ))}
      </HealthSummaryGroup>

      <HealthSummaryGroup title="Medicación" empty="Sin medicación registrada.">
        {health.medicacion.map((m) => (
          <div key={m.id} className="rounded-xl border border-[#e5e7eb] bg-[#fafaf8] p-3">
            <p className="text-[13px] font-semibold text-[#302f2b]">{m.nombre || 'Sin nombre'}</p>
            {m.notas && <p className="mt-1 text-[12px] text-[#5e5d5c]">{m.notas}</p>}
          </div>
        ))}
      </HealthSummaryGroup>

      {health.observaciones.trim() && (
        <div>
          <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#374151]">Observaciones</p>
          <p className="whitespace-pre-wrap rounded-xl border border-[#e5e7eb] bg-white p-3 text-[13px] leading-relaxed text-[#5e5d5c]">
            {health.observaciones}
          </p>
        </div>
      )}
    </div>
  )
}

function HealthSummaryGroup({
  title,
  empty,
  children,
}: {
  title: string
  empty: string
  children: React.ReactNode[]
}) {
  return (
    <div>
      <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#374151]">{title}</p>
      {children.length === 0 ? (
        <p className="text-[12px] italic text-[#c1c0bb]">{empty}</p>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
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
): ImportPlayer[] {
  const defaultSquad = squads.find((squad) => squad.id === defaultSquadId) ?? squads[0] ?? null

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
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open && squads.length > 0 && !defaultSquadId) setDefaultSquadId(squads[0].id)
  }, [open, squads, defaultSquadId])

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
    () => buildImportPlayers(rows, colMap, squads, defaultSquadId),
    [rows, colMap, squads, defaultSquadId],
  )
  const invalidCount = preview.filter((player) => player.errors.length > 0).length
  const readyCount = preview.length - invalidCount

  async function submitImport() {
    if (invalidCount > 0 || readyCount === 0) return
    setImporting(true)
    setCreated(0)
    setFailedRows([])

    const failures: { rowNumber: number; error: string }[] = []
    let ok = 0

    for (const player of preview) {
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
                <span className="text-[13px] text-[#8f8e8b]">Acepta .xlsx, .xls y .csv</span>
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
                    <p className="mt-1 text-[13px] leading-relaxed text-[#8f8e8b]">
                      Mínimo: nombre completo, teléfono y documento. Email es opcional; si lo dejás vacío no se envía invitación.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadRosterTemplate}
                    className="w-full shrink-0 rounded-xl border border-[#d1d5db] px-3 py-2 text-[13px] font-semibold text-[#2a6b4a] hover:bg-[#f0f9f4] sm:w-auto"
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
                <p className="mt-2 text-[12px] text-[#8f8e8b]">Se usa cuando la fila no trae division o no coincide con una existente.</p>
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
                  {readyCount} listos · {invalidCount} con errores
                </p>
                <p className="mt-1 text-[12px] text-[#6b7280]">Solo se puede importar cuando todas las filas están completas.</p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#edece7]">
                <table className="w-full min-w-[720px] text-left text-[13px]">
                  <thead className="bg-[#fafaf8] text-[11px] uppercase tracking-wider text-[#8f8e8b]">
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
                        <td className="px-3 py-2 text-[#8f8e8b]">{player.rowNumber}</td>
                        <td className="px-3 py-2 font-semibold text-[#302f2b]">{player.full_name || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.email || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.phone || '—'}</td>
                        <td className="px-3 py-2 text-[#6b7280]">
                          {player.document_number ? `${player.document_type} ${player.document_number}` : '—'}
                        </td>
                        <td className="px-3 py-2 text-[#6b7280]">{player.current_squad_name || '—'}</td>
                        <td className="px-3 py-2">
                          {player.errors.length === 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                              <Check className="size-3" /> OK
                            </span>
                          ) : (
                            <span className="text-[12px] font-semibold text-[#dc2626]">{player.errors.join(', ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 80 && <p className="text-[12px] text-[#8f8e8b]">Mostrando las primeras 80 filas.</p>}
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
            className="w-full rounded-xl px-5 py-2.5 text-[14px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40 sm:w-auto"
          >
            {step === 'upload' || step === 'done' ? 'Cerrar' : 'Volver'}
          </button>
          {step === 'mapping' && (
            <button
              type="button"
              onClick={() => setStep('preview')}
              disabled={!colMap.full_name || !colMap.phone || (!colMap.document_number && !colMap.identification_number) || rows.length === 0}
              className="w-full rounded-xl bg-[#2a6b4a] px-6 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-50 sm:w-auto"
            >
              Revisar filas
            </button>
          )}
          {step === 'preview' && (
            <button
              type="button"
              onClick={() => void submitImport()}
              disabled={importing || invalidCount > 0 || readyCount === 0}
              className="w-full rounded-xl bg-[#2a6b4a] px-6 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-50 sm:w-auto"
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

  function reset() { setForm(DEFAULT_FORM); setError(null); setLoading(false) }
  function handleClose() { reset(); onClose() }

  function upd<K extends keyof AddForm>(field: K, value: AddForm[K]) {
    setForm((f) => ({ ...f, [field]: value }))
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim() || !form.current_squad_id) return
    setLoading(true)
    setError(null)

    const whatsapp = form.phone.trim() ? `${form.country_code} ${form.phone.trim()}` : ''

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
        health_data:            isHealthDataEmpty(form.health_data) ? null : form.health_data,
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
                Email{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">
                  — opcional, solo si querés invitarlo
                </span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => upd('email', e.target.value)}
                placeholder="Ej: juan@gmail.com"
                className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
              />
            </div>

            {/* WhatsApp */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold uppercase tracking-wider text-[#374151]">
                WhatsApp{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">— opcional</span>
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
                    className={`h-10 w-10 rounded-xl text-[15px] font-semibold transition-colors ${
                      form.training_days === d
                        ? 'bg-[#2a6b4a] text-white shadow-sm'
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
                    className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                      form.goal === obj
                        ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white'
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
                Documento{' '}
                <span className="text-[12px] font-normal normal-case text-[#9ca3af]">— opcional</span>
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
                  value={form.document_number}
                  onChange={(e) => upd('document_number', e.target.value)}
                  placeholder="Ej: 30123456"
                  maxLength={40}
                  className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                />
              </div>
            </div>

            <HealthSection
              value={form.health_data}
              onChange={(next) => upd('health_data', next)}
              collapsibleByDefault
              variant="drawer"
            />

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
                    <input
                      type="text"
                      value={form.playing_position}
                      onChange={(e) => upd('playing_position', e.target.value)}
                      placeholder="Ej: Apertura"
                      className="h-11 rounded-xl border border-[#d1d5db] bg-white px-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
                    />
                  </div>
                </div>
              </div>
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
              className="w-full rounded-xl px-6 py-2.5 text-[15px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40 sm:w-auto"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !form.full_name.trim() || !form.current_squad_id}
              className="w-full rounded-xl bg-[#2a6b4a] px-7 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-50 sm:w-auto"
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
  const [squads, setSquads]     = useState<Squad[]>([])
  const [search, setSearch]     = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [showAdd, setShowAdd]   = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)

  const load = useCallback(async () => {
    const { data: clubRow } = await supabase
      .from('clubs').select('id').eq('slug', slug).maybeSingle()

    if (!clubRow) { setClubInfo({ ok: false, reason: 'not_a_member' }); setRoster([]); return }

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

  // ── Loading ────────────────────────────────────────────────────────────────
  if (clubInfo === null || roster === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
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
        <p className="text-[14px] text-[#8f8e8b]">Quizá la invitación fue revocada o el club no existe.</p>
        <a href="/club" className="rounded-xl bg-[#2a6b4a] px-5 py-2.5 text-[14px] font-semibold text-white">Volver</a>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      {/* Header con botón Agregar */}
      <ClubPageHeader
        title={clubInfo.club?.name ?? 'Club'}
        subtitle={`Plantel · ${stats.total} ${stats.total === 1 ? 'jugador' : 'jugadores'}`}
        action={canEdit ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="flex items-center gap-2 rounded-full border border-[#d1d5db] bg-white px-4 py-2.5 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
            >
              <FileSpreadsheet className="size-4" /> Importar
            </button>
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 sm:px-5"
              style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
            >
              <Plus className="size-4" /> Agregar
            </button>
          </div>
        ) : undefined}
      />

      <div className="flex-1 px-6 py-6">

        {/* ── Métricas ──────────────────────────────────────────────────────── */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<Users className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />}
            value={stats.total} label="En plantel"
          />
          <StatCard
            icon={<HeartPulse className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />}
            value={stats.disponibles} label="Disponibles"
          />
          <StatCard
            icon={<AlertTriangle className={`size-5 ${stats.noDisponibles > 0 ? 'text-[#dc2626]' : 'text-[#c1c0bb]'}`} strokeWidth={1.75} />}
            value={stats.noDisponibles} label="No disponibles"
            highlight={stats.noDisponibles > 0}
          />
          <StatCard
            icon={<ShieldAlert className={`size-5 ${stats.fichaVencida > 0 ? 'text-[#d97706]' : 'text-[#c1c0bb]'}`} strokeWidth={1.75} />}
            value={stats.fichaVencida} label="Ficha vencida"
            highlight={stats.fichaVencida > 0}
          />
        </div>

        {/* ── Controles ─────────────────────────────────────────────────────── */}
        <div className="mb-5 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" strokeWidth={2} />
            <input
              type="text"
              placeholder="Buscar jugador…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#edece7] bg-white pl-10 pr-4 text-[14px] text-[#302f2b] placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#c1c0bb] hover:text-[#8f8e8b]">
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
              <option value="ficha_vencida">Ficha vencida</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" />
          </div>
        </div>

        {/* ── Lista ─────────────────────────────────────────────────────────── */}
        {roster.length === 0 ? (
          <EmptyPlantel canEdit={canEdit} onAdd={() => setShowAdd(true)} onImport={() => setShowImport(true)} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-14 text-center">
            <Search className="mx-auto mb-3 size-8 text-[#c1c0bb]" strokeWidth={1.5} />
            <p className="text-[15px] font-bold text-[#302f2b]">Sin resultados</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">Probá con otro nombre o cambiá el filtro.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2">
            {filtered.map((p) => (
              <PlayerCard key={p.player_id} player={p} onClick={() => setSelectedPlayer(p)} />
            ))}
          </div>
        )}
      </div>

      {/* Drawer de alta */}
      <AddPlayerDrawer
        open={showAdd}
        clubId={clubInfo.club?.id ?? ''}
        squads={squads}
        token={session.access_token}
        onClose={() => setShowAdd(false)}
        onAdded={() => { setShowAdd(false); void load() }}
      />

      <ImportPlayerRosterModal
        open={showImport}
        clubId={clubInfo.club?.id ?? ''}
        squads={squads}
        token={session.access_token}
        onClose={() => setShowImport(false)}
        onImported={() => { void load() }}
      />

      {/* Panel de perfil del jugador */}
      {selectedPlayer && (
        <PlayerProfilePanel
          player={selectedPlayer}
          canViewMedical={!!clubInfo?.staff?.can_view_medical}
          supabase={supabase}
          token={session.access_token}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  )
}

// ── Stat card ──────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, highlight = false }: {
  icon: React.ReactNode; value: number; label: string; highlight?: boolean
}) {
  return (
    <div className={`flex flex-col gap-4 rounded-2xl border p-5 ${
      highlight ? 'border-[#fde68a] bg-[#fffbeb]' : 'border-[#edece7] bg-white'
    }`}>
      {icon}
      <div>
        <p className="text-[32px] font-black leading-none text-[#302f2b]">{value}</p>
        <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#b0b0a8]">{label}</p>
      </div>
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
      <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-[#8f8e8b]">
        Agregá jugadores uno por uno o importá el plantel completo desde un Excel.
      </p>
      {canEdit && (
        <div className="mt-7 flex flex-col items-center gap-2 sm:flex-row">
          <button
            onClick={onImport}
            className="flex items-center gap-2 rounded-full border border-[#d1d5db] bg-white px-6 py-3 text-[14px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            <FileSpreadsheet className="size-4" /> Importar planilla
          </button>
          <button
            onClick={onAdd}
            className="flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
          >
            <Plus className="size-4" /> Agregar primer jugador
          </button>
        </div>
      )}
    </div>
  )
}
