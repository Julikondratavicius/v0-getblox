'use client'

/**
 * El partido, visto por el staff: UNA card por partido, con una fila por
 * categoría.
 *
 * Antes cada categoría era su propia card verde a pantalla completa, así que un
 * partido de Primera + Reserva se veía como dos cards idénticas repitiendo rival,
 * fecha y hora. Acá el rival, la condición y la cancha se dicen una vez, y cada
 * categoría aporta lo único que la diferencia: su horario y cómo viene su
 * convocatoria.
 *
 * La convocatoria se arma desde un solo lugar —el botón de arriba a la derecha—
 * porque es de la jornada entera, no de cada categoría por separado.
 */

import Link from 'next/link'
import {
  IconTrophy as Trophy,
  IconMapPin as MapPin,
  IconHome as Home,
  IconPlane as Plane,
  IconClipboardList as ClipboardList,
  IconPencil as Pencil,
  IconTrash as Trash2,
  IconUsers as Users,
  IconCheck as Check,
  IconClock as Clock,
} from '@tabler/icons-react'
import type { ClubEvent } from '@/lib/club/calendar-types'

function formatTime(event: ClubEvent) {
  return event.time_tbd
    ? 'A definir'
    : new Date(event.starts_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function MatchGroupCard({
  events,
  squadNames,
  slug,
  canManage = false,
  isPast = false,
  onEdit,
  onDelete,
}: {
  events: ClubEvent[]
  squadNames: Record<string, string>
  slug?: string
  canManage?: boolean
  isPast?: boolean
  onEdit?: (event: ClubEvent) => void
  onDelete?: (event: ClubEvent) => void
}) {
  const first = events[0]
  if (!first) return null

  const title = first.opponent ? `vs ${first.opponent}` : first.title
  const venue = first.location ?? first.venue_address
  const rows = [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at))

  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-white"
      style={{ opacity: isPast ? 0.72 : 1 }}
    >
      {/* Encabezado: lo que es igual para todas las categorías */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#0c1e14] text-[#72e0a0]">
          <Trophy className="size-4" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-black text-[#0C0E0C]">{title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-[#667069]">
            <span className="inline-flex items-center gap-1">
              {first.is_home === false
                ? <><Plane className="size-3" /> Visitante</>
                : <><Home className="size-3" /> Local</>}
            </span>
            {venue && (
              <>
                <span className="text-[#d6d5d0]">·</span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3" /> {venue}</span>
              </>
            )}
          </p>
        </div>
        {canManage && slug && (
          <Link
            href={`/club/${slug}/calendario/${first.id}/convocatoria`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            <ClipboardList className="size-4" /> Armar convocatoria
          </Link>
        )}
      </div>

      {/* Una fila por categoría: solo lo que las diferencia */}
      <ul className="border-t border-[#E7EAE6]">
        {rows.map((event) => {
          const squadName = (event.squad_id ? squadNames[event.squad_id] : null) ?? 'Todo el club'
          const summary = event.call_up_summary
          return (
            <li
              key={event.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#f0efea] px-4 py-2.5 last:border-b-0"
            >
              <span className="w-[52px] shrink-0 text-[13px] font-black tabular-nums text-[#2a6b4a]">
                {formatTime(event)}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-[#0C0E0C]">
                {squadName}
              </span>

              {summary && summary.convocados > 0 ? (
                <span className="flex flex-wrap items-center gap-x-3 text-[12px]">
                  <span className="inline-flex items-center gap-1 text-[#667069]">
                    <Users className="size-3.5" />{summary.convocados}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#2a6b4a]">
                    <Check className="size-3.5" />{summary.confirmados}
                  </span>
                  {summary.sin_responder > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#B76A00]">
                      <Clock className="size-3.5" />{summary.sin_responder}
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-[12px] text-[#8A928C]">Sin convocatoria</span>
              )}

              {canManage && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onEdit?.(event)}
                    aria-label={`Editar ${squadName}`}
                    className="flex size-8 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#f0efea] hover:text-[#0C0E0C]"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(event)}
                    aria-label={`Eliminar ${squadName}`}
                    className="flex size-8 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#fdf0f0] hover:text-[#B42318]"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
