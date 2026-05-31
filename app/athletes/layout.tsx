import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Blox Athletes',
  description: 'Tu identidad deportiva en un solo lugar.',
}

export default function AthletesAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#0c0c0a] text-white">
      {children}
    </div>
  )
}
