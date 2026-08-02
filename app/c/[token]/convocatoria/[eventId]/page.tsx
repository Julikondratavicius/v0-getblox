import { ConvocatoriaResponder } from '@/components/client-app/convocatoria-responder'

/**
 * Respuesta a una convocatoria. Es el destino del link que comparte el coach:
 * cae directo en ESTE partido, no en la agenda completa.
 */
export default async function ConvocatoriaResponderPage({
  params,
}: {
  params: Promise<{ token: string; eventId: string }>
}) {
  const { token, eventId } = await params
  return <ConvocatoriaResponder token={token} eventId={eventId} />
}
