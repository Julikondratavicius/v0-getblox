'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Loader2, LogOut } from 'lucide-react'

function createSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export function SignOutDrawer({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    const supabase = createSupabase()
    await supabase.auth.signOut()
    router.replace('/login')
  }

  return (
    <>
      <span onClick={() => setOpen(true)}>{children}</span>

      {open && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.7)' }}
            onClick={() => !loading && setOpen(false)}
          />

          {/* Modal */}
          <div
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-32px)] max-w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] border p-6"
            style={{
              background: 'var(--color-ath-surface)',
              borderColor: 'var(--color-ath-border)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
            }}
          >
            <h2
              className="mb-2 text-[18px] font-semibold"
              style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.01em' }}
            >
              ¿Cerrar sesión?
            </h2>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Vas a tener que volver a iniciar sesión con Google para acceder a tu perfil.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setOpen(false)}
                disabled={loading}
                className="h-12 flex-1 rounded-[10px] border text-[15px] font-medium transition-all active:scale-[0.98] disabled:opacity-40"
                style={{
                  borderColor: 'var(--color-ath-border)',
                  color: 'var(--color-ath-text)',
                  background: 'var(--color-ath-surface-2)',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-60"
                style={{ background: 'var(--color-ath-danger)', color: '#F0F2EF' }}
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <LogOut className="size-4" />
                    Cerrar sesión
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
