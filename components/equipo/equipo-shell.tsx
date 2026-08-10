'use client'

/**
 * EquipoShell — chrome del colaborador con el LIGHT THEME de BLOX (igual al
 * panel del coach): fondo #FAFAFA, sidebar blanco redondeado, wordmark verde,
 * item activo en verde. El colaborador SOLO tiene la sección "Grupos".
 *
 * Desktop (lg+): sidebar fijo + área de contenido blanca redondeada.
 * Mobile: topbar blanco con logo + salir; contenido debajo.
 */

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { IconLayoutGrid as LayoutGrid, IconLogout as LogOut } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { BloxLogoLink } from '@/components/blox-logo-link'

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

function EquipoTag() {
  return (
    <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#2a6b4a]">
      Equipo
    </span>
  )
}

export function EquipoShell({
  supabase, session, children,
}: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const email = session.user.email ?? ''
  const groupsActive = pathname === '/equipo' || pathname.startsWith('/equipo/')

  async function logout() {
    await supabase.auth.signOut()
  }

  const navItem = (
    <Link
      href="/equipo"
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-full px-4 py-3 text-base font-medium transition-all duration-150',
        groupsActive ? 'bg-[var(--color-mint)] text-[var(--color-on-mint)]' : 'text-[#737373] hover:bg-[#FAFAFA] hover:text-[#525252]',
      )}
    >
      <LayoutGrid className={cn('size-6 shrink-0', groupsActive ? 'text-[var(--color-on-mint)]' : 'text-[#737373]')} strokeWidth={2} />
      <span className="flex-1">Grupos</span>
    </Link>
  )

  return (
    <div style={FONT}>
      {/* ── DESKTOP (lg+) ───────────────────────────────────────────────── */}
      <div className="hidden h-screen gap-3 overflow-hidden bg-[#FAFAFA] p-3 lg:flex">
        <aside className="flex w-[276px] shrink-0 flex-col rounded-2xl bg-white px-6 pb-4 pt-6">
          <div className="mb-6 flex h-[74px] items-center gap-2.5 px-4">
            <BloxLogoLink href="/equipo" widthPx={72} priority={false} />
            <EquipoTag />
          </div>

          <nav className="flex flex-1 flex-col gap-0">{navItem}</nav>

          <div className="mt-auto pt-4" style={{ borderTop: '1px solid #E5E5E5' }}>
            <div className="flex items-center gap-2.5 px-4 py-1.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[13px] font-bold text-[#2a6b4a]">
                {(email[0] ?? '?').toUpperCase()}
              </span>
              <p className="min-w-0 flex-1 truncate text-[12px] text-[#525252]">{email}</p>
            </div>
            <button
              onClick={logout}
              className="mt-1 flex h-11 w-full items-center gap-3 rounded-full px-4 text-[14px] font-semibold text-[#737373] transition-colors hover:bg-[#FAFAFA] hover:text-[#525252]"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={2} /> Salir
            </button>
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto rounded-2xl bg-white">
          {children}
        </main>
      </div>

      {/* ── MOBILE (<lg) ────────────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] lg:hidden">
        <header
          className="sticky top-0 z-30 flex items-center justify-between bg-white px-4"
          style={{ borderBottom: '1px solid #E5E5E5', paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="flex h-14 items-center gap-2">
            <BloxLogoLink href="/equipo" widthPx={64} priority={false} />
            <EquipoTag />
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#525252] transition-colors hover:bg-[#FAFAFA]"
          >
            <LogOut className="size-4" /> Salir
          </button>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  )
}

/** Header de sección reutilizable dentro del contenido (estilo admin). */
export function EquipoPageHeader({
  title, subtitle, back, action,
}: {
  title: string
  subtitle?: string
  back?: { href: string; label: string }
  action?: React.ReactNode
}) {
  return (
    <div className="border-b border-[#E5E5E5] px-5 py-4 md:px-6">
      {back && (
        <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#525252] transition-colors hover:text-[#2a6b4a]">
          ← {back.label}
        </Link>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-black text-[#0A0A0A]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-[13px] text-[#525252]">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}
