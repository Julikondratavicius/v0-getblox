import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Hyrox Buenos Aires 2026: todo lo que necesitás saber antes del 13 de junio',
  description:
    'Venue, fechas, cómo llegar, divisiones y qué esperar de la primera edición de Hyrox en Argentina. Guía completa para atletas y espectadores.',
  tag: 'Buenos Aires',
  date: '2026-06-01',
  dateLabel: '1 de junio, 2026',
  readTime: '6 min de lectura',
  ciudadRelacionada: 'buenos-aires',
  ciudadNombre: 'Buenos Aires',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'hyrox buenos aires 2026',
    'hyrox argentina',
    'hyrox la rural',
    'hyrox buenos aires fecha',
    'competencia fitness buenos aires',
    'hyrox junio 2026',
    'hyrox argentina inscripción',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/hyrox-buenos-aires-2026' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function HyroxBuenosAiresPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <div className="highlight-box">
        <p>
          <strong>Fecha:</strong> 13 de junio de 2026
        </p>
        <p>
          <strong>Venue:</strong> La Rural — Av. Sarmiento 2704, Palermo, Buenos Aires
        </p>
        <p>
          <strong>Inscripción:</strong> Abierta en hyrox.com/find-my-race
        </p>
      </div>

      <p>
        El 13 de junio de 2026, Argentina tiene su primera cita oficial con Hyrox. La carrera se
        realiza en La Rural, el predio ferial de Palermo — uno de los espacios de eventos indoor más
        grandes de Buenos Aires. Esta es la guía definitiva para atletas, acompañantes y curiosos.
      </p>

      <h2>¿Por qué Buenos Aires en junio?</h2>

      <p>
        Hyrox es una competencia indoor, así que el clima exterior no afecta la carrera. Pero junio
        en Buenos Aires implica temperatura de invierno (entre 10 y 15°C), lo que en realidad es una
        ventaja para el calentamiento y la llegada al venue. La Rural está en Palermo, con acceso
        desde múltiples líneas de subte y autobús — no necesitás auto.
      </p>

      <p>
        El hecho de que Buenos Aires sea parte del calendario 2026 es una señal clara del crecimiento
        de Hyrox en LATAM. Cancún, São Paulo, Guadalajara, Monterrey, Puebla, Ciudad de México y Río
        de Janeiro ya tienen o tuvieron eventos esta temporada. La región está en el radar.
      </p>

      <h2>El venue: La Rural</h2>

      <p>
        La Rural es el predio ferial más importante de Argentina. El Pabellón Azul, donde
        habitualmente se realizan los grandes eventos deportivos y de espectáculos, tiene la
        superficie y el techo necesarios para montar la pista de Hyrox: 1 km de running indoor + 8
        estaciones funcionales.
      </p>

      <p>
        El venue queda en Av. Sarmiento 2704, Palermo. Las opciones de llegada más prácticas:
      </p>

      <ul>
        <li>
          <strong>Subte:</strong> Línea D, estación Scalabrini Ortiz o Plaza Italia (5 minutos
          caminando)
        </li>
        <li>
          <strong>Bus:</strong> Líneas 15, 29, 55, 64, 93, 140, 141, 160 pasan por Av. Santa Fe /
          Palermo
        </li>
        <li>
          <strong>Auto o Uber:</strong> Hay estacionamientos en el predio y en las calles linderas,
          pero se complica en horario pico de carrera
        </li>
      </ul>

      <h2>Divisiones disponibles</h2>

      <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>División</th>
            <th>Sled Push</th>
            <th>Sled Pull</th>
            <th>Farmers Carry</th>
            <th>Wall Balls</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Open Hombres</strong>
            </td>
            <td>152 kg</td>
            <td>103 kg</td>
            <td>2x24 kg</td>
            <td>9 kg / 100 reps</td>
          </tr>
          <tr>
            <td>
              <strong>Open Mujeres</strong>
            </td>
            <td>102 kg</td>
            <td>78 kg</td>
            <td>2x16 kg</td>
            <td>6 kg / 75 reps</td>
          </tr>
          <tr>
            <td>
              <strong>Pro Hombres</strong>
            </td>
            <td>152 kg</td>
            <td>103 kg</td>
            <td>2x32 kg</td>
            <td>9 kg / 100 reps</td>
          </tr>
          <tr>
            <td>
              <strong>Pro Mujeres</strong>
            </td>
            <td>102 kg</td>
            <td>78 kg</td>
            <td>2x24 kg</td>
            <td>6 kg / 75 reps</td>
          </tr>
          <tr>
            <td>
              <strong>Doubles / Relay</strong>
            </td>
            <td colSpan={4}>Mismos pesos que Open, divididos entre los atletas</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>¿Cuánto tiempo falta para prepararte?</h2>

      <p>
        Si estás leyendo esto cerca del evento y todavía no estás inscripto, el tiempo ajusta la
        estrategia. Acá un resumen por semanas disponibles:
      </p>

      <ul>
        <li>
          <strong>Más de 8 semanas:</strong> Podés hacer una preparación estructurada. Trabajá base
          aeróbica + simulacros parciales de estaciones.
        </li>
        <li>
          <strong>4 a 8 semanas:</strong> Enfocate en lo que más te cuesta. Si tu running es débil,
          priorizá eso. Si las estaciones son el problema, metete en el gym con los ejercicios
          específicos.
        </li>
        <li>
          <strong>Menos de 4 semanas:</strong> Ya está. Mantené el volumen que tenés, bajá la
          intensidad en los últimos 7 días, y enfocate en saber exactamente cómo vas a ejecutar cada
          estación. La estrategia de carrera vale tanto como la condición física.
        </li>
      </ul>

      <h2>¿Qué esperar el día de la carrera?</h2>

      <p>
        Hyrox organiza el evento en waves (olas): grupos de atletas que largan cada 15 o 20 minutos.
        Tu wave se asigna al momento de la inscripción según división y categoría. Llegá al venue al
        menos 60 minutos antes de tu wave para:
      </p>

      <ul>
        <li>Hacer el check-in y retirar tu número de competidor</li>
        <li>Entrar al venue y ver la pista</li>
        <li>Calentar (el venue tiene zona de calentamiento)</li>
        <li>Ubicarte en el corral de largada 10-15 min antes</li>
      </ul>

      <p>
        El formato permite espectadores — familiares y amigos pueden seguirte desde las tribunas o
        zonas habilitadas. Llevar hidratación propia es recomendable aunque hay puestos en el venue.
      </p>

      <h2>¿Cómo encontrar tus resultados después?</h2>

      <p>
        Los resultados oficiales se publican en results.hyrox.com entre 2 y 4 horas después de tu
        wave. Vas a encontrar:
      </p>

      <ul>
        <li>Tu tiempo total de carrera</li>
        <li>Splits individuales de cada km y cada estación</li>
        <li>Tu puesto en la división y en el ranking global</li>
        <li>Comparativa contra otros atletas de tu wave</li>
      </ul>

      <p>
        Guardá todos esos datos. Son el diagnóstico más valioso para tu próxima preparación: en qué
        estación perdiste más tiempo, si tu running bajó el pace hacia el final, cómo te comparás con
        el promedio de tu división.
      </p>

      <h2>Próximos eventos en LATAM después de Buenos Aires</h2>

      <p>
        Si Buenos Aires 2026 es tu primer Hyrox, lo más probable es que quieras repetir. Los
        próximos eventos confirmados en la región son:
      </p>

      <ul>
        <li>Acapulco, México — septiembre 2026</li>
        <li>Ciudad de México — octubre 2026</li>
        <li>Río de Janeiro, Brasil — noviembre 2026</li>
      </ul>

      <p>
        También conviene revisar el calendario completo en hyrox.com, ya que se van sumando fechas a
        lo largo del año.
      </p>

      <blockquote>
        Si tenés un entrenador que trabaja con atletas de Hyrox, esta es la guía para compartirle. Si
        estás buscando herramientas para organizar tu preparación, Blox está diseñado para eso.
      </blockquote>
    </BlogArticleLayout>
  )
}
