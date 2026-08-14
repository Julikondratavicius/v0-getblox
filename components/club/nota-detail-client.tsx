'use client'

/**
 * La nota, en su propia pantalla.
 *
 * Es pantalla y no modal por dos razones concretas: un hilo puede tener cien
 * respuestas y leerlas apilando modales es injugable, y así la nota tiene URL
 * propia — se puede mandar a otro del cuerpo técnico.
 *
 * El hilo se lee de arriba abajo, de lo más viejo a lo más nuevo, con el campo
 * para responder al pie. Igual que una conversación.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconPalette as Palette,
  IconPencil as Pencil,
  IconPin as Pin,
  IconPinnedFilled as PinFilled,
  IconTrash as Trash,
} from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { NotaComposer } from '@/components/club/nota-composer'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { useFeatures } from '@/hooks/useFeatures'
import { NOTE_COLORS, NOTE_COLOR_KEYS, noteColor, type NoteColor } from '@/lib/club/notas-colors'
import type { ContextEvent, ContextPlayer } from '@/lib/club/notas-context'
import { fmtDate, fmtDateTime, fmtTime, roleLabel, CLUB_TZ } from '@/lib/club/notas-format'
import type { ClubNote } from '@/lib/club/notas-types'

export function NotaDetailClient({ slug, noteId }: { slug: string; noteId: string }) {
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()
  const features = useFeatures()
  const router = useRouter()

  const [note, setNote]       = React.useState<ClubNote | null>(null)
  const [replies, setReplies] = React.useState<ClubNote[]>([])
  const [total, setTotal]     = React.useState(0)
  const [cursor, setCursor]   = React.useState<string | null>(null)
  const [roster, setRoster]   = React.useState<ContextPlayer[]>([])
  const [events, setEvents]   = React.useState<ContextEvent[]>([])
  const [clubId, setClubId]   = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError]     = React.useState<string | null>(null)

  // El menú del tablero manda `?editar=1`: "Editar" tiene que abrir la nota ya
  // en modo edición, no dejarte en la pantalla buscando el botón.
  //
  // Se lee de `window.location` y no con `useSearchParams` para no obligar a
  // envolver esta pantalla en un Suspense que no necesita para nada más.
  const [editing, setEditing] = React.useState(false)
  const [focusReply, setFocusReply] = React.useState(false)

  // El menú del tablero manda `?editar=1` o `?responder=1`: la acción tiene que
  // dejarte escribiendo, no dejarte en la pantalla buscando el botón.
  //
  // Se lee de `window.location` y no con `useSearchParams` para no obligar a
  // envolver esta pantalla en un Suspense que no necesita para nada más.
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('editar') === '1') setEditing(true)
    if (q.get('responder') === '1') setFocusReply(true)
    // Se consume una sola vez: dejar `?editar=1`/`?responder=1` colgando en la
    // URL hacía que la flecha "atrás" del header, al no tener stack propio
    // todavía, tratara esta pantalla-con-query como su propio padre y solo le
    // sacara el query en vez de sacarte de la nota.
    if (q.has('editar') || q.has('responder')) {
      router.replace(window.location.pathname)
    }
  }, [router])

  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [palette, setPalette] = React.useState(false)
  const [pinMenu, setPinMenu] = React.useState(false)

  const authHeader = React.useCallback(() => {
    const token = session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : null
  }, [session])

  const fetchThread = React.useCallback(async (cur: string | null) => {
    const headers = authHeader()
    if (!headers) throw new Error('Sesión vencida. Volvé a entrar.')

    const url = new URL(`/api/club/notas/${noteId}`, window.location.origin)
    if (cur) url.searchParams.set('cursor', cur)

    const res  = await fetch(url.toString(), { headers })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error ?? 'No pudimos cargar la nota.')
    return json as { note: ClubNote; replies: ClubNote[]; totalReplies: number; nextCursor: string | null }
  }, [authHeader, noteId])

  React.useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const data = await fetchThread(null)
        if (cancelled) return
        setNote(data.note)
        setReplies(data.replies)
        setTotal(data.totalReplies)
        setCursor(data.nextCursor)

        setItems([
          { label: 'Notas', href: `/club/${slug}/notas` },
          { label: data.note.body.slice(0, 32) + (data.note.body.length > 32 ? '…' : '') },
        ])

        // El club sale de la nota misma.
        //
        // Antes se buscaba con `from('clubs').eq('slug', …)` y RLS lo bloquea,
        // así que clubId quedaba en null — y como el compositor y el editor
        // están detrás de esa condición, no se podía ni responder ni editar.
        // Un bug invisible: la pantalla cargaba bien, solo faltaban los dos
        // botones que importan.
        const id = data.note.clubId
        setClubId(id)

        // El compositor necesita plantel y eventos para el contexto automático.
        // Van filtrados por club: sin el filtro se traía el plantel de TODOS
        // los clubes y la detección de nombres cruzaba jugadores ajenos.
        const now = new Date()
        const [playersRes, eventsRes] = await Promise.all([
          supabase.from('players').select('id, full_name, jersey_number').eq('club_id', id),
          supabase
            .from('club_events')
            .select('id, title, starts_at, ends_at')
            .eq('club_id', id)
            .gte('starts_at', new Date(now.getTime() - 12 * 3_600_000).toISOString())
            .lte('starts_at', new Date(now.getTime() + 30 * 86_400_000).toISOString())
            .order('starts_at'),
        ])

        if (cancelled) return
        setRoster(((playersRes.data ?? []) as { id: string; full_name: string; jersey_number: number | null }[])
          .map((p) => ({ id: p.id, fullName: p.full_name, jerseyNumber: p.jersey_number })))
        setEvents(((eventsRes.data ?? []) as { id: string; title: string; starts_at: string; ends_at: string | null }[])
          .map((e) => ({ id: e.id, title: e.title, startsAt: e.starts_at, endsAt: e.ends_at })))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Error inesperado.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => { cancelled = true; setItems([]) }
  }, [fetchThread, setItems, slug, supabase])

  async function patch(payload: Record<string, unknown>) {
    const headers = authHeader()
    if (!headers) return
    const res = await fetch('/api/club/notas', {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: noteId, ...payload }),
    })
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error ?? 'No pudimos guardar el cambio.')
    }
  }

  /** Optimista, revierte si falla: mostrar un cambio que no se guardó es peor. */
  async function apply(payload: Record<string, unknown>, local: Partial<ClubNote>) {
    const before = note
    setNote((n) => (n ? { ...n, ...local } : n))
    try {
      await patch(payload)
    } catch (err) {
      setNote(before)
      setError(err instanceof Error ? err.message : 'No pudimos guardar el cambio.')
    }
  }

  async function remove() {
    const headers = authHeader()
    try {
      const res = await fetch(`/api/club/notas?id=${encodeURIComponent(noteId)}`, {
        method: 'DELETE', headers: headers!,
      })
      if (!res.ok) throw new Error('No pudimos borrar la nota.')
      router.push(`/club/${slug}/notas`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos borrar la nota.')
    }
  }

  async function loadOlder() {
    if (!cursor) return
    const more = await fetchThread(cursor)
    setReplies((prev) => [...prev, ...more.replies])
    setCursor(more.nextCursor)
  }

  if (!features.notas) return null

  if (loading) {
    return <p className="py-20 text-center text-sm text-[#737373]">Cargando…</p>
  }

  if (error && !note) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p role="alert" className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">{error}</p>
      </div>
    )
  }

  if (!note) return null

  const palette_ = NOTE_COLORS[noteColor(note.color)]
  const role = roleLabel(note.author.role)
  const isMine = note.author.id === session?.user?.id

  const nextEvent = (type: 'entrenamiento' | 'partido') =>
    events.find((e) => new Date(e.startsAt) > new Date() && e.title.toLowerCase().includes(type))
    ?? events.find((e) => new Date(e.startsAt) > new Date())

  return (
    <>
    {/* pt-6: pegado al header la nota se lee como parte del chrome y no como
        contenido. Necesita aire arriba. pb-6: el composer de responder ya no
        flota fijo por encima del contenido (ver más abajo), así que no hace
        falta reservarle hueco de más. */}
    <div className="mx-auto w-full max-w-2xl px-4 pb-6 pt-6 sm:px-6">
      {error && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {/* ── La nota ────────────────────────────────────────────────────── */}
      <article
        className="rounded-2xl border p-5"
        style={{ background: palette_.bg, borderColor: palette_.border }}
      >
        {role && (
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5C655E]">{role}</p>
        )}

        {editing && clubId ? (
          <NotaComposer
            clubId={clubId}
            roster={roster}
            events={events}
            editing={note}
            autoFocus
            onQueued={() => {}}
            onEdited={async (_id, body) => {
              await patch({ body })
              setNote((n) => (n ? { ...n, body, editedAt: new Date().toISOString() } : n))
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed text-[#1A1D1B]">
            {note.body}
          </p>
        )}

        {note.players.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {note.players.map((p) => (
              <span key={p.id} className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#2A6B4A]">
                @ {p.name}
              </span>
            ))}
          </div>
        )}

        <p className="mt-4 text-sm text-[#5C655E]">
          {[note.event?.title, fmtDateTime(note.createdAt)].filter(Boolean).join(' · ')}
          {note.editedAt && ' · editada'}
        </p>

        <p className="mt-3 text-sm text-[#5C655E]">
          <span className="block text-[10px] uppercase tracking-wider">Creado por</span>
          <span className="font-semibold text-[#1A1D1B]">{note.author.name}</span>
        </p>

        {note.pinned && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-[#2A6B4A]">
            <PinFilled className="size-4" aria-hidden />
            {note.pinUntil ? `Fijada hasta el ${fmtDate(note.pinUntil)}` : 'Fijada'}
          </p>
        )}
      </article>

      {/* ── Acciones ───────────────────────────────────────────────────── */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Action label="Cambiar color" onClick={() => { setPalette((v) => !v); setPinMenu(false) }}>
          <Palette className="size-5" aria-hidden />
        </Action>

        <Action
          label={note.pinned ? 'Despegar' : 'Fijar'}
          pressed={note.pinned}
          onClick={() => note.pinned
            ? void apply({ pinned: false }, { pinned: false, pinUntil: null })
            : (setPinMenu((v) => !v), setPalette(false))}
        >
          {note.pinned
            ? <PinFilled className="size-5 text-[#2A6B4A]" aria-hidden />
            : <Pin className="size-5" aria-hidden />}
        </Action>

        {isMine && (
          <>
            <Action label="Editar" onClick={() => setEditing(true)}>
              <Pencil className="size-5" aria-hidden />
            </Action>
            <Action label="Borrar" danger onClick={() => setConfirmDelete(true)}>
              <Trash className="size-5" aria-hidden />
            </Action>
          </>
        )}
      </div>

      {palette && (
        <div className="mt-3 flex flex-wrap gap-2">
          {NOTE_COLOR_KEYS.map((key) => (
            <IconTooltip key={key} label={NOTE_COLORS[key].label}>
              <button
                type="button"
                onClick={() => { void apply({ color: key }, { color: key }); setPalette(false) }}
                aria-label={NOTE_COLORS[key].label}
                className={`size-11 rounded-full border-2 transition-transform hover:scale-105 ${
                  noteColor(note.color) === key ? 'border-[#2A6B4A]' : 'border-[#E5E5E5]'
                }`}
                style={{ background: NOTE_COLORS[key].bg }}
              />
            </IconTooltip>
          ))}
        </div>
      )}

      {pinMenu && (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
          <PinOption
            label="Fijada hasta que la despegue"
            onClick={() => { void apply({ pinned: true, pin_until: null }, { pinned: true, pinUntil: null }); setPinMenu(false) }}
          />
          {(['entrenamiento', 'partido'] as const).map((type) => {
            const ev = nextEvent(type)
            if (!ev) return null
            return (
              <PinOption
                key={type}
                label={`Hasta el próximo ${type}`}
                hint={new Date(ev.startsAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: CLUB_TZ })}
                onClick={() => {
                  void apply({ pinned: true, pin_until: ev.startsAt }, { pinned: true, pinUntil: ev.startsAt })
                  setPinMenu(false)
                }}
              />
            )
          })}
        </div>
      )}

      {/* ── El hilo ────────────────────────────────────────────────────── */}
      <section className="mt-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#737373]">
          {total === 0 ? 'Sin respuestas' : total === 1 ? '1 respuesta' : `${total} respuestas`}
        </p>

        {/* De a páginas: un hilo largo no puede bajar entero. */}
        {cursor && (
          <button
            type="button"
            onClick={() => void loadOlder()}
            className="mb-3 h-11 w-full rounded-xl border border-[#E5E5E5] bg-white text-sm font-semibold text-[#1A1D1B] transition-colors hover:bg-[#FAFAFA]"
          >
            Ver respuestas anteriores
          </button>
        )}

        <ol className="flex flex-col gap-4">
          {replies.map((r) => {
            const rRole = roleLabel(r.author.role)
            return (
              <li key={r.id} className="border-l-2 border-[#E5E5E5] pl-4">
                <p className="text-xs text-[#737373]">
                  <span className="font-semibold text-[#1A1D1B]">{r.author.name}</span>
                  {rRole && ` · ${rRole}`} · {fmtTime(r.createdAt)}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1D1B]">
                  {r.body}
                </p>
              </li>
            )
          })}
        </ol>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="¿Borrar esta nota?"
        description="Se va del tablero para todo el cuerpo técnico. Las respuestas del hilo también."
        confirmLabel="Borrar"
        destructive
        onConfirm={() => { setConfirmDelete(false); void remove() }}
      />
    </div>

    {/* ── Responder ──────────────────────────────────────────────────────
        Sticky (no fixed) y fuera de la columna de la nota a propósito: tiene
        que quedar propio de esta pantalla, pegado al fondo del panel de
        contenido — nunca tapando el sidebar ni nada fuera de acá.
        Solo desde lg: en mobile scrollea con la nota, como venía haciendo. Ahí
        el fondo de la pantalla ya es de la nav inferior fija y pegarlo lo dejaría
        justo abajo de ella. */}
    {clubId && (
      <div className="z-20 border-t border-[#E5E5E5] bg-white/95 px-4 py-3 backdrop-blur sm:px-6 lg:sticky lg:bottom-0">
        <div className="mx-auto max-w-2xl">
          <NotaComposer
            clubId={clubId}
            roster={roster}
            events={events}
            replyTo={note}
            autoFocus={focusReply}
            hideContextBanner
            onQueued={(pendingNote) => {
              // Se ve al toque, aunque todavía no haya subido: el hilo tiene
              // que responder como una conversación, no como un formulario.
              setReplies((prev) => [...prev, {
                id: `pending:${pendingNote.clientKey}`,
                clubId: note.clubId,
                body: pendingNote.body,
                createdAt: pendingNote.createdAt,
                editedAt: null,
                clientKey: pendingNote.clientKey,
                parentId: note.id,
                color: 'neutral',
                pinned: false,
                pinUntil: null,
                author: {
                  id: session?.user?.id ?? '',
                  name: 'Vos',
                  avatar: null,
                  role: note.author.role,
                },
                event: null,
                players: [],
              }])
              setTotal((t) => t + 1)
            }}
            onEdited={async () => {}}
            onCancel={() => {}}
          />
        </div>
      </div>
    )}
    </>
  )
}

function Action({
  label, pressed, danger, onClick, children,
}: {
  label: string
  pressed?: boolean
  danger?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`flex h-11 items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-4 text-sm font-semibold transition-colors hover:bg-[#FAFAFA] ${
        danger ? 'text-[#9F1239]' : 'text-[#1A1D1B]'
      }`}
    >
      {children}
      <span>{label}</span>
    </button>
  )
}

function PinOption({ label, hint, onClick }: { label: string; hint?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm text-[#1A1D1B] transition-colors hover:bg-[#FAFAFA]"
    >
      {label}
      {hint && <span className="shrink-0 text-xs text-[#737373]">{hint}</span>}
    </button>
  )
}
