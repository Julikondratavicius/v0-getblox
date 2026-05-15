const RATE_WINDOW_MS = 60_000
const MAX_SUBMITS = 3

const waitlistSlots: number[] = []

function pruneAndCheck(slots: number[]): boolean {
  const now = Date.now()
  while (slots.length > 0 && now - slots[0]! > RATE_WINDOW_MS) {
    slots.shift()
  }
  if (slots.length >= MAX_SUBMITS) return false
  slots.push(now)
  return true
}

/** Devuelve false si hay que mostrar "Demasiados intentos…". */
export function tryConsumeWaitlistRateSlot(): boolean {
  return pruneAndCheck(waitlistSlots)
}

export function isLandingHoneypotFilled(websiteField: string): boolean {
  return websiteField.trim().length > 0
}

export type WaitlistResult = {
  position: number | null
}

/** Registra el email en la waitlist y devuelve la posición en la fila. */
export async function saveWaitlist(email: string, ref?: string | null): Promise<WaitlistResult> {
  const response = await fetch('/api/waitlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, ...(ref ? { ref } : {}) }),
  })

  if (!response.ok) {
    let message = 'Error al registrarse'
    try {
      const data = (await response.json()) as { error?: string }
      if (data.error) message = data.error
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }

  const data = (await response.json()) as { position?: number }
  return { position: data.position ?? null }
}
