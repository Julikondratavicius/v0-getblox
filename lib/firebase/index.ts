export {
  getFirebaseApp,
  getFirebaseAuth,
  getFirestoreDb,
  isFirebaseClientConfigured,
} from '@/lib/firebase/config'
export {
  loginWithEmailPassword,
  loginWithGoogle,
  logoutFirebase,
  registerWithEmail,
} from '@/lib/firebase/auth-actions'
export { ensureTrainerDocument } from '@/lib/firebase/sync-trainer'
export {
  createTrainerClient,
  createTrainerRoutine,
  sanitizeClientPayload,
} from '@/lib/firebase/helpers'
export {
  firestoreFriendlyError,
  isPermissionDenied,
  PERMISSION_DENIED_MESSAGE,
  withFirestorePermissionsHandling,
} from '@/lib/firebase/errors'
