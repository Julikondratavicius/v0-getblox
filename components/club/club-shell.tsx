'use client'

/**
 * ClubShell — chrome del panel de cuerpo técnico.
 *
 * Misma estructura visual que EquipoShell (light theme, sidebar blanco,
 * fondo #fafaf8) pero con tag "Club" y nav extendida para las secciones
 * del módulo de club: Plantel, (Calendario próximamente).
 */

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useParams } from 'next/navigation'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { Users, LogOut, CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ClubTag } from '@/components/club/brand'

export function ClubShell({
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
  const clubId = typeof params?.slug === 'string' ? params.slug : null
  const email = session.user.email ?? ''

  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false)

  const plantelHref = clubId ? `/club/${clubId}/plantel` : '/club'
  const plantelActive = pathname.includes('/plantel')

  async function logout() {
    await supabase.auth.signOut()
  }

  const navItems = [
    {
      href: plantelHref,
      label: 'Plantel',
      icon: <Users className="size-6 shrink-0" strokeWidth={2} />,
      active: plantelActive,
    },
    {
      href: clubId ? `/club/${clubId}/calendario` : '#',
      label: 'Calendario',
      icon: <CalendarDays className="size-6 shrink-0" strokeWidth={2} />,
      active: pathname.includes('/calendario'),
      soon: true,
    },
  ]

  function NavItem({ href, label, icon, active, soon }: typeof navItems[0]) {
    const cls = cn(
      'flex h-12 w-full items-center gap-3 rounded-full px-4 py-3 text-base font-medium transition-all duration-150',
      soon
        ? 'cursor-default opacity-50'
        : active
          ? 'bg-[#2a6b4a] text-[#faf9f6]'
          : 'text-[#c1c0bb] hover:bg-[#fafaf8] hover:text-[#8f8e8b]',
    )
    const inner = (
      <>
        <span className={active ? 'text-[#faf9f6]' : 'text-[#c1c0bb]'}>{icon}</span>
        <span className="flex-1">{label}</span>
        {soon && (
          <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-[#2a6b4a]">
            Pronto
          </span>
        )}
      </>
    )
    return soon
      ? <div className={cls}>{inner}</div>
      : <Link href={href} className={cls}>{inner}</Link>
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

          <nav className="flex flex-1 flex-col gap-0">
            {navItems.map((item) => (
              <NavItem key={item.label} {...item} />
            ))}
          </nav>

          <div className="mt-auto pt-4" style={{ borderTop: '1px solid #f0efea' }}>
            <div className="flex items-center gap-2.5 px-4 py-1.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[13px] font-bold text-[#2a6b4a]">
                {(email[0] ?? '?').toUpperCase()}
              </span>
              <p className="min-w-0 flex-1 truncate text-[12px] text-[#8f8e8b]">{email}</p>
            </div>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="mt-1 flex h-11 w-full items-center gap-3 rounded-full px-4 text-[14px] font-semibold text-[#c1c0bb] transition-colors hover:bg-[#fafaf8] hover:text-[#8f8e8b]"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={2} /> Salir
            </button>
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto rounded-2xl bg-white">
          {children}
        </main>
      </div>

      {/* ── MOBILE ────────────────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col bg-[#fafaf8] lg:hidden">
        <header
          className="sticky top-0 z-30 flex items-center justify-between bg-white px-4"
          style={{ borderBottom: '1px solid #f0efea', paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="flex h-14 items-center gap-2">
            <BloxLogoLink href="/club" widthPx={64} priority={false} />
            <ClubTag />
          </div>
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
          >
            <LogOut className="size-4" /> Salir
          </button>
        </header>

        {/* Bottom tab bar */}
        <div className="min-h-0 flex-1 pb-[72px]">{children}</div>
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[#f0efea] bg-white"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          {navItems.map((item) => {
            const tabCls = cn(
              'flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors',
              item.soon ? 'opacity-40' : item.active ? 'text-[#2a6b4a]' : 'text-[#c1c0bb]',
            )
            const tabInner = (
              <>
                <span className={item.active ? 'text-[#2a6b4a]' : 'text-[#c1c0bb]'}>{item.icon}</span>
                {item.label}
              </>
            )
            return item.soon
              ? <div key={item.label} className={tabCls}>{tabInner}</div>
              : <Link key={item.label} href={item.href} className={tabCls}>{tabInner}</Link>
          })}
        </nav>
      </div>

      {/* ── MODAL CONFIRMACIÓN CIERRE DE SESIÓN ───────────────────────── */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-[#f0f9f4]">
              <LogOut className="size-5 text-[#2a6b4a]" strokeWidth={2} />
            </div>
            <h2 className="mt-3 text-[17px] font-black text-[#302f2b]">¿Salir del panel?</h2>
            <p className="mt-1 text-[13px] leading-snug text-[#8f8e8b]">
              Vas a cerrar tu sesión en el panel de club de BLOX.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => void logout()}
                className="w-full rounded-full py-2.5 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1e4f37 100%)' }}
              >
                Sí, salir
              </button>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="w-full rounded-full py-2.5 text-[14px] font-semibold text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Header de sección reutilizable (mismo patrón que EquipoPageHeader). */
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
