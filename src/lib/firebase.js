/**
 * Cliente Firebase (browser) — solo variables públicas.
 * Next.js reemplaza process.env.NEXT_PUBLIC_* en build; reiniciá `next dev` tras editar .env.local
 *
 * NO uses aquí FIREBASE_PRIVATE_KEY ni credenciales de servicio (solo en API / firebase-admin).
 */

import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

function env(name) {
  const v = process.env[name]
  if (v == null) return ''
  const s = String(v).trim()
  // Quitar comillas envueltas si quedaron (p. ej. copia manual)
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim()
  }
  return s
}

/** @returns {import('firebase/app').FirebaseOptions | null} */
function readFirebaseConfig() {
  const apiKey = env('NEXT_PUBLIC_FIREBASE_API_KEY')
  const authDomain = env('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN')
  const projectId = env('NEXT_PUBLIC_FIREBASE_PROJECT_ID')
  const storageBucket = env('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET')
  const messagingSenderId = env('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID')
  const appId = env('NEXT_PUBLIC_FIREBASE_APP_ID')

  if (!apiKey || !authDomain || !projectId || !storageBucket || !messagingSenderId || !appId) {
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

export function isFirebaseClientConfigured() {
  return readFirebaseConfig() !== null
}

export function getFirebaseApp() {
  if (typeof window === 'undefined') {
    throw new Error('Firebase: solo disponible en el cliente')
  }
  const opts = readFirebaseConfig()
  if (!opts) {
    throw new Error(
      'Faltan variables NEXT_PUBLIC_FIREBASE_* en .env.local (las 6 de la consola Firebase). Reiniciá el servidor de desarrollo.',
    )
  }
  if (appSingleton) return appSingleton
  const existing = getApps()[0]
  if (existing) {
    appSingleton = existing
    return appSingleton
  }
  appSingleton = initializeApp(opts)
  return appSingleton
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp())
}

export function getFirestoreDb() {
  return getFirestore(getFirebaseApp())
}
