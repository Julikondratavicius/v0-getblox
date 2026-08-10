'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconUsers as Users, IconMessageCircle as MessageCircle, IconFileText as FileText, IconFlame as Flame, IconLayoutGrid as LayoutGrid, IconUser as UserRound, IconLock as Lock } from '@tabler/icons-react'
import { useFeatures } from '@/hooks/useFeatures'
import { isUpsellableFeature, type FeatureFlags } from '@/lib/config/features.config'

type BottomNavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  featureKey?: keyof FeatureFlags
}

const NAV_ITEMS: BottomNavItem[] = [
  { href: '/blox/admin/dashboard', label: 'Inicio',   icon: LayoutGrid, featureKey: 'miNegocio' },
  { href: '/blox/admin/clientes',  label: 'Atletas',  icon: Users },
  { href: '/blox/admin/rutinas',   label: 'Rutinas',  icon: FileText,   featureKey: 'rutinas' },
  { href: '/blox/admin/mensajes',  label: 'Chats',    icon: MessageCircle, featureKey: 'mensajes' },
  { href: '/blox/admin/wods',      label: 'WODs',     icon: Flame,      featureKey: 'wods' },
  { href: '/blox/admin/perfil',    label: 'Perfil',   icon: UserRound },
]

export function BloxAdminBottomNav() {
  const pathname = usePathname()
  const features = useFeatures()

  // Muestra: items sin gate + los que el coach tiene + los bloqueados-ofrecibles.
  // Oculta las features globalmente apagadas.
  const visibleItems = NAV_ITEMS
    .map((it) => ({ ...it, locked: !!it.featureKey && !features[it.featureKey] }))
    .filter((it) => {
      if (!it.featureKey) return true
      if (features[it.featureKey]) return true
      return isUpsellableFeature(it.featureKey, features[it.featureKey])
    })
    // La barra mobile conserva cinco destinos. Cuando Chats está habilitado
    // (hoy sólo para superadmin), prioriza comunicación sobre WODs.
    .filter((it) => it.href !== '/blox/admin/wods' || !features.mensajes)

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
        fontFamily: "var(--font-dm-sans), system-ui, sans-serif",
      }}
    >
      {visibleItems.map(({ href, label, icon: Icon, featureKey, locked }) => {
        const active = !locked && isActive(href)
        const targetHref = locked ? `/blox/admin/upgrade?f=${featureKey}` : href
        return (
          <Link
            key={href}
            href={targetHref}
            className="flex flex-1 flex-col items-center gap-1 pb-2 pt-2 transition-transform duration-150 active:scale-[0.97]"
          >
            <div
              className={`relative flex size-10 items-center justify-center rounded-[14px] transition-colors duration-150 ${
                active ? 'bg-[#f0f9f4]' : ''
              }`}
            >
              <Icon
                className={`size-[22px] transition-colors duration-200 ${
                  active ? 'text-[#2a6b4a]' : 'text-[#737373]'
                }`}
                strokeWidth={active ? 2.5 : 1.75}
              />
              {locked && (
                <span className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-[var(--admin-btn)]">
                  <Lock className="size-2 text-[var(--admin-btn-fg)]" strokeWidth={3} />
                </span>
              )}
            </div>
            <span
              className={`text-[10px] font-bold leading-none transition-colors duration-200 ${
                active ? 'text-[#2a6b4a]' : 'text-[#737373]'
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
