import { EventEditorView } from '@/components/club/event-editor-view'

export default async function EditarEventoPage({
  params,
}: {
  params: Promise<{ slug: string; eventId: string }>
}) {
  const { slug, eventId } = await params
  return <EventEditorView slug={slug} eventId={eventId} />
}
