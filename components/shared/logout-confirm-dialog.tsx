'use client'

import * as React from 'react'
import { IconLoader2 as Loader2, IconLogout as LogOut } from '@tabler/icons-react'
const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

export function LogoutConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  context = 'panel',
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: () => Promise<void>
  context?: 'coach' | 'club' | 'panel'
}) {
  const [loading, setLoading] = React.useState(false)

  async function handleConfirm() {
    setLoading(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  const description =
    context === 'club'
      ? 'Vas a salir del panel de clubes en este dispositivo.'
      : context === 'coach'
      ? 'Vas a salir de tu panel como coach en este dispositivo.'
      : 'Vas a salir del panel en este dispositivo.'

  return (
    // Backdrop
    // pointer-events-auto: al abrirse desde un DropdownMenu de Radix, el body
    // queda con `pointer-events: none` durante el cierre del menú y se comía el
    // primer click (había que clickear dos veces). Reactivamos los eventos en
    // el overlay para que el primer click ya funcione.
    <div
      role="presentation"
      className="pointer-events-auto fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(12,20,14,0.55)', backdropFilter: 'blur(2px)' }}
      onClick={() => { if (!loading) onOpenChange(false) }}
    >
      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-title"
        aria-describedby="logout-desc"
        className="w-full max-w-[340px] overflow-hidden rounded-[20px] bg-white"
        style={{
          ...FONT,
          boxShadow: '0 32px 80px rgba(12,30,20,0.30), 0 8px 24px rgba(12,30,20,0.14)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Body */}
        <div className="flex flex-col items-center gap-4 px-6 pb-2 pt-8 text-center">
          {/* Icon */}
          <div
            className="flex size-[52px] items-center justify-center rounded-2xl"
            style={{ background: '#edf7f1' }}
          >
            <LogOut className="size-[22px] text-[#2a6b4a]" strokeWidth={2} aria-hidden />
          </div>

          {/* Text */}
          <div className="space-y-1.5">
            <h2 id="logout-title" className="text-[21px] font-black leading-tight tracking-[-0.3px] text-[#0A0A0A]">
              ¿Cerrar sesión?
            </h2>
            <p id="logout-desc" className="text-[14px] leading-[1.45] text-[#525252]">
              {description}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-6 mt-6 h-px bg-[#E5E5E5]" />

        {/* Actions — el CTA primario (Cerrar sesión) domina en tamaño y peso
            visual sobre el secundario (Cancelar). */}
        <div className="flex items-stretch gap-2.5 px-6 pb-6 pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="h-12 flex-[2] cursor-pointer rounded-xl border border-[#e5e4e0] bg-[#FAFAFA] text-[15px] font-bold text-[#525252] transition-colors hover:bg-[#E5E5E5] hover:text-[#0A0A0A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleConfirm()}
            className="flex h-12 flex-[3] cursor-pointer items-center justify-center rounded-xl bg-[var(--color-mint)] text-[15px] font-bold text-[var(--color-on-mint)] transition-colors hover:bg-[var(--color-mint-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? <Loader2 className="size-4 animate-spin" aria-hidden />
              : 'Cerrar sesión'}
          </button>
        </div>
      </div>
    </div>
  )
}
