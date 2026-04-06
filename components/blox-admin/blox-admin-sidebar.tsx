'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Library, CreditCard, type LucideIcon } from 'lucide-react'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { cn } from '@/lib/utils'

type NavItem = { href: string; label: string; icon: LucideIcon; end?: boolean }

const SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Gestión',
    items: [
      { href: '/blox/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { href: '/blox/admin/clientes', label: 'Mis clientes', icon: Users },
    ],
  },
  {
    label: 'Negocio',
    items: [{ href: '/blox/admin/planes', label: 'Planes de pago', icon: CreditCard }],
  },
  {
    label: 'Biblioteca',
    items: [{ href: '/blox/admin/rutinas', label: 'Rutinas', icon: Library }],
  },
]

export function BloxAdminSidebar() {
  const pathname = usePathname()

  function isActive(href: string, end?: boolean) {
    if (end) return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <aside
      className="flex min-h-screen w-[276px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)]"
      aria-label="Navegación principal"
    >
      <div className="border-b border-[var(--border)] px-5 py-6">
        <p className="text-base font-semibold text-[var(--text-title)]">Blox</p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">Panel del entrenador</p>
      </div>
      <nav className="flex flex-1 flex-col gap-5 p-4">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-off)]">
              {section.label}
            </p>
            <div className="flex flex-col gap-1">
              {section.items.map(({ href, label, icon: Icon, end }) => {
                const active = isActive(href, end)
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-2 rounded-[40px] px-3 py-2.5 text-sm font-semibold transition-colors duration-150',
                      active
                        ? 'bg-[var(--primary-light)] text-[var(--primary)]'
                        : 'text-[var(--text-body)] hover:bg-[var(--bg)] hover:text-[var(--text-title)]',
                    )}
                  >
                    <Icon className="size-4 shrink-0 opacity-85" aria-hidden />
                    {label}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
        <div className="mt-auto border-t border-[var(--border)] pt-3">
          <SignOutButton
            variant="sidebar"
            redirectTo="/blox/admin"
            auth="firebase"
            className="!rounded-[40px] !text-[var(--text-body)] hover:!bg-[var(--bg)] hover:!text-[var(--text-title)]"
          />
        </div>
      </nav>
    </aside>
  )
}
