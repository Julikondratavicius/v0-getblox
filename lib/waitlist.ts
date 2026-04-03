export type WaitlistSuccess = { ok: true; message: string }

export async function saveWaitlist(email: string): Promise<WaitlistSuccess> {
  const response = await fetch('/api/waitlist', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim() }),
  })

  const data = (await response.json()) as {
    ok?: boolean
    message?: string
    error?: string
  }

  if (!response.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Error al registrarse'
    )
  }

  if (!data.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Error al registrarse'
    )
  }

  return {
    ok: true,
    message: typeof data.message === 'string' ? data.message : 'OK',
  }
}

export async function saveWaitlistProfile(
  email: string,
  profile: { rol: string; dolor: string; clientes: string }
): Promise<void> {
  const response = await fetch('/api/waitlist/profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim(),
      rol: profile.rol,
      dolor: profile.dolor,
      clientes: profile.clientes,
    }),
  })

  const data = (await response.json()) as { ok?: boolean; error?: string }

  if (!response.ok || !data.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Error al guardar'
    )
  }
}
