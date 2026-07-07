import { RutinasListClient } from '@/components/blox-admin/rutinas-list-client'

export default async function ClubRutinasPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <RutinasListClient basePath={`/club/${slug}/rutinas`} clubSlug={slug} mode="rutinas" />
}
