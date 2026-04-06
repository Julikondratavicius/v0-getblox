import type { User } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { getFirestoreDb } from '@/lib/firebase/config'

/**
 * Sincroniza trainers/{uid} con setDoc + merge.
 * Nuevo: name, email, photoURL, createdAt, plan: 'free'.
 * Existente: solo name, email, photoURL (no se pisa `plan` ni `createdAt`).
 */
export async function ensureTrainerDocument(user: User): Promise<void> {
  const db = getFirestoreDb()
  const ref = doc(db, 'trainers', user.uid)
  const snap = await getDoc(ref)

  const name = (user.displayName ?? '').trim()
  const email = (user.email ?? '').trim().toLowerCase()
  const photoURL = user.photoURL ?? ''

  if (!snap.exists()) {
    await setDoc(
      ref,
      {
        name,
        email,
        photoURL,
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
      photoURL,
    },
    { merge: true },
  )
}
