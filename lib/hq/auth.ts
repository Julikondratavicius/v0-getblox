/**
 * HQ — Acceso.
 *
 * El dashboard lee la base entera con service_role: no puede quedar abierto.
 * Una sola contraseña (HQ_PASSWORD) + cookie firmada con HMAC, sin dependencias
 * nuevas y sin tocar el auth del producto.
 *
 * Si HQ_PASSWORD no está definida, /hq responde 404 (no existe en producción
 * hasta que alguien la configura a propósito).
 */

import { cookies } from 'next/headers'

export const HQ_COOKIE = 'hq_session'
const MAX_AGE_SEC = 60 * 60 * 24 * 30 // 30 días

function b64url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function unb64url(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4
  const bin = atob(pad ? padded + '='.repeat(4 - pad) : padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

/** ¿Está configurado el dashboard? Sin password no existe. */
export function hqEnabled(): boolean {
  return Boolean(process.env.HQ_PASSWORD)
}

/** Comparación en tiempo constante, para no filtrar la password por timing. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function passwordMatches(candidate: string): boolean {
  const expected = process.env.HQ_PASSWORD ?? ''
  if (!expected) return false
  return safeEqual(candidate, expected)
}

async function sign(payload: string): Promise<string> {
  const secret = process.env.HQ_PASSWORD ?? ''
  const key = await hmacKey(secret)
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return `${b64url(new TextEncoder().encode(payload))}.${b64url(new Uint8Array(sig))}`
}

export async function issueToken(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SEC
  return sign(JSON.stringify({ exp }))
}

async function verify(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const [payPart, sigPart] = token.split('.')
  if (!payPart || !sigPart) return false

  let payloadStr: string
  try {
    payloadStr = new TextDecoder().decode(unb64url(payPart))
  } catch {
    return false
  }

  let payload: { exp?: number }
  try {
    payload = JSON.parse(payloadStr)
  } catch {
    return false
  }
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return false

  const key = await hmacKey(process.env.HQ_PASSWORD ?? '')
  try {
    return await crypto.subtle.verify('HMAC', key, unb64url(sigPart), new TextEncoder().encode(payloadStr))
  } catch {
    return false
  }
}

/** ¿La request actual tiene sesión válida de HQ? */
export async function hasHqSession(): Promise<boolean> {
  const store = await cookies()
  return verify(store.get(HQ_COOKIE)?.value)
}

export const HQ_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/hq',
  maxAge: MAX_AGE_SEC,
}
