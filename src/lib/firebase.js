/**
 * Cliente Firebase (browser) — NEXT_PUBLIC_* sustituidas en build.
 * No uses FIREBASE_PRIVATE_KEY aquí (solo Node / firebase-admin).
 */

import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

let configErrorLogged = false

function env(name) {
  const v = process.env[name]
  if (v == null) return ''
  const s = String(v).trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim()
  }
  return s
}

/** @returns {import('firebase/app').FirebaseOptions | null} */
function readFirebaseConfig() {
  const missing = []
  const apiKey = env('NEXT_PUBLIC_FIREBASE_API_KEY')
  const authDomain = env('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN')
  const projectId = env('NEXT_PUBLIC_FIREBASE_PROJECT_ID')
  const storageBucket = env('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET')
  const messagingSenderId = env('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID')
  const appId = env('NEXT_PUBLIC_FIREBASE_APP_ID')

  if (!apiKey) missing.push('NEXT_PUBLIC_FIREBASE_API_KEY')
  if (!authDomain) missing.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN')
  if (!projectId) missing.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID')
  if (!storageBucket) missing.push('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET')
  if (!messagingSenderId) missing.push('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID')
  if (!appId) missing.push('NEXT_PUBLIC_FIREBASE_APP_ID')

  if (missing.length > 0) {
    if (!configErrorLogged) {
      configErrorLogged = true
      console.error(
        '[Firebase] Variables NEXT_PUBLIC_FIREBASE_* incompletas o vacías:',
        missing.join(', '),
      )
    }
    return null
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  }
}

/** @type {import('firebase/app').FirebaseApp | null} */
let appSingleton = null

/** Instancias públicas; null hasta primer init exitoso en el cliente. */
/** @type {import('firebase/auth').Auth | null} */
export let auth = null
/** @type {import('firebase/firestore').Firestore | null} */
export let db = null

/**
 * Asegura app + auth + db en el navegador. En SSR devuelve null (no lanza).
 * @returns {import('firebase/app').FirebaseApp | null}
 */
function ensureFirebase() {
  if (typeof window === 'undefined') {
    return null
  }

  const opts = readFirebaseConfig()
  if (!opts) {
    appSingleton = null
    auth = null
    db = null
    return null
  }

  if (!appSingleton) {
    const existing = getApps()[0]
    if (existing) {
      appSingleton = existing
    } else {
      appSingleton = initializeApp(opts)
      console.log('Firebase inicializado correctamente')
    }
    auth = getAuth(appSingleton)
    db = getFirestore(appSingleton)
  }

  return appSingleton
}

export function getFirebaseApp() {
  return ensureFirebase()
}

export function getFirebaseAuth() {
  ensureFirebase()
  return auth
}

export function getFirestoreDb() {
  ensureFirebase()
  return db
}
