import type { User } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { getFirestoreDb } from '@/lib/firebase/config'

/**
 * Tras el login: asegura trainers/{uid}. Si no existe, crea con plan free.
 * Si existe, actualiza solo name y email (no pisa plan ni createdAt).
 */
export async function ensureTrainerDocument(user: User): Promise<void> {
  const db = getFirestoreDb()
  if (!db) {
    console.error('[Firebase] ensureTrainerDocument: Firestore no disponible')
    return
  }
  const ref = doc(db, 'trainers', user.uid)
  const snap = await getDoc(ref)

  const name = (user.displayName ?? '').trim()
  const email = (user.email ?? '').trim().toLowerCase()

  if (!snap.exists()) {
    await setDoc(
      ref,
      {
        name,
        email,
        createdAt: serverTimestamp(),
        plan: 'free',
      },
      { merge: true },
    )
    return
  }

  await setDoc(
    ref,
    {
      name,
      email,
    },
    { merge: true },
  )
}
