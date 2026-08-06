# BLOX Event Layer — Estrategia de producto para la competencia de CrossFit

> Documento de estrategia, no de implementación. Nada de esto está construido todavía.
> Fecha: julio 2026. Evento objetivo: **2027 (fecha exacta pendiente)**.
> Alcance decidido con el founder: capa exclusiva del evento **sobre el producto que ya existe** —
> desde una landing hasta la app del atleta. No se reescribe nada de BLOX.

---

## 0. TL;DR

La competencia no es un producto nuevo. Es **el embudo de adquisición más denso que vamos a tener en todo el año**, con fecha de vencimiento: 100–300 atletas y sus boxes, concentrados en un fin de semana, todos obligados a abrir nuestra app para saber a qué hora compiten.

La trampa sería construir un software de competencias. No hay que hacerlo:

- **Competition Corner** ya hace registro + heats + scoring, con feature set completo y **sin cobrarle nada al organizador si el evento es gratis** — se financia sobre la inscripción ([pricing](https://about.competitioncorner.net/pricing)).
- **Wodify Arena** hace lo mismo con app móvil, leaderboard en vivo y generación automática de schedule ([features](https://www.wodify.com/blog/manage-your-next-event-with-crossfit-competition-software)).

No podemos ganarles en scoring y no nos conviene intentarlo. **Pero los dos viven solamente el fin de semana.** Aparecen cuando se abre la inscripción y desaparecen el lunes. Nadie se ocupa de los 90 días antes (cómo llego preparado) ni de los 90 días después (qué hago con lo que aprendí).

**Ese es el wedge de BLOX: somos la app del ANTES y el DESPUÉS, y el día D somos la cara amable del evento (heat, mapa, beneficios, resultados) sin cargar con el riesgo operativo del scoring.**

**Métrica norte del proyecto:** atletas con al menos una sesión registrada en BLOX **a los 30 días del evento**. No inscriptos. No descargas. Atletas que se quedaron.

---

## 1. Encuadre estratégico

### 1.1 Por qué este evento importa más de lo que parece

Los tres objetivos que priorizó el founder — adquirir atletas, vender a boxes, marca — se resuelven **con el mismo movimiento**, y esto es raro:

| Objetivo | Cómo lo resuelve el evento |
|---|---|
| Adquirir atletas | Inscribirse **es** crear una cuenta BLOX. 250 inscriptos = 250 cuentas con onboarding completo, DNI validado y un motivo real para volver a abrir la app. |
| Vender a boxes | Cada atleta llega con su box. El coach ve a sus atletas en BLOX durante 90 días. La venta B2B deja de ser una demo fría: es "ya lo estás usando". |
| Marca en CrossFit | BLOX pasa de "software de gestión para PF" a "la app que usé cuando competí". Asociación emocional que ninguna landing compra. |

### 1.2 El arco del evento — la columna vertebral de todo el plan

Todo lo que sigue se organiza en cuatro momentos. Si una feature no cae claramente en uno de estos cuatro, no va.

```
T-90 ─────── T-30 ─────── T-7 ────── DÍA D ────── D+7 ────── D+30
   HYPE        PREPARACIÓN     LOGÍSTICA    OPERACIÓN    RESACA    RETENCIÓN
   ↓             ↓                ↓            ↓            ↓          ↓
 landing      WODs +         heats +      leaderboard   resultados   sigo
 inscripción  entrenamiento  mapa +       + beneficios  + tarjeta    entrenando
 share        para el evento checklist    + push        para compartir  ↓
                                                                    el box compra
```

**El error clásico** es poner todo el esfuerzo en el día D. El día D dura 8 horas y es el único momento donde competimos contra software que ya funciona. Los 90 días de antes y los 30 de después son territorio vacío y son donde está el 100% de nuestro retorno.

**Regla de asignación de esfuerzo: 40% antes / 25% día D / 35% después.**

### 1.3 Posicionamiento explícito frente al software de competencias

| | Competition Corner / Wodify Arena | BLOX Event Layer |
|---|---|---|
| Registro y cobro | Sí, con pasarela propia | Registro sí, **cobro no** (lo cobra el organizador aparte) |
| Heats y lanes | Sí, drag & drop | Mostramos los heats, no los armamos (v1) |
| Scoring de jueces | Sí, es su core | **No.** Ingerimos resultados, no los producimos |
| Leaderboard | Sí | Sí, derivado de lo ingerido |
| Preparación previa del atleta | No | **Sí — programación, standards, PRs** |
| Vida después del evento | No | **Sí — marcas, historial, box** |
| Beneficios de sponsors al atleta | Marginal | **Sí, ya tenemos la infra** |

Traducción para la negociación con el organizador: *"Corré el scoring con lo que ya usás. BLOX es la app oficial de los atletas — todo lo demás."*

---

## 2. Qué ya tenemos (auditoría del repo)

Esto es lo que hace viable un plan ambicioso sin construir un producto nuevo. Prácticamente cada pieza del evento tiene un primitivo ya en producción.

| Necesidad del evento | Qué existe hoy | Estado |
|---|---|---|
| Cuenta de atleta + onboarding | `app/athletes/*` (login, onboarding, settings, dashboard) | ✅ Reusable tal cual |
| Registro sin duplicados | Gate por DNI: `check-document`, `claim-by-document`, índice único en `players` | ✅ Reusable — **crítico para inscripción** |
| Perfil público del atleta | `app/athletes/[username]` | ✅ Reusable |
| Tarjeta compartible / OG dinámico | `app/athletes/og/[slug]/route.tsx`, `app/athletes/card/[id]` | ✅ Reusable — base del share |
| Carga de PR | `app/athletes/pr/new` | ✅ Reusable |
| App del atleta (PWA) | `app/c/[token]` — agenda, rutina, marcas, historial, mensajes, sesión | ✅ Base del hub del evento |
| Marcas / leaderboard | `lib/marks/catalog.ts`, `player_marks`, puente testeo→leaderboard | ✅ Reusable para PRs del evento |
| UI de rankings por división | `app/rankings`, `app/rankings/[division]`, `components/rankings/*` | ✅ **Reusable casi literal para el leaderboard** |
| Eventos + calendario + convocatoria | `club_events`, `get_player_calendar`, RPC por rango | ✅ Base de la agenda personal |
| Check-in post-evento (RPE + sensación) | `event_checkins` (Pulse) | ✅ Reusable para "cómo te fue en el WOD 2" |
| Push notifications (Web Push/VAPID) | `lib/push`, `push_subscriptions`, dedup | ✅ **La feature killer del día D** |
| Partners y beneficios | `partners`, `partner_offers` (audience, código, vigencia) | ⚠️ Existe el lado superadmin; **falta la cara atleta** |
| Feature flags por entidad | `organizations` + flags, `trainers_plan_features` | ✅ Patrón a copiar para `events.features` |
| Tema scopeado exclusivo | Precedente `.blox-teams`, tokens `--app-*` | ✅ **Patrón probado — así se hace el skin del evento** |
| Landing SEO con JSON-LD | `app/hyrox`, `app/rankings` (metadata rica, ItemList) | ✅ Molde de la landing del evento |
| Subdominios | `middleware.ts` con `isUnderBase()` | ✅ Soporta `comp.getblox.io` sin drama |
| Panel superadmin con service role | Patrón `partners` (route handlers + RLS sin policies públicas) | ✅ Molde del panel del organizador |

**Lo que NO existe y hay que construir:** el concepto de `event` con divisiones y equipos, la inscripción, el modelo de scores/leaderboard multi-WOD, el mapa del predio, la cara atleta de beneficios, y el skin.

Ese delta es sorprendentemente chico para la ambición del proyecto. **Es un proyecto de composición, no de invención.**

---

## 3. Arquitectura de la capa de evento

### 3.1 Principio rector

> Una tabla `events` y un `event_id` que scopea todo. El evento es un **inquilino con tema propio**, no un fork del producto.

Esto ya lo hicimos dos veces (organizaciones con feature flags, `.blox-teams` con tokens scopeados). No es territorio nuevo.

### 3.2 Modelo de datos nuevo (borrador)

```
events                 slug, name, starts_at, ends_at, venue, city, theme jsonb,
                       status (draft|open|closed|live|finished), features jsonb,
                       organizer_name, scoring_source (manual|import)

event_divisions        event_id, name (Rx H/M, Scaled H/M, Masters, Teams…),
                       kind (individual|team), team_size, order_index

event_teams            event_id, division_id, name, box_name

event_registrations    event_id, client_id, division_id, team_id?, bib_number,
                       status (pre_inscripto|pago_confirmado|confirmado|baja),
                       box_name, emergency_contact, tshirt_size, notes
                       ⚠️ UNIQUE (event_id, client_id)

event_workouts         event_id, order_index, name, description, standards_md,
                       video_url, scoring_type (time|reps|weight|points),
                       published_at   ← permite el "release" programado

event_scores           event_workout_id, registration_id, raw_value, tiebreak_value,
                       rank, points, status (pending|validated), source

event_heats            event_workout_id, starts_at, lane, registration_id
                       (v1 puede ser un simple import de planilla)

event_venue_points     event_id, kind (recovery|hidratación|baño|jueces|food|sponsor|
                       parking|guardarropa), label, description, map_x, map_y, icon

event_partner_offers   event_id, partner_offer_id   ← puente a lo que ya existe
partner_claims         registration_id, partner_offer_id, claimed_at, code
```

### 3.3 Scoring: cómo funciona de verdad (y qué implica)

Investigado para no inventar. En CrossFit el score es **relativo, no absoluto**: cada evento vale hasta 100 puntos y el atleta suma según el puesto en el que termina — un tiempo o un peso solo importa porque le gana, empata o pierde contra el resto del campo ([CrossFit Games](https://games.crossfit.com/article/how-scoring-works-2024-crossfit-games)). Los empates en puntos totales se rompen dándole el mejor puesto a quien tenga el mejor resultado individual en cualquier test, y si sigue el empate se pasa al siguiente mejor resultado ([Prism News](https://www.prismnews.com/sports/crossfit/how-crossfit-games-scoring-works-and-why-placement-matters)). Los empates dentro de un mismo evento comparten puesto y **cada uno se lleva el valor completo de puntos de ese puesto — no se reparten** ([Competition Corner](https://help.competitioncorner.net/en/articles/1083241-how-does-scoring-work)).

Consecuencias de diseño:

1. **El leaderboard es una función pura de los scores crudos.** Guardamos `raw_value` + `tiebreak_value` y calculamos rank/points en una vista o RPC. Nunca guardamos el ranking como verdad: si entra una corrección, todo se recalcula solo.
2. La tabla de puntos es **configurable por evento** (los throwdowns locales suelen usar tablas más chatas que los Games).
3. **v1 no produce scores, los ingiere.** Import CSV desde el sistema del organizador + carga manual desde el panel. Sin jueces con tablet. Ese es el límite de riesgo.

### 3.4 Rutas y dominio

`/e/[eventId]` **ya está tomado** por el evento compartido de club — colisión a evitar.

- **Recomendación:** `comp.getblox.io/[slug]` (o `/comp/[slug]` en el dominio principal), con el mismo patrón de rewrite que `club.` y `coach.`, usando `isUnderBase()` — no `startsWith()`, ya sabemos cómo se rompe eso.
- La landing pública vive en `getblox.io/comp/[slug]` para que el SEO sume al dominio principal.
- El hub del atleta vive **dentro de su app** (`/c/[token]`), no en un silo aparte. Es deliberado: queremos que el atleta ya esté parado adentro de BLOX cuando termine el evento.

### 3.5 El skin exclusivo

Tokens scopeados bajo `.blox-event`, igual que `.blox-teams`. El tema (colores, logo, tipografía de display) sale de `events.theme` jsonb, así que **la edición siguiente se re-tematiza sin tocar código**. La regla del design system se mantiene: nada de HEX suelto.

---

## 4. Roadmap por fases

Fechas relativas al día del evento (**D**). Ajustar cuando tengamos la fecha real.

### F0 · Fundaciones — T-150 a T-120
*Nadie lo ve. Sin esto no hay nada.*

- Tablas `events`, `event_divisions`, `event_registrations`, `event_teams`
- Scope + feature flags por evento (`events.features`)
- Skin `.blox-event` + tema desde `theme` jsonb
- Ruta/subdominio + middleware
- Panel del organizador, gated superadmin (patrón `partners`)

**Criterio de salida:** puedo crear un evento con divisiones desde el panel y verlo con su tema.

---

### F1 · Landing + inscripción — T-120 a T-90 ← **la fase que más importa**
*Primera salida pública. Acá se cumple el objetivo de adquisición.*

- **Landing del evento**: hero, formato, divisiones, sede, cronograma, sponsors, FAQ. Molde: `app/hyrox`. Con JSON-LD `Event` — la gente googlea el nombre de la competencia durante meses.
- **Flujo de inscripción**, tres pasos: `Me inscribo` → cuenta BLOX (gate por DNI, ya existe) → división/equipo/box/talle → **pago afuera** (link del organizador) → estado *pre-inscripto*.
- **Panel del organizador**: inscriptos, marcar pago confirmado, export CSV, cupos por división.
- **Share "estoy adentro"**: tarjeta OG con nombre, división y box. Molde: `app/athletes/og`.
- **Push**: pedir permiso al confirmar la inscripción, no antes. Es el momento de máxima intención — el atleta acepta.

**Decisión tomada:** BLOX **no** cobra la inscripción. El pago vive afuera y el organizador confirma desde el panel. Nos ahorra el bloque de scope más grande del proyecto (pasarela, reembolsos, facturación) a cambio de trabajo manual que a 250 atletas es perfectamente absorbible.

**Criterio de salida:** un atleta se inscribe de punta a punta desde el celu en menos de 3 minutos y queda con cuenta BLOX usable.

---

### F2 · Preparación — T-90 a T-14
*El territorio que nadie ocupa. Acá se vende a los boxes.*

- **Hub del evento dentro de la app del atleta** (`/c/[token]` → sección del evento): cuenta regresiva, mi división, mi equipo, mi box.
- **Release de WODs con standards**: descripción, video del movimiento (reusa `exercises.video_url`), criterios de validación. Publicación programada (`published_at`) + push "salió el WOD 1". Esto genera **un pico de apertura de app por cada WOD anunciado** — el mejor motor de engagement gratis que vamos a tener.
- **Programación de preparación**: un programa de N semanas hacia el evento, armado con nuestro motor de planificaciones (ya soporta HYROX/CrossFit). Dos puertas, respetando la regla de "el coach primero": el coach del box lo arma él, y el esqueleto de BLOX está disponible pero nunca pre-tildado.
- **PRs y marcas**: "cargá tus marcas antes de competir" → alimenta el motor de Marcas que ya existe.
- **Checklist logístico**: qué llevar, horarios, reglamento, cómo llegar.

**Este es el bloque que convierte boxes.** El coach que ve a 12 de sus atletas entrenando hacia el evento dentro de BLOX ya no necesita una demo.

**Criterio de salida:** ≥50% de los inscriptos abrió el hub al menos 3 veces antes de T-14.

---

### F3 · Día D — T-14 a D
*Riesgo máximo, upside acotado. Se diseña para no fallar, no para deslumbrar.*

- **Mi agenda personal**: mi heat, mi hora, mi carril. Lo primero que ve al abrir. Import de planilla de heats desde el panel.
- **Mapa del predio**: imagen del plano + puntos etiquetados (recovery, hidratación, baños, jueces, food, sponsors, guardarropa). **Sin librería de mapas** — imagen + coordenadas relativas + lista debajo. Cero dependencias nuevas, funciona sin señal.
- **Leaderboard en vivo**: general y por división. UI reusada de `components/rankings`. Se alimenta del import/carga del organizador. Marcado explícito de "actualizado hace X min" — nunca dar a entender tiempo real si no lo es.
- **Beneficios de partners**: código o QR por atleta, canje registrado (`partner_claims`). Ya tenemos partners y offers; falta esta cara.
- **Check-in post-WOD (Pulse)**: RPE + sensación después de cada evento. Reusa `event_checkins`. Al final del finde el atleta ve su carga del fin de semana — dato que ningún competidor le da.
- **Push contextual**: "tu heat arranca en 20 min", "salió el leaderboard del WOD 2".

**No negociable — resiliencia:** el día D no hay segunda chance. Todo cacheado y read-heavy, PWA offline-tolerant, y el organizador con la planilla en papel como plan B. Si el leaderboard se cae, la agenda y el mapa tienen que seguir funcionando.

**Criterio de salida:** ≥60% de los inscriptos abre la app el día del evento.

---

### F4 · Después — D a D+45
*Donde se cobra todo el trabajo anterior. La fase que nadie construye.*

- **Resultados finales** por división + página permanente del evento (SEO a perpetuidad, molde `app/rankings`).
- **Tu tarjeta de resultados**: puesto, tiempos por WOD, PRs, foto. Diseñada para Instagram. **Es la pieza de marketing más eficiente del proyecto** — se comparte sola.
- **PRs del evento → marcas del atleta**: el puente testeo→leaderboard ya existe, se adapta. El resultado deja de ser un dato del finde y pasa a ser parte de su historia.
- **Embudo de retención (D+2, D+7, D+21)**: "seguí entrenando con tu box en BLOX" → si el box no está, invitación al coach.
- **Reporte al organizador**: inscriptos, engagement, alcance, canjes de sponsors. Munición para venderle la edición siguiente y para que los sponsors renueven.

**Criterio de salida:** ≥25% de los inscriptos con actividad real en BLOX a D+30.

---

## 5. Qué NO hacemos (anti-scope explícito)

Escribirlo ahora nos ahorra tres discusiones en marzo:

| Fuera de v1 | Por qué |
|---|---|
| Cobrar la inscripción | Decisión tomada. El organizador cobra aparte. |
| App de jueces con scoring en vivo | Es el core de Competition Corner. Riesgo altísimo, valor bajo para nosotros. |
| Armado automático de heats y lanes | Wodify Arena lo tiene patentado y el organizador ya lo resuelve. Nosotros mostramos. |
| Mapa interactivo con librería de mapas | Dependencia nueva injustificada. Imagen + puntos alcanza. |
| Streaming / ticketing de público | Otro negocio. |
| Chat o feed social del evento | WhatsApp ya existe y funciona mejor. No competimos con la relación humana. |
| Multi-evento / plataforma genérica de competencias | **v1 es exclusiva de este evento.** Si funciona, generalizamos en la edición 2. |

---

## 6. Métricas

**North Star del proyecto:** atletas con ≥1 sesión registrada en BLOX a D+30.

**Embudo (targets con 250 inscriptos):**

| Etapa | Target | Cómo se mide |
|---|---|---|
| Visitas a la landing | 3.000 | analytics |
| Inscripciones iniciadas | 400 | `event_registrations` creadas |
| Cuentas BLOX creadas | 250 | inscripción completada |
| Onboarding completo | 85% (≈210) | `players` con DNI + teléfono |
| Abrió el hub pre-evento (≥3 veces) | 50% (≈125) | eventos de app |
| Aceptó push | 60% (≈150) | `push_subscriptions` |
| Abrió la app el día D | 60% (≈150) | eventos de app |
| Cargó Pulse post-WOD | 35% (≈88) | `event_checkins` |
| Compartió tarjeta de resultados | 25% (≈60) | OG hits |
| **Activo a D+30** | **25% (≈60)** | ≥1 sesión registrada |

**B2B:** boxes representados (target 10–15) → coaches que abrieron el panel (target 8) → **demos agendadas (target 4)** → boxes que contratan (target 2).

---

## 7. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| **El día D falla en público** | Alto | No corremos scoring. Read-heavy + cache + PWA. Plan B en papel del organizador. Feature flags para apagar el leaderboard sin tirar la app. |
| Sin señal en el predio | Alto | Todo cacheado offline. Agenda y mapa nunca dependen de red. |
| El organizador cambia de sistema de scoring a último momento | Medio | Ingesta agnóstica: CSV + carga manual. Nunca acoplarse a una API de terceros. |
| Inscriptos que no completan onboarding | Alto (mata la NSM) | Onboarding **dentro** de la inscripción, no después. El gate por DNI ya existe. |
| Datos personales, salud y menores | Alto | La capa legal (privacidad / T&C / AAIP) sigue pendiente del rollout de RLS. **Bloqueante antes de abrir inscripción pública.** |
| Construir una plataforma de eventos en vez de una capa | Medio | Anti-scope de la sección 5. v1 mono-evento, hardcodeado donde haga falta. |
| Todo el esfuerzo se va al día D | Medio | Regla 40/25/35. F2 y F4 no se recortan. |
| La fecha se corre o el evento se cae | Medio | F1 y F2 tienen valor propio (adquisición + programación) aunque el evento cambie. |

---

## 8. Decisiones pendientes del founder

Bloqueantes para pasar de estrategia a plan de implementación:

1. **Fecha exacta del evento** — todo el calendario es relativo a D.
2. **Quién organiza y qué se acordó.** ¿Somos la app oficial con exclusividad? ¿Hay contrato o acuerdo de palabra? Sin exclusividad el proyecto pierde la mitad del sentido.
3. **Cómo corre el scoring hoy el organizador.** ¿Competition Corner, planilla, otro? Define la ingesta.
4. **Formato y divisiones**: individual/equipos, Rx/Scaled/Masters, cuántos WODs, cuántos días.
5. **Sponsors ya cerrados** — determina si F3 arranca con beneficios reales o vacío.
6. **Capa legal** (privacidad / T&C / AAIP): quién la resuelve y para cuándo. Bloquea la inscripción pública.

---

## 9. Recomendación

Arrancar por **F0 + F1**, y salir con landing + inscripción **antes de tener nada más**. Razones:

1. Es lo único que tiene una fecha externa que no controlamos (cuando el organizador abra inscripción, tiene que estar).
2. Es donde está el 100% de la adquisición. Todo lo demás opera sobre atletas ya capturados.
3. Valida sola: si se inscriben 250 y el 85% completa onboarding, el resto del proyecto se justifica. Si se inscriben 40, recortamos F3 y no perdimos nada.

F2 es la fase con **mejor relación valor/riesgo** de todo el plan y la que más se subestima. F3 es la que más se sobreestima.

---

*Próximo paso sugerido: cerrar las 6 decisiones de la sección 8 y convertir F0+F1 en un plan de implementación con migraciones y tickets.*
