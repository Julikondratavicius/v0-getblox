export async function saveWaitlist(
  name: string,
  email: string,
  profile?: { rol: string; dolor: string; clientes: string }
): Promise<void> {
  const payload: Record<string, string> = { name, email }
  if (profile) {
    payload.rol = profile.rol
    payload.dolor = profile.dolor
    payload.clientes = profile.clientes
  }

  const response = await fetch('/api/waitlist', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: string
    }
    throw new Error(data.error ?? 'Error al registrarse')
  }
}
