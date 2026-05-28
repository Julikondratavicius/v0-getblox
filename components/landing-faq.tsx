'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HelpCircle, Plus, Minus } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'
import { analytics } from '@/lib/analytics'

type FaqItem = { q: string; a: string }

const FAQS: FaqItem[] = [
  {
    q: '¿Para quién es Blox?',
    a: 'Blox es para tres perfiles principales: Entrenadores personales independientes (PF) que gestionan entre 10-50 alumnos — si hoy usás WhatsApp + Excel + planilla de pagos, Blox centraliza todo eso. Dueños de boxes CrossFit, estudios de fitness o centros híbridos que tienen un equipo y necesitan coordinar clases, rutinas y cobros en tiempo real — si hoy perdés tiempo sincronizando información entre vos, tus entrenadores y tus alumnos, este es el problema que resolvemos. Y entrenadores de fuerza o acondicionamiento que prescriben rutinas complejas con %1RM, RPE o progresiones periodizadas — necesitás que tus alumnos vean exactamente qué hacer y vos veas cómo lo ejecutaron.',
  },
  {
    q: '¿Hay un plan gratis?',
    a: 'Sí. El plan Starter es gratis para siempre, hasta 5 alumnos. No necesitás tarjeta de crédito para empezar.',
  },
  {
    q: '¿Qué pasa cuando llego al límite de alumnos de mi plan?',
    a: 'Te avisamos cuando llegás al 80% del límite. Podés hacer upgrade en cualquier momento desde tu dashboard. No cortamos el acceso de golpe.',
  },
  {
    q: '¿Mis alumnos necesitan instalar una app?',
    a: 'No. Tus alumnos acceden desde el navegador del celular. Es responsive, rápido, y funciona offline si es necesario. Ahora, estamos cocinando apps nativas para iOS y Android. Cuando salgan (próximas semanas) serán gratis para todos tus alumnos.',
  },
  {
    q: '¿Cuándo abre el registro?',
    a: 'Estamos en lista de espera. Los primeros 200 en anotarse acceden al precio del plan que elijan cuando abramos. Anotate ahora y te avisamos antes que nadie.',
  },
  {
    q: '¿Puedo cancelar mi suscripción en cualquier momento?',
    a: 'Sí, controlás tu permanencia al 100%. Cancelás el servicio desde tu panel de configuración con un solo clic, sin contratos, sin vueltas y sin multas de salida. Si cancelás antes de que termine el período, el acceso sigue activo hasta el final del período. No realizamos reembolsos por el tiempo restante.',
  },
  {
    q: '¿Cómo funciona el sistema de cobros?',
    a: 'Configurás el monto y la fecha de vencimiento para cada cliente. Blox envía el recordatorio automático y registra el estado del pago. La integración con Mercado Pago, Stripe y PayPal — para cobro online real — está en desarrollo y llega con el plan Pro.',
  },
  {
    q: '¿Mis datos y los de mis alumnos están seguros?',
    a: 'Totalmente. Protegemos tu información y la de tu comunidad con los estándares de seguridad más altos de la industria. Cuidamos tu privacidad al 100%: nunca vendemos, compartimos ni exponemos tu información con terceros bajo ninguna circunstancia. Entrenás y gestionás con total tranquilidad.',
  },
]

function FaqRow({ item, isOpen, onToggle }: { item: FaqItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-start justify-between gap-4 py-5 text-left"
      >
        <span className="text-[16px] font-medium leading-[1.4] text-foreground sm:text-[17px]">
          {item.q}
        </span>
        <span
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-avatar-bg)] text-[var(--color-primary)] transition-colors"
          aria-hidden
        >
          {isOpen ? <Minus className="size-3.5" strokeWidth={2.5} /> : <Plus className="size-3.5" strokeWidth={2.5} />}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-[15px] leading-[1.65] text-muted-foreground">
              {item.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  function toggle(i: number) {
    setOpenIndex((prev) => {
      if (prev !== i) {
        analytics.faqOpen(FAQS[i].q)
      }
      return prev === i ? null : i
    })
  }

  return (
    <section id="faq" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-16 sm:py-20 scroll-mt-28">
      <div className="flex flex-col gap-12 lg:flex-row lg:gap-20">
        {/* Encabezado lateral */}
        <motion.div
          className="flex flex-col gap-4 lg:w-[360px] lg:shrink-0"
          initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(20) }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: duration(0.55), ease: 'easeOut' }}
        >
          <div className="flex items-center gap-1">
            <HelpCircle className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Preguntas frecuentes
            </p>
          </div>
          <h2 className="text-[26px] font-medium leading-[1.2] text-foreground sm:text-[32px] md:text-[40px]">
            Todo lo que querés saber{' '}
            <span className="text-[var(--color-primary)]">antes de sumarte</span>
          </h2>
          <p className="text-[15px] leading-[1.65] text-muted-foreground">
            ¿Tenés dudas? Escribinos a{' '}
            <a
              href="mailto:getbloxapp@gmail.com"
              className="font-medium text-[var(--color-primary)] underline underline-offset-2 hover:opacity-80"
            >
              getbloxapp@gmail.com
            </a>
            <br />
            Respondemos en menos de 24 horas hábiles.
          </p>
        </motion.div>

        {/* Accordion */}
        <motion.div
          className="flex-1"
          initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(24) }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: duration(0.55), delay: shouldReduce ? 0 : 0.1, ease: 'easeOut' }}
        >
          {FAQS.map((item, i) => (
            <FaqRow
              key={item.q}
              item={item}
              isOpen={openIndex === i}
              onToggle={() => toggle(i)}
            />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
