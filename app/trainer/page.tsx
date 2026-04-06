'use client'

import { logoutFirebase } from '@/lib/firebase/auth-actions'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'

export default function TrainerHomePage() {
  const { user } = useFirebaseAuth()

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-semibold text-slate-900">Tu espacio Blox</h1>
      <p className="mt-2 text-sm text-slate-600">
        Sesión iniciada como <strong>{user?.email}</strong>. Podés enlazar el panel a Firestore en la
        ruta <code className="rounded bg-slate-100 px-1 text-xs">trainers/&lt;tu-uid&gt;</code>.
      </p>
      <button
        type="button"
        className="mt-6 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        onClick={() => void logoutFirebase()}
      >
        Cerrar sesión
      </button>
    </div>
  )
}
