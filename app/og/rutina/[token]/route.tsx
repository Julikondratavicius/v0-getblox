/**
 * Imagen del preview de una rutina compartida (/r/[token]).
 *
 * Toma el token en vez de recibir el texto por query: así la imagen siempre
 * dice lo mismo que la página y nadie puede generar una placa con la marca
 * BLOX y el texto que se le antoje.
 */

import { ImageResponse } from 'next/og'
import { OG_HEADERS, OgCard } from '@/lib/share/og-card'
import { routinePreview } from '@/lib/share/link-preview'
import { getRoutineShareInfo } from '@/lib/share/share-sources'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const info = await getRoutineShareInfo(token)

  return new ImageResponse(<OgCard preview={routinePreview(info)} />, {
    width: 1200,
    height: 630,
    headers: OG_HEADERS,
  })
}
