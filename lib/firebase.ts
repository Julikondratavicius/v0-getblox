import { initializeApp, getApps } from 'firebase/app'
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

// Evita inicializar múltiples veces en dev
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
export const db = getFirestore(app)

// Función para guardar en waitlist
export async function saveWaitlist(
  name: string,
  email: string,
  phone?: string
) {
  await addDoc(collection(db, 'waitlist'), {
    name,
    email,
    phone: phone || null,
    source: 'landing',
    createdAt: serverTimestamp(),
  })
}
