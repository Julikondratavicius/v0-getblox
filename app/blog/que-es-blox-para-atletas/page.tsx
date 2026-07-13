import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'que-es-blox-para-atletas',
  title: 'Qué es Blox para atletas y por qué tu coach puede pedirte que lo uses',
  description:
    'Blox le da al atleta una forma simple de ver su rutina, registrar sesiones, cargar RPE y seguir su progreso desde el celular.',
  tag: 'Atletas',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '5 min de lectura',
  faq: [
    {
      question: '¿Blox es una app para atletas?',
      answer:
        'Blox tiene una experiencia web para atletas. La prioridad es que puedan ver rutina y registrar sesiones desde el celular con poca fricción.',
    },
    {
      question: '¿El atleta necesita pagar Blox?',
      answer:
        'Blox está pensado principalmente como herramienta del coach, box o club. El acceso del atleta depende de cómo lo configure su espacio.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: ['blox app atletas', 'app para atletas', 'seguimiento de entrenamiento', 'rutina web atleta', 'RPE atleta'],
  alternates: { canonical: 'https://www.getblox.io/blog/que-es-blox-para-atletas' },
  openGraph: { title: meta.title, description: meta.description, type: 'article', locale: 'es_AR' },
}

export default function QueEsBloxParaAtletasPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Blox para atletas es la parte simple del sistema: ver qué toca entrenar, registrar la sesión,
        cargar RPE, dejar notas y seguir el progreso desde el celular. Si tu coach, box o club usa
        Blox, la idea es que no tengas que buscar rutinas en chats, PDFs viejos o capturas perdidas.
      </p>

      <p>
        No está pensado para reemplazar a tu coach. Está pensado para que la información entre vos y
        tu coach llegue más clara, más rápido y con menos ruido.
      </p>

      <h2>¿Qué es Blox?</h2>
      <p>
        Blox es un sistema de gestión deportiva para coaches, boxes y clubes. Del lado del atleta,
        se traduce en una experiencia web donde podés ver tu entrenamiento, registrar cómo te fue y
        dejar señales útiles para que el coach ajuste con contexto.
      </p>

      <h2>¿Qué gana el atleta usando Blox?</h2>
      <p>
        Gana claridad. Sabe qué hacer, qué carga usar, qué notas dejó el coach y cómo viene su
        historial. También gana continuidad: el progreso no queda escondido en mensajes sueltos.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Antes</th>
              <th>Con Blox</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Rutina por WhatsApp o captura.</td>
              <td>Rutina actualizada en el celular.</td>
            </tr>
            <tr>
              <td>Feedback perdido en audios.</td>
              <td>RPE y notas guardadas en la sesión.</td>
            </tr>
            <tr>
              <td>No queda claro si progresaste.</td>
              <td>Historial, marcas y evolución visibles.</td>
            </tr>
            <tr>
              <td>El coach pregunta todo de nuevo.</td>
              <td>El coach llega con contexto.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo ve su rutina el atleta?</h2>
      <p>
        La ve desde el celular, sin tener que instalar algo pesado para entender qué toca hacer. El
        objetivo es que la rutina sea clara en el momento real de entrenamiento: ejercicios, series,
        cargas, descansos y notas donde correspondan.
      </p>

      <h2>¿Qué es el RPE y por qué te lo pide el coach?</h2>
      <p>
        El RPE es una escala de esfuerzo percibido. Cuando cargás RPE, le decís al coach qué tan dura
        sentiste la sesión. Ese dato ayuda a ajustar carga, detectar fatiga y entender cómo estás
        respondiendo. Hay una guía completa sobre{' '}
        <Link href="/blog/que-es-rpe-carga-entrenamiento">qué es el RPE</Link>.
      </p>

      <h2>¿Blox muestra rankings o marcas?</h2>
      <p>
        Puede mostrar marcas, evolución y rankings según el contexto del box, club o comunidad. La
        idea no es competir por competir, sino tener una referencia sana de progreso. Para atletas de
        HYROX, también existe el hub de <Link href="/rankings">rankings HYROX</Link>.
      </p>

      <h2>¿Blox reemplaza hablar con tu coach?</h2>
      <p>
        No. Blox mejora la conversación porque ordena los datos antes. El coach sigue siendo quien
        decide, escucha, ajusta y acompaña. La herramienta solo evita que todo dependa de recordar
        mensajes viejos.
      </p>

      <p>
        Para ver la experiencia pensada para atletas, entrá a <Link href="/atletas">Blox para atletas</Link>.
      </p>
    </BlogArticleLayout>
  )
}
