/** Make.com webhook — lista de espera (solo email + timestamp). */

const MAKE_WAITLIST_WEBHOOK_URL =
  'https://hook.us2.make.com/8yioxvlc0swr22bno8mkt5jj1u0ug7he'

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

/** Devuelve false si hay que mostrar “Demasiados intentos…”. */
export function tryConsumeWaitlistRateSlot(): boolean {
  return pruneAndCheck(waitlistSlots)
}

export function isLandingHoneypotFilled(websiteField: string): boolean {
  return websiteField.trim().length > 0
}

/** Cuerpo exacto del POST: únicamente `email` e `timestamp` (ISO 8601). */
export type MakeWaitlistPayload = {
  email: string
  timestamp: string
}

export async function sendWaitlistToMakeWebhook(email: string): Promise<void> {
  const payload: MakeWaitlistPayload = {
    email: email.trim(),
    timestamp: new Date().toISOString(),
  }
  try {
    await fetch(MAKE_WAITLIST_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      mode: 'cors',
    })
  } catch {
    /* silencioso: no romper la UX */
  }
}
