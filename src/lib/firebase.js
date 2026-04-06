/**
 * Cliente Firebase (modular v9+) para Blox.
 * Variables en Vercel / .env: NEXT_PUBLIC_FIREBASE_* 
 */
import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

/** @returns {import('firebase/app').FirebaseOptions | null} */
function readFirebaseConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID

  if (!apiKey || !authDomain || !projectId) return null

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
    throw new Error('Faltan NEXT_PUBLIC_FIREBASE_API_KEY, AUTH_DOMAIN y PROJECT_ID')
  }
  if (appSingleton) return appSingleton
  if (getApps().length > 0) {
    appSingleton = getApps()[0]
    return /** @type {import('firebase/app').FirebaseApp} */ (appSingleton)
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
