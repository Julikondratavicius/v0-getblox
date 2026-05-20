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
  children: ReactNode
}

function FeatureRow({ reversed, title, img, imgAlt, children }: FeatureRowProps) {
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
        <h3 className="w-full text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
          {title}
        </h3>
        {children}
      </motion.div>
      <motion.div
        className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none"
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
        <img src={img} alt={imgAlt} className="size-full object-cover" />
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

        <div className="flex w-full flex-col gap-10">
          <FeatureRow
            reversed={false}
            title="Programá entrenamientos en menos de 5 minutos"
            img="/entrenamientos en menos de 5 minutos.png"
            imgAlt="Constructor de rutinas con soporte de %1RM y RPE"
          >
            <p className="w-full text-lg font-normal leading-[1.5] text-muted-foreground">
              Blox habla el idioma del entrenamiento serio.{' '}
              <span className="font-semibold text-[var(--color-primary)]">
                Asignale cargas en kilogramos, porcentaje de 1RM o RPE
              </span>{' '}
              sin trucos raros ni fórmulas de Excel. Creás una rutina completa en minutos,
              directo desde el celu.
            </p>
          </FeatureRow>

          <FeatureRow
            reversed
            title="La experiencia del atleta, simple y directa"
            img="/La experiencia del atleta.png"
            imgAlt="Vista de rutina del alumno desde el celular"
          >
            <p className="w-full text-lg font-normal leading-[1.5] text-muted-foreground">
              Tu alumno recibe el link, inicia sesión con su cuenta y accede a su rutina
              completa desde el navegador del celu. Registra su sesión con RPE, te manda un
              mensaje y vos lo ves en tiempo real.{' '}
              <span className="font-semibold text-[var(--color-primary)]">
                Sin descargar nada, sin pasos innecesarios.
              </span>{' '}
              La app nativa para iOS y Android ya está en camino.
            </p>
          </FeatureRow>

          <FeatureRow
            reversed={false}
            title="Cobrá sin perseguir a nadie"
            img="/feature-cobros.svg"
            imgAlt="Panel de cobros con estado de pagos por cliente"
          >
            <p className="w-full text-lg font-normal leading-[1.5] text-muted-foreground">
              Terminá con los mensajes incómodos de inicio de mes. Configurás el monto y la
              fecha, y Blox envía el recordatorio automático.{' '}
              <span className="font-semibold text-[var(--color-primary)]">
                El sistema gestiona el cobro mientras vos entrenás.
              </span>{' '}
              Integración con Mercado Pago, Stripe y PayPal. <em>Próximamente.</em>
            </p>
          </FeatureRow>

          <FeatureRow
            reversed
            title="Anticipate al abandono"
            img="/feature-riesgo.svg"
            imgAlt="Panel de seguimiento de clientes con alertas de riesgo"
          >
            <p className="w-full text-lg font-normal leading-[1.5] text-muted-foreground">
              Blox identifica a los alumnos que bajan su ritmo de entrenamiento y te alerta de
              inmediato.{' '}
              <span className="font-semibold text-[var(--color-primary)]">
                Actuás a tiempo para recuperarlos, reactivás su motivación
              </span>{' '}
              y asegurás la continuidad de tu negocio antes de perder un cliente.
            </p>
          </FeatureRow>
        </div>
      </div>
    </section>
  )
}
