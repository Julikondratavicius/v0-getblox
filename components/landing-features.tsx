'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LayoutGrid } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

type FeatureRowProps = {
  reversed: boolean
  title: string
  img: string
  imgAlt: string
  tag?: string
  children: ReactNode
}

function FeatureRow({ reversed, title, img, imgAlt, tag, children }: FeatureRowProps) {
  const { shouldReduce, duration } = useSafeAnimation()
  const reduce = useReducedMotion() ?? false
  const textX = shouldReduce ? 0 : reversed ? 24 : -24
  const imgX = shouldReduce ? 0 : reversed ? -24 : 24

  return (
    <div
      className={
        reversed
          ? 'flex w-full flex-col items-center gap-10 lg:flex-row-reverse lg:gap-20'
          : 'flex w-full flex-col items-center gap-10 lg:flex-row lg:gap-20'
      }
    >
      <motion.div
        className="flex flex-1 flex-col gap-6 w-full"
        initial={shouldReduce ? { opacity: 1, x: 0 } : { opacity: 0, x: textX }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: duration(0.6), ease: 'easeOut' }}
      >
        {tag ? (
          <p className="text-[13px] font-semibold text-[var(--color-primary)]">{tag}</p>
        ) : null}
        <h3 className="w-full text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
          {title}
        </h3>
        {children}
      </motion.div>
      <motion.div
        className="w-full max-w-[600px] flex-1 lg:max-w-none"
        initial={shouldReduce ? { opacity: 1, x: 0 } : { opacity: 0, x: imgX }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: duration(0.6), ease: 'easeOut' }}
        whileHover={
          reduce
            ? undefined
            : {
                scale: 1.01,
                transition: { duration: 0.3, ease: 'easeInOut' },
              }
        }
        style={{ transformOrigin: 'center' }}
      >
        <img src={img} alt={imgAlt} className="w-full object-contain mix-blend-lighten" />
      </motion.div>
    </div>
  )
}

export function LandingFeatures() {
  return (
    <section id="features" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col items-center gap-20">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center justify-center gap-1">
            <LayoutGrid className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Funcionalidades
            </p>
          </div>
          <h2 className="w-full max-w-[782px] text-center text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[56px]">
            Tu negocio{' '}
            <span className="text-[var(--color-primary)]">en control</span>
          </h2>
        </div>

        <div className="flex w-full flex-col gap-20 md:gap-28 lg:gap-36">
          <FeatureRow
            reversed={false}
            tag="🎛️ OPERACIÓN FLUIDA"
            title="Organizá tus clases y entrenamientos en minutos"
            img="/entrenamientos en menos de 5 minutos.png"
            imgAlt="Programación de clases y rutinas con cupos, RPE y porcentajes de 1RM"
          >
            <p className="w-full text-lg font-normal leading-[1.6] text-muted-foreground">
              Hablamos el idioma del fitness real. Si gestionás turnos de Pilates, clases de CrossFit
              por créditos o rutinas personalizadas premium, Blox te permite configurar cupos, asignar
              cargas, RPE o porcentajes de 1RM directo desde el celular o computadora. Rápido, intuitivo
              y sin fórmulas raras de Excel.
            </p>
          </FeatureRow>

          <FeatureRow
            reversed
            title="Ofrecé una experiencia impecable a tus miembros"
            img="/La experiencia del atleta.png"
            imgAlt="Experiencia del miembro desde el navegador del celular"
          >
            <p className="w-full text-lg font-normal leading-[1.6] text-muted-foreground">
              Tus alumnos entran a su perfil con un solo clic desde el navegador de su celular. Pueden
              reservar su clase, marcar su asistencia o completar su sesión del día sin descargar nada ni
              registrar pasos innecesarios. Mayor adherencia para ellos significa mayor retención e
              ingresos para tu negocio.{' '}
              <span className="font-semibold text-[var(--color-primary)]">
                (Nuestras apps nativas para iOS y Android ya se están cocinando).
              </span>
            </p>
          </FeatureRow>

          <FeatureRow
            reversed={false}
            title="Automatizá tus ingresos y poné tus cobros en piloto automático"
            img="/feature-cobros.svg"
            imgAlt="Automatización de cobros y membresías"
          >
            <p className="w-full text-lg font-normal leading-[1.6] text-muted-foreground">
              Olvidate de los mensajes manuales de inicio de mes. Definís las tarifas de tus membresías o
              pases y el sistema se encarga de recordar los vencimientos por vos. Integración nativa con
              Mercado Pago, Pix, Stripe y PayPal para que cobres localmente o en el exterior mientras estás
              entrenando.
            </p>
          </FeatureRow>

          <FeatureRow
            reversed
            title="Anticipate a las bajas antes de que ocurran"
            img="/feature-riesgo.svg"
            imgAlt="Alertas de retención por asistencia y ritmo de entrenamiento"
          >
            <p className="w-full text-lg font-normal leading-[1.6] text-muted-foreground">
              Blox analiza de forma silenciosa la asistencia y el ritmo de entrenamiento de tus miembros.
              Si el sistema detecta que alguien está bajando su frecuencia, te avisa de inmediato. Actuás a
              tiempo, reactivás su motivación y asegurás la continuidad de tu facturación.
            </p>
          </FeatureRow>
        </div>
      </div>
    </section>
  )
}
