import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  createUserWithEmailAndPassword,
  type User,
} from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase/config'

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth()
  const provider = new GoogleAuthProvider()
  const { user } = await signInWithPopup(auth, provider)
  return user
}

/** @deprecated Usar signInWithGoogle */
export async function loginWithGoogle(): Promise<User> {
  return signInWithGoogle()
}

export async function registerWithEmail(email: string, password: string, displayName?: string): Promise<User> {
  const auth = getFirebaseAuth()
  const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
  if (displayName?.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() })
  }
  return cred.user
}

export async function loginWithEmailPassword(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth()
  const { user } = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
  return user
}

export async function logout(): Promise<void> {
  const auth = getFirebaseAuth()
  await signOut(auth)
}

/** @deprecated Usar logout */
export async function logoutFirebase(): Promise<void> {
  return logout()
}
