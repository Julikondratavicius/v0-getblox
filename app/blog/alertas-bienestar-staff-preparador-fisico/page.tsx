import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'alertas-bienestar-staff-preparador-fisico',
  title: 'Alertas de bienestar para staff y preparadores físicos: qué mirar antes de que sea tarde',
  description:
    'Las alertas de bienestar ayudan al staff a priorizar ausencias, fatiga, dolor y carga sin revisar atleta por atleta a mano.',
  tag: 'Staff',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '5 min de lectura',
  faq: [
    {
      question: '¿Qué es una alerta de bienestar?',
      answer:
        'Es una señal priorizada sobre un atleta que puede requerir atención: ausencia, dolor, fatiga, RPE alto o cambio de carga.',
    },
    {
      question: '¿Una alerta reemplaza al preparador físico?',
      answer:
        'No. La alerta ordena el contexto para que el staff decida mejor y más rápido.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: ['alertas de bienestar atletas', 'preparador físico software', 'staff deportivo bienestar', 'fatiga atletas RPE'],
  alternates: { canonical: 'https://www.getblox.io/blog/alertas-bienestar-staff-preparador-fisico' },
  openGraph: { title: meta.title, description: meta.description, type: 'article', locale: 'es_AR' },
}

export default function AlertasBienestarStaffPreparadorFisicoPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Las alertas de bienestar sirven para que el staff no tenga que revisar todo, todo el tiempo.
        En vez de mirar planillas, chats y notas sueltas, Blox prioriza señales como ausencia, dolor,
        fatiga, RPE alto o fin de bloque de carga. La pregunta no es “qué datos hay”, sino “a quién
        tengo que mirar hoy”.
      </p>

      <p>
        Una alerta no diagnostica ni decide. Ordena el contexto para que el preparador físico, coach
        o cuerpo técnico actúe antes.
      </p>

      <h2>¿Qué problema resuelven las alertas de bienestar?</h2>
      <p>
        Resuelven el problema de la señal perdida. En un grupo grande, un atleta puede faltar, cargar
        RPE alto o reportar dolor y que nadie lo vea a tiempo. La alerta convierte esa señal en una
        tarea concreta para el staff.
      </p>

      <h2>¿Qué tipos de alerta debería mirar un staff?</h2>
      <p>
        Debería mirar las que cambian una decisión de entrenamiento: ausencia relevante, dolor,
        fatiga, carga inusual o cierre de bloque. Si una alerta no ayuda a actuar, es ruido.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Alerta</th>
              <th>Riesgo operativo</th>
              <th>Acción posible</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Ausencia</td>
              <td>El atleta se desconecta.</td>
              <td>Mensaje con contexto.</td>
            </tr>
            <tr>
              <td>RPE alto</td>
              <td>La carga no se tolera bien.</td>
              <td>Revisar volumen o intensidad.</td>
            </tr>
            <tr>
              <td>Dolor</td>
              <td>Puede requerir ajuste.</td>
              <td>Modificar sesión o derivar.</td>
            </tr>
            <tr>
              <td>Fin de bloque</td>
              <td>Se sigue acumulando sin evaluar.</td>
              <td>Descargar, testear o progresar.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo ayuda Blox al preparador físico?</h2>
      <p>
        Le da una bandeja priorizada. En vez de depender de que alguien avise, Blox cruza señales de
        entrenamiento y bienestar. Eso es especialmente útil en clubes, boxes o equipos donde hay
        varios profes y turnos.
      </p>

      <h2>¿Qué información necesita cargar el atleta?</h2>
      <p>
        Lo mínimo que genere señal: sesión completada, RPE, nota breve o molestia si corresponde. Si
        pedir feedback toma demasiado tiempo, el atleta no lo carga. Por eso la experiencia tiene que
        ser simple desde el celular.
      </p>

      <h2>¿Cómo evitar falsas alarmas?</h2>
      <p>
        La clave es mirar patrones, no eventos aislados. Un RPE 8 puede estar perfecto en una sesión
        dura. Un RPE 8 repetido, con mal descanso, dolor y baja asistencia, merece otra lectura. El
        sistema ayuda a ver combinación, no a castigar números.
      </p>

      <h2>¿Dónde se ve esto en Blox?</h2>
      <p>
        La página de <Link href="/funcionalidades/alertas-de-bienestar">alertas de bienestar</Link>{' '}
        muestra el flujo completo: Blox escucha señales, prioriza casos y permite actuar con contexto.
        También se conecta con el <Link href="/funcionalidades/dashboard-del-coach">dashboard del coach</Link>{' '}
        y el <Link href="/blog/que-es-care-system-blox">Care System</Link>.
      </p>
    </BlogArticleLayout>
  )
}
