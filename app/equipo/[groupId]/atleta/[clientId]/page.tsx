'use client'

/**
 * /equipo/[groupId]/atleta/[clientId] — perfil read-only del atleta para el
 * colaborador. Datos vía RPC get_collaborator_athlete (valida colaboración y
 * pertenencia al grupo). Los 'commenter' además pueden dejar comentarios.
 *
 * NO es el panel del coach: sin edición, sin zona de peligro, sin notas
 * privadas. Enfocado en lo que un head coach / kine necesita ver.
 */

import { useCallback, useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Dumbbell, TrendingUp, Clock, Zap, Calendar,
  HeartPulse, Eye, MessageSquare, BookOpen,
} from 'lucide-react'
import type { SupabaseClient, Session } from '@supabase/supabase-js'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { EquipoLogin } from '@/components/equipo/equipo-login'
import { BloxMark, EQUIPO_BG, EQUIPO_FONT } from '@/components/equipo/brand'
import { initials, formatRelative, formatFullDate, rpeColor, rpeBg } from '@/lib/equipo/format'
import { parseHealthData, isHealthDataEmpty, type HealthData } from '@/lib/blox-admin/health'
import { AthleteComments } from '@/components/equipo/athlete-comments'

type SessionRow = { logged_at: string; rpe: number | null; comments: string | null; duration_minutes: number | null }
type AthleteData = {
  ok: boolean
  reason?: string
  role: 'viewer' | 'commenter' | 'owner'
  client: {
    id: string
    name: string
    avatar_url: string | null
    current_routine_name: string | null
    created_at: string
    training_days_per_week: number
    health_data: unknown
    strength_data: unknown
  }
  assignment: { routine_name: string; assigned_at: string } | null
  sessions: SessionRow[]
  total_sessions: number
}

const DOW_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}
function getDow(iso: string): number {
  const raw = new Date(iso + 'T12:00:00').getDay()
  return (raw + 6) % 7
}

export default function AthleteProfilePage({ params }: { params: Promise<{ groupId: string; clientId: string }> }) {
  const { groupId, clientId } = use(params)
  const { supabase, session, ready } = useEquipoSession()
  const [data, setData] = useState<AthleteData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data: res, error: e } = await supabase.rpc('get_collaborator_athlete', {
      p_group_id: groupId,
      p_client_id: clientId,
    })
    if (e) { setError('No se pudo cargar el atleta.'); return }
    const obj = res as AthleteData | null
    if (!obj || !obj.ok) { setError('No tenés acceso a este atleta.'); return }
    setData(obj)
  }, [supabase, groupId, clientId])

  useEffect(() => {
    if (session?.user) void load()
  }, [session, load])

  if (!ready) {
    return <FullscreenSpinner />
  }

  if (!session?.user) {
    return (
      <div style={EQUIPO_BG} className="min-h-screen">
        <EquipoLogin supabase={supabase} redirectPath={`/equipo/${groupId}/atleta/${clientId}`} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center" style={EQUIPO_BG}>
        <p className="text-[17px] font-bold text-white">{error}</p>
        <Link href={`/equipo/${groupId}`} className="rounded-xl bg-white/10 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/15">
          Volver al grupo
        </Link>
      </div>
    )
  }

  if (!data) {
    return <FullscreenSpinner />
  }

  return (
    <ProfileContent
      data={data}
      groupId={groupId}
      clientId={clientId}
      supabase={supabase}
      session={session}
    />
  )
}

function FullscreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
    </div>
  )
}

function ProfileContent({
  data, groupId, clientId, supabase, session,
}: {
  data: AthleteData
  groupId: string
  clientId: string
  supabase: SupabaseClient
  session: Session
}) {
  const router = useRouter()
  const { client, sessions, assignment, total_sessions, role } = data
  const canComment = role === 'commenter' || role === 'owner'

  // ── Métricas ───────────────────────────────────────────────────────────────
  const last28 = lastNDays(28)
  const last84 = lastNDays(84)
  const sessionDays = new Set(sessions.map((s) => new Date(s.logged_at).toISOString().slice(0, 10)))

  const sessionsInLast28 = last28.filter((d) => sessionDays.has(d)).length
  const expectedIn28 = client.training_days_per_week * 4
  const adherencia = expectedIn28 > 0 ? Math.min(100, Math.round((sessionsInLast28 / expectedIn28) * 100)) : null
  const adherenciaColor = adherencia == null ? '#8f8e8b' : adherencia >= 80 ? '#2a6b4a' : adherencia >= 50 ? '#d97706' : '#dc2626'

  const lastSession = sessions[0] ?? null
  const sessionsWithRpe = sessions.filter((s) => s.rpe != null).slice(0, 10)
  const avgRpe = sessionsWithRpe.length > 0
    ? (sessionsWithRpe.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / sessionsWithRpe.length).toFixed(1)
    : null

  // ── Heatmap ────────────────────────────────────────────────────────────────
  const startDow = getDow(last84[0])
  const paddedDays: (string | null)[] = Array(startDow).fill(null).concat(last84)
  const heatmapWeeks: (string | null)[][] = []
  for (let i = 0; i < paddedDays.length; i += 7) heatmapWeeks.push(paddedDays.slice(i, i + 7))
  const lastWeek = heatmapWeeks[heatmapWeeks.length - 1]
  if (lastWeek && lastWeek.length < 7) while (lastWeek.length < 7) lastWeek.push(null)
  function heatColor(day: string | null): string {
    if (!day) return 'transparent'
    return sessionDays.has(day) ? '#2a6b4a' : '#eeecea'
  }

  const health: HealthData = parseHealthData(client.health_data)
  const showHealth = !isHealthDataEmpty(health)
  const isCommenter = role === 'commenter'

  return (
    <div className="min-h-screen bg-[#fafaf8]" style={EQUIPO_FONT}>
      {/* Header */}
      <div className="relative overflow-hidden px-5 pb-7" style={{ ...EQUIPO_BG, paddingTop: 'max(28px, env(safe-area-inset-top, 28px))' }}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.12), transparent)' }} />
        <div className="relative flex items-center justify-between">
          <button onClick={() => router.push(`/equipo/${groupId}`)} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/15">
            <ArrowLeft className="size-3.5" /> Grupo
          </button>
          <div className="flex items-center gap-1.5">
            <BloxMark size={30} />
            <span className="text-[13px] font-black tracking-tight text-white">BLOX</span>
          </div>
        </div>

        <div className="relative mt-5 flex items-center gap-4">
          {client.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={client.avatar_url} alt={client.name} className="size-16 shrink-0 rounded-2xl object-cover ring-2 ring-white/20" />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl text-[22px] font-black text-[#2a6b4a]" style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
              {initials(client.name)}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-[24px] font-black leading-tight text-white">{client.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-white/55">
              <span className="inline-flex items-center gap-1"><Dumbbell className="size-3" />{client.training_days_per_week} días/sem</span>
              <span className="inline-flex items-center gap-1"><Calendar className="size-3" />Desde {formatFullDate(client.created_at)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-16 pt-5">
        {/* Métricas */}
        <div className="grid grid-cols-2 gap-3">
          <Metric icon={<TrendingUp className="size-4" />} label="Adherencia" value={adherencia !== null ? `${adherencia}%` : '—'} sub="últ. 4 sem." color={adherenciaColor} />
          <Metric icon={<Clock className="size-4" />} label="Última sesión" value={lastSession ? formatRelative(lastSession.logged_at) : '—'} sub={lastSession ? formatFullDate(lastSession.logged_at) : ''} color="#302f2b" small />
          <Metric icon={<Dumbbell className="size-4" />} label="Sesiones" value={String(total_sessions)} sub="totales" color="#302f2b" />
          <Metric icon={<Zap className="size-4" />} label="RPE prom." value={avgRpe ?? '—'} sub="últ. 10" color={avgRpe ? rpeColor(parseFloat(avgRpe)) : '#c1c0bb'} />
        </div>

        {/* Rutina actual */}
        <div className="mt-4 rounded-2xl border border-[#edece7] bg-white p-5">
          <p className="mb-3 text-[13px] font-bold text-[#302f2b]">Rutina actual</p>
          {assignment ? (
            <div className="rounded-xl border border-[#e8f5ee] bg-[#f5fbf7] px-4 py-3">
              <p className="text-[15px] font-bold text-[#1a3829]">{assignment.routine_name}</p>
              <p className="mt-0.5 text-[12px] text-[#2a6b4a]">Asignada {formatRelative(assignment.assigned_at).toLowerCase()}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-5 text-center">
              <BookOpen className="size-7 text-[#c1c0bb]" strokeWidth={1.5} />
              <p className="mt-2 text-[13px] text-[#8f8e8b]">Sin rutina asignada</p>
            </div>
          )}
        </div>

        {/* Heatmap */}
        <div className="mt-4 rounded-2xl border border-[#edece7] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[13px] font-bold text-[#302f2b]">Actividad — 12 semanas</p>
            <div className="flex items-center gap-2 text-[11px] text-[#8f8e8b]">
              <span className="flex items-center gap-1"><span className="block size-2.5 rounded-sm bg-[#2a6b4a]" />Entrenó</span>
            </div>
          </div>
          <div className="flex gap-1.5">
            {DOW_LABELS.map((l) => <div key={l} className="w-[16px] text-center text-[10px] font-semibold text-[#c1c0bb]">{l}</div>)}
          </div>
          <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
            {heatmapWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1.5">
                {week.map((day, di) => (
                  <div key={`${wi}-${di}`} title={day ?? undefined} className="size-[16px] rounded-[3px]" style={{ background: heatColor(day) }} />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Salud */}
        {showHealth && (
          <div className="mt-4 rounded-2xl border border-[#edece7] bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <HeartPulse className="size-4 text-[#dc2626]" />
              <p className="text-[13px] font-bold text-[#302f2b]">Salud</p>
            </div>
            <div className="flex flex-col gap-3">
              {health.lesiones.length > 0 && (
                <HealthBlock title="Lesiones">
                  {health.lesiones.map((l) => (
                    <li key={l.id} className="flex items-start gap-2 text-[13px]">
                      <span className={`mt-1 size-2 shrink-0 rounded-full ${l.activa ? 'bg-[#dc2626]' : 'bg-[#c1c0bb]'}`} />
                      <span className="text-[#5e5d5c]">
                        <span className="font-semibold text-[#302f2b]">{l.zona}</span>
                        {l.descripcion ? ` — ${l.descripcion}` : ''}
                        {l.activa ? <span className="ml-1 text-[11px] font-semibold text-[#dc2626]">(activa)</span> : null}
                      </span>
                    </li>
                  ))}
                </HealthBlock>
              )}
              {health.condiciones.length > 0 && (
                <HealthBlock title="Condiciones">
                  {health.condiciones.map((c) => (
                    <li key={c.id} className="text-[13px] text-[#5e5d5c]">
                      <span className="font-semibold text-[#302f2b]">{c.tipo}</span>{c.detalle ? ` — ${c.detalle}` : ''}
                    </li>
                  ))}
                </HealthBlock>
              )}
              {health.medicacion.length > 0 && (
                <HealthBlock title="Medicación">
                  {health.medicacion.map((m) => (
                    <li key={m.id} className="text-[13px] text-[#5e5d5c]">
                      <span className="font-semibold text-[#302f2b]">{m.nombre}</span>{m.notas ? ` — ${m.notas}` : ''}
                    </li>
                  ))}
                </HealthBlock>
              )}
              {health.observaciones.trim() && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#8f8e8b]">Observaciones</p>
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#5e5d5c]">{health.observaciones}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Historial de sesiones */}
        <div className="mt-4 rounded-2xl border border-[#edece7] bg-white p-5">
          <p className="mb-4 text-[13px] font-bold text-[#302f2b]">
            Historial de sesiones
            {sessions.length > 0 && <span className="ml-2 text-[12px] font-normal text-[#8f8e8b]">({sessions.length})</span>}
          </p>
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Clock className="size-8 text-[#c1c0bb]" strokeWidth={1.5} />
              <p className="mt-2 text-[13px] text-[#8f8e8b]">Sin sesiones registradas todavía</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sessions.slice(0, 14).map((s, i) => (
                <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-[#f3f4f6] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#302f2b]">{formatRelative(s.logged_at)}</p>
                    <p className="text-[11px] text-[#8f8e8b]">{formatFullDate(s.logged_at)}</p>
                    {s.comments && <p className="mt-0.5 truncate text-[12px] text-[#5e5d5c]">&ldquo;{s.comments}&rdquo;</p>}
                  </div>
                  {s.rpe != null && (
                    <div className="shrink-0 rounded-xl px-3 py-1.5 text-center" style={{ background: rpeBg(s.rpe) }}>
                      <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: rpeColor(s.rpe) }}>RPE</p>
                      <p className="text-[16px] font-black leading-tight" style={{ color: rpeColor(s.rpe) }}>{s.rpe}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comentarios */}
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-2 px-1">
            {isCommenter ? <MessageSquare className="size-4 text-[#2a6b4a]" /> : <Eye className="size-4 text-[#8f8e8b]" />}
            <p className="text-[13px] font-bold text-[#302f2b]">Comentarios del equipo</p>
          </div>
          <AthleteComments
            supabase={supabase}
            groupId={groupId}
            clientId={clientId}
            canComment={canComment}
            currentUserId={session.user.id}
          />
        </div>
      </div>
    </div>
  )
}

function Metric({ icon, label, value, sub, color, small }: {
  icon: React.ReactNode; label: string; value: string; sub: string; color: string; small?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-[#edece7] bg-white px-4 py-4">
      <div className="flex items-center gap-1.5 text-[#8f8e8b]">
        {icon}
        <span className="text-[11px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className={`${small ? 'text-[18px]' : 'text-[26px]'} font-black leading-none`} style={{ color }}>{value}</p>
      {sub && <p className="text-[11px] text-[#c1c0bb]">{sub}</p>}
    </div>
  )
}

function HealthBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8f8e8b]">{title}</p>
      <ul className="flex flex-col gap-1.5">{children}</ul>
    </div>
  )
}
