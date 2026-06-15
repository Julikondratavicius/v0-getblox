import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title:
    'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y el análisis del debut histórico en Argentina',
  description:
    'Análisis completo del primer Hyrox en Argentina. 3.500 atletas en La Rural, ganadores por división, tiempos y lo que dejó el debut histórico del 13 de junio de 2026.',
  tag: 'Buenos Aires',
  date: '2026-06-15',
  dateLabel: '15 de junio, 2026',
  readTime: '6 min de lectura',
  ciudadRelacionada: 'buenos-aires',
  ciudadNombre: 'Buenos Aires',
}

export const metadata: Metadata = {
  title: 'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y análisis completo | Blox',
  description: meta.description,
  keywords: [
    'resultados hyrox buenos aires 2026',
    'hyrox argentina ganadores',
    'pelayo menendez hyrox',
    'agustina monopoli hyrox',
    'hyrox buenos aires tiempos',
    'primer hyrox argentina',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/resultados-hyrox-buenos-aires-2026' },
  openGraph: {
    title: 'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y análisis completo',
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

const newsArticleJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'NewsArticle',
  headline: 'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y análisis completo',
  datePublished: '2026-06-15',
  dateModified: '2026-06-15',
  author: { '@type': 'Organization', name: 'Blox' },
  publisher: { '@type': 'Organization', name: 'Blox', url: 'https://www.getblox.io' },
  about: { '@type': 'SportsEvent', name: 'HYROX Buenos Aires 2026', startDate: '2026-06-13' },
  mainEntityOfPage: 'https://www.getblox.io/blog/resultados-hyrox-buenos-aires-2026',
}

const STATS = [
  { valor: '3.500', label: 'atletas finishers' },
  { valor: '1', label: 'edición histórica' },
  { valor: '2.050+', label: 'resultados registrados' },
  { valor: 'Sold out', label: 'cupos agotados' },
]

export default function ResultadosBuenosAires2026Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(newsArticleJsonLd) }}
      />

      <BlogArticleLayout meta={meta}>
        <p>
          El sábado 13 de junio de 2026, La Rural recibió al primer Hyrox de Argentina. 3.500
          atletas. Cupos completamente agotados. Espectadores que no encontraron entradas. El debut
          fue exactamente lo que la comunidad del fitness funcional argentino esperaba — y más.
        </p>

        <h2>Los números del evento</h2>

        <div className="not-prose my-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-[12px] border border-border bg-[var(--color-section-alt)] px-4 py-4 text-center"
            >
              <div className="text-[22px] font-extrabold text-primary">{s.valor}</div>
              <div className="mt-1 text-[12px] leading-tight text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>

        <h2>Ganadores por división</h2>

        <h3>División Pro Hombres</h3>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Puesto</th>
                <th>Atleta</th>
                <th>País</th>
                <th>Tiempo</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>🥇 1°</td><td>Pelayo Menéndez Fernández</td><td>🇪🇸 España</td><td>57:01</td></tr>
              <tr><td>🥈 2°</td><td>Alfons Deu Ruiz</td><td>🇪🇸 España</td><td>—</td></tr>
              <tr><td>🥉 3°</td><td>Marcus Moreira</td><td>🇧🇷 Brasil</td><td>—</td></tr>
              <tr><td>4°</td><td>Lucas Gouveia</td><td>🇧🇷 Brasil</td><td>~1:03:17</td></tr>
              <tr><td>5°</td><td>Lago Guiraldes</td><td>🇦🇷 Argentina</td><td>1:03:27</td></tr>
            </tbody>
          </table>
        </div>

        <p>
          <strong>El dato argentino:</strong> Lago Guiraldes, el número 1 de Argentina, finalizó
          quinto con 1:03:27. Estuvo a apenas 10 segundos del cuarto puesto. Un debut que pone a
          Argentina en el mapa del Hyrox Pro mundial.
        </p>

        <h3>División Pro Mujeres</h3>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Puesto</th>
                <th>Atleta</th>
                <th>País</th>
                <th>Tiempo</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>🥇 1°</td><td>Terra Jackson</td><td>🇺🇸 EE.UU.</td><td>1:04:30</td></tr>
              <tr><td>🥈 2°</td><td>Agustina Monopoli</td><td>🇦🇷 Argentina</td><td>1:06:56</td></tr>
              <tr><td>🥉 3°</td><td>Elena Rouco Chas</td><td>🇪🇸 España</td><td>1:08:54</td></tr>
            </tbody>
          </table>
        </div>

        <p>
          <strong>El dato argentino:</strong> Agustina Monopoli terminó segunda en el mundo en esta
          carrera, a solo 2 minutos y 26 segundos de la ganadora. En el debut argentino de Hyrox, una
          atleta local se subió al podio internacional.
        </p>

        <div className="highlight-box">
          <p>
            <strong>¿Querés saber dónde quedarías vos?</strong> Probá la herramienta de{' '}
            <Link href="/rankings">rankings de Hyrox</Link>: ingresás tu tiempo y descubrís tu
            percentil, tu nivel y cómo te comparás con este podio.
          </p>
        </div>

        <h2>Buenos Aires como clasificatorio al Mundial</h2>

        <blockquote>
          Hyrox Buenos Aires 2026 fue uno de los últimos eventos clasificatorios al HYROX World
          Championships 2026 en Estocolmo, Suecia (18-21 de junio). Los atletas que obtuvieron
          clasificación tuvieron apenas días para decidir si viajaban.
        </blockquote>

        <p>
          El mundial se realiza 5 días después de Buenos Aires — una situación inédita que generó
          decisiones de último momento en la comunidad local.
        </p>

        <h2>Cómo fue el ambiente</h2>

        <p>
          Bajo el sponsoreo de PUMA —partner oficial de Hyrox desde su primera carrera en Hamburgo
          2018— el evento consolidó lo que venía siendo una demanda acumulada del fitness funcional
          argentino: un lugar propio en el calendario global de Hyrox.
        </p>

        <p>
          Benjamín Lamas, Coach Oficial de Hyrox y embajador PUMA, lo resumió en el día:{' '}
          <em>
            &quot;Cruzar la meta junto a tantos participantes en la primera carrera de Hyrox en
            Argentina fue emocionante. Veníamos preparándonos durante meses y hoy esa comunidad se
            hizo sentir en la pista.&quot;
          </em>
        </p>

        <p>
          El predio de La Rural, con su Pabellón Azul, demostró ser el venue ideal para el formato:
          superficie amplia, piso apto para sled, visibilidad para el público y acceso en subte
          directo (Línea D, Scalabrini Ortiz o Plaza Italia).
        </p>

        <h2>Dónde ver los resultados completos</h2>

        <p>Los resultados individuales con splits por estación están disponibles en:</p>

        <ul>
          <li>
            <strong>Oficial:</strong>{' '}
            <a href="https://results.hyrox.com/season-8/" target="_blank" rel="noopener noreferrer">
              results.hyrox.com
            </a>{' '}
            → seleccionar Buenos Aires 2026
          </li>
          <li>
            <strong>Con analytics:</strong>{' '}
            <a
              href="https://www.hyresult.com/event/s8-2026-buenos-aires"
              target="_blank"
              rel="noopener noreferrer"
            >
              hyresult.com/event/s8-2026-buenos-aires
            </a>{' '}
            (perfiles individuales, comparador de atletas, splits detallados)
          </li>
        </ul>

        <p>
          Para buscar tu resultado: ingresá tu apellido o número de dorsal en la barra de búsqueda de
          results.hyrox.com. Los resultados incluyen tu tiempo total, split de cada km y tiempo en
          cada estación.
        </p>

        <h2>¿Qué sigue para Argentina en Hyrox?</h2>

        <p>
          Con el debut ya en la historia, la siguiente pregunta es cuándo vuelve Hyrox a Argentina.
          No hay fecha oficial confirmada para 2027 todavía, pero la magnitud del evento de este año
          —sold out, 3.500 atletas, alta demanda de espectadores— hace que una segunda edición sea
          prácticamente inevitable.
        </p>

        <p>
          Mientras tanto, los atletas argentinos que quieran seguir compitiendo tienen opciones en la
          región:
        </p>

        <ul>
          <li><strong>Acapulco, México</strong> — 5 de septiembre de 2026</li>
          <li><strong>Ciudad de México</strong> — 30 de octubre de 2026</li>
          <li><strong>Río de Janeiro, Brasil</strong> — 21 de noviembre de 2026</li>
        </ul>

        <p>
          <Link href="/ciudades">Ver todos los eventos Hyrox en LATAM →</Link>
        </p>
      </BlogArticleLayout>
    </>
  )
}
