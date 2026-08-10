'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'
import { IconChevronLeft as ChevronLeft, IconChevronDown as ChevronDown, IconUser as UserRound, IconLogout as LogOut, IconUser as User, IconBriefcase as Briefcase, IconUsers as Users } from '@tabler/icons-react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { cn } from '@/lib/utils'
import { PanelTopbar } from '@/components/shared/panel-topbar'
import { LogoutConfirmDialog } from '@/components/shared/logout-confirm-dialog'
import { ClubNotificationsDropdown } from '@/components/club/club-notifications-dropdown'
import { useClubNotifications } from '@/hooks/useClubNotifications'
import { usePanelNav } from '@/components/shared/panel-nav-context'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ClubTag } from '@/components/club/brand'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

function useClubUser(session: Session) {
  const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>
  const email = session.user.email ?? ''
  const rawName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    ''
  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null
  const displayName = rawName.trim() || email.split('@')[0]
  return { displayName, email, avatarUrl }
}

/** Slot de notificaciones del club: engancha el feed de actividad a la campana. */
export function ClubNotificationsSlot({
  supabase,
  slug,
}: {
  supabase: SupabaseClient
  slug: string | null
}) {
  const { items, unreadCount, loading, lastSeen, markAllSeen } = useClubNotifications({ supabase, slug })
  return (
    <ClubNotificationsDropdown
      items={items}
      unreadCount={unreadCount}
      loading={loading}
      lastSeen={lastSeen}
      onOpen={markAllSeen}
    />
  )
}

/** Topbar desktop del panel de club — mismo layout que coach (PanelTopbar). */
export function ClubAppTopbar({
  session,
  supabase,
  onLogout,
}: {
  session: Session
  supabase: SupabaseClient
  onLogout: () => void | Promise<void>
}) {
  const nav = usePanelNav()
  const { items } = useBreadcrumb()
  const user = useClubUser(session)
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : null

  return (
    <PanelTopbar
      nav={nav}
      breadcrumbItems={items}
      user={user}
      profileHref={slug ? `/club/${slug}/perfil` : undefined}
      onLogout={onLogout}
      logoutContext="club"
      notificationsSlot={<ClubNotificationsSlot supabase={supabase} slug={slug} />}
    />
  )
}

/** Topbar mobile del panel de club — espejo del MobileTopbar de coach. */
export function ClubMobileTopbar({
  session,
  supabase,
  onLogout,
  coachHref,
}: {
  session: Session
  supabase: SupabaseClient
  onLogout: () => void | Promise<void>
  /** Si el usuario tiene negocio propio de coach, link para volver a ese panel. */
  coachHref?: string | null
}) {
  const router = useRouter()
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : null
  const { items } = useBreadcrumb()
  const user = useClubUser(session)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [dropdownOpen, setDropdownOpen] = React.useState(false)

  const parentHref = items.length > 1 ? (items[items.length - 2]?.href ?? null) : null
  const title = items.length > 0 ? items[items.length - 1]!.label : 'Club'

  return (
    <>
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
            <div className="flex items-center gap-2">
              <BloxLogoLink href="/club" widthPx={60} priority={false} />
              <ClubTag />
            </div>
          )}

          {parentHref && (
            <p className="absolute left-1/2 -translate-x-1/2 truncate text-[16px] font-black text-[#0A0A0A]">
              {title}
            </p>
          )}

          <div className="flex items-center gap-1">
          <ClubNotificationsSlot supabase={supabase} slug={slug} />
          <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center justify-center gap-1 rounded-full transition-colors hover:bg-[#FAFAFA] active:bg-[#E5E5E5]"
                aria-label="Menú de perfil"
              >
                <div className="flex size-9 items-center justify-center overflow-hidden rounded-full">
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatarUrl} alt={user.displayName} className="size-9 rounded-full object-cover" />
                  ) : (
                    <span
                      className="flex size-9 items-center justify-center rounded-full text-[#2a6b4a]"
                      style={{ background: '#f4f9f4' }}
                    >
                      <UserRound className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                  )}
                </div>
                <ChevronDown className={cn("size-4 text-[#737373] transition-transform", dropdownOpen && "rotate-180")} strokeWidth={2} aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[220px] rounded-xl border-0 bg-white p-1 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
            >
              <div className="px-3 py-2">
                <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{user.displayName}</p>
                <p className="truncate text-[12px] text-[#525252]">{user.email}</p>
              </div>
              <div className="my-1 h-px bg-[#E5E5E5]" />
              {coachHref && (
                <>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#2a6b4a] focus:bg-[#f0f9f4]"
                  >
                    <a href={coachHref}>
                      <Briefcase className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                      Mi negocio
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-0 bg-[#E5E5E5]" />
                </>
              )}
              {slug && (
                <>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#525252] focus:bg-[#FAFAFA]"
                  >
                    <Link href={`/club/${slug}/perfil`}>
                      <User className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                      Perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#525252] focus:bg-[#FAFAFA]"
                  >
                    <Link href={`/club/${slug}/usuarios`}>
                      <Users className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                      Usuarios
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-0 bg-[#E5E5E5]" />
                </>
              )}
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#525252] focus:bg-[#FAFAFA]"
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
        context="club"
      />
    </>
  )
}
