import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'
import {
  ciudades,
  getCiudadBySlug,
  getStatusLabel,
  getStatusColor,
  pesos,
  blogArticulos,
} from '@/lib/ciudades-data'

export function generateStaticParams() {
  return ciudades.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const ciudad = getCiudadBySlug(slug)
  if (!ciudad) return {}
  return {
    title: `Hyrox ${ciudad.nombre} 2026 — Fecha, Venue e Inscripción`,
    description: `Hyrox ${ciudad.nombre} 2026: ${ciudad.fecha} en ${ciudad.venue}. Toda la info para atletas: venue, cómo llegar, divisiones y resultados previos.`,
    alternates: { canonical: `https://www.getblox.io/ciudades/${ciudad.slug}` },
    openGraph: {
      title: `Hyrox ${ciudad.nombre} 2026 | Blox`,
      description: ciudad.descripcion,
      locale: 'es_AR',
    },
  }
}

const estaciones = [
  { n: '1', est: 'SkiErg', dist: '1.000 m' },
  { n: '2', est: 'Sled Push', dist: '50 m' },
  { n: '3', est: 'Sled Pull', dist: '50 m' },
  { n: '4', est: 'Burpee Jumps', dist: '80 m' },
  { n: '5', est: 'Rowing', dist: '1.000 m' },
  { n: '6', est: 'Farmers Carry', dist: '200 m' },
  { n: '7', est: 'Lunges', dist: '100 m' },
  { n: '8', est: 'Wall Balls', dist: '75–100 reps' },
]

const divisiones = [
  { label: 'Open Hombres', data: pesos.openHombres },
  { label: 'Open Mujeres', data: pesos.openMujeres },
  { label: 'Pro Hombres', data: pesos.proHombres },
  { label: 'Pro Mujeres', data: pesos.proMujeres },
]

export default async function CiudadPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const ciudad = getCiudadBySlug(slug)
  if (!ciudad) notFound()

  const sc = getStatusColor(ciudad.status)
  const sl = getStatusLabel(ciudad.status)
  const isOnSale = ciudad.status === 'on-sale'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: `Hyrox ${ciudad.nombre} 2026`,
    startDate: ciudad.fechaISO,
    location: {
      '@type': 'Place',
      name: ciudad.venue,
      address: ciudad.direccion,
    },
    organizer: { '@type': 'Organization', name: 'HYROX' },
    url: `https://www.getblox.io/ciudades/${ciudad.slug}`,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
      {/* Back */}
      <div className="pt-4">
        <Link
          href="/ciudades"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
            <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Todas las ciudades
        </Link>
      </div>

      {/* Header */}
      <header className="pb-7 pt-8">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="text-[28px]">{ciudad.bandera}</span>
          <span
            className="rounded-md px-2.5 py-1 text-xs font-semibold"
            style={{ backgroundColor: sc.bg, color: sc.text }}
          >
            {sl}
          </span>
        </div>

        <h1 className="mb-2 text-[clamp(28px,5vw,40px)] font-bold leading-tight text-foreground">
          Hyrox {ciudad.nombre} 2026
        </h1>

        <p className="mb-6 text-[17px] text-muted-foreground">
          {ciudad.fecha} · {ciudad.venue} · {ciudad.pais}
        </p>

        {/* Stats grid */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Fecha', valor: ciudad.fecha },
            { label: 'Venue', valor: ciudad.venue },
            { label: 'País', valor: ciudad.pais },
            { label: 'Temperatura', valor: ciudad.temperatura },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-[var(--color-section-alt)] px-3.5 py-3">
              <div className="mb-1 text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                {s.label}
              </div>
              <div className="text-sm font-semibold text-foreground">{s.valor}</div>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="flex flex-wrap gap-3">
          {isOnSale && (
            <a
              href={ciudad.ticketsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-lg bg-primary px-[22px] py-3 text-sm font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
            >
              Inscribirme →
            </a>
          )}
          {ciudad.resultados2026 && (
            <Link
              href={`/blog/${ciudad.resultados2026.articuloSlug}`}
              className="inline-block rounded-lg bg-primary px-[22px] py-3 text-sm font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
            >
              Ver resultados →
            </Link>
          )}
          {ciudad.eventos_previos.length > 0 && (
            <a
              href="https://results.hyrox.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-lg border border-border px-[22px] py-3 text-sm font-medium text-foreground hover:bg-[var(--color-section-alt)]"
            >
              Ver resultados oficiales
            </a>
          )}
        </div>
      </header>

      <div className="pb-20">
        <hr className="mb-10 border-border/40" />

        {/* Descripción */}
        <section className="mb-12">
          <h2 className="mb-4 text-[22px] font-bold text-foreground">
            Sobre Hyrox en {ciudad.nombre}
          </h2>
          <p className="mb-4 text-base leading-[1.75] text-foreground/80">{ciudad.descripcion}</p>
          {ciudad.dato_local && (
            <div className="rounded-[10px] border border-[#c6e8d6] bg-[#f0faf5] px-5 py-4 dark:border-[rgba(42,107,74,0.25)] dark:bg-[#141814]">
              <p className="m-0 text-sm leading-relaxed text-foreground/80">
                <strong className="text-primary">Dato local:</strong> {ciudad.dato_local}
              </p>
            </div>
          )}
        </section>

        {/* Venue */}
        <section className="mb-12">
          <h2 className="mb-4 text-[22px] font-bold text-foreground">Venue y cómo llegar</h2>
          <div className="rounded-[10px] border border-border px-6 py-5">
            <p className="mb-1.5 text-[15px] font-semibold text-foreground">{ciudad.venue}</p>
            <p className="mb-4 text-sm text-muted-foreground">{ciudad.direccion}</p>
            <p className="text-sm leading-relaxed text-foreground/80">
              <strong>Transporte:</strong> {ciudad.transporte}
            </p>
          </div>
        </section>

        {/* Formato */}
        <section className="mb-12">
          <h2 className="mb-2 text-[22px] font-bold text-foreground">Formato de la carrera</h2>
          <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
            Hyrox sigue el mismo formato en todo el mundo: 8 rondas de 1 km de carrera, cada una
            seguida de una estación funcional. Total: 8 km de carrera + 8 estaciones.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {estaciones.map((e) => (
              <div
                key={e.n}
                className="rounded-lg border border-border/40 bg-[var(--color-section-alt)] p-3 text-center"
              >
                <div className="mb-1 text-[11px] text-muted-foreground">Estación {e.n}</div>
                <div className="mb-0.5 text-[13px] font-semibold text-foreground">{e.est}</div>
                <div className="text-xs text-muted-foreground">{e.dist}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Divisiones */}
        <section className="mb-12">
          <h2 className="mb-4 text-[22px] font-bold text-foreground">Divisiones y pesos</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-border">
                  {['División', 'Sled Push', 'Sled Pull', 'Farmers Carry', 'Wall Balls'].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold text-foreground"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {divisiones.map(({ label, data }) => (
                  <tr key={label} className="border-b border-border/30">
                    <td className="px-3 py-2.5 font-medium text-foreground">{label}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{data.sledPush}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{data.sledPull}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{data.farmerCarry}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{data.wallBalls}</td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-2.5 font-medium text-foreground">Doubles / Relay</td>
                  <td colSpan={4} className="px-3 py-2.5 text-muted-foreground">
                    Mismos pesos que Open, divididos entre los atletas
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Resultados previos */}
        {ciudad.eventos_previos.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-4 text-[22px] font-bold text-foreground">Ediciones anteriores</h2>
            <div className="flex flex-col gap-2.5">
              {ciudad.eventos_previos.map((e) => (
                <div
                  key={e.año}
                  className="flex items-center justify-between rounded-lg border border-border px-[18px] py-3.5"
                >
                  <div>
                    <span className="text-[15px] font-semibold text-foreground">
                      Hyrox {ciudad.nombre} {e.año}
                    </span>
                    <span className="ml-3 text-[13px] text-muted-foreground">
                      {e.finishers.toLocaleString('es-AR')} finishers
                    </span>
                  </div>
                  <a
                    href="https://results.hyrox.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] font-medium text-primary"
                  >
                    Ver resultados →
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Historia del evento */}
        <section className="mb-12">
          <h2 className="mb-4 text-[22px] font-bold text-foreground">Historia del evento en {ciudad.nombre}</h2>
          {ciudad.historia.split('\n\n').map((p, i) => (
            <p key={i} className="mb-4 text-base leading-[1.75] text-foreground/80">{p}</p>
          ))}
        </section>

        {/* Logística detallada */}
        {ciudad.logistica.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-4 text-[22px] font-bold text-foreground">Guía logística completa</h2>
            <div className="flex flex-col gap-3">
              {ciudad.logistica.map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-[12px] border border-border/40 bg-[var(--color-section-alt)] px-4 py-3.5">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-avatar-bg)] text-[11px] font-bold text-primary">{i + 1}</span>
                  <p className="text-[14px] leading-relaxed text-foreground/80">{item}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Guías de preparación (linking al blog) */}
        {ciudad.articulosBlog.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-4 text-[22px] font-bold text-foreground">Preparate para la carrera</h2>
            <p className="mb-4 text-[14px] text-muted-foreground">Guías escritas en español para que llegues listo al evento.</p>
            <div className="flex flex-col gap-2.5">
              {ciudad.articulosBlog.map((slug) => (
                <Link
                  key={slug}
                  href={`/blog/${slug}`}
                  className="group flex items-center justify-between rounded-[12px] border border-border px-4 py-3.5 hover:border-primary/30 hover:bg-[var(--color-section-alt)] transition-colors"
                >
                  <span className="text-[14px] font-medium text-foreground group-hover:text-primary transition-colors">
                    {blogArticulos.find(a => a.slug === slug)?.titulo ?? slug}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 text-primary">
                    <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Otros eventos */}
        <section className="mb-12">
          <h2 className="mb-4 text-[22px] font-bold text-foreground">Otros eventos en LATAM</h2>
          <Link
            href="/ciudades"
            className="inline-block rounded-lg border border-border px-[18px] py-2.5 text-sm font-medium text-foreground hover:bg-[var(--color-section-alt)]"
          >
            Ver todas las ciudades →
          </Link>
        </section>

        {/* Resultados de la edición 2026 */}
        {ciudad.resultados2026 && (
          <section className="mb-12">
            <h2 className="mb-4 text-[22px] font-bold text-foreground">
              Resultados de la edición 2026
            </h2>

            {/* Stats rápidos */}
            <div className="mb-5 grid grid-cols-3 gap-3">
              {[
                { label: 'Finishers', valor: ciudad.resultados2026.finishers.toLocaleString('es-AR') },
                { label: 'Fecha', valor: ciudad.fecha },
                { label: 'Venue', valor: ciudad.venue },
              ].map((s) => (
                <div key={s.label} className="rounded-lg bg-[var(--color-section-alt)] px-3.5 py-3 text-center">
                  <div className="text-[17px] font-bold text-primary">{s.valor}</div>
                  <div className="mt-0.5 text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Tabla de ganadores */}
            <div className="mb-4 overflow-hidden rounded-[12px] border border-border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[var(--color-section-alt)]">
                    <th className="px-4 py-2.5 text-left font-semibold text-foreground">División</th>
                    <th className="px-4 py-2.5 text-left font-semibold text-foreground">Ganador/a</th>
                    <th className="px-4 py-2.5 text-right font-semibold text-foreground">Tiempo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border/40">
                    <td className="px-4 py-2.5 font-medium text-foreground">Pro Hombres</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {ciudad.resultados2026.ganadorHombres.nombre} ({ciudad.resultados2026.ganadorHombres.pais})
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-primary">
                      {ciudad.resultados2026.ganadorHombres.tiempo}
                    </td>
                  </tr>
                  <tr className="border-t border-border/40">
                    <td className="px-4 py-2.5 font-medium text-foreground">Pro Mujeres</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {ciudad.resultados2026.ganadorMujeres.nombre} ({ciudad.resultados2026.ganadorMujeres.pais})
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-primary">
                      {ciudad.resultados2026.ganadorMujeres.tiempo}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Highlight Argentina */}
            <div className="mb-4 rounded-[10px] border border-[#c6e8d6] bg-[#f0faf5] px-5 py-4 dark:border-[rgba(42,107,74,0.25)] dark:bg-[#141814]">
              <p className="m-0 text-sm leading-relaxed text-foreground/80">
                <strong className="text-primary">Una argentina en el podio:</strong>{' '}
                {ciudad.resultados2026.mejorArgentinaM.nombre} terminó{' '}
                {ciudad.resultados2026.mejorArgentinaM.puesto}ª en Pro Mujeres con{' '}
                {ciudad.resultados2026.mejorArgentinaM.tiempo}, subiéndose al podio internacional en
                el debut del país. {ciudad.resultados2026.mejorArgentinoH.nombre} fue el mejor argentino
                en Pro Hombres ({ciudad.resultados2026.mejorArgentinoH.puesto}° con{' '}
                {ciudad.resultados2026.mejorArgentinoH.tiempo}).
              </p>
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/blog/${ciudad.resultados2026.articuloSlug}`}
                className="inline-block rounded-lg bg-primary px-[18px] py-2.5 text-sm font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
              >
                Ver análisis completo →
              </Link>
              <Link
                href="/rankings"
                className="inline-block rounded-lg border border-border px-[18px] py-2.5 text-sm font-medium text-foreground hover:bg-[var(--color-section-alt)]"
              >
                ¿Dónde quedás vos? →
              </Link>
              <a
                href="https://results.hyrox.com/season-8/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-lg border border-border px-[18px] py-2.5 text-sm font-medium text-foreground hover:bg-[var(--color-section-alt)]"
              >
                Resultados individuales →
              </a>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className="mb-12">
          <h2 className="mb-5 text-[22px] font-bold text-foreground">Preguntas frecuentes</h2>
          {ciudad.faqs.map((faq) => (
            <div key={faq.q} className="border-b border-border/30 py-[18px]">
              <p className="mb-2 text-[15px] font-semibold text-foreground">{faq.q}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
            </div>
          ))}
        </section>
      </div>
      </div>

      {/* CTA Blox */}
      <div className="border-t border-[#c6e8d6] bg-[#f0faf5] px-6 py-12 dark:border-[rgba(42,107,74,0.25)] dark:bg-[#141814]">
        <div className="mx-auto max-w-[540px] text-center">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-primary">
            ¿Sos entrenador de Hyrox en {ciudad.pais}?
          </p>
          <h2 className="mb-3 text-[26px] font-bold text-foreground">
            Gestioná tus atletas con Blox
          </h2>
          <p className="mb-7 text-[15px] leading-relaxed text-muted-foreground">
            Rutinas, seguimiento de progresión y cobros automáticos en un solo lugar. Hecho para
            entrenadores de LATAM.
          </p>
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-primary px-7 py-3.5 text-[15px] font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
          >
            Agendar una charla →
          </a>
        </div>
      </div>
    </>
  )
}
