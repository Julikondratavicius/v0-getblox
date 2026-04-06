import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getFirebaseAuth, getFirestoreDb } from '@/lib/firebase/config'
import { authErrorToWellnessMessage } from '@/lib/firebase/auth-messages'
import { FirebaseClientUnavailableError } from '@/lib/firebase/client-unavailable'

/**
 * Registro: crea usuario en Auth y documento trainers/{uid} con name, email, createdAt, plan.
 */
export async function registerTrainer(
  email: string,
  password: string,
  name: string,
): Promise<User> {
  const auth = getFirebaseAuth()
  const db = getFirestoreDb()
  if (!auth || !db) {
    console.error('[Firebase] registerTrainer: SDK no disponible')
    throw new FirebaseClientUnavailableError()
  }
  const trimmedName = name.replace(/\s+/g, ' ').trim()
  if (!trimmedName) {
    throw new Error('Necesitamos tu nombre para crear tu perfil de entrenador.')
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
    await updateProfile(cred.user, { displayName: trimmedName })

    const ref = doc(db, 'trainers', cred.user.uid)
    await setDoc(ref, {
      name: trimmedName,
      email: cred.user.email?.trim().toLowerCase() ?? '',
      createdAt: serverTimestamp(),
      plan: 'free',
    })

    return cred.user
  } catch (e) {
    throw new Error(authErrorToWellnessMessage(e))
  }
}

export async function loginTrainer(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth()
  if (!auth) {
    console.error('[Firebase] loginTrainer: SDK no disponible')
    throw new FirebaseClientUnavailableError()
  }
  try {
    const { user } = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
    return user
  } catch (e) {
    throw new Error(authErrorToWellnessMessage(e))
  }
}

export async function logout(): Promise<void> {
  const auth = getFirebaseAuth()
  if (!auth) {
    console.error('[Firebase] logout: SDK no disponible')
    return
  }
  await signOut(auth)
}

/** @deprecated Usar logout */
export async function logoutFirebase(): Promise<void> {
  return logout()
}

/** @deprecated Usar loginTrainer */
export async function loginWithEmailPassword(email: string, password: string): Promise<User> {
  return loginTrainer(email, password)
}

/** @deprecated Usar registerTrainer */
export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  return registerTrainer(email, password, displayName ?? '')
}
