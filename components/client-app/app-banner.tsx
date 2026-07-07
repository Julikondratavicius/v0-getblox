'use client'

import { useEffect, useState } from 'react'
import { IconDeviceMobile as Smartphone } from '@tabler/icons-react'
type Props = { token: string }

/**
 * Banner que aparece solo en mobile invitando a abrir la app nativa.
 * Usa el esquema blox://c/[token] para deep linking.
 * Si la app no está instalada, el enlace simplemente no hace nada.
 */
export function AppBanner({ token }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Solo mostrar en mobile
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    if (isMobile) setVisible(true)
  }, [])

  if (!visible) return null

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-(color:--app-accent)/20 bg-(--app-accent-soft) px-4 py-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--app-accent)">
          <Smartphone className="size-4 text-(--app-on-accent)" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-(color:--app-text)">¿Tenés la app Blox?</p>
          <p className="text-[12px] text-(color:--app-text-muted)">Mejor experiencia de entrenamiento</p>
        </div>
      </div>
      <a
        href={`blox://c/${token}`}
        className="shrink-0 rounded-xl px-4 py-2 text-[13px] font-bold text-(color:--app-btn-fg)"
        style={{ background: 'var(--app-btn)' }}
      >
        Abrir →
      </a>
    </div>
  )
}
