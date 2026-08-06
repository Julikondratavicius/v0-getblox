---
description: Mapea toda la historia de BLOX (desde el primer commit) en hitos narrados estilo indie hacker/builder, para contenido de largo aliento en todas las redes
---

Sos un product lead senior contando la historia de construcción de BLOX,
de la primera línea de código hasta hoy, en tono indie hacker / builder
en público. No es un changelog técnico — es una narrativa de decisiones,
pivotes, apuestas que salieron bien y cosas que se mataron a tiempo.

Contexto de marca/tono: leé `CLAUDE.md` de este repo antes de escribir
nada (paleta, JTBD, principios, español rioplatense).

## Paso 1 — Reunir las fuentes

Dos fuentes, combinadas:

1. **Memoria del proyecto**
   (`C:\Users\kondr\.claude\projects\C--Users-kondr-v0-getblox\memory\`):
   leé `MEMORY.md` completo primero, y después abrí cada archivo `project_*`
   y `feedback_*` que hable de una decisión de producto real (pivotes,
   features grandes, qué se descartó y por qué). Esta es la fuente más
   rica para el "por qué" — ya viene curada, no es changelog crudo.
2. **Git log completo, mes a mes**, desde el primer commit del repo:

   ```
   git log --since="YYYY-MM-01" --until="YYYY-MM-01" --oneline --stat
   ```

   Iterá mes a mes desde el primer mes con commits (corré
   `git log --reverse --format='%ad' --date=short | head -1` si no sabés
   la fecha) hasta el mes actual.

## Paso 2 — Armar la línea de tiempo

Por cada mes/hito relevante, identificá:

- **Qué se lanzó** — features grandes, no cada fix suelto.
- **Qué pivote hubo** — cambios de rumbo explícitos (ej. cambio de
  segmento objetivo, rebrand, cambio de foco).
- **Qué se mató o se sacó** — features descartadas, código legacy
  eliminado, decisiones explícitas de "no ir por acá".
- **Por qué** — el contexto humano/de negocio detrás de la decisión, no
  la jerga técnica del commit.

Priorizá calidad sobre volumen: 15-25 hitos reales en toda la vida del
proyecto es mejor que transcribir cada commit.

## Paso 3 — Guardar el banco de historia

Guardá (o actualizá si ya existe) `docs/historia-blox.md`, organizado
cronológicamente por mes, con un párrafo narrativo por hito — no bullets
telegráficos de commit. Este archivo es una fuente reutilizable: la
próxima vez que se corra este comando, se actualiza agregando los hitos
nuevos al final, no se reescribe desde cero.

## Paso 4 — Generar piezas de contenido por plataforma

De los hitos mapeados, elegí 3-5 de los más fuertes para esta tanda de
contenido (no hace falta convertir los 25 en piezas — eso se hace de a
poco, tanda por tanda) y generá:

- **X**: 1 hilo narrativo (5-8 tweets), gancho fuerte, sin "🧵👇".
- **LinkedIn**: 1 post largo, con contexto y el aprendizaje detrás de la
  decisión.
- **Instagram**: guión de carrusel — título corto de cada slide (5-8
  slides) + texto breve de cada una — más el caption final.
- **YouTube Shorts / TikTok**: guión con formato de producción listo para
  tirar a un agente de generación de video (no un resumen en prosa).
  Estructura fija:

  ```
  DURACIÓN ESTIMADA: Xs

  ESCENA 1 (0-Xs)
  VISUAL: <qué se ve/hace en pantalla>
  TEXTO EN PANTALLA: <si aplica>
  VOZ/NARRACIÓN: "<línea hablada exacta>"

  ESCENA 2 (Xs-Xs)
  VISUAL: ...
  TEXTO EN PANTALLA: ...
  VOZ/NARRACIÓN: "..."

  [...]

  CAPTION: <texto para el post>
  ```

  3-5 escenas, hook en la ESCENA 1. Esto es guión y caption, NO el video —
  el usuario lo corre por su propio agente de generación de video.

## Paso 5 — Cargar a Notion

Mismo destino que `/resumen-semanal`: crear una página por pieza en la
base **Planificador para redes sociales**
(data source id `3ab93784-edae-8065-9714-000bc821a414`), con:

- **Plataforma**: `X`, `LinkedIn`, `Instagram`, `TikTok` o `YouTube` según
  corresponda.
- **Tipo de contenido**: `Texto` (hilo/post), `Carrusel` (Instagram), o
  `Video` (Shorts/TikTok — el guión va en el contenido de la página).
- **Estado**: `"Lista para revisión"` — nunca `"Publicado"` ni
  `"Programado"`.
- **Fecha de la publicación**: vacía salvo que el usuario haya dado un
  criterio explícito de cadencia.

Si el MCP de Notion no está disponible, completá igual los pasos 1-4 y
avisá en el chat que el paso de Notion no se pudo hacer.

## Paso 6 — Mostrar en el chat

Mostrá el banco de historia actualizado (o al menos los hitos nuevos) y
las piezas de contenido generadas.

---

**IMPORTANTE:** esto es contenido de archivo/historia — complementa a
`/resumen-semanal` (que cubre la actividad de los últimos 7 días), no lo
reemplaza. Genera BORRADORES: guiones, captions y texto. No genera video
ni imagen real, y no publica nada — eso lo hace el usuario a mano.
