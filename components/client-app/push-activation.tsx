'use client'

import { useEffect, useState } from 'react'
import { IconBell as Bell, IconX as X, IconCheck as Check, IconLoader2 as Loader2 } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  getExistingPushSubscription,
  pushSupported,
  pushPermission,
  subscribeToPush,
  syncExistingPushSubscription,
} from '@/lib/push/client'

const DISMISS_KEY = 'blox_push_dismissed'

/**
 * Banner sutil para que el jugador active las notificaciones push.
 * Solo aparece si el navegador soporta push y el permiso está sin decidir.
 * En iPhone solo funciona con la PWA instalada (iOS 16.4+).
 */
export function PushActivation({ clientToken }: { clientToken?: string }) {
  const [show, setShow] = useState(false)
  const [status, setStatus] = useState<'idle' | 'working' | 'denied' | 'error'>('idle')

  useEffect(() => {
    if (!pushSupported()) return

    let cancelled = false
    void (async () => {
      const permission = pushPermission()
      if (permission === 'denied') return

      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      const auth = { accessToken: session?.access_token, clientToken }

      if (permission === 'granted') {
        const existing = await getExistingPushSubscription()
        if (cancelled) return
        if (existing) {
          const result = await syncExistingPushSubscription(auth)
          if (result !== 'ok' && !cancelled) {
            setStatus('error')
            setShow(true)
          }
          return
        }
        setShow(true)
        return
      }

      try { if (localStorage.getItem(DISMISS_KEY)) return } catch { /* ignore */ }
      if (!cancelled) setShow(true)
    })()

    return () => { cancelled = true }
  }, [clientToken])

  async function activate() {
    setStatus('working')
    try {
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      const r = await subscribeToPush({ accessToken: session?.access_token, clientToken })
      if (r === 'ok') { setShow(false); return }
      setStatus(r === 'denied' ? 'denied' : 'error')
    } catch {
      setStatus('error')
    }
  }

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* ignore */ }
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="mb-4 flex items-center gap-3 rounded-lg border border-[#c8ecd8] bg-(--app-accent-soft) px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--app-surface) text-(color:--app-accent-fg)">
        <Bell className="size-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-black text-(color:--app-text)">Activá los avisos</p>
        <p className="text-[11px] leading-4 text-(color:--app-text-soft)">
          {status === 'denied'
            ? 'Están bloqueados. Activalos desde los ajustes del navegador.'
            : status === 'error'
              ? 'No se pudo activar. Probá de nuevo.'
              : 'Enterate al toque de partidos y entrenamientos nuevos.'}
        </p>
      </div>
      {status !== 'denied' && (
        <button
          type="button"
          onClick={() => void activate()}
          disabled={status === 'working'}
          className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[12px] font-bold text-(color:--app-btn-fg) transition-transform active:scale-95 disabled:opacity-60"
          style={{ background: 'var(--app-btn)' }}
        >
          {status === 'working' ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          Activar
        </button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Descartar"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-(color:--app-text-muted) transition-colors hover:bg-(--app-surface)"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
