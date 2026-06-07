import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Nutrición para HYROX: qué comer antes, durante y después de la carrera',
  description:
    'Guía completa de nutrición para HYROX. Cómo cargar carbohidratos, qué comer el día de la carrera y cómo recuperarse después del evento.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '7 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'nutricion hyrox',
    'que comer antes hyrox',
    'nutricion competencia hyrox',
    'carga carbohidratos hyrox',
    'alimentacion hyrox argentina',
    'dieta hyrox',
    'que comer dia de hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/nutricion-para-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function NutricionParaHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        La nutrición puede ser la diferencia entre terminar HYROX con un tiempo que esperabas y
        colapsar en el kilómetro 6 sin saber por qué. Es una carrera de entre 1h15 y 2h30 con alta
        demanda muscular y cardiovascular — el combustible importa.
      </p>

      <p>
        Esta guía cubre lo esencial: cómo cargar durante la semana previa, qué comer el día del
        evento y cómo recuperarte bien después.
      </p>

      <h2>La semana previa: carga de glucógeno</h2>

      <p>
        Los últimos 3 a 4 días antes de HYROX son clave para llegar con los depósitos de glucógeno
        (el combustible principal en carrera) al máximo. No hace falta un protocolo de
        &quot;carb loading&quot; extremo — solo aumentar moderadamente los carbohidratos y reducir
        el entrenamiento intenso.
      </p>

      <div className="highlight-box">
        <p><strong>3 días antes:</strong> aumentar carbohidratos en un 20–30% respecto a lo habitual. Arroz, pasta, papa, avena. No comer nada nuevo que tu cuerpo no conozca.</p>
        <p><strong>2 días antes:</strong> misma línea. Reducir fibra y verduras crudas para evitar molestias digestivas.</p>
        <p><strong>Noche anterior:</strong> cena con carbohidratos simples de fácil digestión. Arroz blanco, pasta con salsa liviana, pollo. Nada pesado ni muy grasoso.</p>
      </div>

      <h2>El día de la carrera: timing es todo</h2>

      <h3>Desayuno (2:30 – 3 horas antes del largue)</h3>
      <p>
        Suficiente carbohidrato para llenar los últimos depósitos pero sin sobrecargar la digestión.
        Opciones sólidas:
      </p>
      <ul>
        <li>Avena con banana y miel + café</li>
        <li>Tostadas con mermelada + jugo de naranja natural</li>
        <li>Arroz blanco con un huevo y fruta</li>
      </ul>
      <p>
        Evitá: grasas en exceso (palta, cremas), mucha proteína, legumbres, lácteos si no los
        tolerás bien.
      </p>

      <h3>1 hora antes del largue</h3>
      <p>
        Algo pequeño y de digestión rápida si tenés hambre: un plátano, un gel deportivo, una barra
        de cereal simple. Si el estómago está tranquilo y no tenés hambre, no es necesario.
      </p>

      <h3>Hidratación pre-carrera</h3>
      <p>
        El objetivo es llegar bien hidratado, no llegar al evento a hidratarte. Tomá 500 ml de agua
        al despertar. Seguí bebiendo hasta 90 minutos antes del largue. Reducí en la última hora
        para no tener que parar a orinar.
      </p>

      <h2>Durante la carrera: ¿comer o no?</h2>

      <p>
        Para la mayoría de los atletas que terminan HYROX en menos de 1h45, la nutrición intracarrera
        no es crítica — los depósitos de glucógeno alcanzan si llegaron bien cargados.
      </p>

      <p>
        Si tu tiempo proyectado supera las 1h45, considerá:
      </p>

      <ul>
        <li>Un gel deportivo entre las estaciones 4 y 5 (mitad del recorrido)</li>
        <li>Electrolitos disueltos en agua si el evento tiene puesto de hidratación</li>
        <li>Nada sólido — el estómago bajo estrés físico no digiere bien</li>
      </ul>

      <h2>Post-carrera: la ventana de recuperación</h2>

      <p>
        En los primeros 30 a 45 minutos después de cruzar la meta, el cuerpo absorbe carbohidratos
        y proteínas con mayor eficiencia para reponer glucógeno y reparar músculo.
      </p>

      <div className="highlight-box">
        <p><strong>Inmediato (0–30 min):</strong> bebida de recuperación o batido de proteína + banana. Mínimo 20–30 g de proteína y 40–60 g de carbohidratos.</p>
        <p><strong>1–2 horas después:</strong> comida completa con proteína (pollo, carne, huevos), carbohidratos (arroz, papa) y vegetales.</p>
        <p><strong>Resto del día:</strong> seguir hidratando. El cuerpo perdió mucho líquido y electrolitos.</p>
      </div>

      <h2>Suplementación básica para HYROX</h2>

      <p>
        No hace falta una pila de suplementos. Los que tienen evidencia sólida para este tipo de
        evento:
      </p>

      <ul>
        <li><strong>Creatina monohidratada (5 g/día):</strong> mejora la fuerza explosiva y la recuperación. Tomala consistentemente, no solo antes de la carrera.</li>
        <li><strong>Beta-alanina (3–6 g/día):</strong> retrasa la fatiga muscular en esfuerzos prolongados. Requiere carga de varias semanas para funcionar.</li>
        <li><strong>Cafeína (3–5 mg/kg, 30–45 min antes):</strong> mejora el rendimiento aeróbico y la tolerancia al esfuerzo. Ya sea café o en cápsulas.</li>
        <li><strong>Electrolitos:</strong> especialmente si competís en condiciones de calor.</li>
      </ul>

      <h2>Lo más importante</h2>

      <p>
        No pruebes nada nuevo el día de la carrera. Todo lo que planeás comer antes y durante
        HYROX tiene que haber sido probado en entrenamiento antes. El día del evento no es momento
        para experimentos nutricionales.
      </p>
    </BlogArticleLayout>
  )
}
