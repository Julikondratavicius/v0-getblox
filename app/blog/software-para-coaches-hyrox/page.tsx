import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'software-para-coaches-hyrox',
  title: 'Software para coaches de HYROX: cómo ordenar rutinas, carga y progreso',
  description:
    'Preparar HYROX exige running, fuerza, estaciones y seguimiento. Un software ayuda a que el plan no dependa de planillas y mensajes sueltos.',
  tag: 'HYROX',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '6 min de lectura',
  faq: [
    {
      question: '¿Un coach de HYROX necesita software?',
      answer:
        'No siempre al empezar. Pero cuando maneja varios atletas, bloques, estaciones, RPE y objetivos con fecha, un sistema reduce errores y horas administrativas.',
    },
    {
      question: '¿Qué debería registrar un software para HYROX?',
      answer:
        'Rutinas, running, estaciones, RPE, marcas, notas, asistencia y evolución por atleta.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'software para coaches hyrox',
    'gestión de atletas hyrox',
    'seguimiento entrenamiento hyrox',
    'rutinas hyrox software',
    'coach hyrox argentina',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/software-para-coaches-hyrox' },
  openGraph: { title: meta.title, description: meta.description, type: 'article', locale: 'es_AR' },
}

export default function SoftwareParaCoachesHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Un coach de HYROX no gestiona solo rutinas. Gestiona running, estaciones, fuerza, fatiga,
        marcas, fechas de carrera y atletas con niveles distintos. Cuando todo eso vive en Excel y
        WhatsApp, el plan se vuelve difícil de sostener. Un software ayuda a ordenar esa operación
        sin quitarle criterio al coach.
      </p>

      <p>
        Blox sirve para coaches de HYROX porque junta rutina, RPE, progreso, asistencia y señales en
        una experiencia mobile-first. El atleta ve qué hacer; el coach ve cómo viene.
      </p>

      <h2>¿Qué hace distinto a HYROX para un coach?</h2>
      <p>
        HYROX tiene un formato fijo, pero no por eso es simple de preparar. Hay que combinar 8 km de
        running con estaciones funcionales, fuerza específica y recuperación. El desafío del coach es
        progresar sin pasar de rosca al atleta.
      </p>

      <h2>¿Qué debería ordenar un software para HYROX?</h2>
      <p>
        Debería ordenar el plan y la respuesta del atleta. No alcanza con guardar ejercicios. Hace
        falta ver cargas, RPE, notas, marcas por estación, asistencia y cómo cambia la tolerancia al
        trabajo con las semanas.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Necesidad HYROX</th>
              <th>Por qué importa</th>
              <th>Cómo lo cubre Blox</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Running</td>
              <td>Es gran parte del tiempo total.</td>
              <td>Rutinas y notas por sesión.</td>
            </tr>
            <tr>
              <td>Estaciones</td>
              <td>Cada estación limita distinto.</td>
              <td>Bloques, ejercicios y progresiones.</td>
            </tr>
            <tr>
              <td>RPE</td>
              <td>Muestra cómo se sintió la carga.</td>
              <td>Registro post sesión.</td>
            </tr>
            <tr>
              <td>Marcas</td>
              <td>Permiten ver evolución real.</td>
              <td>Historial y progreso del atleta.</td>
            </tr>
            <tr>
              <td>Alertas</td>
              <td>La fatiga se acumula rápido.</td>
              <td>Señales de ausencia, dolor o sobrecarga.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo ayuda Blox a armar rutinas para HYROX?</h2>
      <p>
        Blox permite trabajar con bloques, ejercicios, progresiones y plantillas. Eso ayuda cuando el
        coach repite estructuras por nivel, ajusta cargas o necesita entregar una rutina clara desde
        el celular. La idea no es llenar de datos: es que el atleta entienda rápido qué tiene que
        hacer.
      </p>

      <h2>¿Cómo se conecta el RPE con la preparación?</h2>
      <p>
        El RPE ayuda a leer si el plan está entrando como se esperaba. Dos atletas pueden hacer el
        mismo bloque y reportar esfuerzos muy distintos. Por eso conviene cruzarlo con asistencia,
        notas y marcas. Podés profundizar en la guía de{' '}
        <Link href="/blog/que-es-rpe-carga-entrenamiento">qué es el RPE</Link>.
      </p>

      <h2>¿Qué ve el atleta?</h2>
      <p>
        El atleta necesita claridad, no una herramienta pesada. En Blox ve su rutina desde el celular,
        registra la sesión y deja feedback. Eso reduce fricción y mejora la calidad del seguimiento.
        Está explicado en <Link href="/atletas">Blox para atletas</Link>.
      </p>

      <h2>¿Qué debería mirar un coach antes de una carrera?</h2>
      <p>
        Debería mirar consistencia, fatiga y confianza. Si el atleta faltó, si reporta RPE alto
        seguido o si una estación no progresa, hay que ajustar antes del evento. El{' '}
        <Link href="/funcionalidades/dashboard-del-coach">dashboard del coach</Link> y las{' '}
        <Link href="/funcionalidades/alertas-de-bienestar">alertas de bienestar</Link> existen para
        detectar esas señales.
      </p>

      <p>
        Para contenido técnico de preparación, seguí con{' '}
        <Link href="/blog/running-para-hyrox">running para HYROX</Link>,{' '}
        <Link href="/blog/fuerza-para-hyrox">fuerza para HYROX</Link> y{' '}
        <Link href="/hyrox/entrenamiento">las 8 estaciones</Link>.
      </p>
    </BlogArticleLayout>
  )
}
