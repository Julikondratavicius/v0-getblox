import { FirebaseError } from 'firebase/app'

/** Mensajes cálidos para auth: nunca exponer códigos técnicos de Firebase al usuario. */
export function authErrorToWellnessMessage(error: unknown): string {
  const code =
    error instanceof FirebaseError
      ? error.code
      : error && typeof error === 'object' && 'code' in error
        ? String((error as { code: string }).code)
        : ''

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ya hay una cuenta con este email. Si sos vos, probá iniciar sesión.'
    case 'auth/weak-password':
      return 'Elegí una contraseña un poco más segura (al menos 6 caracteres).'
    case 'auth/invalid-email':
      return 'Revisá que el email esté bien escrito.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'Email o contraseña no coinciden. Si no tenés cuenta, podés registrarte.'
    case 'auth/user-disabled':
      return 'Esta cuenta no está disponible. Si necesitás ayuda, escribinos.'
    case 'auth/too-many-requests':
      return 'Varios intentos seguidos. Tomate un breve momento y volvé a probar.'
    case 'auth/network-request-failed':
      return 'Parece un problema de conexión. Comprobá tu red e intentá de nuevo.'
    default:
      return 'No pudimos completar el paso. Revisá los datos y probá otra vez en un instante.'
  }
}
