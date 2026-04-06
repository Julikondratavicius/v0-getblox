import { FirebaseError } from 'firebase/app'
import { isFirebaseClientUnavailableError } from '@/lib/firebase/client-unavailable'

export const PERMISSION_DENIED_MESSAGE =
  'No tenés permiso para acceder a este dato. Si creés que es un error, cerrá sesión y volvé a entrar, o contactá soporte.'

export function isPermissionDenied(error: unknown): boolean {
  if (error instanceof FirebaseError) {
    return error.code === 'permission-denied'
  }
  if (error instanceof Error) {
    return (
      error.message.includes('permission-denied') ||
      error.message.toLowerCase().includes('missing or insufficient permissions')
    )
  }
  return false
}

/** Convierte errores de permisos en un mensaje claro para mostrar al usuario. */
export function firestoreFriendlyError(error: unknown): Error {
  if (isPermissionDenied(error)) {
    return new Error(PERMISSION_DENIED_MESSAGE)
  }
  if (error instanceof Error) return error
  return new Error('Algo salió mal al guardar los datos. Probá de nuevo.')
}

/**
 * Ejecuta una operación de Firestore y traduce errores de permisos a un mensaje cálido.
 */
export async function withFirestorePermissionsHandling<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (isFirebaseClientUnavailableError(e)) throw e
    throw firestoreFriendlyError(e)
  }
}
