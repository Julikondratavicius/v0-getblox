'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HelpCircle, Plus, Minus } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

type FaqItem = { q: string; a: string }

const FAQS: FaqItem[] = [
  {
    q: '¿Para quién es Blox?',
    a: 'Blox está diseñado para entrenadores personales independientes que tienen entre 8 y 15 clientes y quieren dejar de gestionar todo con Excel y WhatsApp. También es útil para PF que trabajan dentro de un gimnasio y necesitan sus propias herramientas de gestión.',
  },
  {
    q: '¿Mis alumnos necesitan instalar una app?',
    a: 'No. Tus alumnos acceden a su rutina, su historial de sesiones y el chat con vos desde cualquier navegador del celular — solo con el link que les mandás. Sin registro, sin descarga, sin fricción. La app nativa para iOS y Android está en camino.',
  },
  {
    q: '¿En qué se diferencia Blox de Trainerize o TrueCoach?',
    a: 'Trainerize y TrueCoach están pensados para el mercado anglosajón, cuestan en dólares para un salario en dólares, y tienen una complejidad que la mayoría de los PF no necesita. Blox es más simple, está en español rioplatense, y tiene un precio pensado para la realidad de LATAM.',
  },
  {
    q: '¿Cuándo abre el registro?',
    a: 'Estamos en lista de espera. Los primeros 200 en anotarse acceden al precio Fundador ($12 USD/mes) cuando abramos. Anotate ahora y te avisamos antes que nadie.',
  },
  {
    q: '¿Puedo cancelar cuando quiero?',
    a: 'Sí. No hay contratos, no hay multas. Cancelás desde tu cuenta en cualquier momento. Si cancelás un plan anual, te devolvemos el proporcional de los meses que no usaste.',
  },
  {
    q: '¿Cómo funciona el sistema de cobros?',
    a: 'Configurás el monto y la fecha de vencimiento para cada cliente. Blox envía el recordatorio automático y registra el estado del pago. La integración con Mercado Pago, Stripe y PayPal — para cobro online real — está en desarrollo y llega con el plan Pro.',
  },
  {
    q: '¿Mis datos y los de mis alumnos están seguros?',
    a: 'Sí. Usamos Supabase (PostgreSQL) con Row Level Security: cada entrenador solo puede ver sus propios datos. La plataforma corre en Vercel con HTTPS en todas las conexiones. No vendemos ni compartimos datos con terceros.',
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
    setOpenIndex((prev) => (prev === i ? null : i))
  }

  return (
    <section id="faq" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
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
          <h2 className="text-[32px] font-medium leading-[1.2] text-foreground sm:text-[40px]">
            Todo lo que querés saber{' '}
            <span className="text-[var(--color-primary)]">antes de sumarte</span>
          </h2>
          <p className="text-[15px] leading-[1.65] text-muted-foreground">
            ¿Tenés otra pregunta? Escribinos a{' '}
            <a
              href="mailto:getbloxapp@gmail.com"
              className="font-medium text-[var(--color-primary)] underline underline-offset-2 hover:opacity-80"
            >
              getbloxapp@gmail.com
            </a>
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
