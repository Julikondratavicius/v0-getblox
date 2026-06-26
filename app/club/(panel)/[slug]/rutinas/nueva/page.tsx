import { NuevaRutinaWizard } from '@/components/blox-admin/nueva-rutina-wizard'

export default async function ClubNuevaRutinaPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <NuevaRutinaWizard basePath={`/club/${slug}/rutinas`} clubSlug={slug} />
}
