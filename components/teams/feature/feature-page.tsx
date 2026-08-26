import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, Check } from 'lucide-react'
import { Section } from '../ui/section'
import { SectionLabel } from '../ui/section-label'
import { Reveal } from '../ui/reveal'
import { AccessButton } from '../ui/access-button'
import { BloxButton } from '../ui/blox-button'
import { FeatureFAQ } from './feature-faq'
import { FeatureCTABanner } from './feature-cta-banner'
import { FeatureCrossLinks, type CrossLink } from './feature-cross-links'

export type FeatureStep = {
  icon: LucideIcon
  kicker: string
  title: string
  line: string
  bullets: string[]
  mock: ReactNode
}

export type FeaturePageData = {
  badge: { icon: LucideIcon; label: string }
  h1: ReactNode
  subtitle: string
  eyebrow: string[]
  problem: {
    headline: string
    lead: string
    signals: { icon: LucideIcon; text: string; rot: string }[]
    pivot: string
  }
  stepsLabel: string
  stepsTitle: ReactNode
  steps: FeatureStep[]
  techNote: { label: string; body: ReactNode }
  ctaBanner: string
  deepDiveLabel: string
  deepDive: { icon: LucideIcon; title: string; desc: string }[]
  faq: { q: string; a: string }[]
  crossLinks: CrossLink[]
}

/** Molde de página de funcionalidad (brief §4). Cada página pasa su data + mockups. */
export function FeaturePage(d: FeaturePageData) {
  const Badge = d.badge.icon
  return (
    <>
      {/* 1-2. Hero */}
      <Section className="pt-32 sm:pt-36">
        <div className="mx-auto max-w-[820px] text-center">
          <Reveal className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--blox-border)] bg-[var(--blox-surface)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--blox-soft-mint)]">
              <Badge className="size-3.5" strokeWidth={2} aria-hidden />
              {d.badge.label}
            </span>
          </Reveal>
          <Reveal delay={0.06} as="h1">
            <span className="mt-6 block text-[40px] font-medium leading-[1.04] tracking-[-0.035em] text-white sm:text-[56px] lg:text-[64px]">
              {d.h1}
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mx-auto mt-6 block max-w-[620px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[18.5px]">
              {d.subtitle}
            </span>
          </Reveal>
          <Reveal delay={0.18}>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              {d.eyebrow.map((e) => (
                <li
                  key={e}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--blox-border)] bg-white/[0.02] px-3 py-1.5 text-[12.5px] text-white/60"
                >
                  <span className="size-1.5 rounded-full bg-[var(--blox-mint)]" aria-hidden />
                  {e}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <AccessButton>Agendar una charla</AccessButton>
              <BloxButton href="/#funcionalidades" variant="secondary" size="lg">
                Ver todas las funcionalidades
              </BloxButton>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 3. Problema */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[860px]">
          <Reveal>
            <SectionLabel>El problema real</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[46px]">
              {d.problem.headline}
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mt-5 block max-w-[540px] text-[16.5px] leading-[1.6] text-white/60 sm:text-[18px]">
              {d.problem.lead}
            </span>
          </Reveal>
          <div className="mt-10 flex flex-wrap gap-3">
            {d.problem.signals.map(({ icon: Icon, text, rot }, i) => (
              <Reveal key={text} delay={0.06 * i}>
                <span
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-[var(--blox-border)] bg-white/[0.02] px-4 py-3 text-[13.5px] text-white/45"
                  style={{ transform: `rotate(${rot})` }}
                >
                  <Icon className="size-4 text-white/30" strokeWidth={1.8} aria-hidden />
                  {text}
                </span>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <p className="mt-11 flex items-start gap-3 text-[19px] font-medium leading-[1.4] tracking-[-0.01em] text-[var(--blox-mint)] sm:text-[23px]">
              <ArrowRight className="mt-1 size-6 shrink-0" strokeWidth={2} aria-hidden />
              <span>{d.problem.pivot}</span>
            </p>
          </Reveal>
        </div>
      </Section>

      {/* 4. Paso a paso */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[720px] text-center">
          <Reveal className="flex justify-center">
            <SectionLabel>{d.stepsLabel}</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[40px]">
              {d.stepsTitle}
            </span>
          </Reveal>
        </div>

        <div className="mt-20 space-y-24 sm:space-y-32">
          {d.steps.map(({ icon: Icon, kicker, title, line, bullets, mock }, i) => (
            <div key={kicker} className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
              <Reveal className={i % 2 === 1 ? 'lg:order-2' : ''}>
                <div>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-soft-mint)]">
                    {kicker}
                  </span>
                  <h3 className="mt-3 flex items-center gap-3 text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[30px]">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                    </span>
                    {title}
                  </h3>
                  <p className="mt-4 text-[15.5px] leading-[1.6] text-white/65">{line}</p>
                  <ul className="mt-5 space-y-2.5">
                    {bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-[14.5px] leading-[1.5] text-white/80">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(90,228,147,0.12)] text-[var(--blox-mint)]">
                          <Check className="size-3" strokeWidth={2.5} aria-hidden />
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <Reveal delay={0.1} className={i % 2 === 1 ? 'lg:order-1' : ''}>
                {mock}
              </Reveal>
            </div>
          ))}
        </div>
      </Section>

      {/* 5. Detalle técnico */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[760px]">
          <Reveal>
            <div className="rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7 sm:p-9">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/45">
                {d.techNote.label}
              </p>
              <p className="mt-4 text-[15.5px] leading-[1.7] text-white/70">{d.techNote.body}</p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 6. CTA banner */}
      <FeatureCTABanner title={d.ctaBanner} />

      {/* 7. Profundización */}
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[900px]">
          <Reveal>
            <SectionLabel>{d.deepDiveLabel}</SectionLabel>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {d.deepDive.map(({ icon: Icon, title, desc }) => (
              <Reveal key={title}>
                <div className="teams-card h-full rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                    <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                  </span>
                  <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">{title}</h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.6] text-white/60">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Section>

      {/* 8. FAQ */}
      <FeatureFAQ items={d.faq} />

      {/* 9. Cross-links */}
      <FeatureCrossLinks items={d.crossLinks} />
    </>
  )
}
