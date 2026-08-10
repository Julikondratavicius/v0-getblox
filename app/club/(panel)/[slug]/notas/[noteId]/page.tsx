import { NotaDetailClient } from '@/components/club/nota-detail-client'

export const metadata = { title: 'Nota · Blox' }

export default async function NotaDetailPage({
  params,
}: {
  params: Promise<{ slug: string; noteId: string }>
}) {
  const { slug, noteId } = await params
  return <NotaDetailClient slug={slug} noteId={noteId} />
}
