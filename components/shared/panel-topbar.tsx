'use client'

/**
 * PanelTopbar — barra superior compartida por TODOS los paneles admin de BLOX
 * (coach.getblox.io, club.getblox.io, etc).
 *
 * Fuente única de verdad del header: navegación atrás/adelante, breadcrumbs
 * navegables, slot de notificaciones y menú de perfil (avatar + nombre + email
 * + cerrar sesión). Si dos paneles lo usan, son idénticos por construcción.
 *
 * Está parametrizado por props: cada panel le pasa su data (usuario, nav,
 * breadcrumb) pero el markup y el layout viven acá y solo acá.
 */

import * as React from 'react'
import Link from 'next/link'
import { IconBell as Bell, IconChevronDown as ChevronDown, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconLogout as LogOut, IconUser as UserRound, IconUser as User } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LogoutConfirmDialog } from '@/components/shared/logout-confirm-dialog'
import { IconTooltip } from '@/components/shared/icon-tooltip'

export type BreadcrumbItem = { label: string; href?: string; onClick?: () => void }

export type PanelNav = {
  goBack: () => void
  goForward: () => void
  canGoBack: boolean
  canGoForward: boolean
}

export function PanelTopbar({
  nav,
  breadcrumbItems,
  user,
  profileHref,
  onLogout,
  notificationsSlot,
  logoutContext,
}: {
  nav: PanelNav
  breadcrumbItems: BreadcrumbItem[]
  user: { displayName: string; email: string; avatarUrl?: string | null }
  /** Si se omite, el menú de perfil solo muestra "Cerrar sesión". */
  profileHref?: string
  onLogout: () => void | Promise<void>
  /** Componente de notificaciones del panel; si se omite, campana inerte. */
  notificationsSlot?: React.ReactNode
  logoutContext?: 'coach' | 'club' | 'panel'
}) {
  const { goBack, goForward, canGoBack, canGoForward } = nav
  const { displayName, email, avatarUrl } = user
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <>
    <header
      className="flex h-[52px] shrink-0 items-center bg-white px-4 py-2"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Navegación atrás/adelante */}
      <div className="flex shrink-0 items-center gap-0.5">
        <IconTooltip label="Volver atrás">
          <button
            type="button"
            disabled={!canGoBack}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg transition-colors',
              canGoBack ? 'cursor-pointer text-[#0C0E0C] hover:bg-[#F3F5F2]' : 'cursor-not-allowed text-[#8A928C]',
            )}
            aria-label="Atrás"
            onClick={goBack}
          >
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
        </IconTooltip>
        <IconTooltip label="Ir adelante">
          <button
            type="button"
            disabled={!canGoForward}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg transition-colors',
              canGoForward ? 'cursor-pointer text-[#0C0E0C] hover:bg-[#F3F5F2]' : 'cursor-not-allowed text-[#8A928C]',
            )}
            aria-label="Adelante"
            onClick={goForward}
          >
            <ChevronRight className="size-5" strokeWidth={2} />
          </button>
        </IconTooltip>
      </div>

      {/* Breadcrumb navegable */}
      {breadcrumbItems.length > 0 && (
        <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-2">
          <div className="mx-1 h-4 w-px shrink-0 bg-[#E7EAE6]" aria-hidden />
          {breadcrumbItems.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-[#8A928C]" aria-hidden />}
              {item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="truncate text-[13px] font-medium text-[#667069] transition-colors hover:text-[#0C0E0C]"
                >
                  {item.label}
                </button>
              ) : item.href ? (
                <Link
                  href={item.href}
                  className="truncate text-[13px] font-medium text-[#667069] transition-colors hover:text-[#0C0E0C]"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="truncate text-[13px] font-semibold text-[#0C0E0C]">{item.label}</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-6">
        {notificationsSlot ?? (
          <IconTooltip label="No hay notificaciones nuevas">
            <button
              type="button"
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#F3F5F2] hover:text-[#667069]"
              aria-label="Notificaciones"
            >
              <Bell className="size-5" strokeWidth={2} />
            </button>
          </IconTooltip>
        )}
        <div className="flex items-center gap-4">
          <div className="h-8 w-px bg-[#E7EAE6]" aria-hidden />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex max-w-[min(100vw-8rem,260px)] items-center gap-2 rounded-lg p-2 text-left outline-none transition-colors hover:bg-[#FAFBF8] focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25 sm:max-w-[280px]"
                aria-label="Menú de perfil"
              >
                <span
                  className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[#2a6b4a]"
                  style={{ background: '#f4f9f4' }}
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt={displayName} className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <UserRound className="size-8" strokeWidth={1.75} aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium leading-[22px] text-[#0C0E0C]">
                    {displayName}
                  </span>
                  <span className="block truncate text-sm leading-5 text-[#667069]">{email}</span>
                </span>
                <ChevronDown className="size-5 shrink-0 text-[#667069]" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[240px] rounded-xl border-0 bg-white p-1 py-1 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
            >
              {profileHref && (
                <>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 rounded-lg px-[14px] py-2.5 text-[17px] font-medium text-[#667069] focus:bg-[#FAFBF8]"
                  >
                    <Link href={profileHref}>
                      <User className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                      Perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-0 bg-[#E7EAE6]" />
                </>
              )}
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-lg px-4 py-3 text-[17px] font-medium text-[#667069] focus:bg-[#FAFBF8]"
                onSelect={(e) => {
                  e.preventDefault()
                  setConfirmOpen(true)
                }}
              >
                <LogOut className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>

    <LogoutConfirmDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      onConfirm={async () => { await onLogout() }}
      context={logoutContext}
    />
    </>
  )
}
