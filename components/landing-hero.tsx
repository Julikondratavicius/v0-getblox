import { WaitlistForm } from '@/components/waitlist-form'

export function LandingHero() {
  return (
    <header className="bg-background px-4 pb-[120px] pt-[80px] sm:px-16">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-8">
        <div className="rounded-[20px] bg-[var(--color-avatar-bg)] px-4 py-1">
          <p className="text-center font-[family-name:var(--font-outfit)] text-sm text-[var(--color-primary)]">
            El sistema que los mejores entrenadores de LATAM necesitaban. Disponible
            pronto.
          </p>
        </div>

        <div className="flex flex-col items-center gap-6 text-center">
          <div className="w-full max-w-[884px] text-[40px] leading-[1.2] sm:text-[52px] md:text-[64px]">
            <p className="font-[family-name:var(--font-general-sans)] font-medium text-foreground">
              Gestioná más clientes.
            </p>
            <p className="font-[family-name:var(--font-general-sans)] font-medium text-[var(--color-primary)]">
              Trabajá menos horas.
            </p>
          </div>
          <p className="w-full max-w-[592px] font-[family-name:var(--font-outfit)] text-lg leading-[1.5] text-foreground">
            Gestioná tus alumnos, automatizá tus cobros y mantené tu criterio profesional,
            todo desde un solo lugar. Sin vueltas.
          </p>
        </div>

        <WaitlistForm />

        <div className="flex w-full items-end justify-center rounded-[20px] bg-[var(--color-border)] px-4 pt-12 sm:px-16 sm:pt-20">
          <div className="h-[min(512px,50vh)] w-full max-w-[1066px] overflow-hidden rounded-tl-lg rounded-tr-lg sm:h-[512px]">
            <img
              src="/app-screenshot.svg"
              alt="Panel del entrenador"
              className="h-[112%] w-full object-cover object-top"
            />
          </div>
        </div>
      </div>
    </header>
  )
}
