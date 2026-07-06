import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Tu rutina — Blox',
  description: 'Visualizá y completá tu entrenamiento asignado.',
}

export default function EntrenarLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
      {children}
    </div>
  )
}
