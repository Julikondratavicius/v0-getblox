import type { Metadata } from 'next'
import { SessionLanding } from '@/components/sessions/session-landing'
import { getSession } from '@/lib/sessions/events'
import type { BloxSession } from '@/lib/sessions/types'

const SLUG = 'session-recovery-01'

function requireSession(slug: string): BloxSession {
  const configuredSession = getSession(slug)
  if (!configuredSession) {
    throw new Error(`No se encontró la configuración de la Session: ${slug}`)
  }
  return configuredSession
}

const session = requireSession(SLUG)

export const metadata: Metadata = {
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

export default function SessionRecoveryPage() {
  return <SessionLanding session={session} />
}
