'use client'

/**
 * EquipoShell — chrome estilo panel admin para el colaborador.
 *
 * Desktop (lg+): sidebar fijo con branding BLOX + nav "Grupos" + usuario/salir,
 * y un área de contenido blanca redondeada (igual que el admin del coach).
 * Mobile: topbar con logo + salir; el contenido scrollea debajo.
 *
 * El colaborador SOLO tiene la sección Grupos — el resto del admin del coach no
 * existe acá (ni comparte código), así que no hay forma de fugarse a otra vista.
 */

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { Users, LogOut, LayoutGrid } from 'lucide-react'
import { BloxMark } from '@/components/equipo/brand'

const FONT = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

export function EquipoShell({
  supabase, session, children,
}: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const email = session.user.email ?? ''
  // "Grupos" activo en toda la sección /equipo
  const groupsActive = pathname === '/equipo' || pathname.startsWith('/equipo/')

  async function logout() {
    await supabase.auth.signOut()
    // onAuthStateChange en el gate vuelve a mostrar el login
  }

  return (
    <div style={FONT}>
      {/* ── DESKTOP (lg+) ───────────────────────────────────────────────── */}
      <div className="hidden h-screen gap-3 overflow-hidden bg-[#fafaf8] p-3 lg:flex">
        <aside className="flex h-full w-[248px] shrink-0 flex-col rounded-2xl bg-[#0c1e14] p-4 text-white">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <BloxMark size={34} />
            <div className="flex items-center gap-1.5">
              <span className="text-[16px] font-black tracking-tight">BLOX</span>
              <span className="rounded-full bg-[#72e0a0]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#72e0a0]">Equipo</span>
            </div>
          </div>

          <nav className="mt-6 flex flex-col gap-1">
            <Link
              href="/equipo"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors ${
                groupsActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <LayoutGrid className="size-[18px]" strokeWidth={2} />
              Grupos
            </Link>
          </nav>

          <div className="mt-auto border-t border-white/10 pt-3">
            <div className="flex items-center gap-2.5 px-2 py-1.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[13px] font-bold text-white">
                {(email[0] ?? '?').toUpperCase()}
              </span>
              <p className="min-w-0 flex-1 truncate text-[12px] text-white/70">{email}</p>
            </div>
            <button
              onClick={logout}
              className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-white/60 transition-colors hover:bg-white/5 hover:text-white"
            >
              <LogOut className="size-4" /> Salir
            </button>
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto rounded-2xl bg-white">
          {children}
        </main>
      </div>

      {/* ── MOBILE (<lg) ────────────────────────────────────────────────── */}
      <div className="flex min-h-screen flex-col bg-[#fafaf8] lg:hidden">
        <header
          className="sticky top-0 z-30 flex items-center justify-between bg-[#0c1e14] px-4"
          style={{ paddingTop: 'max(10px, env(safe-area-inset-top, 10px))', paddingBottom: '10px' }}
        >
          <Link href="/equipo" className="flex items-center gap-2">
            <BloxMark size={32} />
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-black tracking-tight text-white">BLOX</span>
              <span className="rounded-full bg-[#72e0a0]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#72e0a0]">Equipo</span>
            </div>
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/15"
          >
            <LogOut className="size-3.5" /> Salir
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
    <div className="border-b border-[#f0efea] px-5 py-4 md:px-6">
      {back && (
        <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#2a6b4a]">
          <Users className="size-3.5" /> {back.label}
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
