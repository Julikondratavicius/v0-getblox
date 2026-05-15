'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CreditCard, Dumbbell, FileText, Gift, LayoutGrid, MessageCircle, Users, type LucideIcon } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { cn } from '@/lib/utils'

type NavItem = { href: string; label: string; icon: LucideIcon }

const MAIN_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/clientes',  label: 'Mis clientes',   icon: Users },
  { href: '/blox/admin/mensajes',  label: 'Mensajes',       icon: MessageCircle },
  { href: '/blox/admin/planes',    label: 'Planes de pago', icon: CreditCard },
  { href: '/blox/admin/dashboard', label: 'Mi negocio',     icon: LayoutGrid },
  { href: '/blox/admin/referidos', label: 'Referidos',      icon: Gift },
]

const LIBRARY_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/rutinas', label: 'Rutinas', icon: FileText },
  { href: '/blox/admin/ejercicios', label: 'Ejercicios', icon: Dumbbell },
]

export function BloxAdminSidebar({
  hideLogo = false,
  onLinkClick,
}: {
  hideLogo?: boolean
  onLinkClick?: () => void
} = {}) {
  const pathname = usePathname()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <aside
      className="flex w-[276px] shrink-0 flex-col self-stretch rounded-2xl bg-white px-6 pb-4 pt-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      aria-label="Navegación principal"
    >
      {!hideLogo && (
        <div className="mb-6 flex h-[74px] items-center px-4">
          <BloxLogoLink href="/blox/admin/clientes" widthPx={80} priority={false} />
        </div>
      )}

      <nav className="flex flex-1 flex-col gap-3">
        <div className="flex flex-col gap-0">
          {MAIN_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                onClick={onLinkClick}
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
                onClick={onLinkClick}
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
      </nav>
    </aside>
  )
}
