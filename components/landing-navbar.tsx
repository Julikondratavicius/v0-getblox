'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTheme } from 'next-themes'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { ThemeToggle } from '@/components/theme-toggle'

const NAV_LINKS = [
  { label: '¿Por qué Blox?', href: '#why' },
  { label: 'Features', href: '#features' },
  { label: 'Precios', href: '#precios' },
  { label: 'Blog', href: '/blog' },
] as const

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const reduce = useReducedMotion() ?? false
  const { resolvedTheme } = useTheme()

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
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  const handleLinkClick = useCallback(() => setMenuOpen(false), [])

  // Solo usamos dark después de montar para evitar flash
  const isDark = mounted && resolvedTheme === 'dark'

  // ── Colores del glass según tema ──
  const bgActive   = isDark ? 'rgba(12, 14, 11, 0.90)' : 'rgba(250, 250, 248, 0.78)'
  const bgIdle     = isDark ? 'rgba(12, 14, 11, 0.72)' : 'rgba(250, 250, 248, 0.60)'
  const shadowActive = isDark
    ? '0 4px 24px rgba(0,0,0,0.5), 0 1px 0 rgba(42,107,74,0.18) inset'
    : '0 4px 24px rgba(0,0,0,0.07), 0 1px 0 rgba(255,255,255,0.5) inset'
  const shadowIdle = isDark
    ? '0 1px 0 rgba(42,107,74,0.12) inset'
    : '0 1px 0 rgba(255,255,255,0.55) inset'

  const linkCls = isDark
    ? 'px-2 py-1 text-sm font-medium text-[#F0F2EF] hover:text-white'
    : 'px-2 py-1 text-sm font-medium text-[#0f3e17]'

  const burgerCls = isDark
    ? 'flex size-9 items-center justify-center rounded-xl text-[#F0F2EF] transition-colors hover:bg-white/5'
    : 'flex size-9 items-center justify-center rounded-xl text-[#0f3e17] transition-colors hover:bg-black/5'

  const mobilePanelBg = isDark ? 'rgba(12, 14, 11, 0.97)' : 'rgba(250,250,248,0.95)'
  const mobilePanelBorder = isDark ? 'rgba(42,107,74,0.25)' : 'rgba(0,0,0,0.06)'
  const mobileLinkCls = isDark
    ? 'rounded-xl px-4 py-3 text-[15px] font-medium text-[#F0F2EF] transition-colors hover:bg-white/5 active:bg-white/5'
    : 'rounded-xl px-4 py-3 text-[15px] font-medium text-[#0f3e17] transition-colors hover:bg-black/5 active:bg-black/5'

  return (
    <>
      <motion.nav
        className="fixed top-4 left-1/2 z-50 flex w-[720px] max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center justify-between rounded-[40px] border px-5 py-2.5 sm:px-7 sm:py-3"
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

        {/* Desktop links */}
        <div className="hidden items-center gap-5 sm:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className={linkCls}>
              {link.label}
            </a>
          ))}
          <ThemeToggle />
          <a
            href="#waitlist"
            className="rounded-xl bg-[#2a6b4a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#235a3e]"
          >
            Sumarme
          </a>
        </div>

        {/* Mobile: toggle + CTA + burger */}
        <div className="flex items-center gap-1 sm:hidden">
          <ThemeToggle />
          <a
            href="#waitlist"
            className="rounded-xl bg-[#2a6b4a] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
            onClick={handleLinkClick}
          >
            Sumarme
          </a>
          <button
            type="button"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={burgerCls}
          >
            {menuOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile menu */}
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
              className="fixed top-[72px] left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[720px] -translate-x-1/2 rounded-2xl border p-4 shadow-lg backdrop-blur-xl sm:hidden"
              style={{
                backgroundColor: mobilePanelBg,
                borderColor: mobilePanelBorder,
              }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: 'easeOut' }}
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={handleLinkClick}
                    className={mobileLinkCls}
                  >
                    {link.label}
                  </a>
                ))}
                <div
                  className="my-2 h-px"
                  style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
                />
                <div className="flex items-center justify-between px-4 py-1">
                  <span
                    className="text-[14px] font-medium"
                    style={{ color: isDark ? '#A0A89E' : '#0f3e17' }}
                  >
                    Modo oscuro
                  </span>
                  <ThemeToggle />
                </div>
                <div
                  className="my-2 h-px"
                  style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
                />
                <a
                  href="#waitlist"
                  onClick={handleLinkClick}
                  className="flex items-center justify-center rounded-xl bg-[#2a6b4a] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
                >
                  Unirme como fundador
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
