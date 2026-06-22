import { redirect } from 'next/navigation'

export default async function ClubRutinaDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  redirect(`/club/${slug}/rutinas/${id}/editar`)
}
