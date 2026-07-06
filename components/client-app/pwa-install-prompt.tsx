'use client'

import { useEffect, useState } from 'react'
import { Download, X, MoreVertical } from 'lucide-react'
import { IconCircleCheck, IconDeviceMobileDown } from '@tabler/icons-react'

type InstallState = 'checking' | 'installed' | 'ios' | 'installable' | 'android-manual' | 'unsupported'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

// El layout del atleta captura beforeinstallprompt apenas carga la página y lo
// guarda acá (window.__bloxInstallPrompt), porque el evento dispara mucho antes
// de que este componente monte (la app del alumno carga auth/perfil async).
function getStoredPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === 'undefined') return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((window as any).__bloxInstallPrompt as BeforeInstallPromptEvent) ?? null
}

export function PwaInstallPrompt({
  persistKey,
  hideInstalled = false,
}: {
  /** Si se pasa, el dismiss se guarda en localStorage con esta clave (no vuelve a aparecer). */
  persistKey?: string
  /** Si es true, no muestra el estado "ya instalado" (útil en la home para no hacer ruido). */
  hideInstalled?: boolean
} = {}) {
  const [state, setState] = useState<InstallState>('checking')
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (persistKey && localStorage.getItem(persistKey) === '1') {
      setDismissed(true)
    }
  }, [persistKey])

  function handleDismiss() {
    setDismissed(true)
    if (persistKey) {
      try { localStorage.setItem(persistKey, '1') } catch { /* noop */ }
    }
  }

  useEffect(() => {
    // Ya instalado como PWA (standalone)
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    ) {
      setState('installed')
      return
    }

    // iOS Safari (no soporta beforeinstallprompt)
    const ua = window.navigator.userAgent
    const isIOS = /iphone|ipad|ipod/i.test(ua)
    if (isIOS) {
      setState('ios')
      return
    }

    // ¿El evento ya fue capturado por el layout antes de montar?
    const stored = getStoredPrompt()
    if (stored) {
      setPrompt(stored)
      setState('installable')
      return
    }

    // Por si dispara después de montar (o el layout lo avisa por evento custom)
    const handler = (e: Event) => {
      e.preventDefault()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(window as any).__bloxInstallPrompt = e
      setPrompt(e as BeforeInstallPromptEvent)
      setState('installable')
    }
    const onAvailable = () => {
      const p = getStoredPrompt()
      if (p) { setPrompt(p); setState('installable') }
    }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('blox:installable', onAvailable)

    // Fallback: si Chrome no dispara el auto-prompt, en Android igual mostramos
    // instrucciones manuales (el manifest ya es instalable). En desktop, ocultar.
    const isAndroid = /android/i.test(ua)
    const timeout = setTimeout(() => {
      setState((s) => s === 'checking' ? (isAndroid ? 'android-manual' : 'unsupported') : s)
    }, 2500)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('blox:installable', onAvailable)
      clearTimeout(timeout)
    }
  }, [])

  async function handleInstall() {
    const p = prompt ?? getStoredPrompt()
    if (!p) { setState('android-manual'); return }
    await p.prompt()
    const { outcome } = await p.userChoice
    if (outcome === 'accepted') setState('installed')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(window as any).__bloxInstallPrompt = null
    setPrompt(null)
  }

  if (dismissed || state === 'checking' || state === 'unsupported') return null

  if (state === 'installed') {
    if (hideInstalled) return null
    return (
      <div
        className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
        style={{ background: 'linear-gradient(135deg, var(--app-accent-soft), var(--app-accent-soft-2))', border: '1px solid #c8eeda' }}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'var(--app-accent-soft-2)' }}>
          <IconCircleCheck className="size-5 text-(color:--app-accent-fg)" stroke={1.75} />
        </div>
        <div>
          <p className="text-[13px] font-bold text-(color:--app-accent-strong-text)">BLOX instalado</p>
          <p className="text-[11px] text-(color:--app-accent-fg)/70">La app está en tu pantalla de inicio</p>
        </div>
      </div>
    )
  }

  if (state === 'ios') {
    // iOS no soporta start_url del manifest — instalar redirige a la home en lugar
    // de la URL del atleta. Ocultamos el prompt hasta resolver el scope del manifest.
    return null
  }

  if (state === 'android-manual') {
    return (
      <div className="relative rounded-2xl border border-(color:--app-border) bg-(--app-surface) px-4 py-4">
        <button
          onClick={handleDismiss}
          className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full text-(color:--app-text-faint) hover:bg-(--app-surface-3)"
        >
          <X className="size-3.5" />
        </button>
        <div className="flex items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-xl"
            style={{ background: 'var(--app-accent-soft)' }}
          >
            <IconDeviceMobileDown className="size-5 text-(color:--app-accent-fg)" stroke={1.75} />
          </div>
          <div className="min-w-0 pr-4">
            <p className="text-[13px] font-bold text-(color:--app-text)">Instalá BLOX en tu celular</p>
            <p className="mt-1 text-[12px] leading-relaxed text-(color:--app-text-muted)">
              Tocá el menú{' '}
              <span className="inline-flex items-center gap-0.5 font-semibold text-(color:--app-text)">
                <MoreVertical className="inline size-3" /> arriba a la derecha
              </span>
              {' '}y elegí{' '}
              <span className="font-semibold text-(color:--app-text)">"Instalar app"</span> o{' '}
              <span className="font-semibold text-(color:--app-text)">"Agregar a la pantalla principal"</span>.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (state === 'installable') {
    return (
      <div
        className="relative flex items-center gap-3 rounded-2xl border border-[#c8eeda] px-4 py-4"
        style={{ background: 'linear-gradient(135deg, var(--app-accent-soft), var(--app-accent-soft-2))' }}
      >
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'linear-gradient(135deg, var(--app-accent), #3a8b60)' }}
        >
          <Download className="size-5 text-white" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-(color:--app-accent-strong-text)">Instalá BLOX en tu celular</p>
          <p className="text-[11px] text-(color:--app-accent-fg)/70">Acceso rápido sin abrir el navegador</p>
        </div>
        <button
          onClick={handleInstall}
          className="shrink-0 rounded-lg bg-(--app-accent) px-3 py-1.5 text-[11px] font-bold text-(--app-on-accent) transition-opacity active:opacity-80"
        >
          Instalar
        </button>
        {persistKey && (
          <button
            onClick={handleDismiss}
            aria-label="Cerrar"
            className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-faint) shadow-sm hover:text-(color:--app-text-muted)"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    )
  }

  return null
}
