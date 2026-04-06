/**
 * Cliente Firebase (browser) — variables públicas sustituidas en build.
 * No uses FIREBASE_PRIVATE_KEY aquí (solo Node / firebase-admin).
 */

import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

let missingConfigLogged = false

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
/** @type {import('firebase/auth').Auth | null} */
let authSingleton = null

export function getFirebaseApp() {
  if (typeof window === 'undefined') {
    throw new Error('Firebase: solo disponible en el cliente')
  }
  const opts = readFirebaseConfig()
  if (!opts) {
    if (!missingConfigLogged) {
      missingConfigLogged = true
      console.error('[Firebase] No se pudo inicializar el cliente web')
    }
    appSingleton = null
    authSingleton = null
    return null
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
  const app = getFirebaseApp()
  if (!app) return null
  if (!authSingleton) authSingleton = getAuth(app)
  return authSingleton
}

export function getFirestoreDb() {
  const app = getFirebaseApp()
  if (!app) return null
  return getFirestore(app)
}
