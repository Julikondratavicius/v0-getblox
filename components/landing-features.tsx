import { LayoutGrid } from 'lucide-react'

const IMG = '/feature-placeholder.svg'

export function LandingFeatures() {
  return (
    <section id="features" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16">
      <div className="flex flex-col items-center gap-20">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center justify-center gap-1">
            <LayoutGrid className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="font-[family-name:var(--font-outfit)] text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Funcionalidades
            </p>
          </div>
          <h2 className="w-full max-w-[782px] text-center font-[family-name:var(--font-general-sans)] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[56px]">
            Un sistema que trabaja{' '}
            <span className="text-[var(--color-primary)]">mientras vos entrenás</span>
          </h2>
        </div>

        <div className="flex w-full flex-col gap-10">
          {/* 1 — texto izq / imagen der */}
          <div className="flex w-full flex-col items-center gap-10 lg:flex-row lg:gap-20">
            <div className="flex flex-1 flex-col gap-6">
              <h3 className="w-full font-[family-name:var(--font-outfit)] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
                Rutinas en minutos
              </h3>
              <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
                No pierdas tu tiempo con Excel.{' '}
                <span className="font-[family-name:var(--font-outfit)] font-semibold text-[var(--color-primary)]">
                  Armá rutinas y planes profesionales
                </span>{' '}
                en minutos usando tus propios ejercicios y plantillas personalizadas.
              </p>
            </div>
            <div className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none">
              <img src={IMG} alt="" className="size-full object-cover" />
            </div>
          </div>

          {/* 2 — imagen izq / texto der */}
          <div className="flex w-full flex-col items-center gap-10 lg:flex-row-reverse lg:gap-20">
            <div className="flex flex-1 flex-col gap-6">
              <h3 className="w-full font-[family-name:var(--font-outfit)] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
                Automatizá los pagos
              </h3>
              <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
                Chau charlas incómodas. Integrado con Mercado Pago, Stripe y PayPal para cobrar
                acá o en el exterior sin perseguir a nadie.
              </p>
            </div>
            <div className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none">
              <img src={IMG} alt="" className="size-full object-cover" />
            </div>
          </div>

          {/* 3 — texto izq / imagen der */}
          <div className="flex w-full flex-col items-center gap-10 lg:flex-row lg:gap-20">
            <div className="flex flex-1 flex-col gap-6">
              <h3 className="w-full font-[family-name:var(--font-outfit)] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
                App con tu marca
              </h3>
              <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
                No sos un entrenador más en una lista. Tus alumnos se descargan una App que
                tiene tu identidad, tus videos y tu sello personal.
              </p>
            </div>
            <div className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none">
              <img src={IMG} alt="" className="size-full object-cover" />
            </div>
          </div>

          {/* 4 — imagen izq / texto der */}
          <div className="flex w-full flex-col items-center gap-10 lg:flex-row-reverse lg:gap-20">
            <div className="flex flex-1 flex-col gap-6">
              <h3 className="w-full font-[family-name:var(--font-outfit)] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
                Seguimiento real
              </h3>
              <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
                Conocé exactamente quién está entrenando, quién faltó y quién está a punto de
                abandonar.{' '}
                <span className="font-[family-name:var(--font-outfit)] font-semibold text-[var(--color-primary)]">
                  Actuá antes de perder un cliente.
                </span>
              </p>
            </div>
            <div className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none">
              <img src={IMG} alt="" className="size-full object-cover" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
