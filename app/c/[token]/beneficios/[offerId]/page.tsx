import { BeneficioDetailClient } from '@/components/client-app/beneficio-detail-client'

export const metadata = { title: 'Beneficio · Blox' }

export default async function BeneficioDetailPage({
  params,
}: {
  params: Promise<{ token: string; offerId: string }>
}) {
  const { token, offerId } = await params
  return <BeneficioDetailClient token={token} offerId={offerId} />
}
