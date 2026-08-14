import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getSession, listSessionSlugs } from '@/lib/sessions/events'
import { SessionLanding } from '@/components/sessions/session-landing'

export function generateStaticParams() {
  return listSessionSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const session = getSession(slug)
  if (!session) return {}

  // Esta landing sí se indexa: no pasa por shareMetadata, que es para links
  // con token. Lo que sí comparte es la tarjeta del preview.
  const image = `/og/session/${slug}`

  return {
    title: session.meta.title,
    description: session.meta.description,
    alternates: { canonical: session.registration.publicUrl },
    openGraph: {
      type: 'website',
      siteName: 'Blox',
      locale: 'es_AR',
      title: session.meta.title,
      description: session.meta.description,
      url: session.registration.publicUrl,
      images: [{ url: image, width: 1200, height: 630, alt: session.meta.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: session.meta.title,
      description: session.meta.description,
      images: [image],
    },
  }
}

export default async function SessionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const session = getSession(slug)
  if (!session) notFound()

  return <SessionLanding session={session} />
}
