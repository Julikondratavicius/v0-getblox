'use client'

/**
 * Guarda de cambios sin guardar.
 *
 * En el App Router no hay forma nativa de interceptar una navegación del cliente,
 * así que se escucha el click en fase de captura y se frena antes de que el Link
 * haga lo suyo. Cubre todo lo que navega con <a>: sidebar, breadcrumbs, topbar.
 *
 * Lo que NO cubre, a propósito: cerrar la pestaña. Ahí el navegador solo permite
 * un cartel genérico que no se puede redactar, y no vale la pena.
 *
 * Para navegaciones propias de la pantalla (un botón que hace router.push) está
 * `guard(fn)`, que envuelve la acción con la misma pregunta.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'

export function useUnsavedChanges(dirty: boolean) {
  const router = useRouter()
  // La acción que el usuario quiso hacer y quedó en pausa esperando su decisión.
  const [pending, setPending] = React.useState<(() => void) | null>(null)

  React.useEffect(() => {
    if (!dirty) return

    function onClick(event: MouseEvent) {
      // Respetar los gestos de "abrir en otra pestaña": ahí no se pierde nada.
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const anchor = (event.target as HTMLElement | null)?.closest?.('a')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#')) return
      if (anchor.target && anchor.target !== '_self') return

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname) return

      event.preventDefault()
      event.stopPropagation()
      setPending(() => () => router.push(url.pathname + url.search))
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty, router])

  /** Envuelve una acción propia de la pantalla con la misma pregunta. */
  const guard = React.useCallback((action: () => void) => {
    if (!dirty) { action(); return }
    setPending(() => action)
  }, [dirty])

  const keepEditing = React.useCallback(() => setPending(null), [])

  const discard = React.useCallback(() => {
    const action = pending
    setPending(null)
    action?.()
  }, [pending])

  return { blocked: pending !== null, guard, keepEditing, discard }
}

/**
 * Diálogo de salida.
 *
 * Sin `onSave` es la versión clásica: seguir editando / descartar.
 * Con `onSave` la salida útil pasa a ser guardar — "Guardar cambios" primario y
 * "Salir sin guardar" como texto —, que es lo que corresponde cuando la pantalla
 * puede guardar sola sin mandarte a ningún lado. Cancelar = Escape o tocar afuera.
 */
export function UnsavedChangesDialog({
  open,
  title,
  message,
  onKeepEditing,
  onDiscard,
  onSave,
  saving = false,
}: {
  open: boolean
  title: string
  message: string
  onKeepEditing: () => void
  onDiscard: () => void
  onSave?: () => void
  saving?: boolean
}) {
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onKeepEditing() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onKeepEditing])

  if (!open) return null

  return (
    <div
      role="presentation"
      onClick={() => { if (!saving) onKeepEditing() }}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-2xl bg-white p-5 sm:max-w-md sm:rounded-2xl"
      >
        <p className="text-[17px] font-black text-[#0A0A0A]">{title}</p>
        <p className="mt-2 text-[13px] leading-5 text-[#525252]">{message}</p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSave ?? onKeepEditing}
            disabled={saving}
            aria-busy={saving}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-wait disabled:opacity-70"
          >
            {onSave ? (saving ? 'Guardando…' : 'Guardar cambios') : 'Seguir editando'}
          </button>
          <button
            type="button"
            onClick={onDiscard}
            disabled={saving}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg text-[14px] font-bold text-[#B42318] transition-colors hover:bg-[#fdf0f0] disabled:opacity-50"
          >
            {onSave ? 'Salir sin guardar' : 'Descartar cambios'}
          </button>
        </div>
      </div>
    </div>
  )
}
