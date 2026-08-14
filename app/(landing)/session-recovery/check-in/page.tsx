import type { Metadata } from 'next'
import { CheckInExperience } from '@/components/sessions/check-in/check-in-experience'

export const metadata: Metadata = {
  title: 'Blox Check-in · Session Recovery 01',
  description:
    'Check-in anónimo de bienestar percibido para Session Recovery 01. Seis preguntas, un resultado inmediato y ningún dato guardado.',
  alternates: { canonical: '/session-recovery/check-in' },
  robots: { index: false, follow: false },
}

export default function SessionRecoveryCheckInPage() {
  return <CheckInExperience />
}
