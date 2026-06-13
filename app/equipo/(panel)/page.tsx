'use client'

/**
 * /equipo — dashboard del colaborador. Métricas del/los grupo(s) donde colabora
 * (mismas definiciones que "Mi negocio" del coach, pero scopeadas), acciones
 * rápidas, comentarios del equipo, actividad reciente y la lista de grupos.
 *
 * Todo vía RPCs scopeadas: nunca ve datos fuera de sus grupos.
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Zap, TrendingUp, AlertTriangle, HeartPulse, ChevronRight, Eye, MessageSquare, Dumbbell } from 'lucide-react'
import { useEquipoCtx } from '@/components/equipo/equipo-session-context'
import { UnreadBadge } from '@/components/equipo/unread-badge'
import { initials, formatRelative } from '@/lib/equipo/format'

type Overview = {
  ok: boolean
  total_clients: number
  active_week: number
  total_sessions: number
  at_risk: number
  injuries: number
  recent_activity: { client_id: string; client_name: string; logged_at: string; rpe: number | null }[]
  recent_comments: { id: string; group_id: string; client_id: string; client_name: string; author_id: string; author_name: string | null; body: string; created_at: string; is_unread: boolean }[]
}

type Group = { group_id: string; group_name: string; group_color: string; role: 'viewer' | 'commenter'; owner_name: string; unread_comments: number }

export default function EquipoDashboard() {
  const { supabase, session } = useEquipoCtx()
  const [ov, setOv] = useState<Overview | null>(null)
  const [groups, setGroups] = useState<Group[] | null>(null)

  const load = useCallback(async () => {
    const [{ data: o }, { data: g }] = await Promise.all([
      supabase.rpc('get_collaborator_overview'),
      supabase.rpc('get_my_collaborations'),
    ])
    setOv((o as Overview | null) ?? null)
    setGroups((g as Group[] | null) ?? [])
  }, [supabase])

  useEffect(() => { void load() }, [load])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
  const firstName = (session.user.user_metadata?.full_name as string | undefined)?.split(' ')[0]
    ?? session.user.email?.split('@')[0] ?? ''

  if (ov === null || groups === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  return (
    <div className="p-5 md:p-6">
      {/* Saludo */}
      <div className="mb-5">
        <h1 className="text-[22px] font-black text-[#302f2b] md:text-[24px]">{greeting}{firstName ? `, ${firstName}` : ''} 👋</h1>
        <p className="mt-0.5 text-[13px] text-[#9ca3af] first-letter:uppercase">
          {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Metric icon={<Users className="size-5" strokeWidth={1.75} />} label="Atletas" value={ov.total_clients} sub="en tus grupos" accent="#2a6b4a" />
        <Metric icon={<Zap className="size-5" strokeWidth={1.75} />} label="Activos" value={ov.active_week} sub={ov.total_clients > 0 ? `${Math.round((ov.active_week / ov.total_clients) * 100)}% esta semana` : 'esta semana'} accent="#0d9488" />
        <Metric icon={<TrendingUp className="size-5" strokeWidth={1.75} />} label="Sesiones" value={ov.total_sessions} sub="registradas" accent="#7c3aed" />
        <Metric icon={<AlertTriangle className="size-5" strokeWidth={1.75} />} label="En riesgo" value={ov.at_risk} sub={ov.at_risk > 0 ? '+7 días sin entrenar' : 'todo en orden 🎉'} accent={ov.at_risk > 0 ? '#b45309' : '#2a6b4a'} highlight={ov.at_risk > 0} />
        <Metric icon={<HeartPulse className="size-5" strokeWidth={1.75} />} label="Lesiones" value={ov.injuries} sub={ov.injuries > 0 ? 'activas registradas' : 'sin lesiones activas'} accent={ov.injuries > 0 ? '#dc2626' : '#2a6b4a'} highlight={ov.injuries > 0} />
      </div>

      {/* Grupos */}
      <Section title="Tus grupos">
        {groups.length === 0 ? (
          <EmptyCard icon={<Users className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />} title="Todavía no tenés grupos" sub="Cuando te inviten a colaborar, los vas a ver acá." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <Link key={g.group_id} href={`/equipo/${g.group_id}`} className="group flex items-center gap-3 overflow-hidden rounded-2xl border border-[#edece7] bg-white px-4 py-3.5 transition-all hover:border-[#c8ecd8] hover:shadow-md">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-[15px] font-black text-white" style={{ background: g.group_color }}>
                  {g.group_name.trim()[0]?.toUpperCase() ?? '?'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-black text-[#302f2b]">{g.group_name}</p>
                    {g.unread_comments > 0 && <UnreadBadge count={g.unread_comments} />}
                  </div>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-[#2a6b4a]">
                    {g.role === 'commenter' ? <MessageSquare className="size-3" /> : <Eye className="size-3" />}
                    {g.role === 'commenter' ? 'Comentarios' : 'Vista'}
                  </span>
                </div>
                <ChevronRight className="size-5 shrink-0 text-[#c1c0bb] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2a6b4a]" />
              </Link>
            ))}
          </div>
        )}
      </Section>

      {/* Comentarios del equipo */}
      {ov.recent_comments.length > 0 && (
        <Section title="Comentarios del equipo">
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
            {ov.recent_comments.map((c, i) => {
              const mine = c.author_id === session.user.id
              return (
                <Link key={c.id} href={`/equipo/${c.group_id}/atleta/${c.client_id}`} className={`flex gap-3 px-4 py-3.5 transition-colors hover:bg-[#fafaf8] ${i < ov.recent_comments.length - 1 ? 'border-b border-[#f3f4f6]' : ''}`}>
                  <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-[#2a6b4a]" style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
                    {initials(c.author_name ?? '?')}
                    {c.is_unread && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-[#2a6b4a]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[12px]">
                      <span className="font-bold text-[#302f2b]">{mine ? 'Vos' : (c.author_name ?? 'Colaborador')}</span>
                      <span className="text-[#9ca3af]">en</span>
                      <span className="truncate font-semibold text-[#2a6b4a]">{c.client_name}</span>
                      <span className="ml-auto shrink-0 text-[#c1c0bb]">{formatRelative(c.created_at)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-[#5e5d5c]">{c.body}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </Section>
      )}

      {/* Actividad reciente (sesiones) */}
      {ov.recent_activity.length > 0 && (
        <Section title="Actividad reciente">
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
            {ov.recent_activity.map((a, i) => (
              <div key={`${a.client_id}-${i}`} className={`flex items-center gap-3 px-4 py-3.5 ${i < ov.recent_activity.length - 1 ? 'border-b border-[#f3f4f6]' : ''}`}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-[#2a6b4a]" style={{ background: 'linear-gradient(135deg, #e8f5ee 0%, #c8ecd8 100%)' }}>
                  {initials(a.client_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#302f2b]">{a.client_name}</p>
                  <p className="text-[12px] text-[#9ca3af]">
                    <Dumbbell className="mr-1 inline size-3" />
                    Entrenó {formatRelative(a.logged_at).toLowerCase()}{a.rpe != null ? ` · RPE ${a.rpe}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

function Metric({ icon, label, value, sub, accent, highlight = false }: { icon: React.ReactNode; label: string; value: number; sub: string; accent: string; highlight?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-sm ${highlight ? 'border-[#fde68a] bg-[#fffbeb]' : 'border-[#edece7] bg-white'}`}>
      <span style={{ color: accent }}>{icon}</span>
      <div>
        <p className="text-[26px] font-black leading-none text-[#302f2b]">{value}</p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">{label}</p>
        <p className="mt-0.5 text-[11px] text-[#9ca3af]">{sub}</p>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-7">
      <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#9ca3af]">{title}</h2>
      {children}
    </div>
  )
}

function EmptyCard({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-10 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4]">{icon}</div>
      <p className="text-[15px] font-bold text-[#302f2b]">{title}</p>
      <p className="mt-1 text-[13px] text-[#8f8e8b]">{sub}</p>
    </div>
  )
}
