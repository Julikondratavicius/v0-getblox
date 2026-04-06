/**
 * Cliente Firebase (browser) — NEXT_PUBLIC_* sustituidas en build.
 * No uses FIREBASE_PRIVATE_KEY aquí (solo Node / firebase-admin).
 */

import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

function env(name) {
  const v = process.env[name]
  if (v == null) return ''
  const s = String(v).trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim()
  }
  return s
}

function buildFirebaseOptions() {
  return {
    apiKey: env('NEXT_PUBLIC_FIREBASE_API_KEY'),
    authDomain: env('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    projectId: env('NEXT_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: env('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: env('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
    appId: env('NEXT_PUBLIC_FIREBASE_APP_ID'),
  }
}

/** @type {import('firebase/app').FirebaseApp | null} */
let appSingleton = null

/** @type {import('firebase/auth').Auth | null} */
let auth = null
/** @type {import('firebase/firestore').Firestore | null} */
let db = null

/**
 * Asegura app + auth + db en el navegador. En SSR devuelve null (no lanza).
 * @returns {import('firebase/app').FirebaseApp | null}
 */
function ensureFirebase() {
  if (typeof window === 'undefined') {
    return null
  }

  const opts = buildFirebaseOptions()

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

function getFirebaseApp() {
  return ensureFirebase()
}

function getFirebaseAuth() {
  ensureFirebase()
  return auth
}

function getFirestoreDb() {
  ensureFirebase()
  return db
}

export { auth, db, getFirebaseApp, getFirebaseAuth, getFirestoreDb }
