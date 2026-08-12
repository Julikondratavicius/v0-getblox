import { PartnerEditForm } from '@/components/blox-admin/partner-edit-form'

export const metadata = { title: 'Editar marca · Blox Superadmin' }

export default async function PartnerEditPage({
  params,
}: {
  params: Promise<{ partnerId: string }>
}) {
  const { partnerId } = await params
  return <PartnerEditForm partnerId={partnerId} />
}
