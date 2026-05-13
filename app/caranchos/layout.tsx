import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Rutina de hoy — Club Los Caranchos',
  description: 'Entrenamiento del día · Club Los Caranchos',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#fafaf8',
  width: 'device-width',
  initialScale: 1,
}

export default function CaranchosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap"
      />
      {children}
    </>
  )
}
