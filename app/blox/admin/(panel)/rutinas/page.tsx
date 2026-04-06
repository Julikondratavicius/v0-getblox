import Link from 'next/link'
import { BloxAdminPageHeading } from '@/components/blox-admin/blox-admin-page-heading'
import { RutinasListClient } from '@/components/blox-admin/rutinas-list-client'

export default function BloxAdminRutinasPage() {
  return (
    <div className="px-8 py-[28px]" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <BloxAdminPageHeading
        title="Rutinas"
        subtitle="Biblioteca de rutinas que diseñás para tus clientes."
        actions={
          <Link href="/blox/admin/rutinas/nueva" className="blox-btn-primary">
            Crear nueva rutina
          </Link>
        }
      />
      <RutinasListClient />
    </div>
  )
}
