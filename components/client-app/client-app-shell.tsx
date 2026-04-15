'use client'

import Link from 'next/link'
import { use } from 'react'
import { usePathname } from 'next/navigation'
import { ClipboardList, History, Home, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'

const FONT: React.CSSProperties = { fontFamily: "'Satoshi', system-ui, sans-serif" }

export function ClientAppShell({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  const { token } = use(params)
  const pathname = usePathname()
  const hiddenNav = pathname.includes('/sesion')

  const NAV = [
    {
      href: `/c/${token}`,
      label: 'Inicio',
      icon: Home,
      match: (p: string) => p === `/c/${token}` || p === `/c/${token}/`,
    },
    {
      href: `/c/${token}/rutina`,
      label: 'Mi rutina',
      icon: ClipboardList,
      match: (p: string) => p.startsWith(`/c/${token}/rutina`),
    },
    {
      href: `/c/${token}/historial`,
      label: 'Historial',
      icon: History,
      match: (p: string) => p.startsWith(`/c/${token}/historial`),
    },
    {
      href: `/c/${token}/perfil`,
      label: 'Perfil',
      icon: UserRound,
      match: (p: string) => p.startsWith(`/c/${token}/perfil`),
    },
  ]

  return (
    <div
      className="relative min-h-screen"
      style={{ background: '#fafaf8', ...FONT }}
    >
      <div className={cn('mx-auto min-h-screen w-full max-w-[430px]', !hiddenNav && 'pb-20')}>
        {children}
      </div>

      {!hiddenNav && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#edece7] bg-white"
          style={{ height: 64 }}
          aria-label="Navegación"
        >
          <ul className="mx-auto flex h-full max-w-[430px] items-stretch justify-around px-2">
            {NAV.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname)
              return (
                <li key={href} className="flex flex-1">
                  <Link
                    href={href}
                    className={cn(
                      'flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                      active ? 'text-[#2a6b4a]' : 'text-[#8f8e8b]',
                    )}
                  >
                    <Icon
                      className="size-6 shrink-0"
                      strokeWidth={active ? 2.25 : 1.75}
                      aria-hidden
                    />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </div>
  )
}
