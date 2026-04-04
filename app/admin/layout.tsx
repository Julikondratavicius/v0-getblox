import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Panel — Blox',
  description: 'Panel del entrenador Blox',
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return children
}
