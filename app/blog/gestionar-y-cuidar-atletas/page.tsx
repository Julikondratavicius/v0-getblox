import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'gestionar-y-cuidar-atletas',
  title: 'Gestionar y cuidar atletas: por qué Blox no es un dashboard más',
  description:
    'Un dashboard muestra datos. Blox busca convertir señales de entrenamiento y bienestar en acciones concretas para coaches, boxes y clubes.',
  tag: 'Producto',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '5 min de lectura',
  faq: [
    {
      question: '¿Qué diferencia a Blox de un dashboard genérico?',
      answer:
        'Blox no solo muestra datos: conecta rutinas, RPE, asistencia, alertas y contexto para ayudar a decidir qué hacer.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: ['software cuidado del atleta', 'gestión vs bienestar deportivo', 'dashboard deportivo', 'cuidado atletas'],
  alternates: { canonical: 'https://www.getblox.io/blog/gestionar-y-cuidar-atletas' },
  openGraph: { title: meta.title, description: meta.description, type: 'article', locale: 'es_AR' },
}

export default function GestionarYCuidarAtletasPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Gestionar atletas no es solo ver datos. Es saber quién necesita rutina, quién faltó, quién
        reportó dolor, quién viene cargado y qué conversación hay que tener hoy. Un dashboard genérico
        puede mostrar números; Blox busca convertir señales en acciones para coaches, boxes y clubes.
      </p>

      <p>
        Por eso la narrativa de Blox es simple: el rendimiento empieza por el cuidado.
      </p>

      <h2>¿Qué hacen mal muchos dashboards deportivos?</h2>
      <p>
        Muestran métricas sin contexto. Si el coach ve diez gráficos pero no sabe qué hacer después,
        el dashboard se vuelve decoración. La gestión real necesita priorización, historial y acción.
      </p>

      <h2>¿Qué significa cuidar atletas desde producto?</h2>
      <p>
        Significa diseñar flujos para detectar señales antes de que se pierdan: ausencia, fatiga,
        dolor, baja adherencia, fin de bloque o caída de progreso. Cuidar no es prometer salud
        automática; es no llegar tarde a lo evidente.
      </p>

      <h2>¿Cuáles son los pilares de Blox?</h2>
      <p>
        Blox trabaja sobre cuatro pilares prácticos: operación, entrenamiento, bienestar y comunidad.
        No son slogans; son partes del sistema que tienen que conversar entre sí.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Pilar</th>
              <th>Qué ordena</th>
              <th>Producto</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Operación</td>
              <td>Atletas, cobros, permisos y calendario.</td>
              <td>Gestión del club y coach.</td>
            </tr>
            <tr>
              <td>Entrenamiento</td>
              <td>Rutinas, cargas, bloques y progresiones.</td>
              <td>Dashboard y app del atleta.</td>
            </tr>
            <tr>
              <td>Bienestar</td>
              <td>RPE, dolor, fatiga y ausencias.</td>
              <td>Alertas y Care System.</td>
            </tr>
            <tr>
              <td>Comunidad</td>
              <td>Marcas, progreso y pertenencia.</td>
              <td>App del atleta, rankings y club.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo se ve esto en el producto?</h2>
      <p>
        Se ve cuando una rutina se conecta con una sesión registrada, esa sesión con un RPE, ese RPE
        con una alerta, y esa alerta con una acción concreta. El valor aparece en la conexión, no en
        una pantalla aislada.
      </p>

      <h2>¿Para quién importa esta diferencia?</h2>
      <p>
        Para el coach que no quiere vivir apagando incendios, para el box que quiere más claridad y
        para el club que necesita visibilidad sin perseguir a cada profe. Si el sistema no ayuda a
        actuar, no alcanza.
      </p>

      <p>
        Podés ver el mapa de producto en <Link href="/funcionalidades">funcionalidades</Link>, o ir
        directo a <Link href="/funcionalidades/alertas-de-bienestar">alertas de bienestar</Link> y{' '}
        <Link href="/funcionalidades/dashboard-del-coach">dashboard del coach</Link>.
      </p>
    </BlogArticleLayout>
  )
}
