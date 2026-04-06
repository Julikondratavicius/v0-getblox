import type { Metadata } from 'next'
import { BloxAdminAccessGate } from '@/components/blox-admin/blox-admin-access-gate'
import './blox-admin.css'

export const metadata: Metadata = {
  title: 'Panel Blox — Entrenadores',
  description: 'Administrá clientes, rutinas y tu negocio en Blox.',
}

export default function BloxAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap"
      />
      <BloxAdminAccessGate>{children}</BloxAdminAccessGate>
    </>
  )
}
