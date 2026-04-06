import { initializeApp, getApps, cert } from 'firebase-admin/app'
import type { Firestore } from 'firebase-admin/firestore'
import { getFirestore } from 'firebase-admin/firestore'

let cachedDb: Firestore | null = null

/**
 * Solo para Node/API routes. No exponer FIREBASE_PRIVATE_KEY al bundle del cliente.
 * Vercel y otros hosts suelen guardar la PEM en una sola línea con `\n` literales.
 * También puede llegar entre comillas si se pegó mal en el dashboard.
 */
function normalizePrivateKey(raw: string | undefined): string | undefined {
  if (raw == null || raw === '') return undefined
  let key = raw.trim()
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim()
  }
  return key.replace(/\\n/g, '\n')
}

export function getAdminDb(): Firestore {
  if (cachedDb) return cachedDb

  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)

  if (!projectId || !clientEmail || !privateKey) {
    console.error('[Firebase Admin] No se pudo inicializar el SDK de servidor')
    throw new Error('Servicio no disponible')
  }

  const app =
    getApps().length === 0
      ? initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
        })
      : getApps()[0]

  cachedDb = getFirestore(app)
  return cachedDb
}

/** Lazy proxy: no inicializa Firebase hasta el primer uso (evita fallos en `next build`). */
export const adminDb = new Proxy({} as Firestore, {
  get(_target, prop) {
    const db = getAdminDb()
    const value = Reflect.get(db, prop, db)
    if (typeof value === 'function') {
      return value.bind(db)
    }
    return value
  },
})
