/**
 * Imagen del preview de un evento de club (/e/[eventId]): partido con
 * convocatoria, entrenamiento, viaje. Misma lógica de copy que la página.
 */

import { ImageResponse } from 'next/og'
import { OG_HEADERS, OgCard } from '@/lib/share/og-card'
import { eventPreview } from '@/lib/share/link-preview'
import { getEventShareInfo } from '@/lib/share/share-sources'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const info = await getEventShareInfo(eventId)

  return new ImageResponse(<OgCard preview={eventPreview(info)} />, {
    width: 1200,
    height: 630,
    headers: OG_HEADERS,
  })
}
