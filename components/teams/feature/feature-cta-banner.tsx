import { Reveal } from '../ui/reveal'
import { AccessButton } from '../ui/access-button'

/** CTA banner liviano entre bloques de una feature-page. */
export function FeatureCTABanner({ title, cta = 'Empezar ahora' }: { title: string; cta?: string }) {
  return (
    <section
      className="relative z-[1] px-5 sm:px-8"
      style={{ paddingTop: 'clamp(56px, 6vw, 104px)', paddingBottom: 'clamp(56px, 6vw, 104px)' }}
    >
      <div className="mx-auto" style={{ maxWidth: 'var(--teams-container)' }}>
        <Reveal>
          <div className="relative overflow-hidden rounded-[var(--teams-radius-xl)] border border-[rgba(90,228,147,0.2)] bg-[rgba(90,228,147,0.05)] px-6 py-10 text-center sm:px-10 sm:py-12">
            <div
              className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[240px] w-[500px] max-w-[90vw] -translate-x-1/2 rounded-full opacity-60 blur-[100px]"
              style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.18), transparent)' }}
              aria-hidden
            />
            <div className="relative">
              <h2 className="mx-auto max-w-[560px] text-[26px] font-medium leading-[1.18] tracking-[-0.02em] text-white sm:text-[34px]">
                {title}
              </h2>
              <div className="mt-7 flex justify-center">
                <AccessButton>{cta}</AccessButton>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
