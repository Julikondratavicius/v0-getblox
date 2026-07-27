import { redirect } from 'next/navigation'

/**
 * Ruta legacy de compartir rutina (visor "entrenar sin login"), reemplazada por
 * el embudo con login /r/[token]. Se redirige para que ningún link caiga en el
 * flujo viejo (que además escribía sesiones sin identidad real).
 */
export default async function LegacyShareRedirect({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  redirect(`/r/${token}`)
}
