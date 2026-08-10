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
 *
 * Tocar la card NAVEGA a la pantalla de la nota, no abre un modal: un hilo
 * puede tener cien respuestas y apilar modales para leerlas es injugable.
 */

import * as React from 'react'
import Link from 'next/link'
import {
  IconCornerDownRight as CornerDownRight,
  IconDotsVertical as Dots,
  IconMessageCircle as MessageCircle,
  IconPalette as Palette,
  IconPencil as Pencil,
  IconPin as Pin,
  IconPinnedFilled as PinFilled,
  IconTrash as Trash,
} from '@tabler/icons-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NOTE_COLORS, NOTE_INK_MUTED, noteColor } from '@/lib/club/notas-colors'
import { fmtTime, roleLabel } from '@/lib/club/notas-format'
import type { ClubNote } from '@/lib/club/notas-types'

/** Iniciales del autor. Con una sola palabra alcanza una letra. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts.length === 1
    ? parts[0]!.slice(0, 1)
    : `${parts[0]![0]}${parts[parts.length - 1]![0]}`
  ).toUpperCase()
}

export type NotaCardMenu = {
  onColor: () => void
  onPin: () => void
  onUnpin: () => void
  onReply: () => void
  onEdit: () => void
  onDelete: () => void
}

export function NotaCard({
  note,
  replies,
  href,
  isMine,
  menu,
  onTogglePin,
}: {
  note: ClubNote
  replies: number
  href: string
  isMine: boolean
  menu: NotaCardMenu
  onTogglePin: () => void
}) {
  const palette = NOTE_COLORS[noteColor(note.color)]
  const role = roleLabel(note.author.role)

  return (
    <article
      className="group relative break-inside-avoid rounded-2xl border transition-colors hover:border-[#2A6B4A]/40"
      style={{ background: palette.bg, borderColor: palette.border }}
    >
      {/* Los controles van FUERA del link: un <button> adentro de un <a> es
          HTML inválido y en algunos navegadores el click se lo come el link. */}
      <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5">
        <IconAction
          label={note.pinned ? 'Despegar' : 'Fijar'}
          pressed={note.pinned}
          onClick={onTogglePin}
        >
          {note.pinned
            ? <PinFilled className="size-4 text-[#2A6B4A]" aria-hidden />
            : <Pin className="size-4" style={{ color: NOTE_INK_MUTED }} aria-hidden />}
        </IconAction>

        {/* Menú contextual anclado al botón, no una hoja que tapa la pantalla:
            el coach tiene que ver de qué nota son las opciones. */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Ver más opciones"
              title="Ver más opciones"
              className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-black/[0.06] active:bg-black/10"
            >
              <Dots className="size-4" style={{ color: NOTE_INK_MUTED }} aria-hidden />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={menu.onColor}>
              <Palette className="size-4" aria-hidden />
              Cambiar color
            </DropdownMenuItem>

            <DropdownMenuItem onClick={note.pinned ? menu.onUnpin : menu.onPin}>
              <Pin className="size-4" aria-hidden />
              {note.pinned ? 'Despegar' : 'Fijar arriba'}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={menu.onReply}>
              <CornerDownRight className="size-4" aria-hidden />
              Responder
            </DropdownMenuItem>

            {isMine && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={menu.onEdit}>
                  <Pencil className="size-4" aria-hidden />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={menu.onDelete}>
                  <Trash className="size-4" aria-hidden />
                  Borrar
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Link
        href={href}
        className="block p-4 pr-20"
        // La tinta secundaria se setea UNA vez y todo lo de adentro la hereda;
        // la observación la pisa. Así ningún texto de la card puede quedarse
        // con un gris que no despeja sobre fondo de color.
        style={{ color: NOTE_INK_MUTED }}
      >
        {/* En qué carácter se escribió. Solo cuando aporta: ver roleLabel(). */}
        {role && (
          <p className="mb-2 truncate text-xs font-bold uppercase tracking-wider">{role}</p>
        )}

        {/* NIVEL 1 — la observación. Lo primero y lo más grande. */}
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#1A1D1B]">
          {note.body}
        </p>

        {/* NIVEL 2 — a quién */}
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
          {[note.event?.title, fmtTime(note.createdAt)].filter(Boolean).join(' · ')}
          {note.editedAt && ' · editada'}
        </p>

        {/* NIVEL 4 — quién la creó */}
        <footer className="mt-3 flex items-center gap-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-[10px] font-bold"
            aria-hidden
          >
            {initials(note.author.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] uppercase tracking-wider">Creado por</span>
            <span className="block truncate text-xs font-medium">{note.author.name}</span>
          </span>

          {replies > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs font-medium">
              <MessageCircle className="size-3.5" aria-hidden />
              {replies}
            </span>
          )}
        </footer>
      </Link>
    </article>
  )
}

/**
 * Botón de ícono con hover y etiqueta.
 *
 * `title` para el mouse, `aria-label` para lector de pantalla: un ícono solo,
 * sin ninguna de las dos, es un botón que nadie sabe qué hace.
 */
function IconAction({
  label, pressed, onClick, children,
}: {
  label: string
  pressed?: boolean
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
      className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-black/[0.06] active:bg-black/10"
    >
      {children}
    </button>
  )
}
