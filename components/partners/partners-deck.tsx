'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  BarChart3,
  BookOpen,
  Box,
  Check,
  Droplets,
  Gift,
  HeartPulse,
  MapPin,
  MessageCircle,
  PackageOpen,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trophy,
  UsersRound,
  Zap,
} from 'lucide-react'
import { PartnerApplicationForm } from '@/components/partners/partner-application-form'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'

const SLIDE_COUNT = 11

const CATEGORY_LABELS = [
  'Recovery',
  'Nutrición',
  'Hidratación',
  'Bienestar',
  'Equipamiento',
  'Indumentaria',
  'Tecnología',
  'Salud y prevención',
]

const JOIN_OPTIONS = [
  [BadgePercent, 'Beneficio exclusivo'],
  [PackageOpen, 'Sampling'],
  [Box, 'Packs deportivos'],
  [Zap, 'Activaciones'],
  [BookOpen, 'Educación'],
  [Gift, 'Premios'],
  [UsersRound, 'Club deals'],
] as const

const BRAND_RESULTS = [
  [MapPin, 'Contexto', 'Presencia en momentos de uso reales.'],
  [UsersRound, 'Comunidad', 'Atletas, staffs, clubes y equipos.'],
  [ScanLine, 'Medición', 'Códigos, links, canjes e interés.'],
  [MessageCircle, 'Feedback', 'Aprendizaje directo del atleta.'],
  [Trophy, 'Contenido', 'Historias con deportistas reales.'],
  [ShieldCheck, 'Continuidad', 'Una alianza que puede crecer.'],
] as const

export function PartnersDeck() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const [activeSlide, setActiveSlide] = useState(0)

  const goToSlide = useCallback(
    (index: number, animated = true) => {
      const viewport = viewportRef.current
      if (!viewport) return

      const next = Math.max(0, Math.min(SLIDE_COUNT - 1, index))
      viewport.scrollTo({
        left: next * viewport.clientWidth,
        behavior: animated && !reduceMotion ? 'smooth' : 'auto',
      })
      setActiveSlide(next)
    },
    [reduceMotion],
  )

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const width = viewport.clientWidth || 1
        setActiveSlide(Math.round(viewport.scrollLeft / width))
      })
    }

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      event.preventDefault()
      viewport.scrollLeft += event.deltaY
    }

    viewport.addEventListener('scroll', onScroll, { passive: true })
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('scroll', onScroll)
      viewport.removeEventListener('wheel', onWheel)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        goToSlide(activeSlide + 1, false)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goToSlide(activeSlide - 1, false)
      } else if (event.key === 'Home') {
        event.preventDefault()
        goToSlide(0, false)
      } else if (event.key === 'End') {
        event.preventDefault()
        goToSlide(SLIDE_COUNT - 1, false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeSlide, goToSlide])

  useEffect(() => {
    const onResize = () => goToSlide(activeSlide, false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [activeSlide, goToSlide])

  return (
    <div className="fixed inset-0 overflow-hidden bg-[var(--blox-deep)] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_12%,rgba(90,228,147,0.10),transparent_31%),linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:auto,56px_56px,56px_56px]" aria-hidden />

      <header className="fixed inset-x-0 top-0 z-40 flex h-[66px] items-center justify-between border-b border-white/[0.07] bg-[rgba(12,14,11,0.82)] px-4 backdrop-blur-xl sm:px-7">
        <div className="flex items-center gap-3">
          <TeamsLogo widthPx={72} />
          <span className="h-5 w-px bg-white/10" aria-hidden />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-mint)]">
              Partners
            </p>
            <p className="hidden text-[10px] text-white/38 sm:block">Propuesta de partnership</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tabular-nums text-white/40">
            {String(activeSlide + 1).padStart(2, '0')} / {SLIDE_COUNT}
          </span>
          <Link
            href="/partners"
            className="rounded-full border border-white/12 px-3.5 py-2 text-[11px] font-semibold text-white/64 transition-[border-color,color,transform] duration-150 hover:border-white/25 hover:text-white active:scale-[0.97]"
          >
            Ver landing
          </Link>
        </div>
      </header>

      <main
        ref={viewportRef}
        className="partners-deck-scroll relative z-[1] flex h-[100dvh] w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth"
        aria-roledescription="presentación"
        aria-label="Propuesta Blox Partners"
      >
        <DeckSlide number="01" label="Portada">
          <div className="grid w-full items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="max-w-[850px]">
              <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(90,228,147,0.2)] bg-[rgba(90,228,147,0.07)] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.17em] text-[var(--blox-mint)] sm:text-[10px]">
                <Sparkles className="size-3" aria-hidden />
                Blox Partners
              </div>
              <h1 className="mt-5 text-[clamp(44px,7.3vw,100px)] font-medium leading-[0.91] tracking-[-0.06em]">
                Marcas que cuidan al <span className="text-[var(--blox-mint)]">atleta.</span>
              </h1>
              <p className="mt-6 max-w-[680px] text-[clamp(14px,1.5vw,20px)] leading-[1.55] text-white/56">
                Una propuesta para marcas de nutrición, recovery, hidratación, bienestar, equipamiento y performance deportiva.
              </p>
            </div>
            <DeckOrbit />
          </div>
        </DeckSlide>

        <DeckSlide number="02" label="Qué es Blox">
          <div className="grid w-full items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <DeckEyebrow>Qué es Blox</DeckEyebrow>
              <h2 className="mt-5 text-[clamp(36px,5.4vw,76px)] font-medium leading-[0.98] tracking-[-0.05em]">
                Tecnología para tomar mejores decisiones sobre el{' '}
                <span className="text-[var(--blox-mint)]">cuidado.</span>
              </h2>
            </div>
            <div className="rounded-[26px] border border-white/[0.09] bg-white/[0.025] p-6 sm:p-8">
              <p className="text-[clamp(15px,1.7vw,21px)] leading-[1.6] text-white/70">
                BLOX conecta entrenamiento, disponibilidad, carga, recuperación y comunicación para que clubes, equipos, staffs y atletas trabajen con una misma señal.
              </p>
              <div className="mt-7 grid grid-cols-2 gap-2.5">
                {['Entrenamiento', 'Seguimiento', 'Disponibilidad', 'Comunidad'].map((item) => (
                  <div key={item} className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-black/10 px-3 py-2.5 text-[11px] font-semibold text-white/58 sm:text-[12px]">
                    <Check className="size-3.5 text-[var(--blox-mint)]" aria-hidden />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="03" label="El problema">
          <div className="w-full">
            <DeckEyebrow>El problema</DeckEyebrow>
            <h2 className="mt-5 max-w-[940px] text-[clamp(36px,5.4vw,74px)] font-medium leading-[0.98] tracking-[-0.05em]">
              El atleta necesita más que entrenar.{' '}
              <span className="text-white/35">Necesita ser cuidado.</span>
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
              {[
                [Activity, 'Carga', 'Entrena y compite cada semana.'],
                [HeartPulse, 'Recuperación', 'Llega con fatiga, molestias o poco descanso.'],
                [Droplets, 'Hábitos', 'Necesita soluciones en el momento correcto.'],
                [ShieldCheck, 'Confianza', 'El club busca aliados, no solo publicidad.'],
              ].map(([Icon, title, copy]) => {
                const CardIcon = Icon as typeof Activity
                return (
                  <div key={title as string} className="rounded-[20px] border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                    <CardIcon className="size-4 text-[var(--blox-mint)] sm:size-5" aria-hidden />
                    <h3 className="mt-5 text-[14px] font-semibold sm:text-[17px]">{title as string}</h3>
                    <p className="mt-2 hidden text-[12px] leading-5 text-white/42 sm:block">{copy as string}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="04" label="Blox Partners">
          <div className="mx-auto w-full max-w-[1040px] text-center">
            <DeckEyebrow centered>Qué es Blox Partners</DeckEyebrow>
            <h2 className="mt-5 text-[clamp(36px,5.3vw,72px)] font-medium leading-[0.98] tracking-[-0.05em]">
              Una red de beneficios, experiencias y contenido para el{' '}
              <span className="text-[var(--blox-mint)]">cuidado del atleta.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-[720px] text-[clamp(13px,1.5vw,18px)] leading-[1.55] text-white/52">
              No buscamos sumar marcas por sumar. Buscamos partners que puedan aportar valor real al día a día del jugador.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {CATEGORY_LABELS.map((category) => (
                <span key={category} className="rounded-full border border-white/[0.09] bg-white/[0.025] px-3 py-2 text-[10px] font-semibold text-white/58 sm:px-4 sm:text-[12px]">
                  {category}
                </span>
              ))}
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="05" label="Blox en el terreno">
          <div className="grid w-full items-center gap-5 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14">
            <div>
              <DeckEyebrow>Alianza activa · Rosario</DeckEyebrow>
              <h2 className="mt-4 max-w-[760px] text-[clamp(29px,4.5vw,64px)] font-medium leading-[0.98] tracking-[-0.05em] sm:mt-5">
                Nació para jugar entre amigos.{' '}
                <span className="text-[var(--blox-mint)]">Hoy suma tecnología para cuidar al plantel.</span>
              </h2>
              <p className="mt-4 max-w-[690px] text-[12px] leading-[1.55] text-white/52 sm:mt-5 sm:text-[16px]">
                Fundado en 1941, Club Los Caranchos es una comunidad deportiva de Rosario. BLOX ya
                trabaja junto a su Plantel Superior de Rugby para conectar jugadores, divisiones y staff.
              </p>

              <dl className="mt-5 grid grid-cols-3 divide-x divide-white/[0.08] rounded-[18px] border border-white/[0.08] bg-white/[0.025] sm:mt-7">
                {[
                  ['1941', 'Año de origen'],
                  ['3 divisiones', 'Plantel Superior'],
                  ['Rosario', 'En competencia'],
                ].map(([value, label]) => (
                  <div key={value} className="flex min-w-0 flex-col px-2.5 py-3 sm:px-4 sm:py-4">
                    <dt className="order-2 mt-1 text-[8px] uppercase tracking-[0.14em] text-white/32 sm:text-[9px]">{label}</dt>
                    <dd className="order-1 text-[12px] font-semibold leading-tight text-white sm:text-[16px]">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-[440px]">
              <div className="pointer-events-none absolute -inset-3 rounded-[32px] bg-[radial-gradient(circle_at_50%_40%,rgba(90,228,147,0.14),transparent_68%)] blur-xl" aria-hidden />
              <article className="relative overflow-hidden rounded-[24px] border border-[rgba(90,228,147,0.18)] bg-[linear-gradient(145deg,rgba(90,228,147,0.075),rgba(255,255,255,0.018)_48%,rgba(6,13,8,0.78))] p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,0.34)] sm:rounded-[28px] sm:p-6 lg:p-7">
                <div className="pointer-events-none absolute -right-16 -top-20 size-60 rounded-full border border-[rgba(90,228,147,0.09)]" aria-hidden />
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(90,228,147,0.24)] bg-[rgba(90,228,147,0.08)] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-[var(--blox-mint)] sm:text-[9px]">
                    <span className="size-1.5 rounded-full bg-[var(--blox-mint)] shadow-[0_0_12px_rgba(90,228,147,0.75)]" aria-hidden />
                    Alianza activa
                  </div>
                  <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-white/30 sm:text-[9px]">Plantel Superior</span>
                </div>

                <div className="relative flex items-center justify-center gap-5 py-3 sm:gap-7 sm:py-5 lg:py-6">
                  <TeamsLogo href="/" widthPx={112} />
                  <span className="text-[22px] font-light text-white/18 sm:text-[28px]" aria-hidden>×</span>
                  <div className="flex size-[84px] items-center justify-center rounded-[20px] border border-white/10 bg-[#f7f8f3] p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.25)] sm:size-[112px] sm:p-3.5 lg:size-[126px]">
                    <Image
                      src="/partners/club-los-caranchos.png"
                      alt="Escudo de Club Los Caranchos"
                      width={527}
                      height={693}
                      className="h-full w-auto object-contain mix-blend-multiply"
                    />
                  </div>
                </div>

                <div className="relative border-t border-white/[0.09] pt-3 sm:pt-4">
                  <p className="text-[12px] font-semibold sm:text-[15px]">Primera · Reserva · Pre-reserva</p>
                  <p className="mt-1 text-[9px] leading-4 text-white/42 sm:text-[11px]">
                    Plantel, rutinas, disponibilidad, carga y permisos de staff.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5 sm:mt-4">
                    {['Consola del club', 'App del jugador', 'Seguimiento'].map((item) => (
                      <span key={item} className="rounded-full border border-white/[0.08] bg-black/10 px-2.5 py-1 text-[8px] font-semibold text-white/48 sm:text-[9px]">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="06" label="Por qué tu marca">
          <div className="grid w-full items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <DeckEyebrow>Por qué tiene sentido</DeckEyebrow>
              <h2 className="mt-5 text-[clamp(36px,5.2vw,72px)] font-medium leading-[0.98] tracking-[-0.05em]">
                Tu producto aparece donde{' '}
                <span className="text-[var(--blox-mint)]">realmente importa.</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                ['Pre-entreno', 'Preparación'],
                ['Post-entreno', 'Recuperación'],
                ['Competencia', 'Performance'],
                ['Vuelta al juego', 'Prevención'],
                ['Concentración', 'Equipo'],
                ['Compra grupal', 'Comunidad'],
              ].map(([moment, context], index) => (
                <div key={moment} className="rounded-[18px] border border-white/[0.08] bg-white/[0.025] p-4">
                  <p className="font-mono text-[9px] tabular-nums text-[var(--blox-mint)]">0{index + 1}</p>
                  <h3 className="mt-4 text-[13px] font-semibold sm:text-[16px]">{moment}</h3>
                  <p className="mt-1 text-[10px] text-white/35 sm:text-[12px]">{context}</p>
                </div>
              ))}
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="07" label="Formas de sumarse">
          <div className="w-full">
            <DeckEyebrow>Formas de sumarse</DeckEyebrow>
            <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="max-w-[820px] text-[clamp(36px,5vw,70px)] font-medium leading-[0.98] tracking-[-0.05em]">
                El beneficio lo definimos{' '}
                <span className="text-white/35">juntos.</span>
              </h2>
              <p className="max-w-[330px] text-[12px] leading-5 text-white/42 sm:text-[14px]">
                La clave es que tenga valor real para el atleta.
              </p>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {JOIN_OPTIONS.map(([Icon, label]) => (
                <div key={label} className="flex min-h-[82px] flex-col justify-between rounded-[18px] border border-white/[0.08] bg-white/[0.025] p-3.5 sm:min-h-[104px] sm:p-4">
                  <Icon className="size-4 text-[var(--blox-mint)]" aria-hidden />
                  <p className="mt-3 text-[11px] font-semibold sm:text-[13px]">{label}</p>
                </div>
              ))}
              <div className="flex min-h-[82px] items-end rounded-[18px] border border-[rgba(90,228,147,0.2)] bg-[rgba(90,228,147,0.07)] p-3.5 sm:min-h-[104px] sm:p-4">
                <p className="text-[11px] font-semibold text-[var(--blox-mint)] sm:text-[13px]">¿Otra idea? La diseñamos.</p>
              </div>
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="08" label="Qué gana la marca">
          <div className="w-full">
            <DeckEyebrow>Qué gana la marca</DeckEyebrow>
            <h2 className="mt-5 max-w-[900px] text-[clamp(36px,5.2vw,72px)] font-medium leading-[0.98] tracking-[-0.05em]">
              Más que visibilidad: contexto, comunidad y{' '}
              <span className="text-[var(--blox-mint)]">prueba real.</span>
            </h2>
            <div className="mt-7 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              {BRAND_RESULTS.map(([Icon, title, text]) => (
                <div key={title} className="rounded-[18px] border border-white/[0.08] bg-white/[0.025] p-3.5 sm:p-4">
                  <Icon className="size-4 text-[var(--blox-mint)]" aria-hidden />
                  <h3 className="mt-3 text-[12px] font-semibold sm:text-[14px]">{title}</h3>
                  <p className="mt-1 hidden text-[11px] leading-4 text-white/38 sm:block">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="09" label="Activaciones">
          <div className="w-full">
            <DeckEyebrow>Activaciones posibles</DeckEyebrow>
            <h2 className="mt-5 max-w-[900px] text-[clamp(36px,5.2vw,72px)] font-medium leading-[0.98] tracking-[-0.05em]">
              Experiencias que se viven,{' '}
              <span className="text-white/35">no solo se publican.</span>
            </h2>
            <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                ['Recovery Session', 'Demo, circuito práctico, contenido y beneficio para jugadores.'],
                ['Nutrition & Hydration Day', 'Educación, sampling, pack para el plantel y código exclusivo.'],
                ['Athlete Care Day', 'Hábitos, descanso, prevención y recuperación con el equipo.'],
              ].map(([title, text], index) => (
                <article key={title} className="relative overflow-hidden rounded-[20px] border border-white/[0.08] bg-white/[0.025] p-4 sm:min-h-[190px] sm:p-5">
                  <span className="font-mono text-[9px] text-[var(--blox-mint)]">0{index + 1}</span>
                  <h3 className="mt-4 text-[15px] font-semibold sm:mt-10 sm:text-[19px]">{title}</h3>
                  <p className="mt-2 hidden text-[11px] leading-5 text-white/40 sm:block">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </DeckSlide>

        <DeckSlide number="10" label="Cómo arrancamos">
          <div className="w-full">
            <DeckEyebrow>Cómo arrancamos</DeckEyebrow>
            <h2 className="mt-5 text-[clamp(36px,5.4vw,74px)] font-medium leading-[0.98] tracking-[-0.05em]">
              Empezamos simple. Medimos.{' '}
              <span className="text-[var(--blox-mint)]">Mejoramos.</span>
            </h2>
            <div className="mt-8 grid grid-cols-5 gap-2">
              {[
                ['01', 'Nos conocemos'],
                ['02', 'Definimos el aporte'],
                ['03', 'Activamos'],
                ['04', 'Medimos'],
                ['05', 'Escalamos'],
              ].map(([number, label]) => (
                <div key={number} className="border-t border-[rgba(90,228,147,0.22)] pt-3 sm:pt-4">
                  <p className="font-mono text-[9px] text-[var(--blox-mint)] sm:text-[10px]">{number}</p>
                  <p className="mt-3 text-[10px] font-semibold leading-4 sm:text-[14px]">{label}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 max-w-[720px] text-[13px] leading-6 text-white/42 sm:text-[16px]">
              Si la acción funciona, la llevamos a más equipos, más momentos y una relación recurrente.
            </p>
          </div>
        </DeckSlide>

        <DeckSlide number="11" label="Sumate">
          <div className="grid w-full items-start gap-4 lg:grid-cols-[0.7fr_1.3fr] lg:gap-8">
            <div>
              <DeckEyebrow>Próximo paso</DeckEyebrow>
              <h2 className="mt-4 text-[clamp(30px,4.5vw,62px)] font-medium leading-[0.98] tracking-[-0.05em]">
                ¿Listos para cuidar mejor al atleta?
              </h2>
              <p className="mt-4 hidden max-w-[430px] text-[13px] leading-6 text-white/45 sm:block">
                Contanos qué hace tu marca y cómo podría aportar. Te respondemos dentro de las próximas 24 hs.
              </p>
            </div>
            <div className="rounded-[22px] border border-white/[0.09] bg-[rgba(255,255,255,0.025)] p-3 sm:p-5">
              <PartnerApplicationForm variant="deck" />
            </div>
          </div>
        </DeckSlide>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 flex h-[58px] items-center justify-between border-t border-white/[0.07] bg-[rgba(12,14,11,0.86)] px-4 backdrop-blur-xl sm:px-7">
        <div className="flex min-w-0 items-center gap-2">
          {Array.from({ length: SLIDE_COUNT }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToSlide(index)}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                index === activeSlide
                  ? 'w-7 bg-[var(--blox-mint)]'
                  : 'w-1.5 bg-white/18 hover:bg-white/35'
              }`}
              aria-label={`Ir a la diapositiva ${index + 1}`}
              aria-current={index === activeSlide ? 'step' : undefined}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-2 hidden text-[10px] text-white/30 sm:inline">Usá ← → o deslizá</span>
          <button
            type="button"
            onClick={() => goToSlide(activeSlide - 1)}
            disabled={activeSlide === 0}
            className="flex size-9 items-center justify-center rounded-full border border-white/12 text-white transition-[border-color,background-color,transform,opacity] duration-150 hover:border-white/25 hover:bg-white/[0.05] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Diapositiva anterior"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(activeSlide + 1)}
            disabled={activeSlide === SLIDE_COUNT - 1}
            className="flex size-9 items-center justify-center rounded-full bg-[var(--blox-mint)] text-[var(--blox-deep)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-25"
            aria-label="Diapositiva siguiente"
          >
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}

function DeckSlide({
  number,
  label,
  children,
}: {
  number: string
  label: string
  children: React.ReactNode
}) {
  return (
    <section
      className="relative flex h-[100dvh] min-w-full snap-start snap-always items-center overflow-hidden px-4 pb-[72px] pt-[80px] sm:px-8 lg:px-14"
      aria-label={`${number}. ${label}`}
    >
      <span className="pointer-events-none absolute -right-[0.02em] top-[0.32em] select-none text-[clamp(130px,24vw,360px)] font-semibold leading-none tracking-[-0.1em] text-white/[0.018]" aria-hidden>
        {number}
      </span>
      <div className="relative z-[1] mx-auto flex max-h-[calc(100dvh-152px)] w-full max-w-[1180px] items-center">
        {children}
      </div>
    </section>
  )
}

function DeckEyebrow({ centered = false, children }: { centered?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-2 ${centered ? 'justify-center' : ''}`}>
      <span className="h-px w-6 bg-[rgba(90,228,147,0.4)]" aria-hidden />
      <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--blox-mint)] sm:text-[10px]">
        {children}
      </span>
    </div>
  )
}

function DeckOrbit() {
  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-[390px] lg:block" aria-hidden>
      <div className="absolute inset-[4%] rounded-full border border-white/[0.06]" />
      <div className="absolute inset-[22%] rounded-full border border-[rgba(90,228,147,0.15)]" />
      <div className="absolute left-1/2 top-1/2 flex size-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(90,228,147,0.28)] bg-[#111611] text-[18px] font-semibold shadow-[0_0_70px_rgba(90,228,147,0.12)]">
        BLOX
      </div>
      {[HeartPulse, Droplets, Trophy, BarChart3].map((Icon, index) => {
        const position = [
          'left-1/2 top-0 -translate-x-1/2',
          'right-0 top-1/2 -translate-y-1/2',
          'bottom-0 left-1/2 -translate-x-1/2',
          'left-0 top-1/2 -translate-y-1/2',
        ][index]
        return (
          <div key={index} className={`absolute ${position} flex size-14 items-center justify-center rounded-2xl border border-white/[0.09] bg-[#141613] text-[var(--blox-mint)] shadow-[0_14px_40px_rgba(0,0,0,0.3)]`}>
            <Icon className="size-5" />
          </div>
        )
      })}
    </div>
  )
}
