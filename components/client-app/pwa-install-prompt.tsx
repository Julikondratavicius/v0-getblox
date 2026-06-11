'use client'

import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

type InstallState = 'checking' | 'installed' | 'ios' | 'installable' | 'unsupported'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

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
    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent)
    const isSafari = /safari/i.test(window.navigator.userAgent) && !/chrome/i.test(window.navigator.userAgent)
    if (isIOS) {
      setState('ios')
      return
    }

    // Android/Chrome: esperar el evento
    const handler = (e: Event) => {
      e.preventDefault()
      setPrompt(e as BeforeInstallPromptEvent)
      setState('installable')
    }
    window.addEventListener('beforeinstallprompt', handler)

    // Si el evento ya fue capturado antes de este efecto
    const timeout = setTimeout(() => {
      setState((s) => s === 'checking' ? 'unsupported' : s)
    }, 2000)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      clearTimeout(timeout)
    }
  }, [])

  async function handleInstall() {
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setState('installed')
    setPrompt(null)
  }

  if (dismissed || state === 'checking' || state === 'unsupported') return null

  if (state === 'installed') {
    if (hideInstalled) return null
    return (
      <div
        className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
        style={{ background: 'linear-gradient(135deg, #f0f9f4, #e6f7ee)', border: '1px solid #c8eeda' }}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[18px]"
          style={{ background: '#dcf5e8' }}>
          ✅
        </div>
        <div>
          <p className="text-[13px] font-bold text-[#1f5233]">BLOX instalado</p>
          <p className="text-[11px] text-[#2a6b4a]/70">La app está en tu pantalla de inicio</p>
        </div>
      </div>
    )
  }

  if (state === 'ios') {
    return (
      <div className="relative rounded-2xl border border-[#edece7] bg-white px-4 py-4">
        <button
          onClick={handleDismiss}
          className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full text-[#c1c0bb] hover:bg-[#f5f5f3]"
        >
          <X className="size-3.5" />
        </button>
        <div className="flex items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-[18px]"
            style={{ background: '#f0f9f4' }}
          >
            📲
          </div>
          <div className="min-w-0 pr-4">
            <p className="text-[13px] font-bold text-[#302f2b]">Instalá BLOX en tu iPhone</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#8f8e8b]">
              Tocá{' '}
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#302f2b]">
                <Share className="inline size-3" />
                {' '}Compartir
              </span>
              {' '}en Safari y elegí{' '}
              <span className="font-semibold text-[#302f2b]">"Agregar a pantalla de inicio"</span>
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
        style={{ background: 'linear-gradient(135deg, #f0f9f4, #e6f7ee)' }}
      >
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
        >
          <Download className="size-5 text-white" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#1f5233]">Instalá BLOX en tu celular</p>
          <p className="text-[11px] text-[#2a6b4a]/70">Acceso rápido sin abrir el navegador</p>
        </div>
        <button
          onClick={handleInstall}
          className="shrink-0 rounded-lg bg-[#2a6b4a] px-3 py-1.5 text-[11px] font-bold text-white transition-opacity active:opacity-80"
        >
          Instalar
        </button>
        {persistKey && (
          <button
            onClick={handleDismiss}
            aria-label="Cerrar"
            className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border border-[#edece7] bg-white text-[#c1c0bb] shadow-sm hover:text-[#8f8e8b]"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    )
  }

  return null
}
