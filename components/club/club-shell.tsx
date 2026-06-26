'use client'

/**
 * ClubShell — chrome del panel de cuerpo técnico de club.
 *
 * Mismo layout que el panel coach (coach.getblox.io): sidebar de navegación a
 * la izquierda + PanelTopbar arriba (flechas atrás/adelante, breadcrumb
 * navegable, menú de perfil con cerrar sesión). El header persiste en todas las
 * secciones. El perfil/logout viven en el topbar, no en el sidebar.
 */

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useParams } from 'next/navigation'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { CalendarDays, Dumbbell, FileText, Loader2, LogOut, UserRound, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ClubTag } from '@/components/club/brand'
import { BreadcrumbProvider } from '@/components/shared/breadcrumb-context'
import { PanelNavProvider } from '@/components/shared/panel-nav-context'
import { ClubAppTopbar, ClubMobileTopbar } from '@/components/club/club-app-topbar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

type Section = { key: string; label: string; icon: LucideIcon }

const MAIN_SECTIONS: Section[] = [
  { key: 'plantel',    label: 'Plantel',    icon: Users },
  { key: 'calendario', label: 'Calendario', icon: CalendarDays },
  { key: 'usuarios',   label: 'Usuarios',   icon: UserRound },
]

const LIBRARY_SECTIONS: Section[] = [
  { key: 'rutinas',    label: 'Rutinas',    icon: FileText },
  { key: 'ejercicios', label: 'Ejercicios', icon: Dumbbell },
]

const SECTIONS: Section[] = [...MAIN_SECTIONS, ...LIBRARY_SECTIONS]

export function ClubShell(props: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  return (
    <BreadcrumbProvider>
      <PanelNavProvider prefix="/club">
        <ClubShellInner {...props} />
      </PanelNavProvider>
    </BreadcrumbProvider>
  )
}

function ClubShellInner({
  supabase,
  session,
  children,
}: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : null
  const [confirmLogoutOpen, setConfirmLogoutOpen] = React.useState(false)
  const [loggingOut, setLoggingOut] = React.useState(false)

  const current = SECTIONS.find((s) => pathname.includes(`/${s.key}`)) ?? null

  function requestLogout() {
    setConfirmLogoutOpen(true)
  }

  async function logout() {
    setLoggingOut(true)
    try {
      await supabase.auth.signOut()
      setConfirmLogoutOpen(false)
    } finally {
      setLoggingOut(false)
    }
  }

  function sectionHref(key: string) {
    return slug ? `/club/${slug}/${key}` : '#'
  }

  return (
    <div style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      {/* ── DESKTOP ───────────────────────────────────────────────────── */}
      <div className="hidden h-screen gap-3 overflow-hidden bg-[#fafaf8] p-3 lg:flex">
        <aside className="flex w-[276px] shrink-0 flex-col rounded-2xl bg-white px-6 pb-4 pt-6">
          <div className="mb-6 flex h-[74px] items-center gap-2.5 px-4">
            <BloxLogoLink href="/club" widthPx={72} priority={false} />
            <ClubTag />
          </div>
          <nav className="flex flex-1 flex-col gap-3">
            <div className="flex flex-col gap-0">
              {MAIN_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  href={sectionHref(s.key)}
                  label={s.label}
                  icon={s.icon}
                  active={current?.key === s.key}
                  sectionKey={s.key}
                />
              ))}
            </div>

            <div className="px-4 pt-2">
              <p className="text-xs font-medium text-[#c1c0bb]">Biblioteca</p>
            </div>
            <div className="flex flex-col gap-0">
              {LIBRARY_SECTIONS.map((s) => (
                <SidebarItem
                  key={s.key}
                  href={sectionHref(s.key)}
                  label={s.label}
                  icon={s.icon}
                  active={current?.key === s.key}
                  sectionKey={s.key}
                />
              ))}
            </div>
          </nav>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white">
          <ClubAppTopbar session={session} onLogout={requestLogout} />
          <div className="min-h-0 flex-1 overflow-auto bg-white">{children}</div>
        </main>
      </div>

      {/* ── MOBILE ────────────────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col bg-[#fafaf8] lg:hidden">
        <ClubMobileTopbar session={session} onLogout={requestLogout} />
        <div
          className="min-h-0 flex-1 overflow-auto"
          style={{ paddingBottom: 'max(80px, calc(64px + env(safe-area-inset-bottom)))' }}
        >
          {children}
        </div>
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[#f0efea] bg-white"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          {SECTIONS.map((s) => {
            const active = current?.key === s.key
            const Icon = s.icon
            return (
              <Link
                key={s.key}
                href={sectionHref(s.key)}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors',
                  active ? 'text-[#2a6b4a]' : 'text-[#c1c0bb]',
                )}
              >
                <Icon className="size-6 shrink-0" strokeWidth={2} />
                {s.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <AlertDialog open={confirmLogoutOpen} onOpenChange={(open) => { if (!loggingOut) setConfirmLogoutOpen(open) }}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[360px] gap-0 rounded-2xl border-0 bg-white p-0 shadow-[0_24px_70px_rgba(12,30,20,0.22)]">
          <AlertDialogHeader className="items-center gap-3 px-5 pb-2 pt-5 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
              <LogOut className="size-6" strokeWidth={2} aria-hidden />
            </span>
            <div>
              <AlertDialogTitle className="text-[19px] font-black leading-tight text-[#302f2b]">
                ¿Cerrar sesión?
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-1.5 text-[13px] leading-5 text-[#8f8e8b]">
                Vas a salir del admin de clubes en este dispositivo.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 px-5 pb-5 pt-4 sm:justify-stretch">
            <AlertDialogCancel
              disabled={loggingOut}
              className="mt-0 h-11 flex-1 rounded-xl border-[#edece7] bg-white text-[14px] font-black text-[#5f5e59] hover:bg-[#fafaf8] hover:text-[#302f2b]"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={loggingOut}
              onClick={(e) => {
                e.preventDefault()
                void logout()
              }}
              className="h-11 flex-1 rounded-xl bg-[#2a6b4a] text-[14px] font-black text-white shadow-none hover:bg-[#22573d]"
            >
              {loggingOut ? <Loader2 className="size-4 animate-spin" aria-hidden /> : 'Cerrar sesión'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SidebarItem({
  href,
  label,
  icon: Icon,
  active,
  sectionKey,
}: {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  sectionKey: string
}) {
  return (
    <Link
      href={href}
      onClick={() => {
        if (active && sectionKey === 'plantel') {
          window.dispatchEvent(new CustomEvent('club:show-plantel'))
        }
      }}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-full px-4 py-3 text-base font-medium transition-all duration-150',
        active
          ? 'bg-[#2a6b4a] text-[#faf9f6]'
          : 'text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
      )}
    >
      <Icon className={cn('size-6 shrink-0', active ? 'text-[#faf9f6]' : 'text-[#c1c0bb]')} strokeWidth={2} />
      <span className="flex-1">{label}</span>
    </Link>
  )
}

/** Header de sección reutilizable dentro del contenido del panel de club. */
export function ClubPageHeader({
  title,
  subtitle,
  back,
  action,
}: {
  title: string
  subtitle?: string
  back?: { href: string; label: string }
  action?: React.ReactNode
}) {
  return (
    <div className="border-b border-[#f0efea] px-5 py-4 md:px-6">
      {back && (
        <Link
          href={back.href}
          className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#2a6b4a]"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-black text-[#302f2b]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-[13px] text-[#8f8e8b]">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}
