import { Star } from 'lucide-react'
import { WaitlistForm } from '@/components/waitlist-form'

export function LandingCta() {
  return (
    <section className="bg-[var(--color-section-alt)] px-4 py-28 sm:px-16">
      <div className="mx-auto flex max-w-[768px] flex-col items-center gap-8">
        <div className="flex items-center justify-center gap-1">
          <Star className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
          <p className="font-[family-name:var(--font-outfit)] text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
            Sumate a la lista de espera
          </p>
        </div>
        <h2 className="text-center font-[family-name:var(--font-outfit)] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[42px] md:text-[48px]">
          El caos no escala,
          <br />
          <span className="text-[var(--color-primary)]">Tu negocio sí</span>
        </h2>
        <p className="w-full max-w-[644px] text-center font-[family-name:var(--font-outfit)] text-lg leading-[1.5] text-muted-foreground">
          Olvidate de los mensajes perdidos y los cobros manuales. Es hora de tener un negocio
          que funcione tan bien como tus entrenamientos.
        </p>
        <WaitlistForm />
      </div>
    </section>
  )
}
