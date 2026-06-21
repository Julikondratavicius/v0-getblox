'use client'

import { useCallback, useEffect, useMemo, useState, use } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { STATUS_CONFIG, FED_STATUS_CONFIG } from '@/components/club/brand'
import {
  Search, Users, HeartPulse, AlertTriangle, ShieldAlert,
  X, Plus, Loader2, ChevronDown,
  FileText, Stethoscope, ChevronRight,
} from 'lucide-react'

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
  jersey_number: string
  playing_position: string
  current_squad_id: string
  player_status: string
  federation_status: string
}

const ROLES_WITH_EDIT_ROSTER = ['head_coach', 'club_admin']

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

function PlayerProfilePanel({
  player,
  canViewMedical,
  supabase,
  onClose,
}: {
  player: Player
  canViewMedical: boolean
  supabase: SupabaseClient
  onClose: () => void
}) {
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[] | null>(null)

  useEffect(() => {
    if (!canViewMedical) return
    supabase
      .from('player_medical_records')
      .select('id, record_type, description, status, date, estimated_return')
      .eq('player_id', player.player_id)
      .order('date', { ascending: false })
      .then(({ data }) => setMedicalRecords((data as MedicalRecord[] | null) ?? []))
  }, [player.player_id, canViewMedical, supabase])

  const statusCfg = STATUS_CONFIG[player.player_status] ?? STATUS_CONFIG.disponible
  const fedCfg = player.federation_status ? FED_STATUS_CONFIG[player.federation_status] : null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f5f4f0] px-5 py-4">
          <p className="text-[15px] font-black text-[#302f2b]">Perfil del jugador</p>
          <button onClick={onClose} className="text-[#c1c0bb] hover:text-[#8f8e8b]">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Avatar + nombre */}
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
            </div>
          </div>

          {/* Info general */}
          <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#c1c0bb]">Información general</p>

            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#8f8e8b]">Estado</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{ color: statusCfg.color, background: statusCfg.bg }}
              >
                {statusCfg.label}
              </span>
            </div>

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

            {player.federation_status && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[#8f8e8b]">Ficha</span>
                {fedCfg
                  ? (
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ color: fedCfg.color, background: fedCfg.bg }}>
                      {fedCfg.label}
                    </span>
                  )
                  : <span className="text-[13px] text-[#8f8e8b]">{player.federation_status}</span>}
              </div>
            )}

            {player.federation_expiry && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[#8f8e8b]">Vencimiento</span>
                <span className="text-[13px] text-[#302f2b]">{fmtDate(player.federation_expiry)}</span>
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
          </div>

          {/* Datos médicos */}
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

// ── Drawer de alta ────────────────────────────────────────────────────────────

function AddPlayerDrawer({
  open, clubId, squads, token, onClose, onAdded,
}: {
  open: boolean; clubId: string; squads: Squad[]
  token: string; onClose: () => void; onAdded: () => void
}) {
  const [form, setForm]       = useState<AddForm>(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [showPwd, setShowPwd] = useState(false) // reutilizo para mostrar/ocultar campos opcionales

  useEffect(() => {
    if (open && squads.length > 0 && !form.current_squad_id) {
      setForm((f) => ({ ...f, current_squad_id: squads[0].id }))
    }
  }, [open, squads]) // eslint-disable-line react-hooks/exhaustive-deps

  function reset() { setForm(DEFAULT_FORM); setError(null); setLoading(false) }
  function handleClose() { reset(); onClose() }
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
        club_id:           clubId,
        full_name:         form.full_name,
        jersey_number:     form.jersey_number ? Number(form.jersey_number) : null,
        playing_position:  form.playing_position || null,
        current_squad_id:  form.current_squad_id,
        player_status:     form.player_status,
        federation_status: form.federation_status,
      }),
    })

    const json = await res.json() as { ok?: boolean; error?: string }
    setLoading(false)
    if (!res.ok || !json.ok) { setError(json.error ?? 'No se pudo agregar el jugador.'); return }
    reset()
    onAdded()
  }

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]" onClick={handleClose} />
      <div className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[420px] flex-col bg-white shadow-2xl"
           style={{ borderLeft: '1px solid #f0efea' }}>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f0efea] px-6 py-5">
          <div>
            <h2 className="text-[18px] font-black text-[#302f2b]">Agregar jugador</h2>
            <p className="text-[12px] text-[#8f8e8b]">Nuevo integrante del plantel</p>
          </div>
          <button onClick={handleClose}
                  className="flex size-8 items-center justify-center rounded-full text-[#c1c0bb] hover:bg-[#f5f5f3] hover:text-[#302f2b] transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex flex-col gap-5 px-6 py-6">

            <Field label="Nombre completo" required>
              <input type="text" placeholder="Ej: Juan Pérez" value={form.full_name}
                     onChange={set('full_name')} className={INPUT} autoFocus autoComplete="off" />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="N° de camiseta">
                <input type="number" min={1} max={99} placeholder="Ej: 10"
                       value={form.jersey_number} onChange={set('jersey_number')} className={INPUT} />
              </Field>
              <Field label="Posición">
                <input type="text" placeholder="Ej: Apertura" value={form.playing_position}
                       onChange={set('playing_position')} className={INPUT} autoComplete="off" />
              </Field>
            </div>

            <Field label="División" required>
              <SelectWrap>
                <select value={form.current_squad_id} onChange={set('current_squad_id')}
                        className={SELECT} required>
                  <option value="" disabled>Seleccioná una división</option>
                  {squads.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </SelectWrap>
            </Field>

            <Field label="Disponibilidad">
              <SelectWrap>
                <select value={form.player_status} onChange={set('player_status')} className={SELECT}>
                  <option value="disponible">Disponible</option>
                  <option value="lesionado">Lesionado</option>
                  <option value="recuperacion">Recuperación</option>
                  <option value="suspendido">Suspendido</option>
                  <option value="licencia">Licencia</option>
                </select>
              </SelectWrap>
            </Field>

            <Field label="Fichaje">
              <SelectWrap>
                <select value={form.federation_status} onChange={set('federation_status')} className={SELECT}>
                  <option value="sin_ficha">No fichado</option>
                  <option value="vigente">Al día</option>
                  <option value="tramite">En trámite</option>
                  <option value="vencida">Vencida</option>
                </select>
              </SelectWrap>
            </Field>

            {error && (
              <p className="rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#dc2626]">
                {error}
              </p>
            )}
          </div>

          <div className="mt-auto border-t border-[#f0efea] px-6 py-5">
            <button type="submit"
                    disabled={loading || !form.full_name.trim() || !form.current_squad_id}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}>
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

const INPUT  = 'h-10 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 text-[14px] text-[#302f2b] placeholder:text-[#c1c0bb] focus:border-[#2a6b4a] focus:bg-white focus:outline-none transition-colors'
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

function SelectWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c1c0bb]" />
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
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
          >
            <Plus className="size-4" /> Agregar
          </button>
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
          <EmptyPlantel canEdit={canEdit} onAdd={() => setShowAdd(true)} />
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

      {/* Panel de perfil del jugador */}
      {selectedPlayer && (
        <PlayerProfilePanel
          player={selectedPlayer}
          canViewMedical={!!clubInfo?.staff?.can_view_medical}
          supabase={supabase}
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

function EmptyPlantel({ canEdit, onAdd }: { canEdit: boolean; onAdd: () => void }) {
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
        <button
          onClick={onAdd}
          className="mt-7 flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
        >
          <Plus className="size-4" /> Agregar primer jugador
        </button>
      )}
    </div>
  )
}
