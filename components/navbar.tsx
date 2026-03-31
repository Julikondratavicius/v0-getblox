"use client"

import { useState, useEffect } from 'react'

interface NavbarProps {
  onOpenModal: () => void
}

export function Navbar({ onOpenModal }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-background/95 backdrop-blur-md border-b border-border shadow-sm'
            : ''
        }`}
      >
        <div className="max-w-[1408px] mx-auto px-6 md:px-16 flex items-center justify-between h-[72px]">
          <a href="#" className="font-sans font-bold italic text-[1.6rem] tracking-tight text-foreground leading-none">
            Blox
          </a>
          
          <ul className="hidden md:flex gap-8">
            <li>
              <a href="#funcionalidades" className="text-lg font-normal text-foreground hover:text-primary transition-colors">
                Tipos de negocios
              </a>
            </li>
            <li>
              <a href="#beneficios" className="text-lg font-normal text-foreground hover:text-primary transition-colors">
                Beneficios
              </a>
            </li>
          </ul>

          <button
            onClick={onOpenModal}
            className="hidden md:flex items-center bg-primary text-primary-foreground text-lg font-normal px-6 h-12 rounded-xl hover:bg-blox-primary-dark hover:-translate-y-0.5 transition-all whitespace-nowrap"
          >
            Quiero ser Miembro Fundador
          </button>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden flex flex-col gap-1.5 p-1.5"
            aria-label="Menu"
          >
            <span className={`block w-[22px] h-0.5 bg-foreground rounded transition-all ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-[22px] h-0.5 bg-foreground rounded transition-all ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-[22px] h-0.5 bg-foreground rounded transition-all ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <div
        className={`fixed inset-0 top-[72px] z-40 bg-background/97 backdrop-blur-md p-7 flex flex-col gap-5 transition-transform duration-300 border-t border-border md:hidden ${
          menuOpen ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <a href="#funcionalidades" onClick={() => setMenuOpen(false)} className="text-lg text-foreground font-normal">
          Tipos de negocios
        </a>
        <a href="#beneficios" onClick={() => setMenuOpen(false)} className="text-lg text-foreground font-normal">
          Beneficios
        </a>
        <hr className="border-border" />
        <button
          onClick={() => {
            setMenuOpen(false)
            onOpenModal()
          }}
          className="bg-primary text-primary-foreground px-6 py-3.5 rounded-xl text-base"
        >
          Quiero ser Miembro Fundador
        </button>
      </div>
    </>
  )
}
