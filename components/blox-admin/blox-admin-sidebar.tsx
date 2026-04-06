'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CreditCard, FileText, LayoutGrid, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = { href: string; label: string; icon: LucideIcon }

const NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/clientes', label: 'Mis clientes', icon: Users },
  { href: '/blox/admin/planes', label: 'Planes de pago', icon: CreditCard },
  { href: '/blox/admin/rutinas', label: 'Rutinas', icon: FileText },
  { href: '/blox/admin/dashboard', label: 'Mi negocio', icon: LayoutGrid },
]

export function BloxAdminSidebar() {
  const pathname = usePathname()

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <aside
      className="flex min-h-screen w-[260px] shrink-0 flex-col border-r border-[#edece7] bg-white p-6"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      aria-label="Navegación principal"
    >
      <Link href="/blox/admin/clientes" className="mb-8 flex items-center gap-2.5">
        <Image src="/logo-blox.svg" alt="" width={32} height={32} className="size-8 shrink-0" />
        <span className="text-lg font-semibold lowercase text-[#2a6b4a]">blox</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-[10px] px-4 py-3 text-[15px] font-medium transition-all duration-150',
                active
                  ? 'bg-[#2a6b4a] font-semibold text-white'
                  : 'text-[#8f8e8b] hover:bg-[#fafaf8] hover:text-[#5e5d5c]',
              )}
            >
              <Icon
                className={cn('size-5 shrink-0', active ? 'text-white' : 'text-[#8f8e8b]')}
                strokeWidth={2}
                aria-hidden
              />
              {label}
            </Link>
          )
        })}

        <div className="mt-auto border-t border-[#edece7] pt-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-[10px] px-4 py-3 text-[15px] font-medium text-[#8f8e8b] transition-all duration-150 hover:bg-[#fafaf8] hover:text-[#5e5d5c]"
          >
            ← Volver al sitio
          </Link>
        </div>
      </nav>
    </aside>
  )
}
