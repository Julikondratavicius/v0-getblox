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

  return {
    title: session.meta.title,
    description: session.meta.description,
    alternates: { canonical: session.registration.publicUrl },
    openGraph: {
      title: session.meta.title,
      description: session.meta.description,
      url: session.registration.publicUrl,
      type: 'website',
    },
  }
}

export default async function SessionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const session = getSession(slug)
  if (!session) notFound()

  return <SessionLanding session={session} />
}
