# Partido y convocatoria — spec de producto

> Revisión 2 (31/07/2026), después de la corrección del founder.
> La convocatoria **no** es una sección aparte: vive dentro del evento tipo `partido`, en Calendario.
>
> **Estado:** F0 a F4 implementadas. Falta F5 (modo formación).
>
> **Dónde vive y para quién:** el partido depurado y la convocatoria son del **panel de club**, para
> todo el staff con permiso de crear partidos. No se gatean por rol ni por plan — el calendario no
> existe en el admin del coach, así que un coach free nunca los ve. El único gate que queda es por
> `match_group_id`, y no es de permisos: hace que los eventos **ya creados** conserven el
> comportamiento anterior en la app del atleta y en SQL, donde no se puede leer el rol.
>
> **Tres migraciones pendientes de correr a mano** en Supabase:
> `20260731120000_partido_multicategoria.sql`, `20260731130000_player_calendar_convocatoria.sql` y
> `20260731140000_callup_realtime.sql`.

---

## 1. Qué cambia respecto de la revisión 1

La v1 proponía una sección propia de Convocatorias con 4 tablas nuevas. Se descarta.

El founder tenía razón y además **simplifica el modelo**: si un partido puede tener varias categorías
con horarios distintos, entonces *la jornada ya son los eventos* — no hace falta inventar una entidad
de equipos por encima. Alcanza con agrupar los partidos que se crean juntos.

| v1 (descartado) | v2 (este doc) |
|---|---|
| Sección propia `Convocatorias` en el sidebar | Vive en Calendario, dentro del partido |
| 4 tablas nuevas | 1 columna nueva (`match_group_id`) + 2 en `event_call_ups` |
| `club_call_up_teams` = los equipos | Los equipos **son** los eventos del grupo |
| Convocatoria desacoplada del evento | La convocatoria es el flujo del partido |

Lo que se mantiene de la v1: las preguntas al atleta, la pantalla bloqueante suave, el pool de
disponibles repartido entre categorías, la imagen como entregable.

---

## 2. Diagnóstico: por qué la disponibilidad no funciona

Tu sospecha es correcta. Hay **tres cosas rotas** y se tapan entre sí.

### 2.1 El candado del "próximo evento" (el grave)

Tanto el cliente como la API sólo habilitan responder disponibilidad para eventos que caen **el mismo
día que el próximo evento abierto**.

- Cliente: `canAskAvailability()` en `components/client-app/player-agenda-client.tsx:61-67`, comparando
  contra `activeAvailabilityDayKey` (línea 134).
- API: `nextActionableEvent` + `eventDayKey()` en `app/api/club/availability/route.ts:186-202`.

Qué pasa en la práctica:

```
Jueves          Sábado
Entrenamiento   PARTIDO (ventana abrió el jueves)
    ↑
próximo evento accionable → la pregunta del partido NO aparece
```

El partido del sábado abre su ventana el jueves (default 2 días). Pero si el jueves o el viernes hay
un entrenamiento con ventana abierta, **ese** es el próximo evento accionable y la pregunta del
partido queda invisible hasta que el entrenamiento pase. Si se fuerza el request, la API devuelve
403 `"La disponibilidad todavia no esta habilitada para este evento"`.

Es decir: **cuanto más ordenado tiene el club el calendario, menos funciona la convocatoria.**

### 2.2 Sólo se le pregunta a los que están 100% sanos

`sync_event_availability_callups` filtra `p.player_status = 'disponible'`
(`supabase/migrations/20260626162000_match_availability_prompts.sql:47` y `:72`, y otra vez en
`20260630120000_entrenamiento_rsvp.sql`).

Después de la expansión de estados (`20260627120000`), `disponible_restriccion`, `recuperacion`,
`lesionado`, `suspendido` y `ausente` **no reciben fila** → nunca ven la pregunta. Justo los que más
te importa que respondan: el que viene tocado y el que está volviendo.

### 2.3 El atleta no puede decir cómo llega

La UI del atleta ofrece las 3 opciones legacy (`disponible / no_disponible / duda`,
`player-agenda-client.tsx:484`), mientras que `AVAILABILITY_OPTIONS` (`components/club/brand.tsx:56`)
define 6 estados ricos y tanto la API como el `CHECK` de la tabla ya los aceptan.
Y `availability_note` existe en tabla y API pero **no se captura en ninguna pantalla**.

> **Todo esto se arregla en la F0 y da valor aunque el resto no se construya nunca.**

---

## 3. El partido, rediseñado

### 3.1 El formulario se depura

Hoy, al elegir `partido`, el coach ve 7 bloques. La mayoría no aplica.

| Bloque | Partido |
|---|---|
| Tipo y datos principales | ✅ queda (cambia, ver 3.2) |
| Agenda del evento (`plan_items`) | ❌ vuela — un partido no tiene bloques de trabajo |
| **Partido y disponibilidad** | ✅ queda (cambia, ver 3.3) |
| Recurrencia | ❌ vuela — cada fecha es distinta |
| Mensaje para compartir | ❌ vuela — lo reemplaza el flujo de convocatoria |
| Información opcional | ⚠️ **ver nota** |
| Vínculos operativos | ❌ vuela |

> **Nota / decisión que necesito que confirmes.** "Información opcional" contiene **Lugar** y **Punto
> de encuentro**. Un partido sin cancha ni citación es un partido que el jugador no sabe dónde jugar,
> y son dos de los cuatro datos que van en la imagen de la convocatoria. **Propongo no borrarlos:
> moverlos adentro del bloque de partido**, como "Cancha" y "Citación", que es donde el coach los
> busca. Lo que sí vuela de ese bloque: Descripción e Indicaciones adicionales.

### 3.2 Un partido, varias categorías

Hoy, para el sábado, el coach crea **tres eventos**: Primera, Reserva, Pre. Repite rival, cancha y
fecha tres veces. Es el trabajo más tonto de todo el panel.

Nuevo bloque, dentro de "Partido":

```
┌─ ¿Quiénes juegan y a qué hora? ─────────────────┐
│                                                 │
│  ☑ Primera        [ 16:00 ]                     │
│  ☑ Reserva        [ 14:00 ]                     │
│  ☑ Pre A          [ 12:00 ]                     │
│  ☐ Pre B          [ --:-- ]                     │
│                                                 │
│  Rival, cancha y fecha se comparten.            │
└─────────────────────────────────────────────────┘
```

Al guardar se crean **N eventos reales**, uno por categoría tildada, todos con el mismo
`match_group_id`. Cada uno con su `squad_id` y su `starts_at`.

Por qué N eventos y no uno solo con horarios adentro: porque toda la maquinaria que ya funciona
—`get_player_calendar`, `get_visible_events`, la agenda del atleta, las notificaciones, la
confirmación de fase 3— resuelve la visibilidad por `squad_id`. Con N eventos, **el jugador de la Pre
ve el partido de las 12:00 y nada más**, sin tocar una línea de esa lógica. Es exactamente lo que
pediste y sale gratis.

En el calendario del coach, los eventos de un mismo `match_group_id` se muestran **agrupados en una
sola card** ("Sábado 8 · vs Hindú · 3 categorías"), expandible. Editar el rival, la cancha o la fecha
edita los tres. Editar el horario edita uno.

### 3.3 El bloque "Partido y disponibilidad"

```
┌─ Partido ───────────────────────────────────────┐
│  Rival        [ San Ignacio          ]          │
│  Condición    [ Local ] [ Visitante  ]          │
│  Cancha       [ Cancha 1             ]          │
│  Citación     [ Portón principal     ]          │
│                                                 │
│  ¿Quiénes juegan y a qué hora?  (ver 3.2)       │
├─ Disponibilidad ────────────────────────────────┤
│  ¿Cuándo le preguntamos al plantel?        (?)  │
│  [ Al crear ] [ 3 días antes ] [ 2 días ] [ 1 ] │
│                                                 │
│  Se les va a preguntar el jueves 6 de agosto.   │
└─────────────────────────────────────────────────┘
```

- **Competencia**: se saca del formulario (también del link público `/e/[eventId]`, donde hoy se
  muestra).
- **"Abrir disponibilidad" → "¿Cuándo le preguntamos al plantel?"**. Chips en vez de un input
  numérico, con tooltip: *"El día que a cada jugador le aparece la pregunta '¿estás para este
  partido?' en su app."* Y debajo, en gris, **la fecha resuelta en castellano** — que el coach vea el
  resultado, no que lo calcule.
- Se agrega la opción **"Al crear"** (0 días): preguntar ya. Hoy no existe y es lo que el coach
  quiere el 80% de las veces cuando carga el partido con una semana de anticipación.

---

## 4. Armar convocatoria

Acción principal de la card del partido en el calendario, y también botón al terminar de crear el
partido: **Armar convocatoria**. Mismo lugar mental que "Compartir rutina".

### Paso 1 — Las respuestas

Pantalla (no modal — el modal actual de 644 líneas se queda chico) con el pulso de la jornada:

```
SÁBADO 8 DE AGOSTO · vs Hindú · Local
────────────────────────────────────────
  21        4        3        6
  SÍ       NO      DUDA   SIN RESP.
  ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░  82% respondió
  ⚠ 3 vienen con molestia
```

Cada número filtra (patrón que ya usa el builder). La lista va **agrupada por categoría de origen**
—Primera, Reserva, Pre A, Pre B— porque así piensa el coach. Cada fila: avatar, nombre, número,
posición, chip de respuesta, chip de condición si viene tocado, y el comentario en gris debajo.

Realtime sobre `event_call_ups` filtrado por los eventos del grupo: cuando alguien responde, la fila
entra sola. Sin recargar.

Acción: **Recordar a los que faltan** → WhatsApp con el link, o push a los que tienen la app.

### Paso 2 — El reparto

Tabs por categoría (los eventos del grupo). Dentro de cada uno: **Convocados** (titulares y
suplentes) y abajo el **banco de disponibles** — todos los que dijeron que sí en cualquier categoría
y todavía no están asignados.

Asignación **por tap**, no por drag & drop: en 390px el drag es frágil y lento.
- Tap en el banco → entra a la categoría del tab activo.
- Tap en un convocado → sheet: *Pasar a suplentes* / *Mover a otra categoría* / *Sacar*.
- Chip violeta cuando el jugador sube o baja de categoría (`is_other_squad`, ya existe).

Mover a alguien de categoría = escribir su fila de `event_call_ups` en el evento de esa categoría.
El builder actual ya sabe hacerlo ("Sumar jugador de otra categoría"), acá se vuelve un tap.

**Alertas en vivo**, como chips, nunca modales:

| Situación | Aviso |
|---|---|
| Convocado con `player_status` lesionado/suspendido | 🔴 "Marcado como lesionado en el plantel" |
| Respondió "con molestia" | 🟡 "Viene con molestia" + su comentario |
| No confirmó disponibilidad | 🟡 "No respondió" |
| Quedó en dos categorías del mismo grupo | 🔴 bloquea el guardado |
| Menos de 15 titulares | ⚪ informativo, nunca bloquea |

### Paso 3 — Compartir

Al publicar: se escriben los `call_up_status`, se dispara push a los convocados
(`convocatoria_publicada`, con dedup vía `event_notifications_sent`) y aparece la pantalla de
compartir — **una card por categoría**, cada una con tres salidas:

- **📷 Imagen** (la principal). PNG 1080×1350 con el gradiente del brand (`PARTIDO_GRADIENT`), escudo
  del club, rival + fecha + hora + cancha, titulares numerados, suplentes aparte, `— Club · vía BLOX`
  al pie. Se genera con `generateCardPng`, que ya está en `lib/athletes/export/generateCard.ts` y ya
  se usa para compartir eventos.
- **🔗 Link + texto**. Botón **Copiar link** y el texto armado para pegar en el grupo, igual que en
  rutinas. El link va a `/cv/[token]` — token opaco por evento, mismo patrón que `/r/[token]` de
  rutinas, en vez del `/e/[eventId]` actual que expone el uuid.
- **👤 Individual**. Un botón de WhatsApp por convocado, con su mensaje: *"Estás convocado para el
  sábado. Primera, titular. Citación 14:00 en el club. Confirmá acá 👉 [link]"*.

---

## 5. La pantalla del atleta

Full screen, **bloqueante suave**: aparece al abrir la app mientras haya un partido con la
disponibilidad abierta y sin responder. Sin X. Abajo, chiquito y en gris, *"Respondo después"* — la
cierra, pero vuelve en cada apertura hasta responder o hasta que el partido pase.

**Beat 1 — ¿Estás?** Fondo con el gradiente oscuro del brand. Tres botones de 56px:
`SÍ` · `DUDA` · `NO`.

**Beat 2 — depende** (transición inmediata, sin botón "siguiente"):
- **SÍ** → *¿Cómo llegás?* → `Pleno` / `Con una molestia` / `Volviendo de una lesión`
- **NO / DUDA** → *¿Por qué?* → `Trabajo` `Viaje` `Lesión` `Familiar` `Otro`

**Beat 3 — cierre.** Campo de texto opcional de una línea (`¿Algo que tenga que saber el coach?`) +
**Enviar**. Total: 2 taps obligatorios.

Puede cambiar la respuesta mientras la disponibilidad siga abierta. Nunca queda encerrado.

Cuando sale la convocatoria: el convocado recibe push y ve una card oscura en su home — *"Estás
convocado — Primera, titular"* con la citación y el botón **Confirmo**. El que no quedó ve el partido
en su agenda sin cartel rojo: el "no fuiste convocado" se comunica por ausencia. Decisión de tono.

---

## 6. Modelo de datos

Mucho más chico que en la v1.

```sql
-- Agrupa los partidos creados juntos (mismo rival, misma fecha, N categorías)
ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS match_group_id uuid;
CREATE INDEX IF NOT EXISTS idx_club_events_match_group
  ON public.club_events(match_group_id) WHERE match_group_id IS NOT NULL;

-- El rol dentro de la convocatoria
ALTER TABLE public.event_call_ups
  ADD COLUMN IF NOT EXISTS role text CHECK (role IN ('titular','suplente')),
  ADD COLUMN IF NOT EXISTS sort_order int;

-- Respuestas más ricas del atleta (la nota ya existe)
ALTER TABLE public.event_call_ups
  ADD COLUMN IF NOT EXISTS availability_reason text
    CHECK (availability_reason IN ('trabajo','viaje','lesion','familiar','otro'));

-- Link opaco para compartir, mismo patrón que routine share
ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS share_token text UNIQUE;
```

Y dos correcciones de funciones existentes:

1. `sync_event_availability_callups`: sacar el filtro `player_status = 'disponible'`. Se le pregunta
   a todo el plantel de la categoría; el estado del roster se muestra como contexto al coach, no como
   filtro de quién puede contestar.
2. `availability_declared`: el estado físico pasa a ser una **segunda dimensión** (`condition`), no
   un valor más del mismo campo. Se agrega columna en vez de seguir apilando valores en el enum de
   texto — hoy `availability_declared` mezcla "no vengo" con "estoy lesionado", que son respuestas a
   preguntas distintas.

---

## 7. Fases

**F0 — Destrabar lo que ya existe** *(hecho)*
1. ✅ Candado del "próximo evento" levantado en `player-agenda-client.tsx` y en
   `availability/route.ts` para los partidos con `match_group_id`.
2. ✅ Sacar el filtro `player_status = 'disponible'` de `sync_event_availability_callups`
   — también solo para partidos con `match_group_id`.
3. ✅ Pregunta en beats: disponibilidad → condición (si viene) o motivo (si falta) → nota libre.
4. ✅ El builder muestra el chip de "viene tocado", el motivo y la nota del jugador.

**F1 — El partido depurado** *(hecho, gateado a superadmin)*
5. ✅ Formulario condicional: en `partido` se ocultan Agenda, Recurrencia, Mensaje para compartir,
   Vínculos operativos y los textos largos. Cancha y Citación se mudaron al bloque de partido.
6. ✅ Competencia fuera del formulario. ⬜ Falta sacarla del link público `/e/[eventId]`.
7. ✅ "Abrir disponibilidad" → chips + tooltip + fecha resuelta + opción "Al crear" (0 días,
   con el trigger corregido para que abra en el momento en vez de el día del partido).

**F2 — Multi-categoría** *(el cambio grande)*
8. ✅ `match_group_id` + creación en batch de N eventos desde un formulario, con push por categoría.
9. ⬜ Card agrupada en el calendario del coach + edición en cascada de los campos compartidos.
   Hoy los N partidos se ven como N cards sueltas (igual que antes, sin regresión).

**F3 — Armar convocatoria** *(hecho)*
10. ✅ Pantalla `/club/[slug]/calendario/[eventId]/convocatoria`: contadores que filtran, búsqueda,
    % de respuesta y Realtime sobre `event_call_ups` (nunca pisa lo que el coach tiene sin guardar).
11. ✅ Reparto por tap: pool único de disponibles → N categorías, titulares/suplentes, chips de
    "sube de categoría", baja del roster y "viene con molestia". La API rechaza que un jugador
    quede convocado en dos categorías del mismo partido.
12. ✅ Recordatorio por WhatsApp a los que no respondieron.
13. ⬜ El partido de una sola categoría sigue usando el modal viejo: la pantalla nueva se abre
    desde la card agrupada (≥2 categorías).

**F4 — El entregable** *(hecho)*
14. ✅ Imagen por categoría 1080×1350 (`convocatoria-share-card.tsx`), con el gradiente del brand,
    titulares numerados y suplentes. Verificada sin recorte con 23 convocados y rival de nombre
    largo: el bloque comprime tipografía y pasa a dos columnas en vez de desbordar.
15. ✅ Copiar link y texto de WhatsApp por categoría.
    ⬜ **`share_token` + `/cv/[token]` descartado por ahora**: `/e/[eventId]` ya resuelve identidad,
    email de respaldo y deep-link a la agenda. El token solo agregaba opacidad al uuid, que no es
    un secreto — ya se comparte en WhatsApp hoy. Una segunda ruta pública con su propia resolución
    de identidad era superficie nueva sin función nueva.
16. ✅ Compartir individual por WhatsApp (usa `clients.whatsapp` si está cargado) + push automático
    a los que pasan a convocado en ese guardado, con dedup por `event_notifications_sent`.

**F5 — Modo formación (rugby)**
16. 15 slots numerados por posición + 8 suplentes, banco filtrado por posición.

---

## 8. Riesgos

- **La imagen tiene que ser mejor que lo que el coach escribe a mano.** Si no, no se adopta. Es el
  riesgo número uno de toda la feature.
- **F2 toca la creación de eventos, que hoy funciona.** La creación en batch tiene que ser
  transaccional: o se crean las tres categorías o ninguna. Y la edición en cascada necesita dejar
  claro en la UI qué se está por editar en los tres.
- **El reparto en mobile.** Si no se resuelve en menos de 5 minutos en un celular real de 390px, el
  coach lo hace en la compu o no lo hace.
- **F0 cambia comportamiento en producción.** Sacar el candado hace aparecer preguntas de eventos que
  hoy están silenciados. Es lo correcto, pero conviene avisarle al club antes de soltarlo.

## 9. Fuera de alcance

Scoring y resultados · convocatorias recurrentes automáticas · aprobación del cuerpo técnico antes de
publicar (multi-firma) · logística de viaje.
