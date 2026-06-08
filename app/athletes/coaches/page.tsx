import Link from 'next/link'
import { ChevronRight, CheckCircle2, Users, MapPin, ArrowLeft, Dumbbell, ExternalLink } from 'lucide-react'
import { MOCK_COACHES, MODALITY_LABELS } from '@/lib/athletes/mock-coaches'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Encontrá tu entrenador · Blox Athletes',
  description: 'Coaches verificados por Blox en LATAM. Entrenamiento personalizado desde $15 USD/mes.',
}

const FILTERS = ['Todos', 'CrossFit', 'HYROX', 'Online', 'Presencial', 'Halterofilia']

export default function CoachesPage() {
  return (
    <div style={{ minHeight: '100vh', paddingBottom: 80 }}>
      {/* Navbar */}
      <header
        className="sticky top-0 z-10 flex items-center gap-3 border-b px-4 py-3"
        style={{
          background: 'var(--color-ath-bg)',
          borderColor: 'var(--color-ath-border-subtle)',
        }}
      >
        <Link
          href="/login"
          className="flex size-9 items-center justify-center rounded-[8px] transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-ath-text-3)' }}
          aria-label="Volver"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
          Blox Athletes
        </span>
      </header>

      {/* Hero */}
      <div className="px-4 pb-6 pt-8">
        <div
          className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-widest"
          style={{
            background: 'var(--color-ath-brand-soft)',
            color: 'var(--color-ath-brand-light)',
          }}
        >
          <CheckCircle2 className="size-3" aria-hidden />
          Coaches verificados
        </div>
        <h1
          className="text-[30px] font-semibold leading-[1.1]"
          style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.025em' }}
        >
          Encontrá tu<br />entrenador
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
          Coaches en LATAM seleccionados por Blox. Entrenamiento personalizado desde{' '}
          <span style={{ color: 'var(--color-ath-text)', fontWeight: 600 }}>$15 USD/mes</span>.
        </p>
      </div>

      {/* Filter chips — horizontal scroll */}
      <div
        className="overflow-x-auto"
        style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <div className="flex gap-2 px-4 pb-2" style={{ width: 'max-content' }}>
          {FILTERS.map((f, i) => (
            <span
              key={f}
              className="cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80"
              style={
                i === 0
                  ? {
                      background: 'var(--color-ath-brand)',
                      borderColor: 'var(--color-ath-brand)',
                      color: '#F0F2EF',
                    }
                  : {
                      background: 'var(--color-ath-surface)',
                      borderColor: 'var(--color-ath-border)',
                      color: 'var(--color-ath-text-2)',
                    }
              }
            >
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Coaches list */}
      <div className="space-y-4 px-4 pt-6">
        {MOCK_COACHES.map((coach) => (
          <Link
            key={coach.slug}
            href={`/coaches/${coach.slug}`}
            className="block overflow-hidden rounded-[20px] border transition-transform active:scale-[0.99]"
            style={{
              background: 'var(--color-ath-surface)',
              borderColor: 'var(--color-ath-border)',
            }}
          >
            {/* Card body */}
            <div className="p-4">
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div
                  className="flex size-12 shrink-0 items-center justify-center rounded-[14px] text-[15px] font-bold"
                  style={{
                    background: 'linear-gradient(135deg, #3d8f63 0%, #1c4a33 100%)',
                    color: '#F0F2EF',
                  }}
                >
                  {coach.initials}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2
                        className="text-[16px] font-semibold leading-tight truncate"
                        style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.01em' }}
                      >
                        {coach.name}
                      </h2>
                      <p className="text-[12px]" style={{ color: 'var(--color-ath-text-3)' }}>
                        @{coach.handle}
                      </p>
                    </div>
                    {coach.verified && (
                      <span
                        className="shrink-0 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          background: 'var(--color-ath-brand-soft)',
                          borderColor: 'var(--color-ath-border-strong)',
                          color: 'var(--color-ath-brand-light)',
                        }}
                      >
                        <CheckCircle2 className="size-2.5" aria-hidden />
                        Verificado
                      </span>
                    )}
                  </div>

                  {/* Tags */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {coach.specialty.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          background: 'var(--color-ath-surface-2)',
                          borderColor: 'var(--color-ath-border)',
                          color: 'var(--color-ath-text-2)',
                        }}
                      >
                        {s}
                      </span>
                    ))}
                    <span
                      className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        background: 'var(--color-ath-surface-2)',
                        borderColor: 'var(--color-ath-border)',
                        color: 'var(--color-ath-text-2)',
                      }}
                    >
                      {MODALITY_LABELS[coach.modality]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats row */}
              <div
                className="mt-3 flex items-center gap-3 border-t pt-3 text-[12px]"
                style={{ borderColor: 'var(--color-ath-border-subtle)', color: 'var(--color-ath-text-3)' }}
              >
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden />
                  {coach.activeAthletes} atletas
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden />
                  {coach.location.split(',')[0]}
                </span>
                <span
                  className="ml-auto text-[13px] font-semibold"
                  style={{ color: 'var(--color-ath-text)' }}
                >
                  Desde {coach.currency}&nbsp;{coach.priceFrom}/mes
                </span>
              </div>
            </div>

            {/* CTA strip */}
            <div
              className="flex items-center justify-between border-t px-4 py-3"
              style={{
                borderColor: 'var(--color-ath-border-subtle)',
                background: 'var(--color-ath-surface-2)',
              }}
            >
              <span className="text-[13px] font-medium" style={{ color: 'var(--color-ath-brand-light)' }}>
                Ver perfil completo
              </span>
              <ChevronRight className="size-4" style={{ color: 'var(--color-ath-brand-light)' }} aria-hidden />
            </div>
          </Link>
        ))}

        {/* Coming soon placeholder */}
        <div
          className="rounded-[20px] border p-5 text-center"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
            borderStyle: 'dashed',
          }}
        >
          <div
            className="mx-auto mb-3 flex size-10 items-center justify-center rounded-[12px]"
            style={{ background: 'var(--color-ath-brand-soft)' }}
          >
            <Dumbbell className="size-5" style={{ color: 'var(--color-ath-brand-light)' }} aria-hidden />
          </div>
          <p className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
            Más coaches próximamente
          </p>
          <p className="mt-1 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
            Estamos verificando nuevos coaches en Argentina, México y Colombia.
          </p>
        </div>
      </div>

      {/* Coach join CTA */}
      <div
        className="mx-4 mt-6 rounded-[20px] border p-5"
        style={{
          background: 'var(--color-ath-surface)',
          borderColor: 'var(--color-ath-border-strong)',
        }}
      >
        <p className="text-[13px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
          ¿Sos entrenador personal?
        </p>
        <p className="mt-1 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
          Sumá tu perfil a Blox y conectá con atletas que buscan entrenamiento serio.
        </p>
        <a
          href="https://coach.getblox.io"
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] text-[13px] font-semibold transition-all active:scale-[0.98]"
          style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
        >
          Registrarme como coach
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </div>
  )
}
