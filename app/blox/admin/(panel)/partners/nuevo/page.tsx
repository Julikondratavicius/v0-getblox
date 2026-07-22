import { PartnerOfferForm } from '@/components/blox-admin/partner-offer-form'

export const metadata = { title: 'Nuevo beneficio · Blox Partners' }

export default async function NuevoBeneficioPage({
  searchParams,
}: {
  searchParams: Promise<{ partner?: string }>
}) {
  const sp = await searchParams
  return <PartnerOfferForm initialPartnerId={typeof sp.partner === 'string' ? sp.partner : undefined} />
}
