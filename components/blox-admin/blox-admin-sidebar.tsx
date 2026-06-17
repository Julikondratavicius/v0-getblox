'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, CreditCard, Dumbbell, ExternalLink, FileText, Flame, Gift, LayoutGrid, Lock, MessageCircle, Users, type LucideIcon } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { cn } from '@/lib/utils'
import { useFeatures } from '@/hooks/useFeatures'
import { useCoach } from '@/components/blox-admin/coach-context'
import {
  isUpsellableFeature,
  cheapestPlanWith,
  PLAN_META,
  type FeatureFlags,
} from '@/lib/config/features.config'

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

type DecoratedItem = NavItem & { locked: boolean }

function lockPlanLabel(key: keyof FeatureFlags): string {
  const p = cheapestPlanWith(key)
  return p ? PLAN_META[p].label : 'Pro'
}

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
    const short = href.replace('/blox/admin', '') || '/'
    return (
      pathname === href || pathname.startsWith(`${href}/`) ||
      pathname === short || pathname.startsWith(`${short}/`)
    )
  }

  // Decora: incluye items que el coach tiene + los bloqueados-pero-ofrecibles (upsell).
  // Las features globalmente apagadas no aparecen.
  function decorate(items: NavItem[]): DecoratedItem[] {
    return items
      .map((it) => ({ ...it, locked: !features[it.featureKey] }))
      .filter((it) => !it.locked || isUpsellableFeature(it.featureKey, features[it.featureKey]))
  }

  const mainItems = decorate(MAIN_NAV_ITEMS)
  const libraryItems = decorate(LIBRARY_NAV_ITEMS)

  function renderItem({ href, label, icon: Icon, featureKey, locked }: DecoratedItem) {
    const active = !locked && isActive(href)
    const targetHref = locked ? `/blox/admin/upgrade?f=${featureKey}` : href
    return (
      <Link
        key={href}
        href={targetHref}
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
        <span className="flex-1">{label}</span>
        {locked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2a6b4a]">
            <Lock className="size-2.5" strokeWidth={2.5} />
            {lockPlanLabel(featureKey)}
          </span>
        )}
      </Link>
    )
  }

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
          {mainItems.map(renderItem)}
        </div>

        {libraryItems.length > 0 && (
          <div className="px-4 pt-2">
            <p className="text-xs font-medium text-[#c1c0bb]">Biblioteca</p>
          </div>
        )}
        <div className="flex flex-col gap-0">
          {libraryItems.map(renderItem)}
        </div>

        {/* Solo superadmin */}
        {features.colaboradores && (
          <div className="flex flex-col gap-0">
            <div className="px-4 pt-2">
              <p className="text-xs font-medium text-[#c1c0bb]">Superadmin</p>
            </div>
            <Link
              href="/blox/admin/organizaciones"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-4 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/organizaciones')
                  ? 'rounded-full bg-[#2a6b4a] font-medium text-[#faf9f6]'
                  : 'rounded-full text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
              )}
            >
              <Building2
                className={cn('size-6 shrink-0', isActive('/blox/admin/organizaciones') ? 'text-[#faf9f6]' : 'text-[#c1c0bb]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Organizaciones</span>
            </Link>
            <Link
              href="/blox/admin/clubs"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-4 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/clubs')
                  ? 'rounded-full bg-[#2a6b4a] font-medium text-[#faf9f6]'
                  : 'rounded-full text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
              )}
            >
              <Building2
                className={cn('size-6 shrink-0', isActive('/blox/admin/clubs') ? 'text-[#faf9f6]' : 'text-[#c1c0bb]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Clubs deportivos</span>
            </Link>
          </div>
        )}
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
