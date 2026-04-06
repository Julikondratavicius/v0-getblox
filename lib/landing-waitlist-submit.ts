/** Make.com webhook — lista de espera (landing). CORS: el navegador debe poder llegar al hook. */

const MAKE_WAITLIST_WEBHOOK_URL =
  'https://hook.us2.make.com/8yioxvlc0swr22bno8mkt5jj1u0ug7he'

const RATE_WINDOW_MS = 60_000
const MAX_SUBMITS = 3

const waitlistSlots: number[] = []
const profileSlots: number[] = []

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

export function tryConsumeProfileRateSlot(): boolean {
  return pruneAndCheck(profileSlots)
}

export function isLandingHoneypotFilled(websiteField: string): boolean {
  return websiteField.trim().length > 0
}

export async function sendWaitlistToMakeWebhook(email: string): Promise<void> {
  const body = JSON.stringify({
    email: email.trim(),
    timestamp: new Date().toISOString(),
  })
  try {
    await fetch(MAKE_WAITLIST_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      mode: 'cors',
    })
  } catch {
    /* silencioso: no romper la UX */
  }
}
