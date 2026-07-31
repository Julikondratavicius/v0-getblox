'use client'

/**
 * Envoltorio de un partido multi-categoría: los N eventos que se crearon juntos
 * (mismo rival, misma cancha, misma fecha) se muestran como un bloque en vez de
 * como N cards sueltas. Adentro van las EventCard de siempre, intactas: cada
 * categoría conserva su convocatoria, su edición y su compartir.
 */

import Link from 'next/link'
import { IconTrophy as Trophy, IconMapPin as MapPin, IconHome as Home, IconPlane as Plane, IconClipboardList as ClipboardList } from '@tabler/icons-react'
import type { ClubEvent } from '@/lib/club/calendar-types'

export function MatchGroupCard({
  events,
  slug,
  canManage = false,
  children,
}: {
  events: ClubEvent[]
  slug?: string
  canManage?: boolean
  children: React.ReactNode
}) {
  const first = events[0]
  if (!first) return null

  const title = first.opponent ? `vs ${first.opponent}` : first.title
  const venue = first.location ?? first.venue_address

  return (
    <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-[#FAFBF8]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#E7EAE6] bg-white px-4 py-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0c1e14] text-[#72e0a0]">
          <Trophy className="size-4" strokeWidth={2} />
        </span>
        <p className="min-w-0 flex-1 truncate text-[15px] font-black text-[#0C0E0C]">{title}</p>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-black text-[#2a6b4a]">
          {first.is_home === false
            ? <><Plane className="size-3" /> Visitante</>
            : <><Home className="size-3" /> Local</>}
        </span>
        <span className="shrink-0 rounded-full bg-[#E7EAE6] px-2 py-0.5 text-[11px] font-bold text-[#667069]">
          {events.length} categorías
        </span>
        {venue && (
          <span className="flex w-full items-center gap-1 text-[12px] text-[#667069]">
            <MapPin className="size-3 shrink-0" /> {venue}
          </span>
        )}
        {/* La convocatoria es de la jornada entera: se arma una vez para las N categorías. */}
        {canManage && slug && (
          <Link
            href={`/club/${slug}/calendario/${first.id}/convocatoria`}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--admin-btn)] text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.99]"
          >
            <ClipboardList className="size-4" /> Armar convocatoria de la jornada
          </Link>
        )}
      </div>
      <div className="flex flex-col gap-3 p-3">{children}</div>
    </div>
  )
}
