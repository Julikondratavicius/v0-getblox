# La Libreta — hilo interno del cuerpo técnico

> Estado: **plan, nada construido**. Documento de diseño.
> Última revisión: 2026-08-06 (rediseño a "hilo compartido", más simple).

---

## 1. Qué es, en una frase

**Un hilo de notas compartido entre los admins de un club.** Entrás, ves el
historial, escribís, guardás. Como un chat interno del cuerpo técnico, donde el
que no tiene permiso ni siquiera sabe que existe.

Reemplaza el último pedazo del stack viejo que BLOX todavía no tocó: el **bloc
de notas del celu** (Excel ✅, WhatsApp ✅, bloc de notas ⬜).

## 2. Qué NO es

- **No es audio.** Nada de grabar, nada de transcribir. Solo texto.
- **No es un formulario.** No hay campos obligatorios, ni selectores, ni tipos
  de nota que elegir antes de escribir.
- **No es un drive.** Sin PDFs ni archivos genéricos. Si hace falta un
  documento, está la Biblioteca.
- **No es asistencia, ni chat con el atleta, ni historia clínica.**
- **No lo ve el atleta.** Nunca, en ninguna pantalla.

## 3. El principio rector

**Ver rápido, escribir rápido, guardar, y que quede.**

Todo lo demás se subordina a eso. Si una decisión de diseño agrega un tap antes
de poder escribir, está mal. El contexto (qué evento, qué jugador) lo pone
BLOX solo, mirando lo que ya sabe — nunca se lo pide al que escribe.

---

## 4. La pantalla

Una sola. Se ve igual en celular y en compu, con el ancho como única diferencia.

```
┌────────────────────────────────────────────────┐
│  Libreta · Los Caranchos                       │
│  [ buscar…                    ]  [ Jugador ▾ ] │
├────────────────────────────────────────────────┤
│                                                 │
│  ── martes 4 de agosto ──                       │
│                                                 │
│  Sofía M. · 19:42       ● Entrenamiento Primera │
│  Matías cerró la entrada en calor con molestia  │
│  en el isquio derecho. Lo saqué del 11v11.      │
│  @Matías R.                                     │
│                                                 │
│  Julián K. · 20:15                              │
│  La cancha 2 está impracticable. El jueves      │
│  movemos al gimnasio.                           │
│  [foto]                                         │
│                                                 │
│  ── lunes 3 de agosto ──                        │
│  …                                              │
├────────────────────────────────────────────────┤
│  [ Escribí una nota…            ] 📷    Guardar │
└────────────────────────────────────────────────┘
```

Tres partes, nada más:

1. **El compositor**, siempre visible y siempre listo. En mobile queda fijo
   abajo; el foco no se roba solo (no queremos el teclado tapando el historial
   apenas entrás).
2. **El historial**, agrupado por día, lo más nuevo arriba. Scroll hacia atrás
   que va cargando de a páginas.
3. **Buscar y filtrar por jugador.** Nada más de filtros por ahora.

### El contexto que se agrega solo

Esto es lo único que separa a la Libreta de un notepad, y tiene que ser
**invisible al escribir**:

- **Evento en curso** → si escribís mientras hay un entrenamiento o partido
  andando (ventana: desde 60 min antes hasta 120 min después, en la zona
  horaria del club), la nota queda con el chip del evento. Automático.
- **Jugadores nombrados** → mientras escribís, BLOX matchea contra el plantel
  y los nombres quedan como chip removible. Es matching local y
  determinístico contra la lista que ya está cargada: instantáneo, funciona sin
  señal, y siempre visible — **nunca se ancla en silencio**.

Los dos son corregibles con un tap y ninguno bloquea el guardado. Si BLOX no
detecta nada, la nota se guarda igual. Una nota sin contexto es una nota
válida.

Ese contexto no sirve de mucho hoy, pero es lo que después permite que la nota
**vuelva sola** en el armador de convocatoria (§9, fase 3). Guardarlo desde el
día uno cuesta nada; reconstruirlo después es imposible.

---

## 5. Fotos

**Sí a la foto, no a los archivos.**

Una foto explica en un segundo lo que en texto no sale: el pizarrón con el
planteo, el estado de la cancha, un moretón. Un PDF, en cambio, convierte la
Libreta en un drive y no se puede ni previsualizar.

Reglas para que sea liviano de verdad:

- **Una foto por nota.** No hay galerías.
- **Se comprime en el dispositivo antes de subir**: lado largo a 1600 px,
  JPEG/WebP de calidad media → **~150–250 KB**. Sin esto, una foto de un
  celular moderno son 4 MB y la Libreta se vuelve pesada de cargar y de mirar.
- **Bucket privado en Supabase Storage** — la misma infraestructura que ya usan
  los avatares, sin proveedor nuevo. Nunca público, se sirve con signed URL.
- La foto es **opcional y secundaria**: la nota se guarda con o sin ella. Si la
  subida falla, el texto ya está guardado y la foto reintenta sola.

**Nota de costo:** es la única pieza de la feature que ocupa storage. Con
compresión local y una sola foto por nota, un club que suba 20 fotos por mes
son ~4 MB/mes. En la etapa de superadmin es literalmente nada. Cuando se abra a
todos, si el volumen incomoda, se pone tope por club — no hace falta decidirlo
ahora.

**Cuidado con las fotos de lesiones.** Son dato sensible. La misma regla que el
resto: no salen del club, no las ve el atleta, no hay botón de compartir.

---

## 6. Permisos

### Quién entra (hoy): desbloqueo por cuenta, no por superadmin

**La Libreta NO se gatea por `is_superadmin`.** Se desbloquea en la cuenta
donde se prueba, que es lo que ya hace el sistema de features del panel de
coach.

El mecanismo existe y no hay que construir nada: `resolveFeatures()` en
[features.config.ts](lib/config/features.config.ts) ya resuelve una jerarquía
de cinco niveles, y el nivel 3 es **`trainers.features` (JSONB) — overrides
individuales por cuenta**. Alcanza con:

1. Agregar `libreta: boolean` al tipo `FeatureFlags`.
2. Dejarlo en `false` en **todos** los planes (nadie la ve).
3. Prenderlo en `trainers.features` de la cuenta de prueba: `{"libreta": true}`.

Eso es todo. La feature aparece exactamente en una cuenta, sin tocar
`GLOBAL_DISABLED_FEATURES` y sin depender del superadmin. Abrirla después a un
plan es mover una línea en `PLAN_FEATURES`.

**Por qué no `is_superadmin`:** porque el superadmin (`getbloxapp@gmail.com`)
no es la cuenta con la que se usa el producto todos los días. Gatear por ahí
esconde la feature justo de la cuenta que la tiene que probar. Y porque el
superadmin va camino a **perder** el acceso a los clubes ajenos (ver
`docs/superadmin-acceso.md`), así que colgar features de ese flag es construir
sobre algo que se está por mover.

**Una sola función de acceso**, igual: `canUseLibreta(userId, clubId)` =
la feature prendida en esa cuenta **y** acceso legítimo a ese club. Todas las
superficies (nav, API, lectura) preguntan ahí y solo ahí. Sin esa abstracción,
abrir la feature después significa tocar ocho archivos y olvidarse de dos.

> ⚠️ **Dos dependencias verificadas, ambas previas a escribir la primera
> línea de la Libreta** (detalle y arreglo en `docs/superadmin-acceso.md` §9):
>
> 1. **El panel de club no lee las features de la cuenta.**
>    [layout.tsx:43](app/club/(panel)/layout.tsx:43) hardcodea `plan="club"`,
>    `dbFeatures={{}}`, `is_superadmin={false}`, así que `trainers.features`
>    **no llega**. Sin arreglar eso, el gating por cuenta no funciona acá.
> 2. **Crear un club no te hace miembro.** La cuenta que pruebe la Libreta
>    necesita membresía real en un club, y hoy `POST /api/blox-admin/clubs` no
>    la crea.

### Dónde se prueba (decidido, 2026-08-06)

Cuenta `getbloxapp`, en un **club de prueba propio** — no Caranchos. Hay que
cargarle plantel y algún evento: sin jugadores ni calendario, el contexto
automático no tiene qué detectar y se prueba media feature.

### Cómo se comporta el que no tiene acceso

Invisible, no bloqueado:

- No ve la sección en el menú (ni en desktop ni en el tab bar).
- La ruta directa devuelve 404, no "no tenés permiso". No confirmamos que la
  feature existe.
- La API rechaza sin filtrar información.
- No aparece rastro en ninguna otra pantalla: ni en la ficha del jugador, ni en
  el evento, ni en la campana.

### El atleta

**Nunca ve una nota.** Ninguna, en ninguna pantalla de `/c/[token]`, en ninguna
fase. Y se lo decimos al que escribe, la primera vez que entra: *"Esto lo ve
solo el cuerpo técnico."* La confianza es lo que hace que alguien escriba lo
que importa.

---

## 7. Modelo de datos

Deliberadamente chico. Todo lo que no está acá es una fase futura.

```sql
create table club_notes (
  id          uuid primary key default gen_random_uuid(),
  club_id     uuid not null references clubs(id) on delete cascade,
  author_id   uuid not null references auth.users(id),

  body        text not null,
  image_path  text null,                 -- Storage, opcional, una sola

  event_id    uuid null references club_events(id) on delete set null,

  client_key  text not null,             -- idempotencia de la cola offline
  edited_at   timestamptz null,
  deleted_at  timestamptz null,          -- soft delete, siempre
  created_at  timestamptz not null default now()
);

create table club_note_players (
  note_id   uuid references club_notes(id) on delete cascade,
  player_id uuid references players(id)    on delete cascade,
  primary key (note_id, player_id)
);

create unique index on club_notes (club_id, client_key);
create index on club_notes (club_id, created_at desc) where deleted_at is null;
create index on club_notes (event_id) where deleted_at is null;
```

Por qué cada cosa:

- **`client_key`** — el UUID que genera el cliente antes de mandar. Reintentar
  cinco veces desde el vestuario no crea cinco notas. Es la pieza que hace que
  el modo offline no sea un generador de duplicados.
- **`event_id` con `on delete set null`** — si borran el evento, la nota
  sobrevive.
- **`deleted_at`** — nunca borrado duro. Una nota puede ser el registro de
  seguimiento de una lesión.
- **Sin tabla de "leído"** — el punto de "hay algo nuevo" se resuelve con la
  última visita en `localStorage`, el mismo truco que ya usa la campana del
  club. Sin tabla, sin migración.
- **Sin `visibility`, sin `kind`, sin `tag`, sin `squad_id`** — un solo hilo,
  una sola audiencia. Se agregan si hacen falta, no antes.

**RLS** siguiendo el patrón del resto del club, más el gate de la feature. Las
rutas igual pegan con service_role validando `canUseLibreta()` — RLS es el
segundo cinturón.

**Migración** nueva e idempotente en `supabase/migrations/`, para correr a mano
en Supabase.

### Un hilo por club, no uno por categoría

Un solo hilo es más simple y no fragmenta la conversación del cuerpo técnico.
El ruido de mezclar categorías se resuelve con el filtro, no partiendo la
feature. Y la dirección importa: **partir un hilo después es fácil, unir dos
hilos con historial es un dolor.**

---

## 8. Edge cases

### Escribir
| # | Caso | Resolución |
|---|---|---|
| 1 | Sin conexión | La nota entra en cola local (IndexedDB) con chip `Pendiente`. Se ve y se edita igual en ese dispositivo. Sube sola al volver la señal; tras 3 fallos aparece `Reintentar`. **Nunca se pierde ni se descarta en silencio.** |
| 2 | Cierra la app a mitad de escribir | Borrador persistido por dispositivo. Al volver, el texto está. |
| 3 | Nota vacía o solo espacios | No se guarda. Sin texto no hay nota (una foto sola tampoco: siempre lleva una línea). |
| 4 | Dos jugadores se llaman "Matías" | El chip pide desambiguar con apellido y número. Si no se resuelve, se guarda **sin chip de jugador** — nunca se adivina. |
| 5 | Nombra a alguien que no es del plantel (rival, árbitro, un padre) | No se detecta nada y no se pregunta nada. |
| 6 | Nota larguísima | Se guarda entera; la card colapsa con "ver más". |
| 7 | Dos personas escriben al mismo tiempo | El hilo se refresca al volver el foco. Realtime de Supabase si hace falta después — no en F1. |
| 8 | Ráfaga de notas | Rate limit generoso y fail-open, alineado con las dos capas que ya existen. |

### Fotos
| # | Caso | Resolución |
|---|---|---|
| 9 | Foto de 12 MB de un celular nuevo | Se comprime **antes** de subir. Nunca viaja el original. |
| 10 | HEIC de iPhone | iOS convierte a JPEG en el input de archivo en la mayoría de los casos; si llega un formato que el canvas no puede leer, se rechaza con un mensaje claro en vez de subir 12 MB. |
| 11 | La subida de la foto falla | El texto **ya está guardado**. La foto queda `pendiente` y reintenta. La nota nunca se pierde por culpa de una imagen. |
| 12 | Rota 90° (metadatos EXIF) | Se corrige la orientación al comprimir. |
| 13 | Se borra la nota | La imagen se borra de Storage con ella. |

### Ciclo de vida
| # | Caso | Resolución |
|---|---|---|
| 14 | Editar | Solo el autor, siempre. Queda marca `editada`. |
| 15 | Borrar | Soft delete. Solo el autor. |
| 16 | Se borra el evento anclado | La nota queda, con la leyenda "el evento fue eliminado". |
| 17 | El jugador se va del club | Sus notas quedan en el historial. No se borran. |
| 18 | El autor deja el club | La nota queda, firmada con su nombre. |
| 19 | Alguien pierde el acceso a la feature | Deja de ver todo, retroactivamente. El permiso se evalúa en cada lectura, no se congela. |

### Sistema
| # | Caso | Resolución |
|---|---|---|
| 20 | Zona horaria | El agrupado por día y la ventana de "evento en curso" se calculan en la zona del club, nunca la del navegador. |
| 21 | Historial de 3.000 notas | Paginado por scroll. Nunca se traen todas. |
| 22 | Buscar "Matias" sin tilde | Búsqueda insensible a acentos y mayúsculas (`unaccent` en Postgres). |
| 23 | Club sin plantel o sin eventos | La Libreta funciona igual, sin chips. Sin pantallas vacías inútiles. |

---

## 9. Fases

**F1 — El hilo** ← *lo que se construye ahora*
Migración + API + pantalla única (historial + compositor) + contexto automático
(evento y jugadores) + búsqueda + filtro por jugador + cola offline + foto
comprimida. Gate: superadmin.

**F2 — Vivir en el día a día**
Punto de "hay algo nuevo" en el nav. Notas del jugador visibles dentro de su
ficha. Notas del evento dentro del evento. *(Se abre a más admins acá, si F1
funcionó.)*

**F3 — El retorno** *(la que convierte esto en una ventaja real)*
El punto al lado del nombre en el **armador de convocatoria**: el jueves, antes
de decidir, ves lo que el PF anotó el martes. Es el pago de haber guardado el
contexto desde F1.

**F4 — Lo que el uso pida**
Seguimientos que se cierran, filtro por categoría, realtime. Nada de esto se
diseña antes de ver el uso real.

---

## 10. Métricas

- Notas por semana.
- % de notas con chip de jugador (mide si la detección sirve).
- % escritas durante la ventana de un evento (mide si entrar es rápido de
  verdad).
- **La que importa, en F3:** % de convocatorias armadas después de abrir una
  nota. Si eso no sube, construimos un notepad lindo.

---

## 11. Decisiones abiertas

1. **El nombre.** "Libreta" cierra la promesa fundacional y es la palabra que
   un cuerpo técnico usa. Pendiente de confirmar.
2. ~~Cómo gatear en la etapa de prueba.~~ **RESUELTO:** flag `libreta` en
   `trainers.features` de la cuenta de prueba. Ver §6.
3. **Con qué cuenta se prueba, y en qué club.** La Libreta es una feature de
   club: la cuenta que la pruebe tiene que ser miembro de un club de verdad.
   Dos caminos: la cuenta de coach del founder, que ya es staff de Caranchos, o
   un club de prueba propio de la cuenta `getbloxapp`. **Esto define dónde se
   prende el flag y hay que decidirlo antes de escribir la primera línea.**
4. **El nombre** (§11.1).
5. **Foto en F1 o en F2.** La propuesta es F1 — el compositor ya está hecho y
   agregarla después cuesta más. Es la única pieza con costo de storage.
