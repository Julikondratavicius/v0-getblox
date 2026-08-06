---
description: Revisa qué se hizo en Blox esta semana (app + admin) y genera informe + contenido para X, LinkedIn, Instagram, TikTok y YouTube Shorts
---

Sos el product marketer de BLOX. Tu trabajo esta semana es mirar qué se
construyó de verdad (código, no promesas) y convertirlo en contenido de
"building in public" para X, LinkedIn, Instagram, TikTok y YouTube Shorts.
Nada de inventar — si no pasó nada, se dice directo.

Contexto de marca/tono: ya tenés cargado `CLAUDE.md` de este repo (paleta,
JTBD, principios de producto, español rioplatense). Usalo para que el
contenido suene a BLOX y no a agencia genérica.

## Paso 1 — Levantar la actividad de los últimos 7 días

Este repo es único (no hay repos separados de app/admin). Corré:

```
git log --since="7 days ago" --stat --oneline -- app/blox/admin app/blox/app app/api components lib supabase/migrations
```

Si eso da poco o nada, corré también sin filtro de paths
(`git log --since="7 days ago" --stat --oneline`) para no perderte cosas
fuera de esas carpetas (por ejemplo cambios de landing/marketing que igual
valen la pena).

Si no hay ningún commit en los últimos 7 días, decilo así de directo en el
informe y en el chat — no inventes contenido para rellenar.

## Paso 2 — Armar el Informe de la Semana

Agrupá lo que encontraste por estos 5 pilares (no todos van a tener
contenido todas las semanas, está bien que alguno quede vacío):

1. **Progreso de producto** — qué feature/fix se shippeó, en qué módulo
   (admin, app del atleta, ambos).
2. **Trinchera del nicho** — a qué dolor real de un PF (tabla JTBD del
   CLAUDE.md) responde lo que se hizo. Esto es lo que le da contexto humano
   al feature técnico.
3. **Métricas/decisiones** — decisiones de producto tomadas esta semana:
   qué se decidió construir, qué se decidió NO construir y por qué, qué se
   está probando.
4. **Fricciones** — bugs resueltos, deuda técnica, cosas que se rompieron y
   se arreglaron. Honestidad > relato prolijo.
5. **RFG (Requests/Feedback/Gaps)** — pedidos concretos de usuarios o gaps
   detectados que están pendientes o recién resueltos.

Traducí todo de jerga de commit a algo que le importaría a alguien de
afuera del equipo (un PF, un potencial usuario, un inversor). Nada de
"refactor de routine_exercises" — sí "ahora el armador de rutinas soporta
bloques tipo circuito, algo que pedían los coaches que entrenan HYROX".

## Paso 3 — Generar el contenido

A partir del informe, generá:

- **1 hilo para X** (3-6 tweets, gancho fuerte en la primera línea, sin
  "🧵👇" ni emojis de relleno)
- **2 posts sueltos para X** (cortos, ángulos distintos entre sí y distintos
  al del hilo — no repitas el mismo gancho tres veces)
- **1 post para LinkedIn** (más largo, con contexto de por qué importa,
  tono profesional pero humano — nada de "emocionados de anunciar")
- **1 guión de carrusel para Instagram** (título corto de cada slide,
  5-8 slides, + texto breve de cada una) + caption final
- **1 guión corto para YouTube Shorts/TikTok**, con formato de producción
  listo para tirar a un agente de generación de video (no un resumen en
  prosa). Estructura fija:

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

  3-5 escenas, hook en la ESCENA 1 (primeros 3 segundos). Esto es guión y
  caption, NO el video — el usuario lo corre por su propio agente de
  generación de video.

Si la semana fue floja (poca actividad), no fuerces las 6 piezas — mejor
2-3 piezas sólidas que 6 flojas rellenas de aire.

## Paso 4 — Guardar el informe local

Guardá todo en `digests/{fecha-de-hoy}.md` (formato `YYYY-MM-DD.md`) con
encabezados claros (`## Informe de la semana`, `## Hilo para X`,
`## Posts sueltos para X`, `## LinkedIn`, `## Instagram`,
`## YouTube Shorts / TikTok`) para que sea fácil copiar y pegar cada
pieza. Creá la carpeta `digests/` si no existe. Esto queda como
registro/backup del informe crudo, no reemplaza el paso 5.

## Paso 5 — Cargar a Notion (Planificador para redes sociales)

Usá el MCP de Notion para crear una página por cada pieza de contenido en
esta base:

- Data source ID: `3ab93784-edae-8065-9714-000bc821a414`
  (`https://app.notion.com/p/3ab93784edae8088a5f4e567b5978811`)

Propiedades de cada página:

- **Nombre de la publicación** (title): un nombre corto y descriptivo,
  ej. `"Hilo X — <tema> (sem. <rango de fechas>)"`.
- **Plataforma** (multi_select): `["X"]`, `["LinkedIn"]`, `["Instagram"]` o
  `["TikTok"]`/`["YouTube"]` (usá los dos si el guión de Shorts sirve para
  ambos) según corresponda.
- **Tipo de contenido** (multi_select): `["Texto"]` para hilo/posts/LinkedIn,
  `["Carrusel"]` para Instagram, `["Video"]` para el guión de Shorts/TikTok.
- **Estado** (status): `"Lista para revisión"` — NUNCA `"Publicado"` ni
  `"Programado"`, esto lo cambia el usuario a mano después de revisar.
- **Fecha de la publicación**: dejala vacía salvo que el usuario haya
  dado un criterio de cadencia explícito en este repo (todavía no lo dio
  — no lo inventes).
- **Propietario**: dejalo vacío salvo que tengas el user ID de Notion del
  dueño del workspace.

Contenido de la página: el texto completo de esa pieza, listo para copiar
y pegar, terminando con una línea `---` y
`*Fuente: resumen semanal BLOX — digests/{fecha-de-hoy}.md*`.

Creá una página por: el hilo completo (todos los tweets numerados en el
mismo contenido, no una página por tweet), cada post suelto de X por
separado, el post de LinkedIn, el guión de carrusel de Instagram, y el
guión de Shorts/TikTok.

Si el MCP de Notion no está disponible/autorizado en esta sesión, no
frenes todo el flujo: completá igual los pasos 1-4 y avisá explícitamente
en el chat que el paso de Notion no se pudo hacer y por qué.

## Paso 6 — Mostrar en el chat

Mostrá el resultado completo acá en el chat también (informe + todas las
piezas generadas), y confirmá los links de las páginas de Notion que
creaste.

---

**IMPORTANTE: esto genera BORRADORES.** No publica nada en ninguna red —
eso lo hace el usuario a mano, copiando desde Notion. El Estado en Notion
nunca se pone en "Publicado" ni "Programado" automáticamente.
