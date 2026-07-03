'use client'

import { useEffect, useState, useCallback } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { TeamsLogo } from './ui/teams-logo'
import { RequestAccessButton } from './ui/request-access-button'

const LINKS = [
  { label: 'Producto', href: '#producto' },
  { label: 'Para equipos', href: '#para-quien' },
  { label: 'Cómo funciona', href: '#como-funciona' },
  { label: 'Casos de uso', href: '#casos' },
  { label: 'Contacto', href: 'mailto:getbloxapp@gmail.com' },
] as const

export function TeamsNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const reduce = useReducedMotion() ?? false

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <>
      <motion.nav
        className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-1.5rem)] max-w-[880px] -translate-x-1/2 items-center justify-between rounded-full border px-4 py-2.5 sm:px-6"
        style={{
          borderColor: 'var(--blox-border)',
          backgroundColor: scrolled || menuOpen ? 'rgba(12,14,11,0.82)' : 'rgba(12,14,11,0.5)',
        }}
        initial={false}
        animate={{
          backdropFilter: scrolled || menuOpen ? 'blur(16px) saturate(1.1)' : 'blur(10px)',
        }}
        transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
        aria-label="Principal"
      >
        <TeamsLogo widthPx={82} />

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-[13.5px] font-medium text-white/75 transition-colors hover:text-white"
            >
              {l.label}
            </a>
          ))}
          <div className="ml-2">
            <RequestAccessButton size="md" />
          </div>
        </div>

        {/* Mobile trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <RequestAccessButton size="md" className="!px-4 !py-2 !text-[13px]" />
          <button
            type="button"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-[var(--blox-hover)]"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
              onClick={closeMenu}
              aria-hidden
            />
            <motion.div
              className="fixed left-1/2 top-[76px] z-50 w-[calc(100%-1.5rem)] max-w-[880px] -translate-x-1/2 rounded-[var(--teams-radius-md)] border p-3 md:hidden"
              style={{ borderColor: 'var(--blox-border)', backgroundColor: 'rgba(12,14,11,0.97)' }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: 'easeOut' }}
            >
              <div className="flex flex-col">
                {LINKS.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={closeMenu}
                    className="rounded-xl px-4 py-3 text-[15px] font-medium text-white/85 transition-colors hover:bg-[var(--blox-hover)]"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
