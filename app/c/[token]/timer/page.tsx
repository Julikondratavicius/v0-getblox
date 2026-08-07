import { TimerPageClient } from '@/components/timer/timer-page-client'

/**
 * Cronómetro de entrenamiento — funciona solo, sin rutina asignada.
 * Ver docs/cronometros.md
 */
export default async function TimerPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <TimerPageClient token={token} />
}
