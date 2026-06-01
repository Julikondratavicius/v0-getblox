'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Drawer } from 'vaul'
import { LogOut, Loader2 } from 'lucide-react'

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
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        {children}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay
          className="fixed inset-0 z-50"
          style={{ background: 'rgba(0,0,0,0.6)' }}
        />
        <Drawer.Content
          className="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-[20px]"
          style={{ background: 'var(--color-ath-surface)', maxHeight: '80vh' }}
        >
          {/* Handle */}
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full" style={{ background: 'var(--color-ath-surface-3)' }} />

          <div className="px-6 pb-8 pt-6">
            <Drawer.Title className="text-[18px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
              ¿Cerrar sesión?
            </Drawer.Title>
            <Drawer.Description className="mt-2 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Vas a tener que volver a iniciar sesión con Google para acceder a tu perfil.
            </Drawer.Description>

            <div className="mt-6 flex gap-3">
              <Drawer.Close asChild>
                <button
                  className="flex h-12 flex-1 items-center justify-center rounded-[10px] border text-[15px] font-medium transition-all active:scale-[0.98]"
                  style={{
                    borderColor: 'var(--color-ath-border)',
                    color: 'var(--color-ath-text)',
                    background: 'var(--color-ath-surface-2)',
                  }}
                >
                  Cancelar
                </button>
              </Drawer.Close>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-60"
                style={{
                  background: 'var(--color-ath-danger)',
                  color: '#F0F2EF',
                }}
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
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
