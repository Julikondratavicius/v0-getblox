"use client"

import { useEffect, useRef } from 'react'

export function WhySection() {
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

  const problems = [
    {
      icon: '📱',
      title: 'El caos de WhatsApp y Excel',
      description: 'Perder horas saltando de un chat a una planilla para ver qué le tocaba hoy a tu alumno te agota. El desorden de tener la información dispersa te quita tiempo y energía.',
    },
    {
      icon: '💳',
      title: 'Perseguir pagos es agotador',
      description: 'Perseguir alumnos para que te paguen es incómodo. Dejá que Blox gestione tus cobros y vencimientos, para que vos solo te concentres en entrenar.',
    },
    {
      icon: '⚡',
      title: 'Tu método no es genérico',
      description: 'La mayoría de las apps te obligan a usar sus ejercicios y sus métodos. Vos necesitás libertad para subir tus videos y aplicar tu criterio profesional, no el de un algoritmo.',
    },
  ]

  return (
    <section ref={sectionRef} id="beneficios" className="py-28 px-5 md:px-16">
      <div className="max-w-[1280px] mx-auto">
        <div className="reveal mb-20">
          <div className="flex items-center gap-1 font-sans font-medium text-xs tracking-wider uppercase text-primary mb-0">
            <span className="text-sm">❓</span>¿Por qué Blox?
          </div>
          <h2 className="font-sans font-medium text-3xl md:text-5xl leading-tight tracking-tight text-foreground">
            Blox nace para que <span className="text-primary">recuperes tu tiempo</span>
          </h2>
          <p className="font-sans font-normal text-lg leading-relaxed text-muted-foreground mt-2">
            No somos otra plataforma que te dice cómo trabajar. Somos el apoyo que necesitás para que tu negocio crezca sin que vos pierdas la cabeza (ni el toque humano).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {problems.map((problem, index) => (
            <div
              key={index}
              className={`reveal delay-${index + 1} bg-card border border-border rounded-xl p-8 transition-all hover:shadow-md hover:-translate-y-0.5`}
            >
              <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center text-2xl mb-8">
                {problem.icon}
              </div>
              <h3 className="font-sans font-medium text-2xl leading-snug text-foreground mb-6">
                {problem.title}
              </h3>
              <p className="font-sans font-normal text-base leading-relaxed text-muted-foreground">
                {problem.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
