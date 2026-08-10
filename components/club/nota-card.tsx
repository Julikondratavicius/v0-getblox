'use client'

/**
 * La card de una nota. Vive sola en este archivo a propósito: la anatomía es la
 * identidad de la feature y si se define en tres lugares, en tres semanas son
 * tres cards distintas.
 *
 * Cuatro niveles de jerarquía, siempre en este orden:
 *
 *   1. La observación   ← lo único que importa de verdad
 *   2. A quién
 *   3. Dónde y cuándo
 *   4. Quién la escribió e interacción
 *
 * Nada más entra acá. Cada campo nuevo que alguien quiera sumar compite con la
 * observación, que es lo que el coach vino a leer.
 */

import * as React from 'react'
import {
  IconDotsVertical as Dots,
  IconMessageCircle as MessageCircle,
  IconPin as Pin,
  IconPinnedFilled as PinFilled,
} from '@tabler/icons-react'
import { NOTE_COLORS, NOTE_INK_MUTED, noteColor } from '@/lib/club/notas-colors'
import type { ClubNote } from '@/lib/club/notas-types'

const TZ = 'America/Argentina/Buenos_Aires'

function time(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit', minute: '2-digit', timeZone: TZ,
  })
}

/** Iniciales del autor. Con una sola palabra alcanza una letra. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts.length === 1
    ? parts[0]!.slice(0, 1)
    : `${parts[0]![0]}${parts[parts.length - 1]![0]}`
  ).toUpperCase()
}

export function NotaCard({
  note,
  replies,
  isMine,
  onOpen,
  onMenu,
  onTogglePin,
}: {
  note: ClubNote
  replies: number
  isMine: boolean
  onOpen: () => void
  onMenu: (e: React.MouseEvent) => void
  onTogglePin: () => void
}) {
  const palette = NOTE_COLORS[noteColor(note.color)]

  return (
    <article
      className="break-inside-avoid rounded-2xl border transition-shadow"
      style={{ background: palette.bg, borderColor: palette.border }}
    >
      {/* Toda la card abre el detalle. Los controles de arriba se detienen
          antes de propagar para no abrirlo sin querer. */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() } }}
        className="w-full cursor-pointer p-4 text-left"
        // La tinta secundaria se setea UNA vez y todo lo de adentro la hereda;
        // la observación la pisa con su propio color. Así ningún texto de la
        // card puede quedarse con un gris que no despeja sobre fondo de color.
        style={{ color: NOTE_INK_MUTED }}
      >
        {/* Fila de control: quién escribió, en qué carácter, y las acciones */}
        <header className="mb-2 flex items-start gap-2">
          <p className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-wider">
            {note.author.roleLabel ?? 'Cuerpo técnico'}
          </p>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onTogglePin() }}
            aria-label={note.pinned ? 'Despegar la nota' : 'Fijar la nota arriba'}
            aria-pressed={note.pinned}
            className="-my-2 flex size-11 shrink-0 items-center justify-center"
          >
            {note.pinned
              ? <PinFilled className="size-4 text-[#2A6B4A]" aria-hidden />
              : <Pin className="size-4" style={{ color: NOTE_INK_MUTED }} aria-hidden />}
          </button>

          {isMine && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onMenu(e) }}
              aria-label="Opciones de la nota"
              className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center"
            >
              <Dots className="size-4" style={{ color: NOTE_INK_MUTED }} aria-hidden />
            </button>
          )}
        </header>

        {/* NIVEL 1 — la observación. Lo más grande y lo primero que se lee. */}
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1D1B]">
          {note.body}
        </p>

        {/* NIVEL 2 — a quién. Chips, que es lo que dice el significado. */}
        {note.players.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {note.players.map((p) => (
              <span
                key={p.id}
                className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#2A6B4A]"
              >
                @ {p.name}
              </span>
            ))}
          </div>
        )}

        {/* NIVEL 3 — dónde y cuándo */}
        <p className="mt-3 truncate text-xs">
          {[note.event?.title, time(note.createdAt)].filter(Boolean).join(' · ')}
          {note.editedAt && ' · editada'}
        </p>

        {/* NIVEL 4 — autor e interacción */}
        <footer className="mt-2 flex items-center gap-2">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/80 text-[10px] font-bold"
            title={note.author.name}
          >
            {initials(note.author.name)}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs">{note.author.name}</span>

          {replies > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs font-medium">
              <MessageCircle className="size-3.5" aria-hidden />
              {replies}
            </span>
          )}
        </footer>
      </div>
    </article>
  )
}
