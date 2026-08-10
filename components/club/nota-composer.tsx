'use client'

/**
 * El compositor de una nota.
 *
 * Vive separado del tablero a propósito: la promesa de la feature es "capturar
 * desde donde estés", y eso significa que mañana este mismo componente se monta
 * dentro de un evento o de la ficha de un atleta. Si estuviera enredado con la
 * pantalla de Notas habría que reescribirlo tres veces.
 *
 * La regla que gobierna todo lo de acá:
 *
 *   **Nunca se pide clasificar antes de escribir.** Ni título, ni tipo, ni
 *   categoría, ni visibilidad. Se abre y se escribe. El contexto lo pone Blox y
 *   se puede sacar de un tap.
 */

import * as React from 'react'
import { IconAt as At, IconEyeOff as EyeOff, IconX as X } from '@tabler/icons-react'
import {
  detectEvent, detectPlayers,
  type ContextEvent, type ContextPlayer,
} from '@/lib/club/notas-context'
import { enqueue, saveDraft, loadDraft } from '@/lib/club/notas-outbox'
import type { ClubNote, PendingNote } from '@/lib/club/notas-types'

export function NotaComposer({
  clubId,
  roster,
  events,
  replyTo,
  editing,
  /** Contexto forzado por la pantalla que lo monta (un evento, un atleta). */
  forcedEventId,
  forcedPlayerIds,
  autoFocus,
  /**
   * En la pantalla de la nota el compositor vive fijo al pie: ahí "Respondiendo
   * a X" sobra, porque la nota está arriba a la vista.
   */
  hideContextBanner,
  onQueued,
  onEdited,
  onCancel,
}: {
  clubId: string
  roster: ContextPlayer[]
  events: ContextEvent[]
  replyTo?: ClubNote | null
  editing?: ClubNote | null
  forcedEventId?: string | null
  forcedPlayerIds?: string[]
  autoFocus?: boolean
  hideContextBanner?: boolean
  onQueued: (note: PendingNote) => void
  onEdited: (id: string, body: string) => Promise<void>
  onCancel: () => void
}) {
  const [body, setBody]       = React.useState(editing?.body ?? '')
  const [saving, setSaving]   = React.useState(false)
  const [error, setError]     = React.useState<string | null>(null)
  const [dropped, setDropped] = React.useState<Set<string>>(new Set())
  const [noEvent, setNoEvent] = React.useState(false)
  const [picker, setPicker]   = React.useState(false)
  const [manual, setManual]   = React.useState<ContextPlayer[]>([])

  const ref = React.useRef<HTMLTextAreaElement>(null)

  // El borrador solo aplica a notas nuevas: recuperar el borrador de otra cosa
  // mientras editás una nota vieja sería pisar texto ajeno.
  React.useEffect(() => {
    if (editing || replyTo) return
    void loadDraft(clubId).then((draft) => { if (draft) setBody(draft) })
  }, [clubId, editing, replyTo])

  React.useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])

  // Crece con el texto, hasta un tope. Un textarea de una línea obliga a
  // scrollear dentro de un campo diminuto justo cuando más apurado estás.
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [body])

  const liveEvent = React.useMemo(
    () => (noEvent || forcedEventId !== undefined ? null : detectEvent(events)),
    [events, noEvent, forcedEventId],
  )

  const detected = React.useMemo(() => detectPlayers(body, roster), [body, roster])

  // Detectados + agregados a mano, sin repetir.
  const chips = React.useMemo(() => {
    const seen = new Set<string>()
    const out: { player: ContextPlayer; ambiguous: boolean }[] = []
    for (const m of [...detected, ...manual.map((p) => ({ player: p, ambiguous: false }))]) {
      if (dropped.has(m.player.id) || seen.has(m.player.id)) continue
      seen.add(m.player.id)
      out.push(m)
    }
    return out
  }, [detected, manual, dropped])

  function change(value: string) {
    setBody(value)
    if (!editing && !replyTo) void saveDraft(clubId, value)
  }

  function reset() {
    setBody('')
    setDropped(new Set())
    setManual([])
    setNoEvent(false)
    setPicker(false)
    if (!editing && !replyTo) void saveDraft(clubId, '')
  }

  async function save() {
    const text = body.trim()
    if (!text || saving) return
    setSaving(true)
    setError(null)

    try {
      if (editing) {
        // Editar no pasa por la cola: reescribir sin conexión una nota que
        // todavía no subió sería editar algo que en el servidor no existe.
        await onEdited(editing.id, text)
        reset()
        onCancel()
        return
      }

      const note: PendingNote = {
        // El UUID se genera ACÁ, antes de tocar la red: reintentar cinco veces
        // desde el vestuario tiene que crear una nota, no cinco.
        clientKey: crypto.randomUUID(),
        clubId,
        body: text,
        eventId:  forcedEventId !== undefined ? forcedEventId : (liveEvent?.id ?? null),
        parentId: replyTo?.id ?? null,
        playerIds: [
          ...new Set([
            ...(forcedPlayerIds ?? []),
            ...chips.filter((c) => !c.ambiguous).map((c) => c.player.id),
          ]),
        ],
        createdAt: new Date().toISOString(),
        attempts: 0,
      }

      // Entra en la cola SIEMPRE, aunque haya señal. Si el POST sale, se va
      // enseguida; si no, ya está a salvo. Nunca hay una ventana donde la nota
      // exista solo en la memoria de la pantalla.
      await enqueue(note)
      onQueued(note)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar la nota.')
    } finally {
      setSaving(false)
    }
  }

  const available = roster.filter((p) => !chips.some((c) => c.player.id === p.id))

  return (
    <div>
      {(replyTo || editing) && !hideContextBanner && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-[#F2F4F1] px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 truncate text-[#525252]">
            {editing ? 'Editando tu nota' : `Respondiendo a ${replyTo!.author.name}`}
          </span>
          <button type="button" onClick={onCancel} aria-label="Cancelar" className="shrink-0 p-1">
            <X className="size-4 text-[#525252]" aria-hidden />
          </button>
        </div>
      )}

      <textarea
        ref={ref}
        value={body}
        onChange={(e) => change(e.target.value)}
        placeholder="¿Qué viste?"
        aria-label="Escribí una nota"
        rows={2}
        className="w-full resize-none rounded-xl border border-[#E5E5E5] bg-white px-3 py-3 text-base leading-relaxed text-[#1A1D1B] placeholder:text-[#737373]"
      />

      {/* El contexto: siempre visible y siempre removible. Nunca se ancla en
          silencio ni bloquea el guardado. */}
      {(liveEvent || chips.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {liveEvent && <Chip label={liveEvent.title} onRemove={() => setNoEvent(true)} />}
          {chips.map((c) => (
            <Chip
              key={c.player.id}
              label={c.ambiguous ? `${c.player.fullName} · ¿cuál?` : c.player.fullName}
              warn={c.ambiguous}
              onRemove={() => setDropped((prev) => new Set(prev).add(c.player.id))}
            />
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-sm text-[#9F1239]">{error}</p>}

      <div className="mt-3 flex items-center gap-2">
        {/* Vincular a un atleta sin tener que nombrarlo en el texto. */}
        <button
          type="button"
          onClick={() => setPicker((v) => !v)}
          aria-label="Vincular a un atleta"
          aria-expanded={picker}
          title="Vincular a un atleta"
          className="flex size-11 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white transition-colors hover:bg-[#FAFAFA]"
        >
          <At className="size-5 text-[#525252]" aria-hidden />
        </button>

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => void save()}
          disabled={!body.trim() || saving}
          className="h-11 rounded-xl bg-[#2A6B4A] px-6 text-base font-semibold text-white transition-colors hover:bg-[#235A3E] disabled:opacity-40"
        >
          Guardar
        </button>
      </div>

      {picker && (
        <div className="mt-2 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
          {/* La duda que aparece siempre al arrobar a alguien. Se contesta acá
              mismo, no en la documentación. */}
          <p className="flex items-start gap-2 border-b border-[#E5E5E5] bg-[#FAFAFA] px-4 py-2.5 text-xs leading-relaxed text-[#5C655E]">
            <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
            Conecta la nota con su ficha para el cuerpo técnico. El atleta no la
            ve en su app.
          </p>
          <div className="max-h-52 overflow-y-auto">
          {available.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#737373]">No queda nadie para agregar.</p>
          ) : available.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setManual((prev) => [...prev, p])
                setDropped((prev) => { const next = new Set(prev); next.delete(p.id); return next })
                setPicker(false)
              }}
              className="flex h-11 w-full items-center px-4 text-left text-sm text-[#1A1D1B] transition-colors hover:bg-[#FAFAFA]"
            >
              {p.fullName}
              {p.jerseyNumber != null && <span className="ml-2 text-[#737373]">#{p.jerseyNumber}</span>}
            </button>
          ))}
          </div>
        </div>
      )}
    </div>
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
