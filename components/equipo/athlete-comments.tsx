'use client'

/**
 * AthleteComments — hilo de comentarios del equipo sobre un atleta.
 *
 * - viewer: ve los comentarios (read-only).
 * - commenter / owner: además puede agregar y borrar los propios.
 *
 * Todo pasa por RPCs SECURITY DEFINER (get_athlete_comments,
 * add_collaborator_comment, delete_collaborator_comment) que validan el rol.
 */

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { IconSend as Send, IconTrash as Trash2, IconMessage as MessageSquare } from '@tabler/icons-react'
import { initials, formatRelative } from '@/lib/equipo/format'

type Comment = {
  id: string
  author_id: string
  author_name: string | null
  body: string
  created_at: string
}

export function AthleteComments({
  supabase, groupId, clientId, canComment, currentUserId,
}: {
  supabase: SupabaseClient
  groupId: string
  clientId: string
  canComment: boolean
  currentUserId: string
}) {
  const [comments, setComments] = React.useState<Comment[] | null>(null)
  const [body, setBody] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const [deleting, setDeleting] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    const { data } = await supabase.rpc('get_athlete_comments', { p_group_id: groupId, p_client_id: clientId })
    setComments((data as Comment[] | null) ?? [])
    // Marcar como leídos los comentarios de este atleta
    await supabase.rpc('mark_athlete_comments_read', { p_group_id: groupId, p_client_id: clientId })
  }, [supabase, groupId, clientId])

  React.useEffect(() => { void load() }, [load])

  async function handleSend() {
    const text = body.trim()
    if (!text || sending) return
    setSending(true)
    const { data, error } = await supabase.rpc('add_collaborator_comment', {
      p_group_id: groupId, p_client_id: clientId, p_body: text,
    })
    setSending(false)
    const res = data as { ok?: boolean; id?: string; author_name?: string; created_at?: string } | null
    if (error || !res?.ok) return
    // Optimista: insertar al inicio
    setComments((prev) => [
      {
        id: res.id ?? crypto.randomUUID(),
        author_id: currentUserId,
        author_name: res.author_name ?? 'Vos',
        body: text,
        created_at: res.created_at ?? new Date().toISOString(),
      },
      ...(prev ?? []),
    ])
    setBody('')
  }

  async function handleDelete(id: string) {
    setDeleting(id)
    const { data, error } = await supabase.rpc('delete_collaborator_comment', { p_comment_id: id })
    setDeleting(null)
    const res = data as { ok?: boolean } | null
    if (error || !res?.ok) return
    setComments((prev) => (prev ?? []).filter((c) => c.id !== id))
  }

  return (
    <div className="rounded-2xl border border-[#E7EAE6] bg-white p-5">
      {/* Input */}
      {canComment && (
        <div className="mb-4">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Escribí un comentario para el equipo…"
            rows={2}
            maxLength={1000}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void handleSend() }
            }}
            className="w-full resize-none rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] px-3.5 py-2.5 text-[13px] text-[#0C0E0C] placeholder:text-[#a8a7a3] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
          />
          <div className="mt-2 flex justify-end">
            <button
              onClick={handleSend}
              disabled={sending || !body.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--color-mint)] px-4 text-[13px] font-bold text-[var(--color-on-mint)] transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {sending ? <div className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><Send className="size-3.5" /> Comentar</>}
            </button>
          </div>
        </div>
      )}

      {/* Lista */}
      {comments === null ? (
        <div className="flex justify-center py-6">
          <div className="size-5 animate-spin rounded-full border-2 border-[#E7EAE6] border-t-[#2a6b4a]" />
        </div>
      ) : comments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <MessageSquare className="size-7 text-[#8A928C]" strokeWidth={1.5} />
          <p className="mt-2 text-[13px] text-[#667069]">
            {canComment ? 'Sé el primero en comentar.' : 'Todavía no hay comentarios.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {comments.map((c) => {
            const mine = c.author_id === currentUserId
            return (
              <div key={c.id} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-[#2a6b4a]" style={{ background: '#e8f5ee' }}>
                  {initials(c.author_name ?? '?')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-bold text-[#0C0E0C]">{mine ? 'Vos' : (c.author_name ?? 'Colaborador')}</p>
                    <span className="text-[11px] text-[#8A928C]">{formatRelative(c.created_at)}</span>
                    {mine && (
                      <button
                        onClick={() => handleDelete(c.id)}
                        disabled={deleting === c.id}
                        className="ml-auto text-[#8A928C] transition-colors hover:text-[#dc2626] disabled:opacity-50"
                        aria-label="Borrar comentario"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#667069]">{c.body}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
