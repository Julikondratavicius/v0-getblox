'use client'

import { Camera, ChevronDown, ExternalLink, User, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCoach } from '@/components/blox-admin/coach-context'

/**
 * Placeholders until Supabase: valores con {{}} siguen el diseño Figma (node 97:3673).
 * Sustituir por fetch de perfil del admin cuando exista la fuente.
 */
export const BLOX_ADMIN_PROFILE_PLACEHOLDERS = {
  personalTrainerName: '{{Personal_trainer_Name}}',
  personalTrainerEmail: '{{Personal_trainer_email}}',
  firstName: '{{María}}',
  lastName: '{{González}}',
  documentType: '{{DNI}}',
  documentNumber: '{{45.789.123}}',
  birthDate: '{{19/04/1997}}',
  phone: '{{000-000-0000}}',
  gender: '{{Femenino}}',
} as const

function FloatingReadonlyField({
  label,
  value,
  showChevron,
  className,
}: {
  label: string
  value: string
  showChevron?: boolean
  className?: string
}) {
  return (
    <div className={cn('relative min-h-[74px]', className)}>
      <div className="relative rounded-xl border border-[#edece7] bg-white px-4 pb-3 pt-[22px]">
        <span className="absolute left-3 top-0 -translate-y-1/2 bg-white px-1 text-[13px] font-medium leading-4 text-[#c1c0bb]">
          {label}
        </span>
        <div className="flex min-h-[24px] items-center justify-between gap-2">
          <p className="truncate text-[17px] font-medium leading-6 text-[#c1c0bb]">{value}</p>
          {showChevron ? <ChevronDown className="size-5 shrink-0 text-[#8f8e8b]" aria-hidden /> : null}
        </div>
      </div>
    </div>
  )
}

export function BloxAdminPerfilClient() {
  const { email } = useCoach()
  const p = { ...BLOX_ADMIN_PROFILE_PLACEHOLDERS, personalTrainerEmail: email || BLOX_ADMIN_PROFILE_PLACEHOLDERS.personalTrainerEmail }

  return (
    <div
      className="flex flex-col gap-6 px-6 py-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium leading-normal text-[#302f2b]">Perfil</h1>
      </div>

      <div className="rounded-xl border border-[#edece7] bg-white px-[25px] py-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative size-20 shrink-0">
              <div
                className="flex size-20 items-end justify-center overflow-hidden rounded-full"
                style={{ background: '#f4f9f4' }}
              >
                <UserRound className="mb-1 size-16 text-[#2a6b4a]" strokeWidth={1.75} aria-hidden />
              </div>
              <div
                className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-2xl bg-white shadow-[0px_2px_2px_0px_rgba(70,76,74,0.04)]"
                aria-hidden
              >
                <Camera className="size-5 text-[#5e5d5c]" strokeWidth={2} />
              </div>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[17px] font-medium leading-[22px] text-[#5e5d5c]">
                {p.personalTrainerName}
              </p>
              <p className="truncate text-[15px] font-medium leading-5 text-[#8f8e8b]">
                {p.personalTrainerEmail}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#edece7]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edeeee] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <User className="size-5 shrink-0 text-[#302f2b]" strokeWidth={2} aria-hidden />
            <span className="text-[17px] font-bold leading-[22px] text-[#302f2b]">
              Información personal
            </span>
            <span className="rounded-md bg-[#faf9f6] px-2 py-1 text-[11px] font-medium leading-4 text-[#6e7374]">
              Solo lectura
            </span>
          </div>
        </div>

        <div className="px-6 py-2 pb-4">
          <div className="flex flex-col gap-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingReadonlyField label="Nombre/s" value={p.firstName} />
              <FloatingReadonlyField label="Apellido/s" value={p.lastName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingReadonlyField label="Tipo de documento" value={p.documentType} showChevron />
              <FloatingReadonlyField label="Número de documento" value={p.documentNumber} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingReadonlyField label="Email" value={p.personalTrainerEmail} />
              <FloatingReadonlyField label="Fecha de nacimiento" value={p.birthDate} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingReadonlyField label="Número de teléfono" value={p.phone} />
              <FloatingReadonlyField label="Género" value={p.gender} showChevron />
            </div>
          </div>
        </div>

        <div className="border-t border-[#edece7] p-6 pt-2">
          <div className="flex flex-col gap-4 rounded-xl border border-[#edeeee] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[551px] text-[15px] font-medium leading-5 text-[#302f2b]">
              Para modificar esta información, comunicate con Soporte.
            </p>
            <a
              href="mailto:hola@getblox.io?subject=Soporte%20Blox%20Admin%20-%20cambio%20de%20datos%20personales"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2a6b4a] px-6 py-3 text-[15px] font-bold leading-[22px] text-[#faf9f6] transition-opacity hover:opacity-95"
            >
              <ExternalLink className="size-6 shrink-0" strokeWidth={2} aria-hidden />
              Contactar a soporte
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
