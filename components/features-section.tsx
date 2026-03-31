"use client"

import { useEffect, useRef } from 'react'

export function FeaturesSection() {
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
    <section ref={sectionRef} id="funcionalidades" className="py-28 px-5 md:px-16">
      <div className="max-w-[1280px] mx-auto">
        <div className="reveal text-center mb-10">
          <div className="flex items-center gap-1 font-sans font-medium text-xs tracking-wider uppercase text-primary justify-center mb-0">
            <span className="text-sm">⊞</span>Funcionalidades
          </div>
          <h2 className="font-sans font-medium text-3xl md:text-5xl leading-tight tracking-tight text-foreground">
            Gestioná tu negocio, <span className="text-primary">en un solo lugar</span>
          </h2>
        </div>

        <div className="flex flex-col gap-10 mt-10">
          {/* Feature 1: Rutinas */}
          <FeatureRow
            title="Rutinas en minutos"
            description={<>No pierdas tu tiempo con Excel. <span className="font-semibold text-primary">Armá rutinas y planes profesionales</span> en minutos usando tus propios ejercicios y plantillas personalizadas.</>}
            mockup={<RoutinesMockup />}
          />

          {/* Feature 2: Pagos */}
          <FeatureRow
            title="Automatizá los pagos"
            description="Chau charlas incómodas. Integrado con Mercado Pago, Stripe y PayPal para cobrar acá o en el exterior sin perseguir a nadie."
            mockup={<PaymentsMockup />}
            flip
          />

          {/* Feature 3: App con tu marca */}
          <FeatureRow
            title="App con tu marca"
            description="No sos un entrenador más en una lista. Tus alumnos se descargan una App que tiene tu identidad, tus videos y tu sello personal."
            mockup={<AppMockup />}
          />

          {/* Feature 4: Seguimiento */}
          <FeatureRow
            title="Seguimiento real"
            description={<>Conocé exactamente quién está entrenando, quién faltó y quién está a punto de abandonar. <span className="font-semibold text-primary">Actuá antes de perder un cliente.</span></>}
            mockup={<TrackingMockup />}
            flip
          />
        </div>
      </div>
    </section>
  )
}

function FeatureRow({ 
  title, 
  description, 
  mockup, 
  flip = false 
}: { 
  title: string
  description: React.ReactNode
  mockup: React.ReactNode
  flip?: boolean 
}) {
  return (
    <div className={`reveal grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-20 items-center`}>
      <div className={flip ? 'md:order-2' : ''}>
        <h3 className="font-sans font-medium text-3xl md:text-[40px] leading-tight text-foreground mb-6">
          {title}
        </h3>
        <p className="font-sans font-normal text-lg leading-relaxed text-muted">
          {description}
        </p>
      </div>
      <div className={`bg-secondary rounded-[20px] aspect-[600/640] overflow-hidden relative border border-border ${flip ? 'md:order-1' : ''}`}>
        {mockup}
      </div>
    </div>
  )
}

function RoutinesMockup() {
  return (
    <div className="w-full h-full p-7 bg-secondary flex flex-col gap-3">
      <div className="flex gap-2 mb-1">
        <div className="h-8 bg-primary/15 rounded-lg flex-1 flex items-center px-3">
          <span className="text-[0.68rem] text-primary font-mono">RUTINA — PECHO + TRÍCEPS</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <ExerciseRow name="Press de banca" sets="4×8 · 70kg" />
        <ExerciseRow name="Press inclinado" sets="3×12 · 22kg" />
        <div className="flex items-center gap-2 px-3 py-2.5 bg-primary/10 border border-primary/20 rounded-lg">
          <span className="text-[0.75rem] text-primary flex-1 font-semibold">+ Agregar ejercicio propio</span>
        </div>
        <ExerciseRow name="Aperturas en polea" sets="3×15 · 15kg" opacity />
      </div>
    </div>
  )
}

function ExerciseRow({ name, sets, opacity = false }: { name: string; sets: string; opacity?: boolean }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2.5 bg-card border border-border rounded-lg ${opacity ? 'opacity-50' : ''}`}>
      <span className="text-[0.75rem] text-foreground flex-1">{name}</span>
      <span className="font-mono text-[0.6rem] text-muted-foreground">{sets}</span>
    </div>
  )
}

function PaymentsMockup() {
  return (
    <div className="w-full h-full bg-[#1a1a2e] p-5 flex flex-col gap-2.5">
      <div className="font-mono text-[0.6rem] text-white/40 mb-1.5">ESTADO DE COBROS · DICIEMBRE</div>
      <PaymentRow initials="MG" name="Martina García" status="Al día" statusColor="green" />
      <PaymentRow initials="LM" name="Lucas Molina" status="Vence hoy" statusColor="yellow" initialsColor="yellow" />
      <PaymentRow initials="VR" name="Valeria Ruiz" status="Al día" statusColor="green" />
      <PaymentRow initials="RT" name="Rodrigo T." status="Al día" statusColor="green" />
      <div className="mt-2 p-2.5 bg-primary/20 rounded-lg text-center font-mono text-[0.62rem] text-[#72e0a0]">
        ⚡ Recordatorio automático enviado a Lucas
      </div>
    </div>
  )
}

function PaymentRow({ 
  initials, 
  name, 
  status, 
  statusColor,
  initialsColor = 'green'
}: { 
  initials: string
  name: string
  status: string
  statusColor: 'green' | 'yellow'
  initialsColor?: 'green' | 'yellow'
}) {
  const colors = {
    green: 'bg-primary/25 text-[#72e0a0]',
    yellow: 'bg-[rgba(163,98,0,0.3)] text-[#fbbf24]',
  }

  const statusColors = {
    green: 'bg-primary/30 text-[#72e0a0]',
    yellow: 'bg-[rgba(163,98,0,0.3)] text-[#fbbf24]',
  }

  return (
    <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg">
      <div className={`w-6 h-6 rounded-full ${colors[initialsColor]} font-mono text-[0.54rem] font-bold flex items-center justify-center shrink-0`}>
        {initials}
      </div>
      <span className="text-[0.72rem] text-white/80 font-medium flex-1">{name}</span>
      <span className={`font-mono text-[0.54rem] font-semibold px-2 py-0.5 rounded-full ${statusColors[statusColor]}`}>
        {status}
      </span>
    </div>
  )
}

function AppMockup() {
  return (
    <div className="w-full h-full bg-secondary flex items-center justify-center p-7">
      <div className="w-[180px] bg-[#111] rounded-[20px] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
        <div className="bg-[#1a1a1a] px-4 py-2.5 flex items-center justify-between">
          <span className="font-sans font-bold italic text-[0.85rem] text-white">Blox</span>
          <span className="text-[0.6rem] text-white/40">👤</span>
        </div>
        <div className="p-3.5 pt-2.5">
          <div className="font-mono text-[0.52rem] text-white/40 mb-2 tracking-wider">HOY</div>
          <div className="bg-primary/25 border border-primary/35 rounded-lg p-3 mb-2">
            <div className="text-[0.75rem] font-semibold text-white mb-1">Pecho + Tríceps</div>
            <div className="text-[0.62rem] text-white/50">5 ejercicios · 45 min est.</div>
            <div className="bg-primary text-white text-center rounded-lg py-1.5 text-[0.62rem] font-semibold mt-2">
              Empezar rutina →
            </div>
          </div>
          <div className="bg-white/5 rounded-lg p-2 mb-1.5">
            <div className="text-[0.65rem] text-white/60">📊 Adherencia semanal</div>
            <div className="font-mono text-[0.9rem] font-semibold text-[#72e0a0] mt-0.5">87%</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TrackingMockup() {
  return (
    <div className="w-full h-full bg-[#1a1a2e] p-5 flex flex-col gap-2.5">
      <div className="font-mono text-[0.6rem] text-white/40 mb-1.5">ALERTAS DE ADHERENCIA</div>
      <div className="bg-destructive/20 border border-destructive/30 rounded-lg p-2.5 mb-2">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 rounded-full bg-destructive/30 text-[#f87171] font-mono text-[0.54rem] font-bold flex items-center justify-center">
            LM
          </div>
          <span className="text-[0.72rem] text-white/80 font-medium">Lucas Molina</span>
        </div>
        <div className="text-[0.64rem] text-[#f87171]">⚠️ Sin actividad hace 5 días — riesgo de abandono</div>
      </div>
      <TrackingRow initials="MG" name="Martina García" percent="92%" />
      <TrackingRow initials="VR" name="Valeria Ruiz" percent="78%" />
      <TrackingRow initials="RT" name="Rodrigo T." percent="85%" />
    </div>
  )
}

function TrackingRow({ initials, name, percent }: { initials: string; name: string; percent: string }) {
  return (
    <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg">
      <div className="w-6 h-6 rounded-full bg-primary/25 text-[#72e0a0] font-mono text-[0.54rem] font-bold flex items-center justify-center shrink-0">
        {initials}
      </div>
      <span className="text-[0.72rem] text-white/80 font-medium flex-1">{name}</span>
      <span className="font-mono text-[0.54rem] font-semibold px-2 py-0.5 rounded-full bg-primary/30 text-[#72e0a0]">
        {percent}
      </span>
    </div>
  )
}
