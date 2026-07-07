import { RutinasListClient } from '@/components/blox-admin/rutinas-list-client'

export default async function ClubPlantillasPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // basePath = rutinas del club: los links de editar/usar van al editor de rutinas.
  return <RutinasListClient basePath={`/club/${slug}/rutinas`} clubSlug={slug} mode="plantillas" />
}
