import type { User } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { getFirestoreDb } from '@/lib/firebase/config'

/**
 * Primer login: crea trainers/{uid} con plan y createdAt.
 * Siguientes logins: merge solo de name, email y photoURL (no pisa plan ni createdAt).
 */
export async function ensureTrainerDocument(user: User): Promise<void> {
  const db = getFirestoreDb()
  const ref = doc(db, 'trainers', user.uid)
  const snap = await getDoc(ref)

  const name = (user.displayName ?? '').trim()
  const email = (user.email ?? '').trim().toLowerCase()
  const photoURL = user.photoURL ?? ''

  if (!snap.exists()) {
    await setDoc(ref, {
      name,
      email,
      photoURL,
      createdAt: serverTimestamp(),
      plan: 'free',
    })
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
