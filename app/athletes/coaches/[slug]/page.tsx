import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, MapPin, Users, Check, MessageCircle } from 'lucide-react'
import { getCoachBySlug, MODALITY_LABELS } from '@/lib/athletes/mock-coaches'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const coach = getCoachBySlug(slug)
  if (!coach) return { title: 'Entrenador no encontrado' }
  return {
    title: `${coach.name} · Blox Athletes`,
    description: coach.bio.slice(0, 160),
  }
}

export default async function CoachDetailPage({ params }: Props) {
  const { slug } = await params
  const coach = getCoachBySlug(slug)
  if (!coach) notFound()

  const whatsappUrl = coach.contactWhatsapp
    ? `https://wa.me/${coach.contactWhatsapp}?text=${encodeURIComponent(`Hola ${coach.name}, te encontré en Blox Athletes y me interesa conocer más sobre tus planes de entrenamiento.`)}`
    : null

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 120 }}>
      {/* Navbar */}
      <header
        className="sticky top-0 z-10 flex items-center gap-3 border-b px-4 py-3"
        style={{ background: 'var(--color-ath-bg)', borderColor: 'var(--color-ath-border-subtle)' }}
      >
        <Link
          href="/coaches"
          className="flex size-9 items-center justify-center rounded-[8px] transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-ath-text-3)' }}
          aria-label="Volver a coaches"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
          Perfil del coach
        </span>
      </header>

      <div className="px-4">
        {/* Hero */}
        <div className="py-8">
          <div className="flex items-start gap-4">
            {/* Avatar large */}
            <div
              className="flex size-20 shrink-0 items-center justify-center rounded-[20px] text-[22px] font-bold"
              style={{
                background: 'linear-gradient(135deg, #3d8f63 0%, #1c4a33 100%)',
                color: '#F0F2EF',
                boxShadow: '0 0 32px rgba(42,107,74,0.35)',
              }}
            >
              {coach.initials}
            </div>

            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h1
                  className="text-[22px] font-semibold leading-tight"
                  style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.02em' }}
                >
                  {coach.name}
                </h1>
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
              <p className="mt-0.5 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
                @{coach.handle}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-[12px]" style={{ color: 'var(--color-ath-text-3)' }}>
                  <MapPin className="size-3" aria-hidden />
                  {coach.location}
                </span>
              </div>
            </div>
          </div>

          {/* Specialty + modality pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {coach.specialty.map((s) => (
              <span
                key={s}
                className="rounded-full border px-3 py-1 text-[12px] font-medium"
                style={{
                  background: 'var(--color-ath-brand-soft)',
                  borderColor: 'var(--color-ath-border-strong)',
                  color: 'var(--color-ath-brand-light)',
                }}
              >
                {s}
              </span>
            ))}
            <span
              className="rounded-full border px-3 py-1 text-[12px] font-medium"
              style={{
                background: 'var(--color-ath-surface-2)',
                borderColor: 'var(--color-ath-border)',
                color: 'var(--color-ath-text-2)',
              }}
            >
              {MODALITY_LABELS[coach.modality]}
            </span>
          </div>

          {/* Quick stats */}
          <div
            className="mt-5 grid grid-cols-2 gap-3"
          >
            <div
              className="rounded-[14px] border px-4 py-3 text-center"
              style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
            >
              <div className="flex items-center justify-center gap-1.5">
                <Users className="size-3.5" style={{ color: 'var(--color-ath-brand-light)' }} aria-hidden />
                <span className="text-[20px] font-semibold" style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.02em' }}>
                  {coach.activeAthletes}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider" style={{ color: 'var(--color-ath-text-3)' }}>
                Atletas activos
              </p>
            </div>
            <div
              className="rounded-[14px] border px-4 py-3 text-center"
              style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
            >
              <div className="text-[20px] font-semibold" style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.02em' }}>
                {coach.currency}&nbsp;{coach.priceFrom}
              </div>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider" style={{ color: 'var(--color-ath-text-3)' }}>
                Desde / mes
              </p>
            </div>
          </div>

          {/* Primary CTA */}
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-semibold transition-all active:scale-[0.98]"
              style={{
                background: 'var(--color-ath-brand)',
                color: '#F0F2EF',
                boxShadow: '0 0 28px rgba(42,107,74,0.35)',
                height: 52,
              }}
            >
              <MessageCircle className="size-5" aria-hidden />
              Consultar disponibilidad
            </a>
          ) : (
            <div
              className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-semibold"
              style={{
                background: 'var(--color-ath-brand-soft)',
                color: 'var(--color-ath-brand-light)',
                height: 52,
                borderRadius: 14,
              }}
            >
              Próximamente disponible para contacto
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-px" style={{ background: 'var(--color-ath-border-subtle)' }} />

        {/* Sobre mí */}
        <section className="py-6">
          <h2
            className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--color-ath-text-3)' }}
          >
            Sobre mí
          </h2>
          <p
            className="text-[14px] leading-[1.7]"
            style={{ color: 'var(--color-ath-text-2)' }}
          >
            {coach.bio}
          </p>
        </section>

        <div className="h-px" style={{ background: 'var(--color-ath-border-subtle)' }} />

        {/* Metodología */}
        <section className="py-6">
          <h2
            className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--color-ath-text-3)' }}
          >
            Metodología
          </h2>
          <div className="flex flex-wrap gap-2">
            {coach.methodology.map((m) => (
              <span
                key={m}
                className="rounded-full border px-3 py-1.5 text-[12px] font-medium"
                style={{
                  background: 'var(--color-ath-surface)',
                  borderColor: 'var(--color-ath-border)',
                  color: 'var(--color-ath-text-2)',
                }}
              >
                {m}
              </span>
            ))}
          </div>
        </section>

        <div className="h-px" style={{ background: 'var(--color-ath-border-subtle)' }} />

        {/* Planes */}
        <section className="py-6">
          <h2
            className="mb-4 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--color-ath-text-3)' }}
          >
            Planes
          </h2>
          <div className="space-y-3">
            {coach.plans.map((plan) => (
              <div
                key={plan.name}
                className="overflow-hidden rounded-[16px] border"
                style={
                  plan.highlight
                    ? {
                        background: 'var(--color-ath-surface)',
                        borderColor: 'var(--color-ath-brand)',
                        boxShadow: '0 0 24px rgba(42,107,74,0.20)',
                      }
                    : {
                        background: 'var(--color-ath-surface)',
                        borderColor: 'var(--color-ath-border)',
                      }
                }
              >
                {/* Plan header */}
                <div className="px-4 pt-4 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[16px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
                          {plan.name}
                        </h3>
                        {plan.highlight && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                            style={{
                              background: 'var(--color-ath-brand)',
                              color: '#F0F2EF',
                            }}
                          >
                            Más popular
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px]" style={{ color: 'var(--color-ath-text-3)' }}>
                        {plan.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-[22px] font-semibold" style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.02em' }}>
                        {plan.currency}&nbsp;{plan.price}
                      </span>
                      <p className="text-[11px]" style={{ color: 'var(--color-ath-text-3)' }}>
                        / mes
                      </p>
                    </div>
                  </div>
                </div>

                {/* Features */}
                <div
                  className="border-t px-4 py-3 space-y-2"
                  style={{ borderColor: 'var(--color-ath-border-subtle)' }}
                >
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2">
                      <div
                        className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full"
                        style={{ background: 'var(--color-ath-brand-soft)' }}
                      >
                        <Check className="size-2.5" style={{ color: 'var(--color-ath-brand-light)' }} aria-hidden />
                      </div>
                      <span className="text-[13px]" style={{ color: 'var(--color-ath-text-2)' }}>
                        {f}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Plan CTA */}
                {whatsappUrl ? (
                  <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: 'var(--color-ath-border-subtle)' }}>
                    <a
                      href={`${whatsappUrl} — Plan ${plan.name}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 w-full items-center justify-center rounded-[10px] text-[13px] font-semibold transition-all active:scale-[0.98]"
                      style={
                        plan.highlight
                          ? { background: 'var(--color-ath-brand)', color: '#F0F2EF' }
                          : {
                              background: 'var(--color-ath-surface-2)',
                              color: 'var(--color-ath-text)',
                              border: '1px solid var(--color-ath-border)',
                            }
                      }
                    >
                      Empezar con este plan
                    </a>
                  </div>
                ) : (
                  <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: 'var(--color-ath-border-subtle)' }}>
                    <div
                      className="flex h-10 w-full items-center justify-center rounded-[10px] text-[13px] font-medium"
                      style={{
                        background: 'var(--color-ath-surface-2)',
                        color: 'var(--color-ath-text-3)',
                      }}
                    >
                      Próximamente
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sticky bottom CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 z-20 px-4 pb-8 pt-4"
        style={{ background: 'linear-gradient(to top, var(--color-ath-bg) 60%, transparent)' }}
      >
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 w-full max-w-[480px] mx-auto items-center justify-center gap-2 rounded-[14px] text-[15px] font-semibold transition-all active:scale-[0.98]"
            style={{
              background: 'var(--color-ath-brand)',
              color: '#F0F2EF',
              boxShadow: '0 0 32px rgba(42,107,74,0.40)',
            }}
          >
            <MessageCircle className="size-5" aria-hidden />
            Consultar disponibilidad
          </a>
        ) : (
          <div
            className="flex h-14 w-full max-w-[480px] mx-auto items-center justify-center gap-2 rounded-[14px] text-[14px] font-medium"
            style={{
              background: 'var(--color-ath-surface)',
              border: '1px solid var(--color-ath-border)',
              color: 'var(--color-ath-text-2)',
            }}
          >
            Los primeros coaches se incorporan al lanzamiento
          </div>
        )}
      </div>
    </div>
  )
}
