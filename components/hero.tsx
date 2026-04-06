"use client"

import { useState } from 'react'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  sendWaitlistToMakeWebhook,
  tryConsumeWaitlistRateSlot,
} from '@/lib/landing-waitlist-submit'

const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

function displayLabelFromEmail(value: string) {
  const local = value.split('@')[0]?.trim() || ''
  return local || 'Usuario'
}

export function Hero() {
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handleJoin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorMsg('')
    if (!isValidEmail(email.trim())) {
      setStatus('error')
      setErrorMsg('Ingresá un email válido para continuar.')
      return
    }

    if (isLandingHoneypotFilled(honeypot)) {
      setStatus('loading')
      await new Promise((r) => setTimeout(r, 400))
      const trimmed = email.trim()
      localStorage.setItem('blox_email', trimmed)
      localStorage.setItem('blox_name', displayLabelFromEmail(trimmed))
      setStatus('success')
      setEmail('')
      setHoneypot('')
      return
    }

    if (!tryConsumeWaitlistRateSlot()) {
      setStatus('error')
      setErrorMsg('Demasiados intentos, esperá un momento')
      return
    }

    setStatus('loading')
    const trimmed = email.trim()
    await sendWaitlistToMakeWebhook(trimmed)
    localStorage.setItem('blox_email', trimmed)
    localStorage.setItem('blox_name', displayLabelFromEmail(trimmed))
    setStatus('success')
    setEmail('')
    setHoneypot('')
  }

  const showInputError = status === 'error' && errorMsg

  return (
    <section className="py-20 md:py-28 px-5 md:px-16 text-center max-w-[1408px] mx-auto">
      <div className="max-w-[768px] mx-auto">
        <h1 className="font-medium text-4xl md:text-[56px] leading-[1.2] tracking-tight text-[#1a1a1a] mb-6 animate-fade-up">
          La plataforma que <span className="text-[#2a6b4a]">escala tu negocio</span> de entrenamiento
        </h1>

        <p className="font-normal text-lg leading-relaxed text-[#1a1a1a] max-w-[650px] mx-auto mb-8 animate-fade-up-delay-1">
          Gestioná tus alumnos, automatizá tus cobros y mantené tu criterio profesional, todo desde un solo lugar. Sin vueltas.
        </p>

        {status === 'success' ? (
          <div
            className="mx-auto max-w-[560px] rounded-xl px-5 py-4 text-left animate-fade-up-delay-2"
            style={{ backgroundColor: '#f4f9f4' }}
          >
            <p className="text-base font-medium text-[#1a1a1a]">
              ¡Listo! Revisá tu correo para los próximos pasos.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleJoin(e)}
            className="relative flex flex-col items-center gap-4 animate-fade-up-delay-2"
          >
            <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-[560px] sm:max-w-none sm:w-auto justify-center">
              <div className="w-full sm:w-[375px] flex flex-col items-stretch">
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Tu email para reservar el lugar"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (status === 'error') {
                      setStatus('idle')
                      setErrorMsg('')
                    }
                  }}
                  disabled={status === 'loading'}
                  aria-invalid={showInputError ? true : undefined}
                  className={[
                    'h-12 w-full rounded-xl border bg-[#faf9f6] px-4 text-base text-[#1a1a1a]',
                    'placeholder:text-[#8f8e8b]',
                    'border-[#f7f4e8]',
                    'focus:outline-none focus:ring-2 focus:ring-[#2a6b4a] focus:ring-offset-0',
                    'disabled:opacity-60',
                    showInputError ? 'border-red-400' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
                {showInputError && (
                  <p className="mt-1.5 text-left text-sm text-red-500">
                    {errorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={status === 'loading'}
                className="h-12 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-lg font-medium text-white transition-colors hover:bg-[#235a3e] disabled:opacity-60 disabled:pointer-events-none w-full sm:w-auto min-w-[min(100%,280px)]"
              >
                {status === 'loading' ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Unirme a la waitlist
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden
                    >
                      <path
                        d="M3 8H13M13 8L9 4M13 8L9 12"
                        stroke="white"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 flex items-center justify-center gap-2 text-[13px] text-muted-foreground animate-fade-up-delay-3">
          <span className="text-[#d48c00] text-sm tracking-wider">★★★★★</span>
          <span>+500 entrenadores en LATAM</span>
          <span className="text-border-dark">·</span>
          <span>14 días gratis · Sin tarjeta</span>
        </div>
      </div>

      {/* Dashboard Screenshot */}
      <div className="mt-16 rounded-[20px] overflow-hidden bg-[#e8e7e2] aspect-[1440/810] relative shadow-[0_12px_40px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] animate-fade-up-delay-3">
        <DashboardMockup />
      </div>
    </section>
  )
}

function DashboardMockup() {
  return (
    <div className="w-full h-full bg-[#111] flex flex-col">
      {/* Browser Bar */}
      <div className="bg-[#1c1c1c] px-4 py-2.5 flex items-center gap-1.5 border-b border-white/5 shrink-0">
        <div className="w-2.5 h-2.5 rounded-full bg-[#f87171]" />
        <div className="w-2.5 h-2.5 rounded-full bg-[#fbbf24]" />
        <div className="w-2.5 h-2.5 rounded-full bg-[#4ade80]" />
        <div className="flex-1 text-center font-mono text-[0.6rem] text-white/20">
          app.blox.lat — Panel del entrenador
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <div className="hidden md:block bg-[#151515] w-[200px] shrink-0 border-r border-white/5 py-4">
          <div className="font-bold italic text-[0.95rem] text-white px-4 pb-3.5 border-b border-white/5 mb-3">
            Blox
          </div>
          <div className="font-mono text-[0.5rem] tracking-[0.14em] uppercase text-white/20 px-4 py-3">
            Principal
          </div>
          <SidebarItem icon="📊" label="Dashboard" active />
          <SidebarItem icon="👥" label="Clientes" />
          <SidebarItem icon="🏋️" label="Rutinas" />
          <div className="font-mono text-[0.5rem] tracking-[0.14em] uppercase text-white/20 px-4 py-3 pt-4">
            Gestión
          </div>
          <SidebarItem icon="💳" label="Pagos" />
          <SidebarItem icon="📅" label="Agenda" />
          <SidebarItem icon="📈" label="Reportes" />
        </div>

        {/* Main Content */}
        <div className="flex-1 p-5 md:p-6 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[0.72rem] text-white/40">Buenos días, Rodrigo 👋</div>
              <div className="font-semibold text-base text-white">Tu semana en un vistazo</div>
            </div>
            <button className="bg-primary text-white text-[0.7rem] font-semibold px-3 py-1.5 rounded-lg hidden sm:block">
              + Nuevo cliente
            </button>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-3 gap-2.5 mb-4">
            <KPIBox value="17" label="Clientes activos" trend="↑ 2 este mes" />
            <KPIBox value="87%" label="Adherencia" trend="↑ 12% vs ant." />
            <KPIBox value="$204" label="Ingresos mes (USD)" trend="en tiempo real" />
          </div>

          {/* Table Header */}
          <div className="hidden sm:grid grid-cols-[1fr_90px_80px_70px] px-2 py-1 font-mono text-[0.54rem] tracking-wider text-white/25 uppercase">
            <span>Cliente</span>
            <span>Estado</span>
            <span>Adherencia</span>
            <span>Pago</span>
          </div>

          {/* Table Rows */}
          <TableRow name="Martina García" initials="MG" status="Activa" statusColor="green" adherence={92} payment="Al día" paymentColor="green" />
          <TableRow name="Lucas Molina" initials="LM" status="Riesgo" statusColor="red" adherence={38} payment="Pendiente" paymentColor="yellow" initialsColor="red" />
          <TableRow name="Valeria Ruiz" initials="VR" status="Activa" statusColor="green" adherence={78} payment="Al día" paymentColor="green" />
          <TableRow name="Rodrigo T." initials="RT" status="Activo" statusColor="green" adherence={85} payment="Al día" paymentColor="green" />
        </div>
      </div>
    </div>
  )
}

function SidebarItem({ icon, label, active = false }: { icon: string; label: string; active?: boolean }) {
  return (
    <div className={`flex items-center gap-2 px-4 py-2 text-[0.72rem] cursor-pointer ${
      active 
        ? 'bg-primary/20 text-white border-l-[3px] border-primary' 
        : 'text-white/40 hover:bg-white/5'
    }`}>
      <span className="text-[0.8rem] w-4 text-center">{icon}</span>
      {label}
    </div>
  )
}

function KPIBox({ value, label, trend }: { value: string; label: string; trend: string }) {
  return (
    <div className="bg-white/5 border border-white/5 rounded-lg p-3">
      <div className="font-mono text-lg md:text-xl font-semibold text-white">{value}</div>
      <div className="text-[0.58rem] text-white/30 mt-0.5 font-mono tracking-wider uppercase">{label}</div>
      <div className="text-[0.58rem] text-[#72e0a0] mt-1 font-semibold">{trend}</div>
    </div>
  )
}

function TableRow({ 
  name, 
  initials, 
  status, 
  statusColor, 
  adherence, 
  payment, 
  paymentColor,
  initialsColor = 'green'
}: { 
  name: string
  initials: string
  status: string
  statusColor: 'green' | 'red' | 'yellow'
  adherence: number
  payment: string
  paymentColor: 'green' | 'red' | 'yellow'
  initialsColor?: 'green' | 'red'
}) {
  const statusColors = {
    green: 'bg-primary/20 text-[#72e0a0]',
    red: 'bg-destructive/20 text-[#f87171]',
    yellow: 'bg-[rgba(163,98,0,0.2)] text-[#fbbf24]',
  }

  const initialsColors = {
    green: 'bg-primary/25 text-[#72e0a0]',
    red: 'bg-destructive/20 text-[#f87171]',
  }

  const barColors = {
    green: 'bg-gradient-to-r from-primary to-[#72e0a0]',
    red: 'bg-gradient-to-r from-[#b83232] to-[#f87171]',
    yellow: 'bg-gradient-to-r from-[#a36200] to-[#fbbf24]',
  }

  return (
    <div className="grid grid-cols-[1fr_90px_80px_70px] px-2 py-2 rounded-lg items-center hover:bg-white/5">
      <div className="flex items-center gap-2 text-[0.72rem] text-white font-medium">
        <div className={`w-6 h-6 rounded-full ${initialsColors[initialsColor]} font-mono text-[0.54rem] font-bold flex items-center justify-center`}>
          {initials}
        </div>
        <span className="hidden sm:inline">{name}</span>
      </div>
      <div>
        <span className={`font-mono text-[0.54rem] font-semibold px-2 py-0.5 rounded-full ${statusColors[statusColor]}`}>
          {status}
        </span>
      </div>
      <div className="text-[0.68rem] text-white/45">
        <div className="bg-white/10 rounded-full h-0.5 overflow-hidden">
          <div 
            className={`h-full rounded-full ${statusColor === 'red' ? barColors.red : barColors.green}`} 
            style={{ width: `${adherence}%` }}
          />
        </div>
      </div>
      <div>
        <span className={`font-mono text-[0.54rem] font-semibold px-2 py-0.5 rounded-full ${statusColors[paymentColor]}`}>
          {payment}
        </span>
      </div>
    </div>
  )
}
