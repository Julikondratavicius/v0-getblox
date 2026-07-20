import type { Metadata, Viewport } from 'next'
import { PartnersDeck } from '@/components/partners/partners-deck'

export const metadata: Metadata = {
  title: 'Propuesta de partnership | Blox Partners',
  description:
    'Una propuesta para marcas que quieren aportar valor real al entrenamiento, la recuperación y el cuidado del atleta.',
  alternates: {
    canonical: 'https://www.getblox.io/partners/deck',
  },
  robots: {
    index: false,
    follow: true,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0C0E0B',
}

export default function PartnersDeckPage() {
  return <PartnersDeck />
}
