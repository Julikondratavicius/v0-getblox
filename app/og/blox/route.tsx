/**
 * Imagen genérica del preview: el link personal del atleta (/c/[token]) y
 * cualquier superficie que comparta BLOX sin una entidad puntual detrás.
 */

import { ImageResponse } from 'next/og'
import { OG_HEADERS, OgCard } from '@/lib/share/og-card'
import { ATHLETE_APP_PREVIEW } from '@/lib/share/link-preview'

export const runtime = 'nodejs'

export async function GET() {
  return new ImageResponse(<OgCard preview={ATHLETE_APP_PREVIEW} />, {
    width: 1200,
    height: 630,
    headers: OG_HEADERS,
  })
}
