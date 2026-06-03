'use client'

import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-50px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const SLOTS = [
  { name: 'Indumentaria', cat: 'Coming soon', filled: true },
  { name: 'Nutrición',    cat: 'Coming soon', filled: true },
  { name: null, filled: false },
  { name: null, filled: false },
] as const

export function HomeBrandsSection() {
  return (
    <section id="marcas" className="scroll-mt-20 bg-background px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-14 grid gap-10 lg:grid-cols-2 lg:gap-20">

          {/* Texto */}
          <motion.div {...fadeUp(0)}>
            <span
              className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
              style={{ color: '#4db87a', background: 'rgba(42,107,74,0.10)', border: '1px solid rgba(61,143,99,0.25)' }}
            >
              Marcas partner
            </span>
            <h2 className="mb-4 text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[40px] lg:text-[48px]">
              El sponsorship deportivo{' '}
              <span className="text-[var(--color-primary)]">está roto.</span>
            </h2>
            <p className="mb-4 text-[16px] leading-[1.7] text-muted-foreground">
              Hoy las marcas miran seguidores. Blox las ayuda a descubrir atletas
              por rendimiento, disciplina y credibilidad real.
            </p>
            <p className="text-[16px] leading-[1.7] text-muted-foreground">
              Queremos que las oportunidades vuelvan a llegar a quienes realmente
              entrenan, compiten y representan el deporte todos los días.
            </p>
          </motion.div>

          {/* Card CTA */}
          <motion.div {...fadeUp(0.1)}>
            <div className="rounded-2xl border border-border bg-card p-7">
              <p className="mb-3 text-[13px] font-semibold text-[var(--color-primary)]">
                ¿Tu marca quiere llegar a estos atletas?
              </p>
              <h3 className="mb-3 text-[18px] font-semibold text-foreground">
                Acceso anticipado disponible.
              </h3>
              <p className="mb-3 text-[14px] leading-[1.65] text-muted-foreground">
                Accedé al directorio de atletas de Blox — filtrado por disciplina,
                nivel y región. Llegá a la comunidad más comprometida del deporte
                funcional en LATAM.
              </p>
              <p className="mb-5 text-[13px] text-muted-foreground">
                Marcas partner actuales en indumentaria, suplementación y equipamiento técnico.
              </p>
              <a
                href="mailto:getbloxapp@gmail.com?subject=Quiero ser marca partner de Blox Athletes"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-6 py-3 text-[14px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
              >
                Quiero ser marca partner
                <ArrowRight className="size-4" />
              </a>
            </div>
          </motion.div>
        </div>

        {/* Grid de marcas */}
        <motion.div {...fadeUp(0.15)}>
          <p className="mb-4 text-[13px] font-semibold text-muted-foreground">
            Marcas que creen en el atleta real
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SLOTS.map((slot, i) => (
              <div
                key={i}
                className="flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-5 text-center"
                style={{
                  background: slot.filled ? 'rgba(42,107,74,0.07)' : undefined,
                  borderColor: slot.filled ? 'rgba(61,143,99,0.25)' : undefined,
                }}
              >
                {slot.filled ? (
                  <>
                    <p className="text-[13px] font-semibold text-foreground">{slot.name}</p>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{slot.cat}</p>
                  </>
                ) : (
                  <>
                    <p className="text-[20px] leading-none text-muted-foreground">+</p>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Tu marca acá</p>
                  </>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
