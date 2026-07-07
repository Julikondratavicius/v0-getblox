'use client'

/**
 * CoachGroupActivity — actividad de comentarios de los colaboradores sobre los
 * atletas del grupo, vista desde el panel del coach.
 *
 * Colapsado muestra un badge con los no leídos; al abrir trae el feed, lo marca
 * como leído y cada item enlaza al perfil del cliente. Reusa las RPCs del feed
 * (el coach es 'owner' del grupo, así que collaborator_role_in_group lo autoriza).
 */

import * as React from 'react'
import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import { IconMessage as MessageSquare, IconChevronDown as ChevronDown, IconChevronRight as ChevronRight } from '@tabler/icons-react'
type FeedItem = {
  id: string
  client_id: string
  client_name: string
  author_id: string
  author_name: string | null
  body: string
  created_at: string
  is_unread: boolean
}

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1]?.[0] ?? '' : '')).toUpperCase() || '?'
}
function rel(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (d <= 0) return 'Hoy'
  if (d === 1) return 'Ayer'
  if (d < 7) return `Hace ${d} días`
  if (d < 30) return `Hace ${Math.floor(d / 7)} sem.`
  return `Hace ${Math.floor(d / 30)} mes${Math.floor(d / 30) > 1 ? 'es' : ''}`
}

export function CoachGroupActivity({ supabase, groupId }: { supabase: SupabaseClient; groupId: string }) {
  const [unread, setUnread] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  const [items, setItems] = React.useState<FeedItem[] | null>(null)

  // Conteo de no leídos (badge) al montar
  React.useEffect(() => {
    let cancelled = false
    void supabase.rpc('get_group_unread_count', { p_group_id: groupId }).then(({ data }) => {
      if (!cancelled) setUnread((data as number | null) ?? 0)
    })
    return () => { cancelled = true }
  }, [supabase, groupId])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && items === null) {
      const { data } = await supabase.rpc('get_group_comment_feed', { p_group_id: groupId, p_limit: 50 })
      setItems((data as FeedItem[] | null) ?? [])
      await supabase.rpc('mark_group_comments_read', { p_group_id: groupId })
      setUnread(0)
    }
  }

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[#E7EAE6] bg-[#FAFBF8]">
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#f3f3ef]"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f0f9f4]">
          <MessageSquare className="size-4 text-[#2a6b4a]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#0C0E0C]">Comentarios del equipo</p>
          <p className="text-[12px] text-[#9ca3af]">Lo que dejan tus colaboradores sobre los atletas</p>
        </div>
        {unread > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--admin-btn)] px-1.5 text-[11px] font-bold text-[var(--admin-btn-fg)]">
            {unread}
          </span>
        )}
        {open ? <ChevronDown className="size-4 shrink-0 text-[#9ca3af]" /> : <ChevronRight className="size-4 shrink-0 text-[#9ca3af]" />}
      </button>

      {open && (
        <div className="border-t border-[#E7EAE6] px-3 py-3">
          {items === null ? (
            <div className="flex justify-center py-6">
              <div className="size-5 animate-spin rounded-full border-2 border-[#E7EAE6] border-t-[#2a6b4a]" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[#9ca3af]">Todavía no hay comentarios.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {items.map((it) => (
                <Link
                  key={it.id}
                  href={`/blox/admin/clientes/${it.client_id}`}
                  className={`flex gap-2.5 rounded-xl border bg-white px-3 py-2.5 transition-colors hover:border-[#c8ecd8] ${it.is_unread ? 'border-[#c8ecd8]' : 'border-[#E7EAE6]'}`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-[#2a6b4a]" style={{ background: '#e8f5ee' }}>
                    {initials(it.author_name ?? '?')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[12px]">
                      <span className="font-bold text-[#0C0E0C]">{it.author_name ?? 'Colaborador'}</span>
                      <span className="text-[#9ca3af]">en</span>
                      <span className="truncate font-semibold text-[#2a6b4a]">{it.client_name}</span>
                      <span className="ml-auto shrink-0 text-[#8A928C]">{rel(it.created_at)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[#667069]">{it.body}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
