import { BeneficiosClient } from '@/components/client-app/beneficios-client'

export const metadata = { title: 'Beneficios · Blox' }

export default async function BeneficiosPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <BeneficiosClient token={token} />
}
