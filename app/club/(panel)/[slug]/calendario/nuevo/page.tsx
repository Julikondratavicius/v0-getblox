import { EventEditorView } from '@/components/club/event-editor-view'

export default async function NuevoEventoPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <EventEditorView slug={slug} />
}
