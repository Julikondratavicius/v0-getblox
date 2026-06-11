'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Users, MessageCircle, FileText, Flame, LayoutGrid, UserRound } from 'lucide-react'
import { useFeatures } from '@/hooks/useFeatures'
import type { FeatureFlags } from '@/lib/config/features.config'

type BottomNavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  featureKey?: keyof FeatureFlags
}

const NAV_ITEMS: BottomNavItem[] = [
  { href: '/blox/admin/clientes',  label: 'Clientes', icon: Users },
  { href: '/blox/admin/wods',      label: 'WODs',     icon: Flame,      featureKey: 'wods' },
  { href: '/blox/admin/rutinas',   label: 'Rutinas',  icon: FileText,   featureKey: 'rutinas' },
  { href: '/blox/admin/dashboard', label: 'Negocio',  icon: LayoutGrid, featureKey: 'miNegocio' },
  { href: '/blox/admin/perfil',    label: 'Perfil',   icon: UserRound },
]

export function BloxAdminBottomNav() {
  const pathname = usePathname()
  const features = useFeatures()

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.featureKey || features[item.featureKey],
  )

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch lg:hidden"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        background: 'rgba(255,255,255,0.96)',
        backdropFilter: 'blur(20px) saturate(1.8)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.8)',
        borderTop: '1px solid rgba(0,0,0,0.06)',
        fontFamily: "'Satoshi', system-ui, sans-serif",
      }}
    >
      {visibleItems.map(({ href, label, icon: Icon }) => {
        const active = isActive(href)
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-1 flex-col items-center gap-0.5 pb-2 pt-2 transition-all active:scale-90"
          >
            <div
              className={`flex size-10 items-center justify-center rounded-[14px] transition-all duration-200 ${
                active ? 'bg-[#f0f9f4]' : ''
              }`}
            >
              <Icon
                className={`size-[22px] transition-colors duration-200 ${
                  active ? 'text-[#2a6b4a]' : 'text-[#c1c0bb]'
                }`}
                strokeWidth={active ? 2.5 : 1.75}
              />
            </div>
            <span
              className={`text-[10px] font-bold leading-none transition-colors duration-200 ${
                active ? 'text-[#2a6b4a]' : 'text-[#c1c0bb]'
              }`}
            >
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
