'use client'

/**
 * "Ya tenés la app instalada."
 *
 * Detecta que esta misma PWA está instalada en el dispositivo y que igual se
 * está mirando desde una pestaña del navegador — el caso típico de un link
 * compartido por WhatsApp.
 *
 * IMPORTANTE, para no volver a prometer lo que la plataforma no da: la web
 * **no tiene** una API para saltar desde una pestaña a la PWA instalada. No
 * existe `abrirMiApp()`. Lo único que se puede hacer honestamente es
 * detectarlo y decirle al atleta que entre por el ícono. Un botón que
 * pretendiera hacer el salto sería como el viejo banner `blox://`, que
 * apuntaba a una app nativa inexistente y no hacía nada al tocarlo.
 *
 * Lo que SÍ resuelve el problema de fondo (una pestaña nueva por cada link)
 * es `launch_handler: navigate-existing` en el manifest: cuando el sistema
 * abre la app, reusa la ventana que ya estaba en vez de apilar otra.
 *
 * `getInstalledRelatedApps()` hoy responde en Chrome/Android; en iOS no
 * existe, así que ahí este componente simplemente no se muestra.
 */

import { useEffect, useState } from 'react'
import { IconDeviceMobileCheck as DeviceCheck, IconX as X } from '@tabler/icons-react'

type RelatedApp = { id?: string; platform?: string; url?: string }
type NavigatorWithRelated = Navigator & {
  getInstalledRelatedApps?: () => Promise<RelatedApp[]>
  standalone?: boolean
}

const DISMISS_KEY = 'blox_open_in_app_dismissed'

export function OpenInApp() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let alive = true

    async function check() {
      try {
        if (localStorage.getItem(DISMISS_KEY) === '1') return
      } catch { /* storage bloqueado: seguimos */ }

      const nav = window.navigator as NavigatorWithRelated

      // Ya estamos DENTRO de la app instalada: no hay nada que sugerir.
      if (
        window.matchMedia('(display-mode: standalone)').matches ||
        nav.standalone === true
      ) return

      if (typeof nav.getInstalledRelatedApps !== 'function') return

      try {
        const apps = await nav.getInstalledRelatedApps()
        if (!alive) return
        if (apps.some((a) => a.platform === 'webapp')) setShow(true)
      } catch {
        // No soportado o sin permiso: no se muestra nada.
      }
    }

    void check()
    return () => { alive = false }
  }, [])

  if (!show) return null

  function dismiss() {
    setShow(false)
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* noop */ }
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-(--app-accent-soft) text-(color:--app-accent-fg)">
        <DeviceCheck className="size-[18px]" stroke={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold leading-tight text-(color:--app-text)">
          Ya tenés Blox instalada
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-(color:--app-text-muted)">
          Abrila desde el ícono de tu pantalla de inicio y evitás acumular pestañas.
        </p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="No mostrar de nuevo"
        className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-(color:--app-text-faint) transition-colors active:bg-(--app-surface-3)"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
