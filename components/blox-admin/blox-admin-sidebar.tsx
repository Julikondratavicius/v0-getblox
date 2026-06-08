'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CreditCard, Dumbbell, ExternalLink, FileText, Flame, Gift, LayoutGrid, MessageCircle, Users, type LucideIcon } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { cn } from '@/lib/utils'
import { useFeatures } from '@/hooks/useFeatures'
import { useCoach } from '@/components/blox-admin/coach-context'
import type { FeatureFlags } from '@/lib/config/features.config'

type NavItem = { href: string; label: string; icon: LucideIcon; featureKey: keyof FeatureFlags }

const MAIN_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/clientes',  label: 'Mis clientes',   icon: Users,          featureKey: 'misClientes' },
  { href: '/blox/admin/mensajes',  label: 'Mensajes',       icon: MessageCircle,  featureKey: 'mensajes' },
  { href: '/blox/admin/planes',    label: 'Planes de pago', icon: CreditCard,     featureKey: 'planesDePago' },
  { href: '/blox/admin/dashboard', label: 'Mi negocio',     icon: LayoutGrid,     featureKey: 'miNegocio' },
  { href: '/blox/admin/referidos', label: 'Referidos',      icon: Gift,           featureKey: 'referidos' },
]

const LIBRARY_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/wods',       label: 'WODs',       icon: Flame,    featureKey: 'wods' },
  { href: '/blox/admin/rutinas',    label: 'Rutinas',    icon: FileText, featureKey: 'rutinas' },
  { href: '/blox/admin/ejercicios', label: 'Ejercicios', icon: Dumbbell, featureKey: 'ejercicios' },
]

export function BloxAdminSidebar({
  hideLogo = false,
  onLinkClick,
}: {
  hideLogo?: boolean
  onLinkClick?: () => void
} = {}) {
  const pathname = usePathname()
  const features = useFeatures()
  const { athleteToken } = useCoach()

  function isActive(href: string) {
    // En coach.getblox.io el middleware reescribe /blox/admin/X → /X,
    // así que usePathname() devuelve la URL del browser (/clientes, no /blox/admin/clientes).
    // Comparamos contra ambas formas para que funcione en localhost y en el subdominio.
    const short = href.replace('/blox/admin', '') || '/'
    return (
      pathname === href || pathname.startsWith(`${href}/`) ||
      pathname === short || pathname.startsWith(`${short}/`)
    )
  }

  const visibleMainItems = MAIN_NAV_ITEMS.filter((item) => features[item.featureKey])
  const visibleLibraryItems = LIBRARY_NAV_ITEMS.filter((item) => features[item.featureKey])

  return (
    <aside
      className="flex w-[276px] shrink-0 flex-1 flex-col rounded-2xl bg-white px-6 pb-4 pt-6"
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
          {visibleMainItems.map(({ href, label, icon: Icon }) => {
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

        {visibleLibraryItems.length > 0 && (
          <div className="px-4 pt-2">
            <p className="text-xs font-medium text-[#c1c0bb]">Biblioteca</p>
          </div>
        )}
        <div className="flex flex-col gap-0">
          {visibleLibraryItems.map(({ href, label, icon: Icon }) => {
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

      {/* Link a la app de atleta si este coach también es atleta de otro coach */}
      {athleteToken && (
        <div className="mt-auto pt-4" style={{ borderTop: '1px solid #f0efea' }}>
          <Link
            href={`/c/${athleteToken}`}
            onClick={onLinkClick}
            className="flex h-11 w-full items-center gap-3 rounded-full px-4 text-[14px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            <ExternalLink className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            Mi app de atleta
          </Link>
        </div>
      )}
    </aside>
  )
}
