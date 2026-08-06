'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconBuilding as Building2, IconBuildingStore as BuildingStore, IconCalendarStats as CalendarStats, IconCreditCard as CreditCard, IconBarbell as Dumbbell, IconFileText as FileText, IconFlame as Flame, IconGift as Gift, IconLayoutGrid as LayoutGrid, IconTemplate as LayoutTemplate, IconLock as Lock, IconMessageCircle as MessageCircle, IconSparkles as Sparkles, IconUser as UserRound, IconUsers as Users } from '@tabler/icons-react'
import { type LucideIcon } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { WorkspaceSwitchCard } from '@/components/shared/workspace-switch-card'
import { clubPanelHref, clubPickerHref } from '@/lib/club/panel-href'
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
  { href: '/blox/admin/dashboard', label: 'Dashboard',      icon: LayoutGrid,     featureKey: 'miNegocio' },
  { href: '/blox/admin/clientes',  label: 'Mis atletas',    icon: Users,          featureKey: 'misClientes' },
  { href: '/blox/admin/programas', label: 'Planificaciones',  icon: CalendarStats,  featureKey: 'programas' },
  { href: '/blox/admin/mensajes',  label: 'Chats y notas',  icon: MessageCircle,  featureKey: 'mensajes' },
  { href: '/blox/admin/planes',    label: 'Planes de pago', icon: CreditCard,     featureKey: 'planesDePago' },
  { href: '/blox/admin/referidos', label: 'Referidos',      icon: Gift,           featureKey: 'referidos' },
]

const LIBRARY_NAV_ITEMS: NavItem[] = [
  { href: '/blox/admin/wods',       label: 'WODs',       icon: Flame,          featureKey: 'wods' },
  { href: '/blox/admin/rutinas',    label: 'Rutinas',    icon: FileText,       featureKey: 'rutinas' },
  { href: '/blox/admin/plantillas', label: 'Plantillas', icon: LayoutTemplate, featureKey: 'plantillas' },
  { href: '/blox/admin/ejercicios', label: 'Ejercicios', icon: Dumbbell,       featureKey: 'ejercicios' },
]

type DecoratedItem = NavItem & { locked: boolean }

function lockPlanLabel(key: keyof FeatureFlags): string {
  const p = cheapestPlanWith(key)
  return p ? PLAN_META[p].label : 'Pro'
}

/** Con 1 solo club vamos directo al dashboard; con varios, al selector. */
function coachClubsHref(clubs: { slug: string }[]): string {
  return clubs.length === 1 ? clubPanelHref(clubs[0]!.slug) : clubPickerHref()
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
  const { athleteToken, clubs, is_superadmin } = useCoach()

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
          'flex h-12 w-full items-center gap-3 px-6 py-3 text-base font-medium transition-all duration-150',
          active
            ? 'rounded-xl bg-[var(--admin-btn)] font-medium text-[var(--admin-btn-fg)]'
            : 'rounded-xl text-[#8A928C] hover:bg-[#FAFBF8] hover:text-[#667069]',
        )}
      >
        <Icon
          className={cn('size-6 shrink-0', active ? 'text-[var(--admin-btn-fg)]' : 'text-[#8A928C]')}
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
      className="flex w-[276px] shrink-0 flex-1 flex-col rounded-lg bg-white px-6 pb-4 pt-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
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
            <p className="text-xs font-medium text-[#8A928C]">Biblioteca</p>
          </div>
        )}
        <div className="flex flex-col gap-0">
          {libraryItems.map(renderItem)}
        </div>

        {/* Solo superadmin */}
        {is_superadmin && (
          <div className="flex flex-col gap-0">
            <div className="px-4 pt-2">
              <p className="text-xs font-medium text-[#8A928C]">Superadmin</p>
            </div>
            <Link
              href="/blox/admin/brief"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-6 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/brief')
                  ? 'rounded-xl bg-[var(--admin-btn)] font-medium text-[var(--admin-btn-fg)]'
                  : 'rounded-xl text-[#8A928C] hover:bg-[#FAFBF8] hover:text-[#667069]',
              )}
            >
              <Sparkles
                className={cn('size-6 shrink-0', isActive('/blox/admin/brief') ? 'text-[var(--admin-btn-fg)]' : 'text-[#8A928C]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Blox Brief</span>
            </Link>
            <Link
              href="/blox/admin/partners"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-6 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/partners')
                  ? 'rounded-xl bg-[var(--admin-btn)] font-medium text-[var(--admin-btn-fg)]'
                  : 'rounded-xl text-[#8A928C] hover:bg-[#FAFBF8] hover:text-[#667069]',
              )}
            >
              <BuildingStore
                className={cn('size-6 shrink-0', isActive('/blox/admin/partners') ? 'text-[var(--admin-btn-fg)]' : 'text-[#8A928C]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Partners</span>
            </Link>
            <Link
              href="/blox/admin/organizaciones"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-6 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/organizaciones')
                  ? 'rounded-xl bg-[var(--admin-btn)] font-medium text-[var(--admin-btn-fg)]'
                  : 'rounded-xl text-[#8A928C] hover:bg-[#FAFBF8] hover:text-[#667069]',
              )}
            >
              <Building2
                className={cn('size-6 shrink-0', isActive('/blox/admin/organizaciones') ? 'text-[var(--admin-btn-fg)]' : 'text-[#8A928C]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Organizaciones</span>
            </Link>
            <Link
              href="/blox/admin/clubs"
              onClick={onLinkClick}
              className={cn(
                'flex h-12 w-full items-center gap-3 px-6 py-3 text-base font-medium transition-all duration-150',
                isActive('/blox/admin/clubs')
                  ? 'rounded-xl bg-[var(--admin-btn)] font-medium text-[var(--admin-btn-fg)]'
                  : 'rounded-xl text-[#8A928C] hover:bg-[#FAFBF8] hover:text-[#667069]',
              )}
            >
              <Building2
                className={cn('size-6 shrink-0', isActive('/blox/admin/clubs') ? 'text-[var(--admin-btn-fg)]' : 'text-[#8A928C]')}
                strokeWidth={2}
                aria-hidden
              />
              <span className="flex-1">Clubs deportivos</span>
            </Link>
          </div>
        )}
      </nav>

      {/* Cambio de espacio: otros contextos del mismo usuario (club, app de atleta) */}
      {(clubs.length > 0 || athleteToken) && (
        <div className="mt-auto flex flex-col gap-2 pt-4" style={{ borderTop: '1px solid #E7EAE6' }}>
          <p className="px-2 text-xs font-medium text-[#8A928C]">Espacios</p>

          {/* Panel de club si el coach es parte del cuerpo técnico de uno */}
          {clubs.length > 0 && (
            <WorkspaceSwitchCard
              href={coachClubsHref(clubs)}
              onClick={onLinkClick}
              emblem={
                clubs.length === 1
                  ? (clubs[0].name[0]?.toUpperCase() ?? '?')
                  : <Building2 className="size-5" strokeWidth={2} aria-hidden />
              }
              title={clubs.length === 1 ? clubs[0].name : 'Mis clubes'}
              subtitle="Panel del club"
            />
          )}

          {/* App de atleta si este coach también es atleta de otro coach */}
          {athleteToken && (
            <WorkspaceSwitchCard
              href={`/c/${athleteToken}`}
              onClick={onLinkClick}
              emblem={<UserRound className="size-5" strokeWidth={2} aria-hidden />}
              title="Mi app de atleta"
              subtitle="Ver como atleta"
            />
          )}
        </div>
      )}
    </aside>
  )
}
