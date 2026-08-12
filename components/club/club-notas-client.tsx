'use client'

/**
 * Notas — el tablero del cuerpo técnico.
 *
 * La tesis: **arriba parece Google Keep, abajo funciona como un graph.** El
 * coach siente que deja un post-it; Blox va guardando en silencio a qué evento,
 * a qué atleta y a qué momento pertenece cada cosa.
 *
 * Board y Timeline son DOS LECTURAS DEL MISMO DATO, no dos features. El pin es
 * un concepto del tablero: en el historial no reordena nada, porque el tiempo
 * no se reordena.
 *
 * Tocar una nota NAVEGA a su pantalla. Acá no hay modales apilados: el hilo se
 * lee en `/notas/[id]`, que además le da URL propia a cada nota.
 */

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconCircleDashed as CircleDashed,
  IconLayoutGrid as LayoutGrid,
  IconPin as Pin,
  IconPlus as Plus,
  IconSearch as Search,
  IconTimeline as TimelineIcon,
} from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { NotaCard } from '@/components/club/nota-card'
import { NotaComposer } from '@/components/club/nota-composer'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { useFeatures } from '@/hooks/useFeatures'
import { NOTE_COLORS, NOTE_COLOR_KEYS, noteColor } from '@/lib/club/notas-colors'
import type { ContextEvent, ContextPlayer } from '@/lib/club/notas-context'
import { fmtDate, fmtTime, roleLabel, CLUB_TZ } from '@/lib/club/notas-format'
import { flush, pending } from '@/lib/club/notas-outbox'
import type { ClubNote, PendingNote } from '@/lib/club/notas-types'

type View = 'board' | 'timeline'

function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: CLUB_TZ })
}

function dayLabel(iso: string): string {
  const key = dayKey(iso)
  if (key === new Date().toLocaleDateString('en-CA', { timeZone: CLUB_TZ })) return 'Hoy'
  if (key === new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: CLUB_TZ })) return 'Ayer'
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: CLUB_TZ,
  })
}

export function ClubNotasClient({ slug: slugProp }: { slug?: string }) {
  const params = useParams()
  const slug = slugProp ?? (typeof params?.slug === 'string' ? params.slug : '')
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()
  const features = useFeatures()
  const router = useRouter()

  const [clubId, setClubId]      = React.useState<string | null>(null)
  const [notes, setNotes]        = React.useState<ClubNote[]>([])
  const [pinnedNotes, setPinned] = React.useState<ClubNote[]>([])
  const [queue, setQueue]        = React.useState<PendingNote[]>([])
  const [roster, setRoster]      = React.useState<ContextPlayer[]>([])
  const [events, setEvents]      = React.useState<ContextEvent[]>([])
  const [cursor, setCursor]      = React.useState<string | null>(null)
  const [loading, setLoading]    = React.useState(true)
  const [error, setError]        = React.useState<string | null>(null)
  const [online, setOnline]      = React.useState(true)
  const [warning, setWarning]    = React.useState<string | null>(null)

  const [view, setView]          = React.useState<View>('board')
  const [query, setQuery]        = React.useState('')
  const [composing, setComposing] = React.useState(false)
  const [colorFor, setColorFor]   = React.useState<ClubNote | null>(null)
  const [pinFor, setPinFor]       = React.useState<ClubNote | null>(null)
  const [deleteFor, setDeleteFor] = React.useState<ClubNote | null>(null)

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
    return json as {
      notes: ClubNote[]
      pinned: ClubNote[]
      warning: string | null
      nextCursor: string | null
    }
  }, [authHeader])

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

        // La cola primero: abrir sin señal tiene que mostrar algo útil.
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
        setWarning(notesRes.warning ?? null)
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
    setWarning(fresh.warning ?? null)
  }, [fetchNotes])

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

  React.useEffect(() => {
    if (!clubId) return
    const t = setTimeout(() => { void reload(clubId, query) }, 300)
    return () => clearTimeout(t)
  }, [query, clubId, reload])

  // ── Acciones ──────────────────────────────────────────────────────────────
  async function apply(note: ClubNote, payload: Record<string, unknown>, local: Partial<ClubNote>) {
    const before = { notes, pinnedNotes }
    const patchLocal = (list: ClubNote[]) => list.map((n) => (n.id === note.id ? { ...n, ...local } : n))
    setNotes(patchLocal)
    setPinned(patchLocal)

    const headers = authHeader()
    if (!headers) return

    try {
      const res = await fetch('/api/club/notas', {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note.id, ...payload }),
      })
      if (!res.ok) throw new Error('No pudimos guardar el cambio.')
      if (clubId && 'pinned' in payload) await reload(clubId, query)
    } catch (err) {
      // Revierte: mostrar un cambio que no se guardó es peor que no mostrarlo.
      setNotes(before.notes)
      setPinned(before.pinnedNotes)
      setError(err instanceof Error ? err.message : 'No pudimos guardar el cambio.')
    }
  }

  async function remove(note: ClubNote) {
    const headers = authHeader()
    try {
      const res = await fetch(`/api/club/notas?id=${encodeURIComponent(note.id)}`, {
        method: 'DELETE', headers: headers!,
      })
      if (!res.ok) throw new Error('No pudimos borrar la nota.')
      setNotes((prev) => prev.filter((n) => n.id !== note.id))
      setPinned((prev) => prev.filter((n) => n.id !== note.id))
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

  // ── Armado ────────────────────────────────────────────────────────────────
  const replyCount = new Map<string, number>()
  for (const n of notes) {
    if (n.parentId) replyCount.set(n.parentId, (replyCount.get(n.parentId) ?? 0) + 1)
  }

  const pinnedIds = new Set(pinnedNotes.map((n) => n.id))
  // Las respuestas no son cards del tablero: viven adentro de su nota madre.
  const roots = notes.filter((n) => !n.parentId)
  const boardRoots = roots.filter((n) => !pinnedIds.has(n.id))

  const group = (list: ClubNote[]) => {
    const out: { label: string; notes: ClubNote[] }[] = []
    for (const note of list) {
      const label = dayLabel(note.createdAt)
      const last = out[out.length - 1]
      if (last?.label === label) last.notes.push(note)
      else out.push({ label, notes: [note] })
    }
    return out
  }

  const href = (n: ClubNote) => `/club/${slug}/notas/${n.id}`

  function cardProps(note: ClubNote) {
    return {
      note,
      replies: replyCount.get(note.id) ?? 0,
      href: href(note),
      isMine: note.author.id === session?.user?.id,
      menu: {
        onColor:  () => setColorFor(note),
        onPin:    () => setPinFor(note),
        onUnpin:  () => void apply(note, { pinned: false }, { pinned: false, pinUntil: null }),
        // Responder y editar viven en la pantalla de la nota, y llegan con el
        // cursor puesto: la acción tiene que dejarte escribiendo.
        onReply:  () => router.push(`${href(note)}?responder=1`),
        onEdit:   () => router.push(`${href(note)}?editar=1`),
        onDelete: () => setDeleteFor(note),
      },
      onTogglePin: () => note.pinned
        ? void apply(note, { pinned: false }, { pinned: false, pinUntil: null })
        : setPinFor(note),
    }
  }

  return (
    <>
      <ClubPageHeader title="Notas" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 sm:px-6 md:pt-6">
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#737373]" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar…"
              aria-label="Buscar en las notas"
              className="h-11 w-full rounded-xl border border-[#E5E5E5] bg-white pl-9 pr-3 text-base text-[#1A1D1B] transition-colors placeholder:text-[#737373] hover:border-[#D8DCD6]"
            />
          </div>

          <div role="tablist" aria-label="Forma de ver las notas" className="flex shrink-0 rounded-xl bg-[#F2F4F1] p-1">
            {([['board', 'Tablero', LayoutGrid], ['timeline', 'Historial', TimelineIcon]] as const).map(
              ([key, label, Icon]) => (
                <IconTooltip key={key} label={label}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={view === key}
                    aria-label={label}
                    onClick={() => setView(key)}
                    className={`flex size-9 items-center justify-center rounded-lg transition-colors ${
                      view === key ? 'bg-white text-[#1A1D1B]' : 'text-[#737373] hover:text-[#5C655E]'
                    }`}
                  >
                    <Icon className="size-5" aria-hidden />
                  </button>
                </IconTooltip>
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

        {/* Falta una migración: las notas se ven igual, pero sin color ni
            fijado. Se dice qué correr en vez de dejar media feature muda. */}
        {warning && (
          <div className="mb-4 rounded-xl bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              Falta una migración
            </p>
            <p className="mt-1 leading-relaxed">
              {warning} Mientras tanto las notas funcionan, pero sin color ni fijado.
            </p>
          </div>
        )}

        {loading && <p className="py-16 text-center text-sm text-[#737373]">Cargando…</p>}

        {!loading && roots.length === 0 && queue.length === 0 && (
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-8 text-center">
            <p className="font-semibold text-[#1A1D1B]">El tablero está vacío</p>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#525252]">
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
                <Masonry>{queue.map((n) => <PendingCard key={n.clientKey} note={n} />)}</Masonry>
              </Section>
            )}

            {pinnedNotes.length > 0 && (
              <Section label="Fijadas" icon={<Pin className="size-3.5" aria-hidden />}>
                <Masonry>{pinnedNotes.map((n) => <NotaCard key={n.id} {...cardProps(n)} />)}</Masonry>
              </Section>
            )}

            {group(boardRoots).map((day) => (
              <Section key={day.label} label={day.label}>
                <Masonry>{day.notes.map((n) => <NotaCard key={n.id} {...cardProps(n)} />)}</Masonry>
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

            {group(roots).map((day) => (
              <Section key={day.label} label={day.label}>
                <ol className="border-l border-[#E5E5E5] pl-4">
                  {day.notes.map((note) => (
                    <li key={note.id} className="relative">
                      <span
                        className="absolute -left-[21px] top-4 size-2.5 rounded-full border-2 border-white"
                        style={{ background: NOTE_COLORS[noteColor(note.color)].border }}
                        aria-hidden
                      />
                      <Link
                        href={href(note)}
                        className="-mx-2 block rounded-lg px-2 py-2 transition-colors hover:bg-[#FAFAFA]"
                      >
                        <p className="text-xs text-[#737373]">
                          {fmtTime(note.createdAt)} · {roleLabel(note.author.role) ?? note.author.name}
                        </p>
                        <p className="text-[15px] leading-relaxed text-[#1A1D1B]">{note.body}</p>
                        {note.players.length > 0 && (
                          <p className="mt-0.5 text-xs font-semibold text-[#2A6B4A]">
                            {note.players.map((p) => `@ ${p.name}`).join(' · ')}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ol>
              </Section>
            ))}
          </div>
        )}

        {cursor && !loading && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="mt-5 h-11 w-full rounded-xl border border-[#E5E5E5] bg-white text-sm font-semibold text-[#1A1D1B] transition-colors hover:bg-[#FAFAFA]"
          >
            Ver anteriores
          </button>
        )}
      </div>

      {/* ── FAB ─────────────────────────────────────────────────────── */}
      {!composing && !colorFor && !pinFor && (
        <IconTooltip label="Escribir una nota" side="left">
          <button
            type="button"
            onClick={() => setComposing(true)}
            aria-label="Escribir una nota"
            className="fixed bottom-24 right-4 z-30 flex size-14 items-center justify-center rounded-full bg-[#2A6B4A] text-white transition-colors hover:bg-[#235A3E] lg:bottom-8 lg:right-8"
          >
            <Plus className="size-7" strokeWidth={2.5} aria-hidden />
          </button>
        </IconTooltip>
      )}

      {composing && clubId && (
        <Sheet onClose={() => setComposing(false)}>
          <NotaComposer
            clubId={clubId}
            roster={roster}
            events={events}
            autoFocus
            onQueued={async () => {
              setQueue(await pending(clubId))
              setComposing(false)
              void sync()
            }}
            onEdited={async () => {}}
            onCancel={() => setComposing(false)}
          />
        </Sheet>
      )}

      {/* Cambiar color abre su propio modal: son ocho targets de 44 px y
          dentro del dropdown quedan apretados. */}
      {colorFor && (
        <ColorDialog
          note={colorFor}
          onClose={() => setColorFor(null)}
          onPick={(color) => { void apply(colorFor, { color }, { color }); setColorFor(null) }}
        />
      )}

      {pinFor && (
        <PinDialog
          note={pinFor}
          events={events}
          onClose={() => setPinFor(null)}
          onPin={(until) => {
            void apply(pinFor, { pinned: true, pin_until: until }, { pinned: true, pinUntil: until })
            setPinFor(null)
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleteFor}
        onOpenChange={(open) => { if (!open) setDeleteFor(null) }}
        title="¿Borrar esta nota?"
        description="Se va del tablero para todo el cuerpo técnico. Las respuestas del hilo también."
        confirmLabel="Borrar"
        destructive
        onConfirm={() => { const n = deleteFor; setDeleteFor(null); if (n) void remove(n) }}
      />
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
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#737373]">
        {icon}{label}
      </p>
      {children}
    </section>
  )
}

function PendingCard({ note }: { note: PendingNote }) {
  return (
    <article className="break-inside-avoid rounded-2xl border border-dashed border-[#D8DCD6] bg-white p-4">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-[#5C655E]">
        <CircleDashed className="size-3.5" aria-hidden />
        Sube cuando vuelva la señal
      </p>
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1D1B]">
        {note.body}
      </p>
    </article>
  )
}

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
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E5E5E5] sm:hidden" aria-hidden />
        {children}
      </div>
    </div>
  )
}


/** Paleta en su propio modal: ocho targets de 44 px necesitan espacio. */
function ColorDialog({
  note, onClose, onPick,
}: {
  note: ClubNote
  onClose: () => void
  onPick: (color: string) => void
}) {
  return (
    <Sheet onClose={onClose}>
      <p className="mb-1 text-base font-semibold text-[#1A1D1B]">Color de la nota</p>
      <p className="mb-4 text-sm leading-relaxed text-[#525252]">
        Sirve para ordenar el tablero a tu manera. No cambia lo que la nota significa.
      </p>
      <div className="flex flex-wrap gap-2">
        {NOTE_COLOR_KEYS.map((key) => (
          <IconTooltip key={key} label={NOTE_COLORS[key].label}>
            <button
              type="button"
              onClick={() => onPick(key)}
              aria-label={NOTE_COLORS[key].label}
              className={`size-12 rounded-full border-2 transition-transform hover:scale-105 ${
                noteColor(note.color) === key ? 'border-[#2A6B4A]' : 'border-[#E5E5E5]'
              }`}
              style={{ background: NOTE_COLORS[key].bg }}
            />
          </IconTooltip>
        ))}
      </div>
    </Sheet>
  )
}

/**
 * Fijar CON VENCIMIENTO — la vuelta de tuerca sobre Keep, donde todo lo fijado
 * termina siendo ruido permanente.
 */
function PinDialog({
  note, events, onClose, onPin,
}: {
  note: ClubNote
  events: ContextEvent[]
  onClose: () => void
  onPin: (until: string | null) => void
}) {
  // Se resuelve a una fecha ACÁ, al fijar. Si después mueven el entrenamiento
  // el pin no lo sigue: simplificación consciente, y por eso se muestra la
  // fecha en vez de solo "hasta el próximo entrenamiento".
  const nextEvent = (type: 'entrenamiento' | 'partido') =>
    events.find((e) => new Date(e.startsAt) > new Date() && e.title.toLowerCase().includes(type))
    ?? events.find((e) => new Date(e.startsAt) > new Date())

  return (
    <Sheet onClose={onClose}>
      <p className="mb-1 text-base font-semibold text-[#1A1D1B]">Fijar arriba</p>
      <p className="mb-4 text-sm leading-relaxed text-[#525252]">
        Queda al principio del tablero. Con vencimiento se despega sola y no se
        acumula.
      </p>
      <div className="overflow-hidden rounded-xl border border-[#E5E5E5]">
        <Row label="Hasta que la despegue" onClick={() => onPin(null)} />
        {(['entrenamiento', 'partido'] as const).map((type) => {
          const ev = nextEvent(type)
          if (!ev) return null
          return (
            <Row
              key={type}
              label={`Hasta el próximo ${type}`}
              hint={fmtDate(ev.startsAt)}
              onClick={() => onPin(ev.startsAt)}
            />
          )
        })}
      </div>
    </Sheet>
  )
}

function Row({
  label, hint, onClick,
}: {
  label: string
  hint?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-[#E5E5E5] px-4 py-2 text-left text-sm font-medium text-[#1A1D1B] transition-colors last:border-0 hover:bg-[#FAFAFA]"
    >
      <span>{label}</span>
      {hint && <span className="shrink-0 text-xs text-[#737373]">{hint}</span>}
    </button>
  )
}
