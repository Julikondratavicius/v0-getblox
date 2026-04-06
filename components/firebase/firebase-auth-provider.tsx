'use client'

import * as React from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { getFirebaseAuth, isFirebaseClientConfigured } from '@/lib/firebase/config'
import { ensureTrainerDocument } from '@/lib/firebase/sync-trainer'

export type FirebaseAuthState = {
  user: User | null
  ready: boolean
}

const AuthContext = React.createContext<FirebaseAuthState>({ user: null, ready: false })

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<FirebaseAuthState>({ user: null, ready: false })

  React.useEffect(() => {
    if (!isFirebaseClientConfigured()) {
      setState({ user: null, ready: true })
      return
    }

    const auth = getFirebaseAuth()
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          await ensureTrainerDocument(user)
        } catch (e) {
          console.error('[Firebase] ensureTrainerDocument:', e)
        }
      }
      setState({ user, ready: true })
    })

    return () => unsub()
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useFirebaseAuth() {
  return React.useContext(AuthContext)
}
