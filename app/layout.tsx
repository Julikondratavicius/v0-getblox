import type { Metadata, Viewport } from 'next'
import { Outfit, DM_Mono, DM_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const outfit = Outfit({ 
  subsets: ["latin"],
  variable: '--font-outfit',
  display: 'swap',
})

const dmMono = DM_Mono({ 
  subsets: ["latin"],
  weight: ['400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Blox — La plataforma que escala tu negocio de entrenamiento',
  description: 'Gestioná tus alumnos, automatizá tus cobros y mantené tu criterio profesional, todo desde un solo lugar. Sin vueltas. Hecho en LATAM para entrenadores personales.',
  generator: 'v0.app',
  keywords: ['entrenador personal', 'personal trainer', 'gestión de clientes', 'LATAM', 'fitness', 'cobros automatizados'],
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#2a6b4a',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`${outfit.variable} ${dmMono.variable} ${dmSans.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap"
        />
      </head>
      <body className="[font-family:var(--font-outfit)] scroll-smooth antialiased overflow-x-hidden">
        {children}
        <Analytics />
      </body>
    </html>
  )
}
