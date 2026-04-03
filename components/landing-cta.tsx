import { Star } from 'lucide-react'
import { WaitlistForm } from '@/components/waitlist-form'

export function LandingCta() {
  return (
    <section className="bg-[#faf9f6] px-4 py-28 sm:px-16">
      <div className="mx-auto flex max-w-[768px] flex-col items-center gap-8">
        <div className="flex items-center justify-center gap-1">
          <Star className="size-[18px] text-[#2a6b4a]" strokeWidth={2} aria-hidden />
          <p className="font-[family-name:var(--font-outfit)] text-xs font-medium uppercase tracking-wider text-[#2a6b4a]">
            Sumate a la lista de espera
          </p>
        </div>
        <h2 className="text-center font-[family-name:var(--font-outfit)] text-[36px] font-medium leading-[1.2] text-[#1a1a1a] sm:text-[42px] md:text-[48px]">
          El caos no escala,
          <br />
          <span className="text-[#2a6b4a]">Tu negocio sí</span>
        </h2>
        <p className="w-full max-w-[644px] text-center font-[family-name:var(--font-outfit)] text-lg leading-[1.5] text-[#666]">
          Olvidate de los mensajes perdidos y los cobros manuales. Es hora de tener un negocio
          que funcione tan bien como tus entrenamientos.
        </p>
        <WaitlistForm />
      </div>
    </section>
  )
}
