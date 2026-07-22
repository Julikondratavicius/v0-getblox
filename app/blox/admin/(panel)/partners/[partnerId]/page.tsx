import { PartnerDetail } from '@/components/blox-admin/partner-detail'

export const metadata = { title: 'Partner · Blox Superadmin' }

export default async function PartnerDetailPage({
  params,
}: {
  params: Promise<{ partnerId: string }>
}) {
  const { partnerId } = await params
  return <PartnerDetail partnerId={partnerId} />
}
