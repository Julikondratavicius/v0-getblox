'use client'

/**
 * Biblioteca — puerta de entrada mobile a rutinas, plantillas y ejercicios.
 *
 * En desktop esas tres secciones viven sueltas en el sidebar; en mobile la barra
 * de abajo no se banca 7 items, así que entran todas por esta pantalla.
 */

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  IconFileText as FileText,
  IconTemplate as LayoutTemplate,
  IconBarbell as Dumbbell,
  IconChevronRight as ChevronRight,
} from '@tabler/icons-react'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'

export function ClubBibliotecaClient({ slug: slugProp }: { slug?: string }) {
  const params = useParams()
  const slug = slugProp ?? (typeof params?.slug === 'string' ? params.slug : '')
  const { setItems } = useBreadcrumb()

  React.useEffect(() => {
    setItems([{ label: 'Biblioteca' }])
    return () => setItems([])
  }, [setItems])

  const items = [
    {
      key: 'rutinas',
      label: 'Rutinas',
      description: 'Creá y asigná rutinas a tus atletas',
      icon: FileText,
      href: `/club/${slug}/rutinas`,
    },
    {
      key: 'plantillas',
      label: 'Plantillas',
      description: 'Arrancá desde una base y ajustala',
      icon: LayoutTemplate,
      href: `/club/${slug}/plantillas`,
    },
    {
      key: 'ejercicios',
      label: 'Ejercicios',
      description: 'El catálogo con el que armás todo',
      icon: Dumbbell,
      href: `/club/${slug}/ejercicios`,
    },
  ]

  return (
    <>
      <ClubPageHeader title="Biblioteca" subtitle="Rutinas, plantillas y ejercicios del club" />
      <div className="p-5 md:p-6">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.key}
                href={item.href}
                className="group flex items-center gap-4 rounded-2xl border border-[#E7EAE6] bg-white p-4 transition-colors hover:bg-[#FAFBF8]"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
                  <Icon className="size-6 text-[#2a6b4a]" strokeWidth={2} aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-bold text-[#0C0E0C]">{item.label}</h2>
                  <p className="mt-0.5 text-[13px] text-[#667069]">{item.description}</p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-[#8A928C]" strokeWidth={2} aria-hidden />
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}
