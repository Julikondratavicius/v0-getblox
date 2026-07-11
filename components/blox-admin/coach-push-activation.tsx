'use client'

import { useEffect, useState } from 'react'
import { IconBell as Bell, IconX as X, IconLoader2 as Loader2 } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  getExistingPushSubscription,
  pushSupported,
  pushPermission,
  subscribeToPush,
  syncExistingPushSubscription,
} from '@/lib/push/client'

const DISMISS_KEY = 'blox_coach_push_dismissed'

/**
 * Banner para que el coach active las notificaciones push en el panel.
 * Sin esto, el coach nunca se suscribe y no puede recibir avisos de mensajes
 * de sus atletas ni de marcas nuevas cargadas. Opt-in: el permiso solo se pide
 * al tocar "Activar".
 */
export function CoachPushActivation() {
  const [show, setShow] = useState(false)
  const [working, setWorking] = useState(false)

  useEffect(() => {
    if (!pushSupported()) return

    let cancelled = false
    void (async () => {
      const permission = pushPermission()
      if (permission === 'denied') return

      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      const accessToken = session?.access_token
      if (!accessToken) return // coach sin sesión Supabase → no hay a quién asociar

      if (permission === 'granted') {
        const existing = await getExistingPushSubscription()
        if (cancelled) return
        // Ya dio permiso: re-sincronizamos la suscripción por si el server la perdió.
        if (existing) { void syncExistingPushSubscription({ accessToken }); return }
        // Permiso ok pero sin suscripción activa → mostramos para re-suscribir.
        setShow(true)
        return
      }

      try { if (localStorage.getItem(DISMISS_KEY)) return } catch { /* ignore */ }
      if (!cancelled) setShow(true)
    })()

    return () => { cancelled = true }
  }, [])

  async function activate() {
    setWorking(true)
    try {
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      const r = await subscribeToPush({ accessToken: session?.access_token })
      if (r === 'ok') setShow(false)
    } finally {
      setWorking(false)
    }
  }

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* ignore */ }
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-[#1f3a2b] bg-[#0c1e14] px-4 py-3 shadow-2xl">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#12261a] text-[#72e0a0]">
        <Bell className="size-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-black text-white">Activá las notificaciones</p>
        <p className="text-[11px] leading-4 text-white/60">Enterate al toque cuando un atleta te escribe o carga una marca.</p>
      </div>
      <button
        type="button"
        onClick={() => void activate()}
        disabled={working}
        className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#3db870] px-3.5 text-[12px] font-bold text-[#052012] transition-transform active:scale-95 disabled:opacity-60"
      >
        {working ? <Loader2 className="size-3.5 animate-spin" /> : null}
        Activar
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Descartar"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
