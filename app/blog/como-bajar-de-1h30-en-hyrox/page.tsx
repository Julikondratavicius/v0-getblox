import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Cómo bajar de 1h30 en HYROX: el plan para atletas intermedios',
  description:
    'Plan de 12 semanas para bajar de 1h30 en HYROX. Qué base de running necesitás, cómo trabajar las estaciones y cómo estructurar la semana.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '8 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'bajar de 1h30 hyrox',
    'como bajar 1h30 hyrox',
    'hyrox sub 1:30',
    'plan entrenamiento hyrox',
    'hyrox 1h30 plan',
    'preparacion hyrox intermedio',
    'hyrox sub 90 minutos',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/como-bajar-de-1h30-en-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function ComoBajarDe1h30EnHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Bajar de 1h30 en HYROX es el primer gran objetivo de los atletas intermedios. Es un tiempo
        que requiere una combinación real de running sólido y fuerza funcional — no podés llegar
        ahí siendo bueno solo en una de las dos cosas.
      </p>

      <p>
        Esta guía tiene el desglose de lo que necesitás para lograrlo y una estructura de
        entrenamiento para las 12 semanas previas a la competencia.
      </p>

      <h2>¿Qué necesitás para bajar de 1h30?</h2>

      <p>
        Hagamos los números. Para terminar en 1h29, necesitás en promedio:
      </p>

      <div className="highlight-box">
        <p><strong>Running:</strong> 8 km a un pace promedio de 5:00–5:10 min/km = 40–41 minutos de carrera</p>
        <p><strong>Estaciones:</strong> las 8 estaciones completadas en un total de 48–49 minutos</p>
        <p><strong>Tiempo promedio por estación:</strong> 6–7 minutos incluyendo transiciones</p>
      </div>

      <p>
        Un pace de 5:00–5:10 min/km sostenido durante 8 km con fatiga acumulada es exigente. Si en
        entrenamiento no podés correr 10 km cómodos a 5:20, el sub-1:30 va a ser muy difícil.
      </p>

      <h2>El perfil del atleta que corre en 1h30</h2>

      <p>
        Para tener chances reales de bajar de 1h30, debería existir este perfil:
      </p>

      <ul>
        <li>Carrera de 5 km en menos de 24 minutos (pace 4:48 min/km)</li>
        <li>Carrera de 10 km en menos de 50 minutos</li>
        <li>Sled Push 152 kg (hombres) completado en menos de 2 minutos</li>
        <li>100 Wall Balls sin colapsar — en bloques de 20 sin paradas largas</li>
        <li>SkiErg 1000 m en menos de 4 minutos</li>
        <li>Row 1000 m en menos de 4:15 minutos</li>
      </ul>

      <p>
        Si alguno de estos puntos te parece lejano, eso es exactamente en lo que enfocarse en las
        12 semanas.
      </p>

      <h2>Estructura semanal: 5 días de entrenamiento</h2>

      <div className="highlight-box">
        <p><strong>Lunes:</strong> Fuerza funcional — sentadilla pesada, hip thrust, press. Sin running.</p>
        <p><strong>Martes:</strong> Running con intervalos — 6×1000 m a pace de 4:40–4:50 con 90 seg de descanso.</p>
        <p><strong>Miércoles:</strong> Circuito de estaciones HYROX con fatiga — SkiErg + Row + Sled (si hay) encadenados.</p>
        <p><strong>Jueves:</strong> Running largo — 10–14 km a pace cómodo (5:30–5:45).</p>
        <p><strong>Sábado:</strong> Simulacro de HYROX — 1 km corrido + 1 estación, repetido 4 veces al menos.</p>
      </div>

      <h2>Las 12 semanas de preparación</h2>

      <p><strong>Semanas 1–4 (base):</strong> construir volumen de running a bajo ritmo. Meter las estaciones con pesos moderados. Objetivo: correr 35–40 km por semana sin lesionarse.</p>

      <p><strong>Semanas 5–8 (intensidad):</strong> agregar intervalos de running. Aumentar los pesos en las estaciones al nivel de competencia. Empezar los simulacros parciales.</p>

      <p><strong>Semanas 9–11 (específico):</strong> simulacros completos o semicompletos. Pace de carrera al nivel objetivo. Todas las estaciones con peso de competencia.</p>

      <p><strong>Semana 12 (taper):</strong> bajar el volumen al 60%. Mantener intensidad. Descanso real el jueves y viernes antes de la carrera.</p>

      <h2>El cuello de botella más común para el sub-1:30</h2>

      <p>
        Para la mayoría de los atletas de fitness funcional, el limitante para bajar de 1h30 es el{' '}
        <strong>running</strong>. El fitness funcional desarrolla muy bien la fuerza y la tolerancia
        al lactato, pero el running específico requiere kilometraje regular.
      </p>

      <p>
        Si hoy corrés menos de 20 km por semana, duplicar ese volumen en las primeras 4 semanas de
        preparación ya va a mejorar tu tiempo de carrera en 3 a 5 minutos.
      </p>

      <h2>Nutrición y recuperación</h2>

      <p>
        Con este volumen de entrenamiento, la recuperación importa tanto como el entrenamiento.
        Priorizá dormir 7–8 horas, consumir suficiente proteína (1.8–2.2 g/kg de peso corporal) y
        tener al menos un día de descanso completo por semana.
      </p>

      <p>
        La semana del taper no es para entrenar más &quot;por si acaso&quot; — es para llegar a la
        carrera con las fibras musculares recargadas.
      </p>
    </BlogArticleLayout>
  )
}
