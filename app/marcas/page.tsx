import type { Metadata } from 'next'
import { MarcasPageClient } from './marcas-page-client'

export const metadata: Metadata = {
  title: 'Marcas y Sponsors | Llegá a la comunidad fitness de LATAM — Blox',
  description:
    'Conectá tu marca con los coaches y atletas más comprometidos de LATAM. Patrocinios, activaciones y presencia en la plataforma líder del fitness funcional.',
  keywords: [
    'sponsors fitness latam',
    'marcas fitness argentina',
    'publicidad fitness funcional',
    'sponsors hyrox argentina',
    'marketing fitness latam',
    'patrocinios deporte funcional',
  ],
  alternates: { canonical: 'https://www.getblox.io/marcas' },
  openGraph: {
    title: 'Marcas y Sponsors | Blox',
    description:
      'Conectá tu marca con los coaches y atletas más comprometidos de LATAM.',
    type: 'website',
    locale: 'es_AR',
  },
}

export default function MarcasPage() {
  return <MarcasPageClient />
}
