'use client'

import { FirebaseAuthProvider } from '@/components/firebase/firebase-auth-provider'

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <FirebaseAuthProvider>{children}</FirebaseAuthProvider>
}
