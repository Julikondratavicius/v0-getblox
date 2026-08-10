'use client'

import Link from 'next/link'
import { IconX as X, IconUsers as Users, IconArrowUpRight as ArrowUpRight } from '@tabler/icons-react'
import { PLAN_META, type Plan } from '@/lib/config/features.config'

/**
 * Modal de tope de alumnos alcanzado.
 *
 * Se muestra cuando un coach intenta agregar un alumno por encima del límite
 * de su plan. Ofrece eliminar uno o subir al plan siguiente.
 */
export function PlanLimitModal({
  open,
  onClose,
  plan,
}: {
  open: boolean
  onClose: () => void
  plan: Plan
}) {
  if (!open) return null

  const meta = PLAN_META[plan] ?? PLAN_META.free
  const nextPlan = meta.next
  const nextMeta = nextPlan ? PLAN_META[nextPlan] : null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center px-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-[360px] overflow-hidden rounded-lg bg-white shadow-xl">
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full text-[#737373] transition-colors hover:bg-[#F5F5F5]"
        >
          <X className="size-4" />
        </button>

        <div className="px-6 pb-2 pt-7 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-lg bg-[#f0f9f4]">
            <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
          </div>
          <p className="text-[18px] font-black text-[#0A0A0A]">Llegaste al tope de tu plan</p>
          <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
            Tu plan <span className="font-semibold text-[#0A0A0A]">{meta.label}</span> permite hasta{' '}
            <span className="font-semibold text-[#0A0A0A]">{meta.maxClients} alumnos</span>.
            {nextMeta
              ? <> Para sumar más, eliminá uno o subí al plan {nextMeta.label}.</>
              : <> Para sumar más, eliminá uno o contactanos.</>}
          </p>
        </div>

        <div className="flex flex-col gap-2 px-6 pb-6 pt-4">
          {nextMeta ? (
            <Link
              href={`/blox/admin/perfil?upgrade=${nextPlan}`}
              onClick={onClose}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              Subir al plan {nextMeta.label}
              <ArrowUpRight className="size-4" strokeWidth={2.5} />
            </Link>
          ) : (
            <a
              href="mailto:getbloxapp@gmail.com"
              onClick={onClose}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              Contactar a soporte
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 w-full items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#F5F5F5]"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  )
}
