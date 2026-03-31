"use client"

import { useEffect, useRef } from 'react'

interface CTASectionProps {
  onOpenModal: () => void
}

export function CTASection({ onOpenModal }: CTASectionProps) {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    )

    const reveals = sectionRef.current?.querySelectorAll('.reveal')
    reveals?.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className="py-28 px-5 md:px-16 bg-secondary text-center">
      <div className="reveal max-w-[768px] mx-auto">
        <div className="flex items-center justify-center gap-1 font-sans font-medium text-xs tracking-wider uppercase text-primary">
          <span>☰</span>Sumate a la lista de espera
        </div>
        <h2 className="font-sans font-medium text-3xl md:text-5xl leading-tight tracking-tight text-foreground mt-2 mb-6">
          El caos no escala,<br /><span className="text-primary">Tu negocio sí</span>
        </h2>
        <p className="font-sans font-normal text-lg leading-relaxed text-muted max-w-[644px] mx-auto mb-8">
          Olvidate de los mensajes perdidos y los cobros manuales. Es hora de tener un negocio que funcione tan bien como tus entrenamientos.
        </p>
        <button
          onClick={onOpenModal}
          className="bg-primary text-primary-foreground text-lg font-normal px-6 h-12 rounded-xl inline-flex items-center hover:bg-blox-primary-dark hover:-translate-y-0.5 transition-all shadow-[0_4px_18px_rgba(42,107,74,0.25)]"
        >
          Quiero ser Miembro Fundador
        </button>
        <p className="font-sans text-[0.72rem] text-muted-foreground mt-3">
          14 días gratis · Sin tarjeta · Cancelás cuando quieras
        </p>
      </div>
    </section>
  )
}
