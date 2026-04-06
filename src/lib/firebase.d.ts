import type { FirebaseApp } from 'firebase/app'
import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'

export let auth: Auth | null
export let db: Firestore | null

export function getFirebaseApp(): FirebaseApp | null
export function getFirebaseAuth(): Auth | null
export function getFirestoreDb(): Firestore | null
