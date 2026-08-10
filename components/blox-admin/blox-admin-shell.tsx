'use client'

import { Suspense, useState } from 'react'
import { IconChevronLeft as ChevronLeft, IconMenu2 as Menu, IconX as X, IconUser as UserRound } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BloxAdminAppTopbar } from '@/components/blox-admin/blox-admin-app-topbar'
import { BloxAdminNavProvider } from '@/components/blox-admin/blox-admin-nav-context'
import { BreadcrumbProvider, useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { BloxAdminSidebar } from '@/components/blox-admin/blox-admin-sidebar'
import { BloxAdminBottomNav } from '@/components/blox-admin/blox-admin-bottom-nav'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { useCoach } from '@/components/blox-admin/coach-context'
import { BloxOnboardingWizard } from '@/components/blox-admin/blox-onboarding-wizard'

// Mapa de rutas → títulos para el topbar mobile
const PAGE_TITLES: Record<string, string> = {
  '/blox/admin/clientes':   'Mis atletas',
  '/blox/admin/programas':  'Programas',
  '/blox/admin/mensajes':   'Chats y notas',
  '/blox/admin/planes':     'Planes de pago',
  '/blox/admin/dashboard':  'Dashboard',
  '/blox/admin/referidos':  'Referidos',
  '/blox/admin/partners':   'Partners',
  '/blox/admin/rutinas':    'Rutinas',
  '/blox/admin/ejercicios': 'Ejercicios',
  '/blox/admin/perfil':          'Mi perfil',
  '/blox/admin/notificaciones':  'Notificaciones',
}

function getMobilePageTitle(pathname: string): string {
  for (const [prefix, title] of Object.entries(PAGE_TITLES)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return title
  }
  return 'BLOX'
}

function MobileTopbar({ onMenuOpen }: { onMenuOpen: () => void }) {
  const pathname = usePathname()
  const { avatarUrl, name } = useCoach()
  const { items } = useBreadcrumb()
  const router = useRouter()

  const parentHref = items.length > 1 ? (items[items.length - 2].href ?? null) : null
  const title = items.length > 0 ? items[items.length - 1].label : getMobilePageTitle(pathname)

  return (
    <header
      className="relative shrink-0 bg-white px-4"
      style={{
        fontFamily: "var(--font-dm-sans), system-ui, sans-serif",
        borderBottom: '1px solid #E5E5E5',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      <div className="flex h-14 items-center justify-between">
        {parentHref ? (
          <button
            type="button"
            onClick={() => router.push(parentHref)}
            className="flex size-9 items-center justify-center rounded-xl text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA] active:bg-[#E5E5E5]"
            aria-label="Volver"
          >
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onMenuOpen}
            className="flex size-9 items-center justify-center rounded-xl text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA] active:bg-[#E5E5E5]"
            aria-label="Abrir menú"
          >
            <Menu className="size-5" strokeWidth={2} />
          </button>
        )}

        <p
          className="absolute left-1/2 -translate-x-1/2 text-[16px] font-black text-[#0A0A0A]"
          style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
        >
          {title}
        </p>

        <Link
          href="/blox/admin/perfil"
          className="flex size-9 items-center justify-center overflow-hidden rounded-full transition-colors hover:bg-[#FAFAFA] active:bg-[#E5E5E5]"
          aria-label="Mi perfil"
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={name || 'Perfil'} className="size-9 rounded-full object-cover" />
          ) : (
            <UserRound className="size-5 text-[#525252]" strokeWidth={1.75} />
          )}
        </Link>
      </div>
    </header>
  )
}

/** Fondo #FAFAFA; sidebar fijo en desktop + bottom nav en mobile. */
export function BloxAdminShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <BreadcrumbProvider>
    {/* Suspense: el nav provider usa useSearchParams */}
    <Suspense fallback={null}>
    <BloxAdminNavProvider>

      {/* ── DESKTOP (lg+): sidebar fijo + contenido ─────────────────────── */}
      <div className="blox-admin hidden lg:flex box-border h-screen overflow-hidden gap-3 bg-[#FAFAFA] p-3">
        <div className="flex h-full flex-col overflow-y-auto overflow-x-hidden shrink-0">
          <BloxAdminSidebar />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-white">
          <BloxAdminAppTopbar />
          <div className="min-h-0 flex-1 overflow-auto bg-white">{children}</div>
        </div>
      </div>

      {/* ── MOBILE (<lg): topbar + contenido + bottom nav ───────────────── */}
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] lg:hidden">
        <MobileTopbar onMenuOpen={() => setDrawerOpen(true)} />
        <div
          className="min-h-0 flex-1 overflow-auto"
          style={{ paddingBottom: 'max(80px, calc(64px + env(safe-area-inset-bottom)))' }}
        >
          {children}
        </div>
        <BloxAdminBottomNav />
      </div>

      {/* ── MOBILE DRAWER ────────────────────────────────────────────────── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          {/* Drawer panel */}
          <div
            className="absolute bottom-0 left-0 top-0 w-[280px] bg-white shadow-2xl"
            style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
          >
            {/* Drawer header */}
            <div className="flex h-14 items-center justify-between px-5">
              <BloxLogoLink href="/blox/admin/clientes" widthPx={72} priority={false} />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex size-9 items-center justify-center rounded-xl text-[#525252] transition-colors hover:bg-[#FAFAFA] active:bg-[#E5E5E5]"
                aria-label="Cerrar menú"
              >
                <X className="size-5" />
              </button>
            </div>
            {/* Reuso del sidebar sin logo propio */}
            <BloxAdminSidebar hideLogo onLinkClick={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* ── Wizard de onboarding (se auto-oculta si no corresponde) ─────── */}
      <BloxOnboardingWizard />

    </BloxAdminNavProvider>
    </Suspense>
    </BreadcrumbProvider>
  )
}
