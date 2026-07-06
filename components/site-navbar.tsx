'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useTheme } from 'next-themes'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Menu, X, ChevronDown, Dumbbell, Building2, LayoutDashboard } from 'lucide-react'
import Link from 'next/link'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ThemeToggle } from '@/components/theme-toggle'

const SOLUTIONS = [
  {
    label: 'Para entrenadores',
    href: '/coaches',
    icon: Dumbbell,
    desc: 'Rutinas, seguimiento y cobros',
  },
  {
    label: 'Para clubes y boxes',
    href: '/',
    icon: Building2,
    desc: 'Equipos, permisos y alertas',
  },
  {
    label: 'Funcionalidades',
    href: '/funcionalidades',
    icon: LayoutDashboard,
    desc: 'El ecosistema Blox completo',
  },
] as const

export function SiteNavbar({ forceDark = false }: { forceDark?: boolean }) {
  const [scrolled, setScrolled]           = useState(false)
  const [menuOpen, setMenuOpen]           = useState(false)
  const [solutionsOpen, setSolutionsOpen] = useState(false)
  const [mounted, setMounted]             = useState(false)
  const reduce                            = useReducedMotion() ?? false
  const { resolvedTheme }                 = useTheme()
  const dropdownRef                       = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(false)
    window.addEventListener('scroll', close, { passive: true })
    return () => window.removeEventListener('scroll', close)
  }, [menuOpen])

  useEffect(() => {
    if (!solutionsOpen) return
    const close = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSolutionsOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [solutionsOpen])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  const handleLinkClick = useCallback(() => {
    setMenuOpen(false)
    setSolutionsOpen(false)
  }, [])

  const isDark = forceDark || (mounted && resolvedTheme === 'dark')

  const bgActive    = isDark ? 'rgba(12,14,11,0.90)' : 'rgba(250,250,248,0.78)'
  const bgIdle      = isDark ? 'rgba(12,14,11,0.72)' : 'rgba(250,250,248,0.60)'
  const shadowActive = isDark
    ? '0 4px 24px rgba(0,0,0,0.5), 0 1px 0 rgba(42,107,74,0.18) inset'
    : '0 4px 24px rgba(0,0,0,0.07), 0 1px 0 rgba(255,255,255,0.5) inset'
  const shadowIdle = isDark
    ? '0 1px 0 rgba(42,107,74,0.12) inset'
    : '0 1px 0 rgba(255,255,255,0.55) inset'

  const linkCls = isDark
    ? 'px-2 py-1 text-sm font-medium text-[#F0F2EF] hover:text-white transition-colors'
    : 'px-2 py-1 text-sm font-medium text-[#0f3e17] transition-colors'

  const burgerCls = isDark
    ? 'flex size-9 items-center justify-center rounded-xl text-[#F0F2EF] hover:bg-white/5 transition-colors'
    : 'flex size-9 items-center justify-center rounded-xl text-[#0f3e17] hover:bg-black/5 transition-colors'

  const mobilePanelBg     = isDark ? 'rgba(12,14,11,0.97)' : 'rgba(250,250,248,0.95)'
  const mobilePanelBorder = isDark ? 'rgba(42,107,74,0.25)' : 'rgba(0,0,0,0.06)'
  const mobileLinkCls     = isDark
    ? 'rounded-xl px-4 py-3 text-[15px] font-medium text-[#F0F2EF] hover:bg-white/5 transition-colors'
    : 'rounded-xl px-4 py-3 text-[15px] font-medium text-[#0f3e17] hover:bg-black/5 transition-colors'
  const dividerStyle = { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }

  const dropdownBg     = isDark ? '#1a1f1a' : '#fafaf8'
  const dropdownBorder = isDark ? 'rgba(42,107,74,0.22)' : 'rgba(0,0,0,0.08)'

  return (
    <>
      <motion.nav
        className="fixed top-4 left-1/2 z-50 flex w-[780px] max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center justify-between rounded-[40px] border px-5 py-2.5 sm:px-7 sm:py-3"
        style={{
          borderColor: isDark ? 'rgba(42,107,74,0.20)' : 'rgba(0,0,0,0.06)',
          backgroundColor: scrolled || menuOpen ? bgActive : bgIdle,
        }}
        initial={false}
        animate={{
          backdropFilter: scrolled || menuOpen ? 'blur(12px) saturate(1.1)' : 'blur(8px) saturate(1.05)',
          boxShadow: scrolled || menuOpen ? shadowActive : shadowIdle,
        }}
        transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
        aria-label="Principal"
      >
        <BloxLogoLink priority />

        {/* ── Desktop ─────────────────────────────────────────────────────── */}
        <div className="hidden items-center gap-1 sm:flex">

          {/* Soluciones dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setSolutionsOpen(v => !v)}
              className={`${linkCls} flex items-center gap-1`}
            >
              Soluciones
              <ChevronDown
                className="size-3.5 transition-transform duration-200"
                style={{ transform: solutionsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>

            <AnimatePresence>
              {solutionsOpen && (
                <motion.div
                  className="absolute top-full left-1/2 mt-2 w-[270px] -translate-x-1/2 overflow-hidden rounded-2xl border shadow-xl"
                  style={{ background: dropdownBg, borderColor: dropdownBorder }}
                  initial={reduce ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                >
                  {SOLUTIONS.map((s, i) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      onClick={handleLinkClick}
                      className={`flex items-center gap-3 px-4 py-3.5 transition-colors ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/[0.03]'} ${i > 0 ? 'border-t' : ''}`}
                      style={{ borderColor: dropdownBorder }}
                    >
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ background: 'rgba(42,107,74,0.12)', color: '#4db87a' }}
                      >
                        <s.icon className="size-4" />
                      </div>
                      <div>
                        <p
                          className="text-[13px] font-semibold"
                          style={{ color: isDark ? '#F0F2EF' : '#0f3e17' }}
                        >
                          {s.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{s.desc}</p>
                      </div>
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link href="/precios" onClick={handleLinkClick} className={linkCls}>
            Precios
          </Link>
          <Link href="/nosotros" onClick={handleLinkClick} className={linkCls}>
            Nosotros
          </Link>

          <ThemeToggle />

          <div className="ml-2 flex items-center gap-2">
            <Link
              href="/precios"
              className="rounded-xl border px-4 py-2 text-sm font-semibold transition-all hover:opacity-80"
              style={{
                borderColor: isDark ? 'rgba(42,107,74,0.45)' : 'rgba(42,107,74,0.35)',
                color: isDark ? '#4db87a' : '#2a6b4a',
              }}
            >
              Ver precios
            </Link>
            <Link
              href="/coaches#demo"
              className="rounded-xl bg-[#2a6b4a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#235a3e]"
            >
              Agendar demo
            </Link>
          </div>
        </div>

        {/* ── Mobile ──────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-1 sm:hidden">
          <ThemeToggle />
          <Link
            href="/coaches#demo"
            onClick={handleLinkClick}
            className="rounded-xl bg-[#2a6b4a] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
          >
            Demo
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(v => !v)}
            className={burgerCls}
          >
            {menuOpen
              ? <X className="size-5" strokeWidth={2} />
              : <Menu className="size-5" strokeWidth={2} />}
          </button>
        </div>
      </motion.nav>

      {/* ── Mobile menu ─────────────────────────────────────────────────── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 backdrop-blur-sm sm:hidden"
              style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.2)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
              onClick={() => setMenuOpen(false)}
              aria-hidden
            />

            <motion.div
              className="fixed top-[72px] left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[780px] -translate-x-1/2 rounded-2xl border p-4 shadow-lg backdrop-blur-xl sm:hidden"
              style={{ backgroundColor: mobilePanelBg, borderColor: mobilePanelBorder }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: 'easeOut' }}
            >
              <div className="flex flex-col gap-1">
                <p
                  className="px-4 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: isDark ? '#6B7368' : '#8a8a80' }}
                >
                  Soluciones
                </p>
                {SOLUTIONS.map(s => (
                  <Link key={s.href} href={s.href} onClick={handleLinkClick} className={mobileLinkCls}>
                    {s.label}
                  </Link>
                ))}

                <div className="my-1.5 h-px" style={dividerStyle} />

                <Link href="/precios" onClick={handleLinkClick} className={mobileLinkCls}>
                  Precios
                </Link>
                <Link href="/nosotros" onClick={handleLinkClick} className={mobileLinkCls}>
                  Nosotros
                </Link>

                <div className="my-1.5 h-px" style={dividerStyle} />

                <div className="flex items-center justify-between px-4 py-1">
                  <span
                    className="text-[14px] font-medium"
                    style={{ color: isDark ? '#A0A89E' : '#0f3e17' }}
                  >
                    Modo oscuro
                  </span>
                  <ThemeToggle />
                </div>

                <div className="my-1.5 h-px" style={dividerStyle} />

                <Link
                  href="/precios"
                  onClick={handleLinkClick}
                  className="flex items-center justify-center rounded-xl border px-4 py-3 text-[15px] font-semibold transition-colors"
                  style={{
                    borderColor: 'rgba(42,107,74,0.40)',
                    color: isDark ? '#4db87a' : '#2a6b4a',
                  }}
                >
                  Ver precios
                </Link>
                <Link
                  href="/coaches#demo"
                  onClick={handleLinkClick}
                  className="flex items-center justify-center rounded-xl bg-[#2a6b4a] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
                >
                  Agendar demo
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
