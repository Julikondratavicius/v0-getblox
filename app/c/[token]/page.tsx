import { StudentDashboard } from '@/components/client-app/student-dashboard'

/**
 * Home del alumno.
 * Toda la lógica de auth y datos se maneja client-side en StudentDashboard,
 * lo que permite verificar la sesión de Supabase Auth en el browser.
 */
export default async function ClientAppHomePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <StudentDashboard token={token} />
}
