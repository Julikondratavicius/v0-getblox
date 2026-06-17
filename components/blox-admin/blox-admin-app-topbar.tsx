'use client'

import * as React from 'react'
import Link from 'next/link'
import { Bell, ChevronDown, ChevronLeft, ChevronRight, LogOut, UserRound, User } from 'lucide-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBloxAdminNav } from '@/components/blox-admin/blox-admin-nav-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { useFeatures } from '@/hooks/useFeatures'
import { useNotifications } from '@/hooks/useNotifications'
import { NotificationsDropdown } from '@/components/blox-admin/notifications-dropdown'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/** Barra superior + menú perfil (Figma node 96:3332). */
export function BloxAdminAppTopbar() {
  const { goBack, goForward, canGoBack, canGoForward } = useBloxAdminNav()
  const { email, name, signOut, avatarUrl } = useCoach()
  const features = useFeatures()
  const { notifications, unreadCount, loading: notifsLoading, dismiss, markAllRead } = useNotifications()
  const { items } = useBreadcrumb()
  // Mostrar nombre si está cargado, si no el parte local del email
  const displayName = name.trim() || email.split('@')[0]

  async function handleLogout() {
    await signOut()
    /* onAuthStateChange en AccessGate detecta el logout y muestra el formulario */
  }

  return (
    <header
      className="flex h-[52px] shrink-0 items-center bg-white px-4 py-2"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      {/* Navegación atrás/adelante */}
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          disabled={!canGoBack}
          className={cn(
            'flex size-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors',
            canGoBack ? 'hover:bg-[#f5f5f3] hover:text-[#5e5d5c]' : 'cursor-not-allowed opacity-35',
          )}
          aria-label="Atrás"
          aria-disabled={!canGoBack}
          onClick={() => {
            if (canGoBack) goBack()
          }}
        >
          <ChevronLeft className="size-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          disabled={!canGoForward}
          className={cn(
            'flex size-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors',
            canGoForward ? 'hover:bg-[#f5f5f3] hover:text-[#5e5d5c]' : 'cursor-not-allowed opacity-35',
          )}
          aria-label="Adelante"
          aria-disabled={!canGoForward}
          onClick={() => {
            if (canGoForward) goForward()
          }}
        >
          <ChevronRight className="size-5" strokeWidth={2} />
        </button>
      </div>

      {/* Breadcrumb */}
      {items.length > 0 && (
        <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-2">
          <div className="mx-1 h-4 w-px shrink-0 bg-[#edece7]" aria-hidden />
          {items.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <ChevronRight className="size-3.5 shrink-0 text-[#c1c0bb]" aria-hidden />
              )}
              {item.href ? (
                <Link
                  href={item.href}
                  className="truncate text-[13px] font-medium text-[#8f8e8b] transition-colors hover:text-[#302f2b]"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="truncate text-[13px] font-semibold text-[#302f2b]">
                  {item.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-6">
        {features.notificaciones ? (
          <NotificationsDropdown
            notifications={notifications}
            unreadCount={unreadCount}
            loading={notifsLoading}
            onDismiss={dismiss}
            onMarkAllRead={markAllRead}
          />
        ) : (
          <button
            type="button"
            className="flex size-9 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#f5f5f3] hover:text-[#5e5d5c]"
            aria-label="Notificaciones"
          >
            <Bell className="size-5" strokeWidth={2} />
          </button>
        )}
        <div className="flex items-center gap-4">
          <div className="h-8 w-px bg-[#edece7]" aria-hidden />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex max-w-[min(100vw-8rem,260px)] items-center gap-2 rounded-lg p-2 text-left outline-none transition-colors hover:bg-[#fafaf8] focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25 sm:max-w-[280px]"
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
                  <span className="block truncate text-base font-medium leading-[22px] text-[#302f2b]">
                    {displayName}
                  </span>
                  <span className="block truncate text-sm leading-5 text-[#5e5d5c]">
                    {email}
                  </span>
                </span>
                <ChevronDown className="size-5 shrink-0 text-[#8f8e8b]" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[240px] rounded-xl border-0 bg-white p-1 py-1 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
            >
              <DropdownMenuItem
                asChild
                className="cursor-pointer gap-2 rounded-lg px-[14px] py-2.5 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
              >
                <Link href="/blox/admin/perfil">
                  <User className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                  Perfil
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-0 bg-[#edece7]" />
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-lg px-4 py-3 text-[17px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
                onSelect={(e) => {
                  e.preventDefault()
                  void handleLogout()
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
  )
}
