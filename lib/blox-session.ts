export type BloxRole = 'admin' | 'client'

export const BLOX_SESSION_COOKIE = 'blox_session'

type Payload = { r: BloxRole; exp: number }

function base64UrlEncode(buf: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]!)
  const b64 = btoa(binary)
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4
  const b64 = pad ? padded + '='.repeat(4 - pad) : padded
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)!
  return bytes
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(secret))
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function createSessionToken(opts: {
  role: BloxRole
  secret: string
  maxAgeSec?: number
}): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + (opts.maxAgeSec ?? 60 * 60 * 24 * 7)
  const payload: Payload = { r: opts.role, exp }
  const payloadStr = JSON.stringify(payload)
  const enc = new TextEncoder()
  const key = await importHmacKey(opts.secret)
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr))
  const sigPart = base64UrlEncode(new Uint8Array(sig))
  const payPart = base64UrlEncode(enc.encode(payloadStr))
  return `${payPart}.${sigPart}`
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string,
): Promise<BloxRole | null> {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payPart, sigPart] = parts
  if (!payPart || !sigPart) return null

  let payloadStr: string
  try {
    payloadStr = new TextDecoder().decode(base64UrlDecode(payPart))
  } catch {
    return null
  }

  let payload: Payload
  try {
    payload = JSON.parse(payloadStr) as Payload
  } catch {
    return null
  }

  if (payload.r !== 'admin' && payload.r !== 'client') return null
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null

  const enc = new TextEncoder()
  const key = await importHmacKey(secret)
  let sigBytes: Uint8Array
  try {
    sigBytes = base64UrlDecode(sigPart)
  } catch {
    return null
  }

  const ok = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(payloadStr))
  return ok ? payload.r : null
}
