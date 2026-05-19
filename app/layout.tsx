import type { Metadata, Viewport } from 'next'
import { DM_Mono, DM_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AppProviders } from '@/components/providers/app-providers'
import { AuthHashHandler } from '@/components/auth-hash-handler'
import './globals.css'

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ['400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Blox — Gestioná más clientes. Trabajá menos horas.',
  description:
    'El sistema operativo del entrenador independiente. Gestioná tus alumnos, automatizá tus cobros y mantené tu criterio profesional. Hecho en LATAM.',
  generator: 'v0.app',
  keywords: ['entrenador personal', 'personal trainer', 'gestión de clientes', 'LATAM', 'fitness', 'cobros automatizados'],
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#2a6b4a',
  width: 'device-width',
  initialScale: 1,
}

const GA_ID = process.env.NEXT_PUBLIC_GA_ID

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`${dmMono.variable} ${dmSans.variable}`}>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="shortcut icon" href="/favicon.svg" />
        {GA_ID && (
          <>
            {/* Google Analytics 4 */}
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}',{page_path:window.location.pathname});`,
              }}
            />
          </>
        )}
      </head>
      <body className="font-sans scroll-smooth antialiased overflow-x-hidden">
        <AppProviders>{children}</AppProviders>
        <AuthHashHandler />
        <Analytics />
      </body>
    </html>
  )
}
