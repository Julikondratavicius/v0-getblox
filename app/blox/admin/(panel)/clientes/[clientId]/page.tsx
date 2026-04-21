import { ClientePerfilClient } from '@/components/blox-admin/cliente-perfil-client'

export default async function ClientePerfilPage({
  params,
}: {
  params: Promise<{ clientId: string }>
}) {
  const { clientId } = await params
  return <ClientePerfilClient clientId={clientId} />
}
