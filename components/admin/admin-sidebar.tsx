'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconLayoutDashboard as LayoutDashboard, IconUsers as Users, IconBooks as Library } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/clientes', label: 'Clientes', icon: Users },
  { href: '/admin/biblioteca', label: 'Biblioteca de Rutinas', icon: Library },
] as const

export function AdminSidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex min-h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-5">
        <p className="font-[family-name:var(--font-general-sans)] text-sm font-semibold text-slate-900">
          Blox
        </p>
        <p className="text-xs text-slate-500">Panel del entrenador</p>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-3" aria-label="Administración">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active =
            href === '/admin'
              ? pathname === '/admin'
              : pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon className="size-4 shrink-0 opacity-80" aria-hidden />
              {label}
            </Link>
          )
        })}
        <div className="mt-auto border-t border-slate-200 pt-3">
          <Link
            href="/"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            ← Volver al sitio
          </Link>
        </div>
      </nav>
    </aside>
  )
}
