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
  // metadataBase es crítico para Next.js: resuelve URLs relativas en OG images, canonical, etc.
  metadataBase: new URL('https://www.getblox.io'),
  title: {
    default: 'Blox — Seguimiento deportivo para clubes y equipos',
    template: '%s | Blox',
  },
  description:
    'Blox ayuda a clubes, equipos y staffs deportivos a ordenar seguimiento, disponibilidad, señales y comunicación de sus atletas en un solo lugar.',
  keywords: [
    'seguimiento deportivo',
    'gestión de planteles',
    'disponibilidad de atletas',
    'software para clubes deportivos',
    'plataforma para equipos deportivos',
    'staff deportivo',
    'cuidado del atleta',
    'carga y recuperación',
    'alertas deportivas',
    'retorno al entrenamiento',
    'clubes deportivos LATAM',
  ],
  authors: [{ name: 'Blox', url: 'https://www.getblox.io' }],
  creator: 'Blox',
  publisher: 'Blox',
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: { google: 'cuSYrt0L5Ug7uobFzhm7HTCaElNCUAumpx7aeEVwCtY' },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: [{ url: '/pwa-512.png', sizes: '512x512', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
  category: 'technology',
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: 'Blox',
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export const viewport: Viewport = {
  themeColor: '#2a6b4a',
  width: 'device-width',
  initialScale: 1,
}

// Validar formato GA4 antes de inyectar en dangerouslySetInnerHTML
// Previene que un valor comprometido en el entorno ejecute JS arbitrario
const RAW_GA_ID = process.env.NEXT_PUBLIC_GA_ID
const GA_ID = /^G-[A-Z0-9]{6,12}$/.test(RAW_GA_ID ?? '') ? RAW_GA_ID : null

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-419" className={`${dmMono.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="shortcut icon" href="/favicon.svg" />
        {/* Preconnects — reduce TTFB para recursos externos críticos */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        {/* Google Tag Manager */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-5DTGJ7BH');`,
          }}
        />
        {/* End Google Tag Manager */}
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
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5DTGJ7BH"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <AppProviders>{children}</AppProviders>
        <AuthHashHandler />
        <Analytics />
      </body>
    </html>
  )
}
