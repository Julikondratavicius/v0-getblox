'use client'

/**
 * Notas — el hilo interno del cuerpo técnico.
 *
 * El escenario que manda todas las decisiones de esta pantalla: un coach en el
 * medio de la cancha, con el celular en una mano, sin señal, que quiere anotar
 * algo antes de que se le olvide. De ahí salen las cuatro reglas:
 *
 *   1. Se escribe sin esperar nada. El compositor está listo apenas abre.
 *   2. Guardar SIEMPRE funciona. Sin señal la nota entra en la cola local y se
 *      ve en el hilo al instante, con un chip discreto. Nunca un error.
 *   3. El contexto lo pone BLOX (evento en curso, jugadores nombrados), local
 *      y al instante, y siempre se puede sacar de un tap.
 *   4. Nada de esto lo ve el atleta. Nunca.
 */

import * as React from 'react'
import { useParams } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconCheck as Check,
  IconCircleDashed as CircleDashed,
  IconCornerDownRight as CornerDownRight,
  IconDotsVertical as Dots,
  IconSearch as Search,
  IconX as X,
} from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { useFeatures } from '@/hooks/useFeatures'
import {
  detectEvent, detectPlayers,
  type ContextEvent, type ContextPlayer, type PlayerMatch,
} from '@/lib/club/notas-context'
import { enqueue, flush, pending, saveDraft, loadDraft } from '@/lib/club/notas-outbox'
import type { ClubNote, PendingNote } from '@/lib/club/notas-types'

const TZ = 'America/Argentina/Buenos_Aires'

/** Una nota del hilo: la del servidor o la que todavía está en la cola. */
type Row =
  | { kind: 'saved';   note: ClubNote }
  | { kind: 'pending'; note: PendingNote }

function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
}

function dayLabel(iso: string): string {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const key   = dayKey(iso)
  if (key === today) return 'Hoy'

  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: TZ })
  if (key === yesterday) return 'Ayer'

  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ,
  })
}

function time(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit', minute: '2-digit', timeZone: TZ,
  })
}

export function ClubNotasClient({ slug: slugProp }: { slug?: string }) {
  const params = useParams()
  const slug = slugProp ?? (typeof params?.slug === 'string' ? params.slug : '')
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()
  const features = useFeatures()

  const [clubId, setClubId]   = React.useState<string | null>(null)
  const [notes, setNotes]     = React.useState<ClubNote[]>([])
  const [queue, setQueue]     = React.useState<PendingNote[]>([])
  const [roster, setRoster]   = React.useState<ContextPlayer[]>([])
  const [events, setEvents]   = React.useState<ContextEvent[]>([])
  const [cursor, setCursor]   = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError]     = React.useState<string | null>(null)

  const [body, setBody]           = React.useState('')
  const [saving, setSaving]       = React.useState(false)
  const [replyTo, setReplyTo]     = React.useState<ClubNote | null>(null)
  const [dropped, setDropped]     = React.useState<Set<string>>(new Set())
  const [noEvent, setNoEvent]     = React.useState(false)
  const [editing, setEditing]     = React.useState<ClubNote | null>(null)
  const [query, setQuery]         = React.useState('')
  const [online, setOnline]       = React.useState(true)

  React.useEffect(() => {
    setItems([{ label: 'Notas' }])
    return () => setItems([])
  }, [setItems])

  // ── Estado de conexión ────────────────────────────────────────────────────
  React.useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    sync()
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])

  const authHeader = React.useCallback(() => {
    const token = session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : null
  }, [session])

  // ── Carga ─────────────────────────────────────────────────────────────────
  const fetchNotes = React.useCallback(async (id: string, cur: string | null, q: string) => {
    const headers = authHeader()
    if (!headers) throw new Error('Sesión vencida. Volvé a entrar.')

    const url = new URL('/api/club/notas', window.location.origin)
    url.searchParams.set('club_id', id)
    if (cur) url.searchParams.set('cursor', cur)
    if (q)   url.searchParams.set('q', q)

    const res  = await fetch(url.toString(), { headers })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error ?? 'No pudimos cargar las notas.')
    return json as { notes: ClubNote[]; nextCursor: string | null }
  }, [authHeader])

  React.useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        // Mismo patrón que plantel y calendario para resolver el club.
        let id: string | null = null
        const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
        if (typeof rpcId === 'string') {
          id = rpcId
        } else {
          const { data: row } = await supabase.from('clubs').select('id').eq('slug', slug).maybeSingle()
          id = (row?.id as string | undefined) ?? null
        }
        if (!id) throw new Error('Club no encontrado.')
        if (cancelled) return
        setClubId(id)

        // El borrador y la cola primero: es lo que hace que abrir sin señal
        // muestre algo útil en vez de una pantalla vacía.
        const [draft, queued] = await Promise.all([loadDraft(id), pending(id)])
        if (!cancelled) {
          if (draft) setBody(draft)
          setQueue(queued)
        }

        const now = new Date()
        const [notesRes, playersRes, eventsRes] = await Promise.all([
          fetchNotes(id, null, ''),
          supabase.from('players').select('id, full_name, jersey_number').eq('club_id', id),
          supabase
            .from('club_events')
            .select('id, title, starts_at, ends_at')
            .eq('club_id', id)
            .gte('starts_at', new Date(now.getTime() - 12 * 3_600_000).toISOString())
            .lte('starts_at', new Date(now.getTime() + 12 * 3_600_000).toISOString()),
        ])

        if (cancelled) return
        setNotes(notesRes.notes)
        setCursor(notesRes.nextCursor)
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

    return () => { cancelled = true }
  }, [slug, supabase, fetchNotes])

  // ── Subir lo pendiente cuando vuelve la señal ─────────────────────────────
  const sync = React.useCallback(async () => {
    if (!clubId || !navigator.onLine) return
    const headers = authHeader()
    if (!headers) return

    const sent = await flush(clubId, (note) =>
      fetch('/api/club/notas', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          club_id: note.clubId, body: note.body, client_key: note.clientKey,
          event_id: note.eventId, parent_id: note.parentId, player_ids: note.playerIds,
        }),
      }),
    )

    setQueue(await pending(clubId))
    if (sent > 0) {
      const fresh = await fetchNotes(clubId, null, query)
      setNotes(fresh.notes)
      setCursor(fresh.nextCursor)
    }
  }, [clubId, authHeader, fetchNotes, query])

  React.useEffect(() => {
    if (!clubId) return
    void sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [clubId, sync])

  // ── Contexto automático ───────────────────────────────────────────────────
  const liveEvent = React.useMemo(() => noEvent ? null : detectEvent(events), [events, noEvent])
  const matches   = React.useMemo(() => detectPlayers(body, roster), [body, roster])
  const kept      = matches.filter((m) => !dropped.has(m.player.id))

  function onBodyChange(value: string) {
    setBody(value)
    if (clubId) void saveDraft(clubId, value)
  }

  // ── Guardar ───────────────────────────────────────────────────────────────
  async function save() {
    const text = body.trim()
    if (!text || !clubId || saving) return
    setSaving(true)
    setError(null)

    // Editar es otra cosa: no pasa por la cola, porque editar sin conexión
    // una nota que todavía no subió sería reescribir algo que no existe.
    if (editing) {
      const headers = authHeader()
      try {
        const res = await fetch('/api/club/notas', {
          method: 'PATCH',
          headers: { ...headers!, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editing.id, body: text }),
        })
        if (!res.ok) throw new Error('No pudimos editar la nota.')
        setNotes((prev) => prev.map((n) =>
          n.id === editing.id ? { ...n, body: text, editedAt: new Date().toISOString() } : n))
        reset()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No pudimos editar la nota.')
      } finally {
        setSaving(false)
      }
      return
    }

    // El clientKey se genera ACÁ, antes de tocar la red. Es lo que hace que
    // reintentar cinco veces desde el vestuario no cree cinco notas.
    const note: PendingNote = {
      clientKey: crypto.randomUUID(),
      clubId,
      body: text,
      eventId:  liveEvent?.id ?? null,
      parentId: replyTo?.id ?? null,
      playerIds: kept.filter((m) => !m.ambiguous).map((m) => m.player.id),
      createdAt: new Date().toISOString(),
      attempts: 0,
    }

    // Entra en la cola SIEMPRE, aunque haya señal. Si el POST funciona sale
    // enseguida; si no, ya está a salvo. Nunca hay una ventana donde la nota
    // sólo exista en la memoria de la pantalla.
    await enqueue(note)
    setQueue(await pending(clubId))
    reset()
    setSaving(false)

    void sync()
  }

  function reset() {
    setBody('')
    setReplyTo(null)
    setEditing(null)
    setDropped(new Set())
    setNoEvent(false)
    if (clubId) void saveDraft(clubId, '')
  }

  async function remove(note: ClubNote) {
    if (!window.confirm('¿Borrar esta nota? Se va del hilo para todo el cuerpo técnico.')) return
    const headers = authHeader()
    try {
      const res = await fetch(`/api/club/notas?id=${encodeURIComponent(note.id)}`, {
        method: 'DELETE', headers: headers!,
      })
      if (!res.ok) throw new Error('No pudimos borrar la nota.')
      setNotes((prev) => prev.filter((n) => n.id !== note.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos borrar la nota.')
    }
  }

  async function loadMore() {
    if (!clubId || !cursor) return
    const more = await fetchNotes(clubId, cursor, query)
    setNotes((prev) => [...prev, ...more.notes])
    setCursor(more.nextCursor)
  }

  // Buscar vuelve al servidor: el hilo está paginado y filtrar en memoria
  // sólo buscaría dentro de la página cargada.
  React.useEffect(() => {
    if (!clubId) return
    const t = setTimeout(() => {
      void (async () => {
        const res = await fetchNotes(clubId, null, query)
        setNotes(res.notes)
        setCursor(res.nextCursor)
      })()
    }, 300)
    return () => clearTimeout(t)
  }, [query, clubId, fetchNotes])

  if (!features.notas) return null

  // ── Hilo ──────────────────────────────────────────────────────────────────
  const rows: Row[] = [
    ...queue.map((note) => ({ kind: 'pending' as const, note })),
    ...notes.map((note) => ({ kind: 'saved' as const, note })),
  ]

  const days: { label: string; rows: Row[] }[] = []
  for (const row of rows) {
    const iso   = row.kind === 'saved' ? row.note.createdAt : row.note.createdAt
    const label = dayLabel(iso)
    const last  = days[days.length - 1]
    if (last?.label === label) last.rows.push(row)
    else days.push({ label, rows: [row] })
  }

  const repliesOf = new Map<string, ClubNote[]>()
  for (const note of notes) {
    if (!note.parentId) continue
    const list = repliesOf.get(note.parentId) ?? []
    list.push(note)
    repliesOf.set(note.parentId, list)
  }

  return (
    <>
      <ClubPageHeader
        title="Notas"
        subtitle="Lo que anota el cuerpo técnico. El atleta no lo ve."
      />

      <div className="mx-auto w-full max-w-3xl px-4 pb-40 sm:px-6">
        {/* Buscar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A928C]" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en las notas…"
            aria-label="Buscar en las notas"
            className="h-11 w-full rounded-xl border border-[#E7EAE6] bg-white pl-9 pr-3 text-base text-[#1A1D1B] placeholder:text-[#8A928C]"
          />
        </div>

        {!online && (
          <p className="mb-4 flex items-center gap-2 rounded-xl bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
            <CircleDashed className="size-4 shrink-0" aria-hidden />
            Sin conexión. Podés escribir igual: las notas se guardan acá y suben solas.
          </p>
        )}

        {error && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        {loading && <p className="py-16 text-center text-sm text-[#8A928C]">Cargando…</p>}

        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-[#E7EAE6] bg-white p-8 text-center">
            <p className="font-semibold text-[#1A1D1B]">Todavía no hay notas</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#667069]">
              Lo que escribas acá lo ve el cuerpo técnico del club, y nadie más.
              Sirve para lo que hoy termina en el bloc de notas del celular.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-6">
          {days.map((day) => (
            <section key={day.label}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8A928C]">{day.label}</p>
              <div className="flex flex-col gap-2">
                {day.rows
                  .filter((row) => row.kind === 'pending' || !row.note.parentId)
                  .map((row) => row.kind === 'pending' ? (
                    <PendingCard key={row.note.clientKey} note={row.note} />
                  ) : (
                    <NoteCard
                      key={row.note.id}
                      note={row.note}
                      replies={repliesOf.get(row.note.id) ?? []}
                      isMine={row.note.author.id === session?.user?.id}
                      onReply={() => setReplyTo(row.note)}
                      onEdit={() => { setEditing(row.note); setBody(row.note.body) }}
                      onDelete={() => void remove(row.note)}
                    />
                  ))}
              </div>
            </section>
          ))}
        </div>

        {cursor && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="mt-5 h-11 w-full rounded-xl border border-[#E7EAE6] bg-white text-sm font-semibold text-[#1A1D1B]"
          >
            Ver notas anteriores
          </button>
        )}
      </div>

      {/* ── Compositor ─────────────────────────────────────────────────────
          Fijo abajo y siempre listo. No roba el foco al entrar: nadie quiere
          el teclado tapando el historial apenas abre la pantalla. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7EAE6] bg-white/95 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl px-4 py-3 sm:px-6">
          {(replyTo || editing) && (
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-[#F2F4F1] px-3 py-2 text-sm">
              <CornerDownRight className="size-4 shrink-0 text-[#667069]" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[#667069]">
                {editing ? 'Editando tu nota' : `Respondiendo a ${replyTo!.author.name}`}
              </span>
              <button type="button" onClick={reset} aria-label="Cancelar" className="shrink-0 p-1">
                <X className="size-4 text-[#667069]" aria-hidden />
              </button>
            </div>
          )}

          {/* Contexto: visible y removible, nunca se ancla en silencio. */}
          {(liveEvent || kept.length > 0) && !editing && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {liveEvent && (
                <Chip label={liveEvent.title} onRemove={() => setNoEvent(true)} />
              )}
              {kept.map((m) => (
                <Chip
                  key={m.player.id}
                  label={m.ambiguous ? `${m.player.fullName} · ¿cuál?` : m.player.fullName}
                  warn={m.ambiguous}
                  onRemove={() => setDropped((prev) => new Set(prev).add(m.player.id))}
                />
              ))}
            </div>
          )}

          <div className="flex items-end gap-2">
            <textarea
              value={body}
              onChange={(e) => onBodyChange(e.target.value)}
              placeholder="Escribí una nota…"
              aria-label="Escribí una nota"
              rows={1}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-[#E7EAE6] bg-white px-3 py-3 text-base text-[#1A1D1B] placeholder:text-[#8A928C]"
            />
            <button
              type="button"
              onClick={() => void save()}
              disabled={!body.trim() || saving}
              className="h-11 shrink-0 rounded-xl bg-[#2A6B4A] px-5 text-base font-semibold text-white disabled:opacity-40"
            >
              {editing ? 'Guardar' : 'Guardar'}
            </button>
          </div>

          {queue.length > 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[#667069]">
              <CircleDashed className="size-3.5 shrink-0" aria-hidden />
              {queue.length === 1
                ? '1 nota guardada en este dispositivo, sube cuando vuelva la señal.'
                : `${queue.length} notas guardadas en este dispositivo, suben cuando vuelva la señal.`}
            </p>
          )}
        </div>
      </div>
    </>
  )
}

function Chip({ label, warn, onRemove }: { label: string; warn?: boolean; onRemove: () => void }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
        warn ? 'bg-[#FFF7ED] text-[#9A3412]' : 'bg-[#F0F9F4] text-[#2A6B4A]'
      }`}
    >
      {label}
      <button type="button" onClick={onRemove} aria-label={`Sacar ${label}`} className="p-0.5">
        <X className="size-3" aria-hidden />
      </button>
    </span>
  )
}

function PendingCard({ note }: { note: PendingNote }) {
  return (
    <article className="rounded-2xl border border-dashed border-[#E7EAE6] bg-white p-4 opacity-80">
      <p className="mb-1 flex items-center gap-1.5 text-xs text-[#667069]">
        <CircleDashed className="size-3.5" aria-hidden />
        Pendiente de subir
        {note.attempts > 2 && ' · reintentando'}
      </p>
      <p className="whitespace-pre-wrap text-[#1A1D1B]">{note.body}</p>
    </article>
  )
}

function NoteCard({
  note, replies, isMine, onReply, onEdit, onDelete,
}: {
  note: ClubNote
  replies: ClubNote[]
  isMine: boolean
  onReply: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const [menu, setMenu] = React.useState(false)

  return (
    <article className="rounded-2xl border border-[#E7EAE6] bg-white p-4">
      <header className="mb-1 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <span className="font-semibold text-[#1A1D1B]">{note.author.name}</span>
            <span className="text-[#8A928C]"> · {time(note.createdAt)}</span>
            {note.editedAt && <span className="text-[#8A928C]"> · editada</span>}
          </p>
        </div>

        {note.event && (
          <span className="shrink-0 rounded-full bg-[#F0F9F4] px-2.5 py-1 text-xs font-medium text-[#2A6B4A]">
            {note.event.title}
          </span>
        )}

        {isMine && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              aria-label="Opciones de la nota"
              aria-expanded={menu}
              className="flex size-11 items-center justify-center -my-2 -mr-2"
            >
              <Dots className="size-5 text-[#8A928C]" aria-hidden />
            </button>
            {menu && (
              <div className="absolute right-0 top-11 z-10 w-40 overflow-hidden rounded-xl border border-[#E7EAE6] bg-white">
                <button
                  type="button"
                  onClick={() => { setMenu(false); onEdit() }}
                  className="block h-11 w-full px-4 text-left text-sm text-[#1A1D1B]"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => { setMenu(false); onDelete() }}
                  className="block h-11 w-full px-4 text-left text-sm text-[#9F1239]"
                >
                  Borrar
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <p className="whitespace-pre-wrap text-[#1A1D1B]">{note.body}</p>

      {note.players.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {note.players.map((p) => (
            <span key={p.id} className="rounded-full bg-[#F2F4F1] px-2.5 py-1 text-xs font-medium text-[#667069]">
              {p.name}
            </span>
          ))}
        </div>
      )}

      {replies.length > 0 && (
        <div className="mt-3 flex flex-col gap-2 border-l-2 border-[#E7EAE6] pl-3">
          {replies.map((reply) => (
            <div key={reply.id}>
              <p className="text-sm">
                <span className="font-semibold text-[#1A1D1B]">{reply.author.name}</span>
                <span className="text-[#8A928C]"> · {time(reply.createdAt)}</span>
              </p>
              <p className="whitespace-pre-wrap text-sm text-[#1A1D1B]">{reply.body}</p>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onReply}
        className="mt-2 flex h-11 items-center gap-1.5 text-sm font-semibold text-[#2A6B4A]"
      >
        <CornerDownRight className="size-4" aria-hidden />
        Responder
      </button>
    </article>
  )
}
