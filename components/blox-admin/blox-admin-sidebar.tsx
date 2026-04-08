'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CreditCard, Dumbbell, FileText, LayoutGrid, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = { href: string; label: string; icon: LucideIcon }

const MAIN_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/clientes', label: 'Mis clientes', icon: Users },
  { href: '/blox/admin/planes', label: 'Planes de pago', icon: CreditCard },
  { href: '/blox/admin/dashboard', label: 'Mi negocio', icon: LayoutGrid },
]

const LIBRARY_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/rutinas', label: 'Rutinas', icon: FileText },
  { href: '/blox/admin/ejercicios', label: 'Ejercicios', icon: Dumbbell },
]

export function BloxAdminSidebar() {
  const pathname = usePathname()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <aside
      className="flex w-[276px] shrink-0 flex-col self-stretch rounded-2xl border border-[#edece7] bg-white px-6 pb-4 pt-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      aria-label="Navegación principal"
    >
      <Link href="/blox/admin/clientes" className="mb-6 flex h-[74px] items-center gap-3 px-4">
        <Image src="/logo-blox.svg" alt="" width={38} height={38} className="size-[38px] shrink-0" />
        <span className="text-base font-semibold lowercase leading-none text-[#2a6b4a]">blox</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-0">
          {MAIN_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex h-12 w-full items-center gap-3 px-4 py-3 text-base font-medium transition-all duration-150',
                  active
                    ? 'rounded-full bg-[#2a6b4a] font-medium text-[#faf9f6]'
                    : 'rounded-full text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
                )}
              >
                <Icon
                  className={cn('size-6 shrink-0', active ? 'text-[#faf9f6]' : 'text-[#c1c0bb]')}
                  strokeWidth={2}
                  aria-hidden
                />
                {label}
              </Link>
            )
          })}
        </div>

        <div className="px-4 pt-2">
          <p className="text-xs font-medium text-[#c1c0bb]">Biblioteca</p>
        </div>
        <div className="flex flex-col gap-0">
          {LIBRARY_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex h-12 w-full items-center gap-3 px-4 py-3 text-base font-medium transition-all duration-150',
                  active
                    ? 'rounded-full bg-[#2a6b4a] font-medium text-[#faf9f6]'
                    : 'rounded-full text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
                )}
              >
                <Icon
                  className={cn('size-6 shrink-0', active ? 'text-[#faf9f6]' : 'text-[#c1c0bb]')}
                  strokeWidth={2}
                  aria-hidden
                />
                {label}
              </Link>
            )
          })}
        </div>

        <div className="mt-auto border-t border-[#edece7] pt-4">
          <Link
            href="/"
            className="flex h-12 items-center gap-3 rounded-full px-4 py-3 text-base font-medium text-[#c1c0bb] transition-colors hover:bg-[#fafaf8] hover:text-[#8f8e8b]"
          >
            ← Volver al sitio
          </Link>
        </div>
      </nav>
    </aside>
  )
}
