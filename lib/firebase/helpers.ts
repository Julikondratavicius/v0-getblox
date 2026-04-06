import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore'
import { getFirestoreDb } from '@/lib/firebase/config'
import { FirebaseClientUnavailableError } from '@/lib/firebase/client-unavailable'
import { withFirestorePermissionsHandling } from '@/lib/firebase/errors'

/** Limpia espacios en nombres y normaliza email (Firestore + reglas esperan email en minúsculas). */
export function sanitizeClientPayload<T extends Record<string, unknown>>(raw: T) {
  const next = { ...raw } as Record<string, unknown>
  if (typeof next.name === 'string') {
    next.name = next.name.replace(/\s+/g, ' ').trim()
  }
  if (typeof next.email === 'string') {
    next.email = next.email.trim().toLowerCase()
  }
  return next as T
}

export type CreateTrainerClientInput = {
  name: string
  email: string
} & Record<string, unknown>

export async function createTrainerClient(
  trainerUid: string,
  data: CreateTrainerClientInput,
): Promise<string> {
  return withFirestorePermissionsHandling(async () => {
    const db = getFirestoreDb()
    if (!db) {
      console.error('[Firebase] createTrainerClient: Firestore no disponible')
      throw new FirebaseClientUnavailableError()
    }
    const clean = sanitizeClientPayload(data)
    const ref = doc(collection(db, 'trainers', trainerUid, 'clients'))
    const payload: DocumentData = {
      ...clean,
      createdAt: serverTimestamp(),
    }
    await setDoc(ref, payload)
    return ref.id
  })
}

export type CreateTrainerRoutineInput = Record<string, unknown>

export async function createTrainerRoutine(
  trainerUid: string,
  data: CreateTrainerRoutineInput,
): Promise<string> {
  return withFirestorePermissionsHandling(async () => {
    const db = getFirestoreDb()
    if (!db) {
      console.error('[Firebase] createTrainerRoutine: Firestore no disponible')
      throw new FirebaseClientUnavailableError()
    }
    const ref = doc(collection(db, 'trainers', trainerUid, 'routines'))
    await setDoc(ref, {
      ...data,
      createdAt: serverTimestamp(),
    })
    return ref.id
  })
}

/** Alias explícito para el panel admin / Blox */
export async function addClient(trainerId: string, clientData: CreateTrainerClientInput): Promise<string> {
  return createTrainerClient(trainerId, clientData)
}

export async function addRoutine(trainerId: string, routineData: CreateTrainerRoutineInput): Promise<string> {
  return createTrainerRoutine(trainerId, routineData)
}
