import { ClubNotasClient } from '@/components/club/club-notas-client'

export const metadata = { title: 'Notas · Blox' }

export default async function ClubNotasPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <ClubNotasClient slug={slug} />
}
