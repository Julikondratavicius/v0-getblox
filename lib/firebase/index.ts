export {
  auth,
  db,
  getFirebaseApp,
  getFirebaseAuth,
  getFirestoreDb,
} from '@/lib/firebase/config'
export {
  FirebaseClientUnavailableError,
  isFirebaseClientUnavailableError,
} from '@/lib/firebase/client-unavailable'
export {
  loginTrainer,
  loginWithEmailPassword,
  logout,
  logoutFirebase,
  registerTrainer,
  registerWithEmail,
} from '@/lib/firebase/auth-actions'
export { authErrorToWellnessMessage } from '@/lib/firebase/auth-messages'
export { ensureTrainerDocument } from '@/lib/firebase/sync-trainer'
export {
  addClient,
  addRoutine,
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
