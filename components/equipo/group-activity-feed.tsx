'use client'

/**
 * GroupActivityFeed — hilo cronológico de los comentarios del grupo.
 *
 * "Quién comentó en quién, cuándo". Cada item enlaza al perfil del atleta
 * (hilo completo + responder). Resalta los no leídos para vos.
 * Al montar, marca el grupo como leído (onRead refresca los badges del padre).
 */

import * as React from 'react'
import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import { IconMessage as MessageSquare, IconChevronRight as ChevronRight } from '@tabler/icons-react'
import { initials, formatRelative } from '@/lib/equipo/format'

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

export function GroupActivityFeed({
  supabase, groupId, currentUserId, onRead,
}: {
  supabase: SupabaseClient
  groupId: string
  currentUserId: string
  onRead?: () => void
}) {
  const [items, setItems] = React.useState<FeedItem[] | null>(null)

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      const { data } = await supabase.rpc('get_group_comment_feed', { p_group_id: groupId, p_limit: 80 })
      if (cancelled) return
      setItems((data as FeedItem[] | null) ?? [])
      // Marcar el grupo como leído y avisar al padre para refrescar badges
      await supabase.rpc('mark_group_comments_read', { p_group_id: groupId })
      if (!cancelled) onRead?.()
    }
    void load()
    return () => { cancelled = true }
  }, [supabase, groupId, onRead])

  if (items === null) {
    return (
      <div className="flex justify-center py-10">
        <div className="size-6 animate-spin rounded-full border-2 border-[#E7EAE6] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E7EAE6] bg-white px-5 py-10 text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4]">
          <MessageSquare className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <p className="text-[15px] font-bold text-[#0C0E0C]">Todavía no hay comentarios</p>
        <p className="mt-1 text-[13px] text-[#667069]">Cuando alguien comente sobre un atleta, lo vas a ver acá.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((it) => {
        const mine = it.author_id === currentUserId
        return (
          <Link
            key={it.id}
            href={`/equipo/${groupId}/atleta/${it.client_id}`}
            className={`group flex gap-3 rounded-2xl border bg-white px-4 py-3.5 transition-all hover:shadow-md ${
              it.is_unread ? 'border-[#c8ecd8] bg-[#f7fcf9]' : 'border-[#E7EAE6] hover:border-[#c8ecd8]'
            }`}
          >
            <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-black text-[#2a6b4a]" style={{ background: '#e8f5ee' }}>
              {initials(it.author_name ?? '?')}
              {it.is_unread && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-[var(--color-mint)]" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[12px]">
                <span className="font-bold text-[#0C0E0C]">{mine ? 'Vos' : (it.author_name ?? 'Colaborador')}</span>
                <span className="text-[#667069]">en</span>
                <span className="truncate font-semibold text-[#2a6b4a]">{it.client_name}</span>
                <span className="ml-auto shrink-0 text-[#8A928C]">{formatRelative(it.created_at)}</span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-[#667069]">{it.body}</p>
            </div>
            <ChevronRight className="size-4 shrink-0 self-center text-[#8A928C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2a6b4a]" />
          </Link>
        )
      })}
    </div>
  )
}
