import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'que-es-care-system-blox',
  title: 'Qué es el Care System de Blox y cómo ayuda a cuidar atletas',
  description:
    'El Care System cruza señales como asistencia, RPE, dolor y carga para que el coach detecte antes quién necesita atención.',
  tag: 'Metodología',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '6 min de lectura',
  faq: [
    {
      question: '¿El Care System diagnostica lesiones?',
      answer:
        'No. El Care System organiza señales de entrenamiento y bienestar. No reemplaza criterio profesional ni evaluación médica.',
    },
    {
      question: '¿Qué señales usa el Care System?',
      answer:
        'Puede considerar asistencia, RPE, molestias reportadas, cambios de carga, notas y contexto de entrenamiento.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: ['care system blox', 'cuidado del atleta', 'bienestar atleta software', 'prevención lesiones deportivas software'],
  alternates: { canonical: 'https://www.getblox.io/blog/que-es-care-system-blox' },
  openGraph: { title: meta.title, description: meta.description, type: 'article', locale: 'es_AR' },
}

export default function QueEsCareSystemBloxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        El Care System de Blox es la capa que ayuda a detectar señales de bienestar antes de que se
        pierdan entre planillas, chats y memoria. Cruza datos como asistencia, RPE, molestias, carga
        y notas para mostrarle al coach o al staff quién necesita atención hoy.
      </p>

      <p>
        No es una herramienta clínica y no diagnostica lesiones. Es apoyo operativo para decidir con
        más contexto.
      </p>

      <h2>¿Qué es el Care System?</h2>
      <p>
        Es una forma de mirar el entrenamiento desde el cuidado. En vez de mostrar solo volumen o
        rendimiento, ordena señales que pueden indicar fatiga, baja adherencia, dolor o riesgo de que
        un atleta se caiga del proceso.
      </p>

      <h2>¿Qué señales mira?</h2>
      <p>
        Mira señales simples, no magia. Lo valioso es juntarlas: días sin entrenar, RPE alto, dolor
        reportado, cambios bruscos de carga, notas del atleta y contexto del calendario.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Señal</th>
              <th>Qué puede indicar</th>
              <th>Qué hace el coach</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Ausencia</td>
              <td>Baja adherencia, problema externo o fatiga.</td>
              <td>Contactar antes de que desaparezca.</td>
            </tr>
            <tr>
              <td>RPE alto repetido</td>
              <td>Carga difícil de tolerar.</td>
              <td>Revisar volumen, descanso o intensidad.</td>
            </tr>
            <tr>
              <td>Dolor o molestia</td>
              <td>Necesidad de ajuste o derivación.</td>
              <td>Modificar rutina o consultar staff profesional.</td>
            </tr>
            <tr>
              <td>Fin de bloque</td>
              <td>Momento de evaluar respuesta.</td>
              <td>Progresar, descargar o ajustar.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo se cruza el check-in con la carga?</h2>
      <p>
        El check-in tiene sentido cuando no queda aislado. Si un atleta reporta RPE alto, duerme mal,
        falta dos sesiones y además marca dolor, el coach necesita verlo junto. El número solo dice
        poco; la combinación dice más.
      </p>

      <h2>¿Qué alertas recibe el staff?</h2>
      <p>
        Blox prioriza señales accionables: ausencias relevantes, molestias, fatiga o situaciones que
        conviene revisar. Las <Link href="/funcionalidades/alertas-de-bienestar">alertas de bienestar</Link>{' '}
        están pensadas para mostrar “a quién mirar” y “por qué”, no para llenar una bandeja de ruido.
      </p>

      <h2>¿Reemplaza al criterio profesional?</h2>
      <p>
        No. El Care System no decide por el coach, preparador físico, kinesiólogo o médico. Ordena
        señales para que el equipo decida mejor. Esa distinción es importante: bienestar no es
        diagnóstico automático.
      </p>

      <h2>¿Por qué importa para clubes y boxes?</h2>
      <p>
        Porque cuando hay muchos atletas, nadie puede depender solo de memoria. En un club o box, el
        cuidado tiene que sobrevivir al cambio de turno, a varios profes y a semanas cargadas. Por
        eso Blox conecta el Care System con <Link href="/funcionalidades/gestion-del-club">gestión del club</Link>,{' '}
        <Link href="/funcionalidades/permisos-y-multiequipo">permisos</Link> y dashboard.
      </p>

      <blockquote>
        Cuidar no es mirar más datos. Es ver antes la señal que importa.
      </blockquote>
    </BlogArticleLayout>
  )
}
