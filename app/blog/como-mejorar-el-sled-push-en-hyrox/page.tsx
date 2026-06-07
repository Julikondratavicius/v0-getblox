import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Cómo mejorar el Sled Push en HYROX: técnica, fuerza y estrategia',
  description:
    'El Sled Push es la estación más temida de HYROX. Técnica correcta, errores comunes y el plan de entrenamiento para no perder tiempo ahí.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '6 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'como mejorar sled push hyrox',
    'sled push hyrox tecnica',
    'entrenar sled push',
    'sled push hyrox peso',
    'sled push hyrox argentina',
    'errores sled push',
    'ejercicios para sled push',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/como-mejorar-el-sled-push-en-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function ComoMejorarElSledPushPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Si le preguntás a cualquier atleta que haya competido en HYROX cuál fue la estación más
        dura, la mayoría va a decir lo mismo: el <strong>Sled Push</strong>. No es la más
        técnica, no requiere coordinación, pero exige una combinación brutal de fuerza en piernas,
        tolerancia al lactato y capacidad de seguir empujando cuando el cuerpo pide parar.
      </p>

      <p>
        La buena noticia: es una de las estaciones que más se puede mejorar con entrenamiento
        específico. Esta guía explica cómo.
      </p>

      <h2>¿Qué exige el Sled Push en HYROX?</h2>

      <p>
        En HYROX Open tenés que empujar el sled <strong>50 metros</strong> con los siguientes pesos:
      </p>

      <div className="highlight-box">
        <p><strong>Hombres Open:</strong> 152 kg (peso del sled + lastre)</p>
        <p><strong>Mujeres Open:</strong> 102 kg</p>
        <p><strong>Hombres Pro:</strong> 202 kg</p>
        <p><strong>Mujeres Pro:</strong> 152 kg</p>
      </div>

      <p>
        El desafío no es solo el peso — es que llegás a esta estación ya después de correr 1 km a
        tope y con la fatiga acumulada de las estaciones anteriores. La mayoría de los atletas
        tarda entre 90 segundos y 4 minutos en estos 50 metros, dependiendo del nivel.
      </p>

      <h2>Los errores más comunes</h2>

      <h3>1. Posición demasiado alta</h3>
      <p>
        Si empujás con el torso casi vertical, perdés potencia. La posición óptima es con el cuerpo
        inclinado a 45 grados, brazos extendidos, empujando con las piernas — no con los brazos.
      </p>

      <h3>2. Pasos demasiado cortos</h3>
      <p>
        Muchos atletas hacen pasitos rápidos y no avanzan. Necesitás pasos firmes, plantando el pie
        con fuerza y empujando hacia atrás contra el suelo.
      </p>

      <h3>3. Perder tensión en el core</h3>
      <p>
        Si el core se suelta, la fuerza de las piernas no se transfiere al sled. Braceada constante,
        abdomen apretado durante todo el recorrido.
      </p>

      <h3>4. Arrancar demasiado rápido</h3>
      <p>
        El primer paso es el más duro. Muchos explotan para largar y se quedan sin nafta a los 20
        metros. Mejor un arranque controlado y mantener el ritmo hasta el final.
      </p>

      <h2>Ejercicios para mejorar el Sled Push</h2>

      <p>Si no tenés sled disponible, estas variantes te preparan igualmente:</p>

      <ul>
        <li><strong>Leg Press pesado:</strong> el patrón de empuje de piernas es casi idéntico. Trabajá con cargas altas y bajas repeticiones.</li>
        <li><strong>Prowler Push:</strong> si tu box tiene prowler o trineo, usalo. Es el reemplazo más directo.</li>
        <li><strong>Sled con bandas:</strong> atá una banda a la cintura y empujá un carrito de compras o cualquier resistencia. Entrena el patrón de movimiento.</li>
        <li><strong>Bulgarian Split Squat:</strong> fuerza unilateral de glúteos y cuádriceps, clave para el empuje explosivo.</li>
        <li><strong>Hip Thrust pesado:</strong> glúteos que funcionan bien en el sled.</li>
      </ul>

      <h2>Cómo incluirlo en tu entrenamiento semanal</h2>

      <p>
        Con 12 semanas antes de competir, podés mejorar significativamente el Sled Push con 2
        sesiones por semana:
      </p>

      <div className="highlight-box">
        <p><strong>Día 1 (fuerza):</strong> Leg Press 5×5 pesado + Bulgarian Split Squat 4×8 + Hip Thrust 3×10</p>
        <p><strong>Día 2 (específico):</strong> 6 series de 50 m en sled con el peso de competencia, descanso de 90 segundos entre series</p>
      </div>

      <p>
        A medida que avanza la preparación, reducí el descanso entre series para simular las
        condiciones de carrera (llegar al sled con el corazón a 165–170 bpm).
      </p>

      <h2>La mentalidad correcta para el Sled Push</h2>

      <p>
        El Sled Push es una batalla de voluntad tanto como de fuerza. Cuando el sled parece que
        no avanza, la respuesta no es empujar más fuerte — es bajar más, resetear la posición y
        volver al ritmo. El pánico te hace perder técnica y gastar más energía.
      </p>

      <p>
        Antes de llegar a esta estación en competencia, ya deberías haber empujado ese peso
        docenas de veces en entrenamiento. La confianza viene del trabajo hecho.
      </p>
    </BlogArticleLayout>
  )
}
