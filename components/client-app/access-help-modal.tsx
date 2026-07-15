'use client'

/**
 * AccessHelpModal — modal NO bloqueante que se muestra cuando alguien intenta
 * crear cuenta con un DNI que no figura en BLOX. No corta el flujo: se puede
 * cerrar y seguir intentando con otro documento.
 *
 * El botón de soporte abre el mail a getbloxapp@gmail.com con asunto fijo.
 */

import { IconX as X, IconLifebuoy as LifeBuoy, IconMail as Mail } from '@tabler/icons-react'

const SUPPORT_EMAIL = 'getbloxapp@gmail.com'
const SUPPORT_SUBJECT = 'Tengo problemas para ingresar a mi cuenta'

const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

export function AccessHelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(SUPPORT_SUBJECT)}`

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[300] flex items-end justify-center p-4 sm:items-center"
      style={{ background: 'rgba(6,14,10,0.6)', ...FONT }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="access-help-title"
        className="w-full max-w-[380px] rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f0f9f4]">
            <LifeBuoy className="size-5 text-[#2a6b4a]" strokeWidth={2} />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#F4F7F3] hover:text-[#0C0E0C]"
          >
            <X className="size-4" />
          </button>
        </div>

        <h2 id="access-help-title" className="mt-4 text-[18px] font-black text-[#0C0E0C]">
          No pudimos verificar tu documento
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
          Revisá los datos ingresados o contactate con la persona que te compartió esta app para
          poder ingresar. Si ya tenés cuenta, probá recuperando tu contraseña.
        </p>

        <a
          href={mailto}
          className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95"
        >
          <Mail className="size-4" strokeWidth={2} />
          Hablar con soporte
        </a>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 h-11 w-full cursor-pointer rounded-xl text-[13px] font-bold text-[#667069] transition-colors hover:bg-[#F4F7F3]"
        >
          Volver
        </button>
      </div>
    </div>
  )
}
