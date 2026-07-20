'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconClipboardList as ClipboardList, IconBarbell as Dumbbell, IconFlame as Flame, IconUser as UserRound } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/blox/app/hoy',      label: 'Hoy',      icon: Flame,         match: (p: string) => p.startsWith('/blox/app/hoy') || p.startsWith('/blox/app/leaderboard') },
  { href: '/blox/app/rutina',   label: 'Rutinas',  icon: ClipboardList, match: (p: string) => p.startsWith('/blox/app/rutina') },
  { href: '/blox/app/historial', label: 'Sesiones', icon: Dumbbell,      match: (p: string) => p.startsWith('/blox/app/historial') },
  { href: '/blox/app/perfil',   label: 'Perfil',   icon: UserRound,     match: (p: string) => p.startsWith('/blox/app/perfil') },
]

export function BloxAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const hideNav = pathname.startsWith('/blox/app/sesion')

  return (
    <div className="blox-app relative min-h-[100dvh]">
      <div
        className="mx-auto min-h-[100dvh] w-full max-w-[390px]"
        style={!hideNav ? { paddingBottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' } : undefined}
      >
        {children}
      </div>

      {!hideNav && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E7EAE6] bg-white"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          aria-label="Navegación principal"
        >
          <ul className="mx-auto flex h-16 max-w-[390px] items-stretch justify-around px-2">
            {NAV.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname)
              return (
                <li key={href} className="flex flex-1">
                  <Link
                    href={href}
                    className={cn(
                      'flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                      active ? 'text-[#2a6b4a]' : 'text-[#667069]',
                    )}
                  >
                    <Icon className="size-6 shrink-0" strokeWidth={active ? 2.25 : 2} aria-hidden />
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
