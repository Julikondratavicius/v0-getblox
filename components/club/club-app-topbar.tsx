'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'
import { ChevronLeft, UserRound, LogOut, User, Briefcase } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { PanelTopbar } from '@/components/shared/panel-topbar'
import { LogoutConfirmDialog } from '@/components/shared/logout-confirm-dialog'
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

/** Topbar desktop del panel de club — mismo layout que coach (PanelTopbar). */
export function ClubAppTopbar({
  session,
  onLogout,
}: {
  session: Session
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
    />
  )
}

/** Topbar mobile del panel de club — espejo del MobileTopbar de coach. */
export function ClubMobileTopbar({
  session,
  onLogout,
  coachHref,
}: {
  session: Session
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

  const parentHref = items.length > 1 ? (items[items.length - 2]?.href ?? null) : null
  const title = items.length > 0 ? items[items.length - 1]!.label : 'Club'

  return (
    <>
      <header
        className="relative shrink-0 bg-white px-4"
        style={{
          fontFamily: "'Satoshi', system-ui, sans-serif",
          borderBottom: '1px solid #f0efea',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <div className="flex h-14 items-center justify-between">
          {parentHref ? (
            <button
              type="button"
              onClick={() => router.push(parentHref)}
              className="flex size-9 items-center justify-center rounded-xl text-[#302f2b] transition-colors hover:bg-[#fafaf8] active:bg-[#f0efea]"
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
            <p className="absolute left-1/2 -translate-x-1/2 truncate text-[16px] font-black text-[#302f2b]">
              {title}
            </p>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex size-9 items-center justify-center overflow-hidden rounded-full transition-colors hover:bg-[#fafaf8] active:bg-[#f0efea]"
                aria-label="Menú de perfil"
              >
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
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="min-w-[220px] rounded-xl border-0 bg-white p-1 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
            >
              <div className="px-3 py-2">
                <p className="truncate text-[14px] font-bold text-[#302f2b]">{user.displayName}</p>
                <p className="truncate text-[12px] text-[#8f8e8b]">{user.email}</p>
              </div>
              <div className="my-1 h-px bg-[#edece7]" />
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
                  <DropdownMenuSeparator className="my-0 bg-[#edece7]" />
                </>
              )}
              {slug && (
                <>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
                  >
                    <Link href={`/club/${slug}/perfil`}>
                      <User className="size-5 shrink-0" strokeWidth={2} aria-hidden />
                      Perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-0 bg-[#edece7]" />
                </>
              )}
              <DropdownMenuItem
                className="cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#5e5d5c] focus:bg-[#fafaf8]"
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
