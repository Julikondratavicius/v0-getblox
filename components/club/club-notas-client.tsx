'use client'

/**
 * Notas — el tablero del cuerpo técnico.
 *
 * La tesis: **arriba parece Google Keep, abajo funciona como un graph.** El
 * coach siente que deja un post-it; Blox va guardando en silencio a qué evento,
 * a qué atleta y a qué momento pertenece cada cosa.
 *
 * Board y Timeline son DOS LECTURAS DEL MISMO DATO, no dos features. Board para
 * recorrer, colorear y fijar; Timeline para leer la historia en orden. El pin
 * es un concepto del tablero: en Timeline no reordena nada, porque el tiempo no
 * se reordena.
 *
 * El escenario que sigue mandando: un coach en el medio de la cancha, sin
 * señal. Escribir funciona siempre.
 */

import * as React from 'react'
import { useParams } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconCircleDashed as CircleDashed,
  IconCornerDownRight as CornerDownRight,
  IconLayoutGrid as LayoutGrid,
  IconPalette as Palette,
  IconPin as Pin,
  IconPlus as Plus,
  IconSearch as Search,
  IconTimeline as TimelineIcon,
  IconX as X,
} from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { NotaCard } from '@/components/club/nota-card'
import { NotaComposer } from '@/components/club/nota-composer'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { useFeatures } from '@/hooks/useFeatures'
import { NOTE_COLORS, NOTE_COLOR_KEYS, noteColor, type NoteColor } from '@/lib/club/notas-colors'
import type { ContextEvent, ContextPlayer } from '@/lib/club/notas-context'
import { flush, pending } from '@/lib/club/notas-outbox'
import type { ClubNote, PendingNote } from '@/lib/club/notas-types'

const TZ = 'America/Argentina/Buenos_Aires'

type View = 'board' | 'timeline'

function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
}

function dayLabel(iso: string): string {
  const key = dayKey(iso)
  if (key === new Date().toLocaleDateString('en-CA', { timeZone: TZ })) return 'Hoy'
  if (key === new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: TZ })) return 'Ayer'
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ,
  })
}

function time(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
}

export function ClubNotasClient({ slug: slugProp }: { slug?: string }) {
  const params = useParams()
  const slug = slugProp ?? (typeof params?.slug === 'string' ? params.slug : '')
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()
  const features = useFeatures()

  const [clubId, setClubId]   = React.useState<string | null>(null)
  const [notes, setNotes]     = React.useState<ClubNote[]>([])
  const [pinnedNotes, setPinned] = React.useState<ClubNote[]>([])
  const [queue, setQueue]     = React.useState<PendingNote[]>([])
  const [roster, setRoster]   = React.useState<ContextPlayer[]>([])
  const [events, setEvents]   = React.useState<ContextEvent[]>([])
  const [cursor, setCursor]   = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError]     = React.useState<string | null>(null)
  const [online, setOnline]   = React.useState(true)

  const [view, setView]       = React.useState<View>('board')
  const [query, setQuery]     = React.useState('')
  const [composing, setComposing] = React.useState(false)
  const [replyTo, setReplyTo] = React.useState<ClubNote | null>(null)
  const [editing, setEditing] = React.useState<ClubNote | null>(null)
  const [detail, setDetail]   = React.useState<ClubNote | null>(null)

  React.useEffect(() => {
    setItems([{ label: 'Notas' }])
    return () => setItems([])
  }, [setItems])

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
    return json as { notes: ClubNote[]; pinned: ClubNote[]; nextCursor: string | null }
  }, [authHeader])

  // ── Carga inicial ─────────────────────────────────────────────────────────
  React.useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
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

        // La cola primero: abrir sin señal tiene que mostrar algo útil, no una
        // pantalla vacía con un error.
        const queued = await pending(id)
        if (!cancelled) setQueue(queued)

        const now = new Date()
        const [notesRes, playersRes, eventsRes] = await Promise.all([
          fetchNotes(id, null, ''),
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
        setNotes(notesRes.notes)
        setPinned(notesRes.pinned ?? [])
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

  const reload = React.useCallback(async (id: string, q: string) => {
    const fresh = await fetchNotes(id, null, q)
    setNotes(fresh.notes)
    setPinned(fresh.pinned ?? [])
    setCursor(fresh.nextCursor)
  }, [fetchNotes])

  // ── Subir lo pendiente ────────────────────────────────────────────────────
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
    if (sent > 0) await reload(clubId, query)
  }, [clubId, authHeader, reload, query])

  React.useEffect(() => {
    if (!clubId) return
    void sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [clubId, sync])

  // Buscar vuelve al servidor: el hilo está paginado y filtrar en memoria solo
  // buscaría dentro de la página cargada.
  React.useEffect(() => {
    if (!clubId) return
    const t = setTimeout(() => { void reload(clubId, query) }, 300)
    return () => clearTimeout(t)
  }, [query, clubId, reload])

  // ── Acciones ──────────────────────────────────────────────────────────────
  async function patch(id: string, payload: Record<string, unknown>) {
    const headers = authHeader()
    if (!headers) return
    const res = await fetch('/api/club/notas', {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    })
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error ?? 'No pudimos guardar el cambio.')
    }
  }

  /** Optimista, y revierte si falla: mostrar un cambio que no se guardó es peor. */
  async function apply(note: ClubNote, payload: Record<string, unknown>, local: Partial<ClubNote>) {
    const before = { notes, pinnedNotes }
    const patchLocal = (list: ClubNote[]) =>
      list.map((n) => (n.id === note.id ? { ...n, ...local } : n))

    setNotes(patchLocal)
    setPinned(patchLocal)
    setDetail((d) => (d && d.id === note.id ? { ...d, ...local } : d))

    try {
      await patch(note.id, payload)
      if (clubId && 'pinned' in local) await reload(clubId, query)
    } catch (err) {
      setNotes(before.notes)
      setPinned(before.pinnedNotes)
      setError(err instanceof Error ? err.message : 'No pudimos guardar el cambio.')
    }
  }

  async function remove(note: ClubNote) {
    if (!window.confirm('¿Borrar esta nota? Se va del tablero para todo el cuerpo técnico.')) return
    const headers = authHeader()
    try {
      const res = await fetch(`/api/club/notas?id=${encodeURIComponent(note.id)}`, {
        method: 'DELETE', headers: headers!,
      })
      if (!res.ok) throw new Error('No pudimos borrar la nota.')
      setNotes((prev) => prev.filter((n) => n.id !== note.id))
      setPinned((prev) => prev.filter((n) => n.id !== note.id))
      setDetail(null)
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

  if (!features.notas) return null

  // ── Armado de las vistas ──────────────────────────────────────────────────
  const replyCount = new Map<string, number>()
  for (const n of notes) {
    if (n.parentId) replyCount.set(n.parentId, (replyCount.get(n.parentId) ?? 0) + 1)
  }

  const pinnedIds = new Set(pinnedNotes.map((n) => n.id))
  // Las respuestas no son cards del tablero: viven adentro de su nota madre.
  const roots = notes.filter((n) => !n.parentId)
  const boardRoots = roots.filter((n) => !pinnedIds.has(n.id))

  const days: { label: string; notes: ClubNote[] }[] = []
  for (const note of boardRoots) {
    const label = dayLabel(note.createdAt)
    const last = days[days.length - 1]
    if (last?.label === label) last.notes.push(note)
    else days.push({ label, notes: [note] })
  }

  const isMine = (n: ClubNote) => n.author.id === session?.user?.id

  function cardProps(note: ClubNote) {
    return {
      note,
      replies: replyCount.get(note.id) ?? 0,
      isMine: isMine(note),
      onOpen: () => setDetail(note),
      onMenu: () => setDetail(note),
      onTogglePin: () => void apply(
        note,
        { pinned: !note.pinned },
        { pinned: !note.pinned, pinUntil: null },
      ),
    }
  }

  return (
    <>
      <ClubPageHeader title="Notas" subtitle="Lo que ve el cuerpo técnico. El atleta no." />

      <div className="mx-auto w-full max-w-6xl px-4 pb-32 sm:px-6">
        {/* Buscar + vista */}
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A928C]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar…"
              aria-label="Buscar en las notas"
              className="h-11 w-full rounded-xl border border-[#E7EAE6] bg-white pl-9 pr-3 text-base text-[#1A1D1B] placeholder:text-[#8A928C]"
            />
          </div>

          <div role="tablist" aria-label="Forma de ver las notas" className="flex shrink-0 rounded-xl bg-[#F2F4F1] p-1">
            {([['board', 'Tablero', LayoutGrid], ['timeline', 'Historial', TimelineIcon]] as const).map(
              ([key, label, Icon]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={view === key}
                  aria-label={label}
                  title={label}
                  onClick={() => setView(key)}
                  className={`flex size-9 items-center justify-center rounded-lg ${
                    view === key ? 'bg-white text-[#1A1D1B]' : 'text-[#8A928C]'
                  }`}
                >
                  <Icon className="size-5" aria-hidden />
                </button>
              ),
            )}
          </div>
        </div>

        {!online && (
          <p className="mb-4 flex items-center gap-2 rounded-xl bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
            <CircleDashed className="size-4 shrink-0" aria-hidden />
            Sin conexión. Escribí igual: se guarda acá y sube sola.
          </p>
        )}

        {error && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        {loading && <p className="py-16 text-center text-sm text-[#8A928C]">Cargando…</p>}

        {!loading && roots.length === 0 && queue.length === 0 && (
          <div className="rounded-2xl border border-[#E7EAE6] bg-white p-8 text-center">
            <p className="font-semibold text-[#1A1D1B]">El tablero está vacío</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#667069]">
              Lo que escribas lo ve el cuerpo técnico del club, y nadie más. Sirve para
              lo que hoy termina en el bloc de notas del celular.
            </p>
          </div>
        )}

        {/* ── TABLERO ──────────────────────────────────────────────────── */}
        {view === 'board' && !loading && (
          <>
            {queue.length > 0 && (
              <Section label="Sin subir">
                <Masonry>
                  {queue.map((n) => <PendingCard key={n.clientKey} note={n} />)}
                </Masonry>
              </Section>
            )}

            {pinnedNotes.length > 0 && (
              <Section label="Fijadas" icon={<Pin className="size-3.5" aria-hidden />}>
                <Masonry>
                  {pinnedNotes.map((n) => <NotaCard key={n.id} {...cardProps(n)} />)}
                </Masonry>
              </Section>
            )}

            {days.map((day) => (
              <Section key={day.label} label={day.label}>
                <Masonry>
                  {day.notes.map((n) => <NotaCard key={n.id} {...cardProps(n)} />)}
                </Masonry>
              </Section>
            ))}
          </>
        )}

        {/* ── HISTORIAL ────────────────────────────────────────────────
            El pin no reordena nada acá: el tiempo no se reordena. */}
        {view === 'timeline' && !loading && (
          <div className="flex flex-col gap-6">
            {queue.length > 0 && (
              <Section label="Sin subir">
                <div className="flex flex-col gap-2">
                  {queue.map((n) => <PendingCard key={n.clientKey} note={n} />)}
                </div>
              </Section>
            )}

            {(() => {
              const tl: { label: string; notes: ClubNote[] }[] = []
              for (const note of roots) {
                const label = dayLabel(note.createdAt)
                const last = tl[tl.length - 1]
                if (last?.label === label) last.notes.push(note)
                else tl.push({ label, notes: [note] })
              }
              return tl.map((day) => (
                <Section key={day.label} label={day.label}>
                  <ol className="border-l border-[#E7EAE6] pl-4">
                    {day.notes.map((note) => (
                      <li key={note.id} className="relative py-2">
                        <span
                          className="absolute -left-[21px] top-4 size-2.5 rounded-full border-2 border-white"
                          style={{ background: NOTE_COLORS[noteColor(note.color)].border }}
                          aria-hidden
                        />
                        <button
                          type="button"
                          onClick={() => setDetail(note)}
                          className="w-full text-left"
                        >
                          <p className="text-xs text-[#8A928C]">
                            {time(note.createdAt)} · {note.author.roleLabel ?? note.author.name}
                          </p>
                          <p className="text-[15px] leading-relaxed text-[#1A1D1B]">{note.body}</p>
                          {note.players.length > 0 && (
                            <p className="mt-0.5 text-xs font-semibold text-[#2A6B4A]">
                              {note.players.map((p) => `@ ${p.name}`).join(' · ')}
                            </p>
                          )}
                        </button>
                      </li>
                    ))}
                  </ol>
                </Section>
              ))
            })()}
          </div>
        )}

        {cursor && !loading && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="mt-5 h-11 w-full rounded-xl border border-[#E7EAE6] bg-white text-sm font-semibold text-[#1A1D1B]"
          >
            Ver anteriores
          </button>
        )}
      </div>

      {/* ── FAB ─────────────────────────────────────────────────────────
          Escribir tiene que estar a un tap desde cualquier scroll. */}
      {!composing && !detail && (
        <button
          type="button"
          onClick={() => { setEditing(null); setReplyTo(null); setComposing(true) }}
          aria-label="Escribir una nota"
          className="fixed bottom-24 right-4 z-30 flex size-14 items-center justify-center rounded-full bg-[#2A6B4A] text-white lg:bottom-8 lg:right-8"
        >
          <Plus className="size-7" strokeWidth={2.5} aria-hidden />
        </button>
      )}

      {/* ── Compositor ──────────────────────────────────────────────── */}
      {composing && clubId && (
        <Sheet onClose={() => { setComposing(false); setEditing(null); setReplyTo(null) }}>
          <NotaComposer
            clubId={clubId}
            roster={roster}
            events={events}
            replyTo={replyTo}
            editing={editing}
            autoFocus
            onQueued={async (note) => {
              setQueue(await pending(clubId))
              setComposing(false)
              void sync()
            }}
            onEdited={async (id, body) => {
              await patch(id, { body })
              const stamp = new Date().toISOString()
              const upd = (list: ClubNote[]) =>
                list.map((n) => (n.id === id ? { ...n, body, editedAt: stamp } : n))
              setNotes(upd)
              setPinned(upd)
              setComposing(false)
            }}
            onCancel={() => { setComposing(false); setEditing(null); setReplyTo(null) }}
          />
        </Sheet>
      )}

      {/* ── Detalle ─────────────────────────────────────────────────── */}
      {detail && (
        <NotaDetail
          note={detail}
          replies={notes.filter((n) => n.parentId === detail.id)}
          isMine={isMine(detail)}
          events={events}
          onClose={() => setDetail(null)}
          onColor={(color) => void apply(detail, { color }, { color })}
          onPin={(until) => void apply(
            detail,
            { pinned: true, pin_until: until },
            { pinned: true, pinUntil: until },
          )}
          onUnpin={() => void apply(detail, { pinned: false }, { pinned: false, pinUntil: null })}
          onReply={() => { setReplyTo(detail); setEditing(null); setDetail(null); setComposing(true) }}
          onEdit={() => { setEditing(detail); setReplyTo(null); setDetail(null); setComposing(true) }}
          onDelete={() => void remove(detail)}
        />
      )}
    </>
  )
}

/**
 * Grilla del tablero.
 *
 * Columnas CSS y no un masonry real: un masonry ordena por columna y no por
 * fecha, y en contenido cronológico eso desorienta. Con el agrupado por día que
 * ya existe el efecto visual es el mismo y el orden se mantiene honesto.
 */
function Masonry({ children }: { children: React.ReactNode }) {
  return <div className="columns-1 gap-3 sm:columns-2 lg:columns-3 [&>*]:mb-3">{children}</div>
}

function Section({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8A928C]">
        {icon}{label}
      </p>
      {children}
    </section>
  )
}

function PendingCard({ note }: { note: PendingNote }) {
  return (
    <article className="break-inside-avoid rounded-2xl border border-dashed border-[#D8DCD6] bg-white p-4">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-[#667069]">
        <CircleDashed className="size-3.5" aria-hidden />
        Sube cuando vuelva la señal
      </p>
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1D1B]">
        {note.body}
      </p>
    </article>
  )
}

/** Hoja de abajo. En desktop queda centrada; en mobile es la altura natural. */
function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/25" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E7EAE6] sm:hidden" aria-hidden />
        {children}
      </div>
    </div>
  )
}

function NotaDetail({
  note, replies, isMine, events,
  onClose, onColor, onPin, onUnpin, onReply, onEdit, onDelete,
}: {
  note: ClubNote
  replies: ClubNote[]
  isMine: boolean
  events: ContextEvent[]
  onClose: () => void
  onColor: (color: NoteColor) => void
  onPin: (until: string | null) => void
  onUnpin: () => void
  onReply: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const [palette, setPalette] = React.useState(false)
  const [pinMenu, setPinMenu] = React.useState(false)

  // "Hasta el próximo entrenamiento" se resuelve a una fecha ACÁ, al fijar. Si
  // después mueven el entrenamiento el pin no lo sigue — es una simplificación
  // consciente, y la UI dice la fecha para que no sorprenda.
  const next = (type: 'entrenamiento' | 'partido') =>
    events.find((e) => new Date(e.startsAt) > new Date() && e.title.toLowerCase().includes(type))
    ?? events.find((e) => new Date(e.startsAt) > new Date())

  return (
    <Sheet onClose={onClose}>
      <p className="text-xs font-bold uppercase tracking-wider text-[#667069]">
        {note.author.roleLabel ?? 'Cuerpo técnico'}
      </p>

      <p className="mt-2 whitespace-pre-wrap break-words text-[17px] leading-relaxed text-[#1A1D1B]">
        {note.body}
      </p>

      {note.players.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {note.players.map((p) => (
            <span key={p.id} className="rounded-full bg-[#F0F9F4] px-2.5 py-1 text-xs font-semibold text-[#2A6B4A]">
              @ {p.name}
            </span>
          ))}
        </div>
      )}

      <p className="mt-3 text-sm text-[#667069]">
        {[note.event?.title, `${note.author.name} · ${time(note.createdAt)}`].filter(Boolean).join(' · ')}
      </p>

      {note.pinned && (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#2A6B4A]">
          <Pin className="size-4" aria-hidden />
          {note.pinUntil
            ? `Fijada hasta el ${new Date(note.pinUntil).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: TZ })}`
            : 'Fijada'}
        </p>
      )}

      {replies.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 border-l-2 border-[#E7EAE6] pl-3">
          {replies.map((r) => (
            <div key={r.id}>
              <p className="text-xs text-[#8A928C]">{r.author.name} · {time(r.createdAt)}</p>
              <p className="whitespace-pre-wrap text-sm text-[#1A1D1B]">{r.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* Acciones. El color va primero porque es lo que más se toca. */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E7EAE6] pt-4">
        <IconBtn label="Cambiar color" onClick={() => { setPalette((v) => !v); setPinMenu(false) }}>
          <Palette className="size-5" aria-hidden />
        </IconBtn>

        <IconBtn
          label={note.pinned ? 'Despegar' : 'Fijar arriba'}
          onClick={() => (note.pinned ? onUnpin() : (setPinMenu((v) => !v), setPalette(false)))}
        >
          <Pin className={`size-5 ${note.pinned ? 'text-[#2A6B4A]' : ''}`} aria-hidden />
        </IconBtn>

        <button
          type="button"
          onClick={onReply}
          className="flex h-11 items-center gap-1.5 rounded-xl border border-[#E7EAE6] px-4 text-sm font-semibold text-[#1A1D1B]"
        >
          <CornerDownRight className="size-4" aria-hidden />
          Responder
        </button>

        <div className="flex-1" />

        {isMine && (
          <>
            <button type="button" onClick={onEdit} className="h-11 px-3 text-sm font-semibold text-[#1A1D1B]">
              Editar
            </button>
            <button type="button" onClick={onDelete} className="h-11 px-3 text-sm font-semibold text-[#9F1239]">
              Borrar
            </button>
          </>
        )}
      </div>

      {/* Paleta: círculos y listo. Sin dropdown, sin "seleccionar propiedad". */}
      {palette && (
        <div className="mt-3 flex flex-wrap gap-2">
          {NOTE_COLOR_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => { onColor(key); setPalette(false) }}
              aria-label={NOTE_COLORS[key].label}
              title={NOTE_COLORS[key].label}
              className={`size-11 rounded-full border-2 ${
                noteColor(note.color) === key ? 'border-[#2A6B4A]' : 'border-[#E7EAE6]'
              }`}
              style={{ background: NOTE_COLORS[key].bg }}
            />
          ))}
        </div>
      )}

      {/* Fijar CON VENCIMIENTO — lo que evita que el tablero se llene de cosas
          fijadas que ya no importan, que es donde Keep se queda corto. */}
      {pinMenu && (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#E7EAE6]">
          <PinOption label="Fijada hasta que la despegue" onClick={() => { onPin(null); setPinMenu(false) }} />
          {(['entrenamiento', 'partido'] as const).map((type) => {
            const ev = next(type)
            if (!ev) return null
            return (
              <PinOption
                key={type}
                label={`Hasta el próximo ${type}`}
                hint={new Date(ev.startsAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: TZ })}
                onClick={() => { onPin(ev.startsAt); setPinMenu(false) }}
              />
            )
          })}
        </div>
      )}
    </Sheet>
  )
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-11 items-center justify-center rounded-xl border border-[#E7EAE6] text-[#667069]"
    >
      {children}
    </button>
  )
}

function PinOption({ label, hint, onClick }: { label: string; hint?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm text-[#1A1D1B]"
    >
      {label}
      {hint && <span className="shrink-0 text-xs text-[#8A928C]">{hint}</span>}
    </button>
  )
}
