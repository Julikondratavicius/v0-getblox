import Link from 'next/link'
import { BloxAdminTopbar } from '@/components/blox-admin/blox-admin-topbar'
import { RutinasListClient } from '@/components/blox-admin/rutinas-list-client'

export default function BloxAdminRutinasPage() {
  return (
    <>
      <BloxAdminTopbar
        title="Rutinas"
        subtitle="Biblioteca de rutinas que diseñás para tus clientes."
        actions={
          <Link href="/blox/admin/rutinas/nueva" className="blox-btn-primary">
            Crear nueva rutina
          </Link>
        }
      />
      <div className="p-6 md:p-10">
        <RutinasListClient />
      </div>
    </>
  )
}
