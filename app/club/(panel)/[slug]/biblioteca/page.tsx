import { ClubBibliotecaClient } from '@/components/club/club-biblioteca-client'

export default async function ClubBibliotecaPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <ClubBibliotecaClient slug={slug} />
}
