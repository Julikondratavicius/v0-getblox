'use client'

/**
 * HQ — Copiar al portapapeles.
 *
 * Cada lista accionable (cuentas en riesgo, atletas que nunca arrancaron)
 * termina en un botón que deja los contactos listos para pegar donde haga
 * falta. Sin modales del navegador: el propio botón confirma.
 */

import { useState } from 'react'

export function HqCopy({ text, label, count }: { text: string; label: string; count?: number }) {
  const [done, setDone] = useState(false)

  if (!text.trim()) return null

  return (
    <button
      type="button"
      className="hq-toggle"
      data-on={done}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 2000)
        } catch {
          setDone(false)
        }
      }}
    >
      {done ? 'Copiado' : label}
      {typeof count === 'number' && !done ? ` (${count})` : ''}
    </button>
  )
}
