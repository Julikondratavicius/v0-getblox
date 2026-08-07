# Notas — hilo interno del cuerpo técnico

> Estado: **F1 construida**, sin verificar en vivo.
> Última revisión: 2026-08-07.

---

## 1. Qué es, en una frase

**Un hilo de notas compartido entre el cuerpo técnico de un club.** Entrás, ves
el historial, escribís, guardás. Se puede responder, editar y borrar. El que no
tiene permiso ni siquiera sabe que existe.

Reemplaza el último pedazo del stack viejo que BLOX no había tocado: el **bloc
de notas del celu** (Excel ✅, WhatsApp ✅, bloc de notas ⬜).

## 2. El escenario que manda todas las decisiones

Un coach **en el medio de la cancha**, con el celular en una mano, **sin
señal**, que quiere anotar algo antes de que se le olvide — antes, durante o
después de un entrenamiento o un partido.

Si una decisión de diseño no sobrevive a ese escenario, está mal.

## 3. Qué NO es

- **No es el chat con el atleta.** Eso es `messages`, otra tabla, otro producto,
  y hoy está apagado para todos menos el superadmin. Son dos cosas distintas y
  no se tocan.
- **No es audio.** Solo texto.
- **No es un formulario.** No hay campos obligatorios ni tipos de nota que
  elegir antes de escribir.
- **No es un drive.** Sin PDFs ni archivos.
- **No lo ve el atleta.** Nunca, en ninguna pantalla de `/c/[token]`.

---

## 4. Decisiones tomadas (2026-08-07)

| Decisión | Resuelto |
|---|---|
| Nombre | **Notas**. No "Libreta". |
| Dónde vive | **Panel del club** (`/club/[slug]/notas`). Es donde hay varios coaches para responderse y donde están el plantel y el calendario que dan el contexto. |
| Chat coach↔atleta | **No se toca.** Sigue apagado salvo superadmin. |
| Respuestas | **Un solo nivel.** Hilos anidados en una cancha son ilegibles. |
| Fotos | **F2, no F1.** Compresión, EXIF, bucket, signed URLs y reintento son mucha superficie para la primera versión. |
| Gate | `trainers.features.notas`, **nunca** `is_superadmin`. |

---

## 5. Offline — el corazón de la feature

### Por qué es simple

Una nota tiene **un solo autor**, y solo su autor la edita. Dos personas nunca
tocan el mismo texto, así que **no hay conflictos que resolver**. No hace falta
CRDT, ni Yjs, ni ninguna dependencia nueva.

Lo único que hay que garantizar es que reintentar no duplique. De eso se encarga
el **`client_key`**: un UUID que genera el celular *antes* de tocar la red y que
viaja con la nota. El servidor lo usa como llave de idempotencia. Mandar cinco
veces desde el vestuario crea una nota, no cinco.

### Cómo se comporta

| Situación | Qué pasa |
|---|---|
| Toca Guardar | La nota entra en IndexedDB y **aparece en el hilo al instante**, con un chip `Pendiente`. Nunca hay spinner bloqueando. |
| Sin señal | Igual. Se avisa arriba, sin tono de error: estar sin señal en una cancha es lo normal, no una falla. |
| Vuelve la señal | Sube sola (evento `online` + al montar). |
| Cierra la app tipeando | El borrador se guarda en cada tecla. Al volver, el texto está. |
| Falla de red | Se suma un intento y queda en la cola. **Nunca se descarta.** |
| Rechazo del servidor (4xx) | Sale de la cola: reintentar algo que el servidor considera inválido la dejaría trabada para siempre. |

Vive en [notas-outbox.ts](lib/club/notas-outbox.ts). IndexedDB a mano — es una
tabla con cuatro operaciones, no justifica una librería.

---

## 6. El contexto que se agrega solo

Es lo único que separa las Notas de un notepad, y es **local y determinístico**:
matching contra la lista que la pantalla ya tiene cargada. Sin red, sin IA, sin
latencia. Eso no es una limitación — es el requisito.

- **Evento en curso** → desde 60 min antes del arranque hasta 120 min después
  del final. La ventana es generosa a propósito: la nota del vestuario y la del
  auto pertenecen al mismo partido tanto como la del entretiempo.
- **Jugadores nombrados** → nombre completo primero y **se consume del texto**;
  lo que queda se busca por nombre de pila, como palabra entera.

**Nunca adivina.** Si dos jugadores se llaman "Matías" y el texto dice solo
"Matías", el chip pide desambiguar. Anclar la nota al Matías equivocado es peor
que no anclarla.

Los dos chips son removibles de un tap y ninguno bloquea el guardado. Una nota
sin contexto es una nota válida.

> **Bug que ya se rompió una vez:** con "Matías Rodríguez" y "Matías Pereyra" en
> el plantel, escribir el nombre completo de uno etiquetaba a los dos — el
> apellido resolvía uno pero la palabra "Matías" quedaba suelta y matcheaba al
> otro. Por eso el match completo ahora consume el texto, y por eso los casos
> están escritos en `scripts/check-notas-context.ts` (`pnpm check:notas`).

---

## 7. Permisos

**Una sola función**: `canUseNotas(userId, clubId)` en
[notas-access.ts](lib/club/notas-access.ts) = feature prendida en esa cuenta
**y** acceso legítimo a ese club. Nav, API y lectura preguntan ahí y solo ahí.

No se gatea por `is_superadmin`: el founder entra a su club con su cuenta de
coach, así que gatear por ahí le esconde justo lo que quiere probar.

**Para prender:** `supabase/scripts/enable-notas-getbloxapp.sql` — pone
`{"notas": true}` en `trainers.features` de esa cuenta y la apaga en cualquier
otra.

> ⚠️ **`notas` NO puede ir en `GLOBAL_DISABLED_FEATURES`.** Esa lista se aplica
> *después* del merge en `resolveFeatures()`, así que pisa el override por
> cuenta: el flag en `trainers.features` no haría nada y el único acceso
> quedaría por `is_superadmin`, que es justo lo que no queremos. Queda en
> `false` en `BASE` (o sea, en todos los planes), que consigue lo mismo sin
> romper el override.

El que no tiene acceso: no ve la sección en el menú, la API le devuelve **404 y
no 403** (no le confirmamos que la feature existe), y la pantalla no le renderiza
nada.

---

## 8. Modelo de datos

Migración `20260807120000_club_notes.sql`. Deliberadamente chico:

- **`client_key`** — idempotencia de la cola offline. Índice único por club.
- **`parent_id`** — respuesta. La API normaliza a un solo nivel: si contestan
  una respuesta, cuelga del padre original. La UI no lo ofrece, pero la API no
  puede confiar en la UI.
- **`event_id` con `ON DELETE SET NULL`** — si borran el evento, la nota vive.
- **`deleted_at`** — soft delete siempre. Una nota puede ser el seguimiento de
  una lesión.
- **Sin tabla de "leído"** — se resuelve con `localStorage`, como la campana.
- **`club_note_players` aparte y no un array** — permite el índice que en F3
  hace que la nota vuelva sola en el armador de convocatoria.

RLS prendida como segundo cinturón: leer = staff del club; escribir = staff y
siempre en nombre propio; editar/borrar = **solo el autor**. Un head coach no
reescribe la observación de su preparador físico.

---

## 9. Fases

**F1 — El hilo** ← *construida*
Migración, API, pantalla, respuestas, editar/borrar, cola offline, borrador,
contexto automático, búsqueda.

**F2 — Vivir en el día a día**
Foto (comprimida en el dispositivo). Punto de "hay algo nuevo". Notas del
jugador dentro de su ficha. Notas del evento dentro del evento.

**F3 — El retorno** *(la que convierte esto en ventaja real)*
El punto al lado del nombre en el **armador de convocatoria**: el jueves, antes
de decidir, ves lo que el PF anotó el martes.

---

## 10. Métricas

- Notas por semana.
- % con chip de jugador (mide si la detección sirve).
- % escritas dentro de la ventana de un evento (mide si entrar es rápido).
- % **guardadas sin conexión** (mide si el offline era un requisito real).
- **La que importa, en F3:** % de convocatorias armadas después de abrir una
  nota. Si eso no sube, construimos un notepad lindo.
