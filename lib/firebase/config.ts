import { type FirebaseApp, type FirebaseOptions, getApps, initializeApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

function clientConfig(): FirebaseOptions | null {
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

export function isFirebaseClientConfigured(): boolean {
  return clientConfig() !== null
}

let appSingleton: FirebaseApp | null = null

export function getFirebaseApp(): FirebaseApp {
  if (typeof window === 'undefined') {
    throw new Error('Firebase cliente: solo disponible en el navegador')
  }
  const opts = clientConfig()
  if (!opts) {
    throw new Error(
      'Firebase no está configurado. Definí NEXT_PUBLIC_FIREBASE_API_KEY, AUTH_DOMAIN y PROJECT_ID.',
    )
  }
  if (appSingleton) return appSingleton
  if (getApps().length > 0) {
    appSingleton = getApps()[0]!
    return appSingleton
  }
  appSingleton = initializeApp(opts)
  return appSingleton
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp())
}

export function getFirestoreDb(): Firestore {
  return getFirestore(getFirebaseApp())
}
