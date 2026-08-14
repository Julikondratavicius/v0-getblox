/**
 * Imagen del preview de una Blox Session (/sessions/[slug]).
 *
 * Sale de la config de la edición, no de la base: la landing y el preview
 * dicen lo mismo sin un paso más.
 */

import { ImageResponse } from 'next/og'
import { OG_HEADERS, OgCard } from '@/lib/share/og-card'
import { getSession, listSessionSlugs } from '@/lib/sessions/events'
import { sessionPreview } from '@/lib/share/link-preview'

export const runtime = 'nodejs'

export function generateStaticParams() {
  return listSessionSlugs().map((slug) => ({ slug }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const session = getSession(slug)

  return new ImageResponse(
    <OgCard
      preview={sessionPreview(
        session
          ? {
              edition: session.edition,
              headline: session.hero.headline.join(' '),
              stamp: session.when.stamp,
              venue: session.venue.name,
              description: session.meta.description,
            }
          : null,
      )}
    />,
    { width: 1200, height: 630, headers: OG_HEADERS },
  )
}
