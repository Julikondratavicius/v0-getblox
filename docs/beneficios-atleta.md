# BLOX Beneficios — del admin al atleta

> Plan de la capa atleta-facing de BLOX Partners.
> Estado: **plan aprobado, construcción por fases.** Nada visible para atletas
> hasta que se prenda el flag por cuenta.

---

## 1. Dónde estamos hoy

Lo que ya existe (superadmin, `/blox/admin/partners`):

| Pieza | Archivo | Estado |
|---|---|---|
| Hub / listado | `components/blox-admin/partners-hub.tsx` | Segmentos Partners/Beneficios + buscador |
| Alta de beneficio | `components/blox-admin/partner-offer-form.tsx` | 3 pasos + preview |
| Detalle de marca | `components/blox-admin/partner-detail.tsx` | Datos + beneficios + Pausar |
| Datos | `supabase/migrations/20260721120000_partners_and_offers.sql` | `partners` + `partner_offers` |
| API | `app/api/blox-admin/partners/**` | GET/POST/PATCH, superadmin por Bearer |

Lo que **no** existe: nada del lado del atleta. El "preview del atleta" del
formulario es un mockup estático, no la pantalla real.

---

## 2. La decisión que ordena todo: estado derivado, no cron

Hoy `partner_offers.status` guarda `draft | active | paused | scheduled`. Si
además hay `starts_at` / `ends_at`, aparece la pregunta obvia: **¿quién pasa un
beneficio de `scheduled` a `active` cuando llega la fecha?**

La respuesta fácil es un cron. La respuesta correcta es **no guardar el estado
efectivo en ningún lado y derivarlo en cada lectura**:

```
estadoEfectivo(partner, offer, ahora):
  si partner.status  != 'active'  → 'oculto'   (la marca manda sobre sus beneficios)
  si offer.status    == 'draft'   → 'oculto'
  si offer.status    == 'paused'  → 'pausado'
  si starts_at && ahora < starts_at → 'programado'
  si ends_at   && ahora > ends_at   → 'vencido'
  sino → 'activo'
```

Por qué así:

- **Un cron que no corre es un beneficio que nunca arranca.** Con estado
  derivado no hay nada que pueda fallar en silencio a las 3 AM.
- **Costo incremental cero.** No hay job, no hay cola, no hay proveedor nuevo.
- **El admin y el atleta no pueden desincronizarse**, porque leen la misma
  función. Hoy el admin muestra "Programado" para siempre aunque la fecha ya
  haya pasado — ese bug desaparece solo.

`offer.status` pasa a significar **intención del superadmin** (lo prendí / lo
apagué), no estado observable. La función vive en `lib/partners.ts` y la usan
las dos superficies.

### Trampa de zona horaria (bug real hoy)

El form manda `new Date(startsAt)` desde un `<input type="date">`. Eso produce
medianoche **UTC**. En Argentina (UTC-3) un beneficio que "arranca hoy" en
realidad arrancó ayer a las 21:00, y uno que "termina hoy" se corta ayer a las
21:00 — un día menos del prometido.

Regla: `starts_at` = inicio del día en `CLUB_TZ`; `ends_at` = **fin** del día
(23:59:59) en `CLUB_TZ`. Se normaliza al guardar.

---

## 3. Admin — los cinco arreglos

### 3.1 El hub deja de tener segmentos

Partners y Beneficios eran la misma lista mirada de dos formas, y obligaba a
elegir una pestaña antes de buscar. Queda **una sola lista de beneficios** con
el buscador arriba, agrupada visualmente por marca. La marca sigue siendo
navegable (tocar el nombre → detalle), pero deja de ser una pestaña.

### 3.2 "Nuevo beneficio" sale del detalle de marca

En `/partners/[partnerId]` el botón no es contextual: estando parado en una
marca, "Nuevo beneficio" no dice para quién. Las acciones del detalle pasan a
ser exactamente dos: **Editar** y **Pausar/Activar**. El alta de beneficio vive
solo en el hub.

### 3.3 De dónde salen Sitio / Contacto / Soporte

Hoy esas tres cards muestran "—" siempre, porque **nunca se piden**. Se
completan por dos caminos:

1. **Automático** — si la marca llegó por `/partners` (formulario público), la
   solicitud ya trae `brandName`, `email`, `website`, `category` y descripción
   en `partner_applications`. Al crear el partner se pre-cargan desde ahí.
2. **A mano** — nueva pantalla **Editar marca** (`/partners/[id]/editar`) con
   sitio, contacto, email de soporte, categoría y **logo**.

### 3.4 Pausar y activar piden confirmación

Ambas direcciones abren `ConfirmDialog` (nunca `window.confirm`), y el texto
dice la consecuencia real, no "¿estás seguro?":

- Pausar → *"Los atletas dejan de ver este beneficio ahora mismo. Los que ya
  copiaron el código lo conservan."*
- Activar → *"Queda visible para todos los atletas alcanzados."*

### 3.5 Logo de marca

`partners.logo_url` + subida a Supabase Storage (bucket público `partners`,
mismo patrón que `avatars`). El `PartnerMark` de iniciales queda como fallback
cuando no hay logo — nunca una imagen rota.

---

## 4. App del atleta — la sección Beneficios

### 4.1 Navegación — los dos salen del nav y suben a la Home

| Antes | Después |
|---|---|
| Inicio · Mi plan · **Cronómetro** · Sesiones · Perfil | Inicio · Mi plan · Sesiones · Perfil |

Ni Beneficios ni Cronómetro entran al nav. El nav queda con **el loop diario**
(dónde entreno, qué entreno, qué hice, quién soy) y las dos cosas de uso
ocasional pasan a ser **cards tappeables en la Home, arriba de la agenda**:

```
┌────────────────────────────────┐
│  Buenos días, Julián           │
│                                │
│  ┌───────────┐ ┌───────────┐   │
│  │    🎁     │ │    ⏱      │   │
│  │ Beneficios│ │   Timer   │   │
│  │ 3 activos │ │ Tabata,   │   │
│  │           │ │ EMOM…     │   │
│  └───────────┘ └───────────┘   │
│                                │
│  TU AGENDA DE LA SEMANA        │
│  …                             │
└────────────────────────────────┘
```

Por qué es mejor que meterlos al nav:

- **Resuelve el atleta sin coach**: la Home la ve todo el mundo, así que el
  cronómetro no se entierra para quien lo usa como producto principal.
- **Ninguna pestaña muerta**: la card de Beneficios puede mostrar el conteo
  real o directamente no renderizarse si no hay ninguno.
- El nav vuelve a tener una sola idea: dónde estoy parado en mi entrenamiento.

**Sobre el nombre de "Cronómetro":** es correcto pero largo y frío. En un box
nadie dice "pasame el cronómetro", dice **"poné el timer"**. Propuesta:
`Timer`, con subtítulo `Tabata, EMOM, AMRAP`. Alternativa en castellano puro:
`Tiempos`. Fácil de cambiar — es una constante.

Ícono de Beneficios: `IconGift` (regalo). Se lee sin explicación.

### 4.2 `/c/[token]/beneficios` — el listado

```
┌────────────────────────────────┐
│  Beneficios                    │  ← título
│  Descubrí los beneficios por   │
│  ser parte de Blox             │
│                                │
│  🔍 Buscar…                    │
│                                │
│  ┌──────────────────────────┐  │
│  │ [logo]  ENSO Recovery    │  │  ← marca
│  │         Recovery         │  │  ← categoría
│  │                          │  │
│  │ Un beneficio para        │  │  ← descripción breve
│  │ acompañar los días de    │  │
│  │ más carga.               │  │
│  │                          │  │
│  │ 20% de descuento    →    │  │  ← el beneficio, destacado
│  └──────────────────────────┘  │
└────────────────────────────────┘
```

El buscador filtra por marca, categoría y texto del beneficio. Los chips de
categoría **solo aparecen con más de 6 beneficios** — con tres, un filtro es
ruido.

### 4.3 `/c/[token]/beneficios/[offerId]` — el detalle

Pantalla propia (no bottom sheet): tiene URL, se puede compartir y aguanta
texto largo de términos.

- Header con logo + marca + categoría
- El beneficio grande: **20% de descuento**
- Descripción completa
- Vigencia ("Hasta el 30 de septiembre" / "Sin fecha de fin")
- Condiciones de la marca (el campo `terms`)
- Link chico: **Términos y condiciones** → `/beneficios/terminos`
- CTA fijo abajo: **Obtener beneficio**

### 4.4 El canje

`Obtener beneficio` → bottom sheet:

```
┌────────────────────────────────┐
│  Tu código                     │
│                                │
│     ┌────────────────────┐     │
│     │     BLOX20         │     │  ← mono, grande
│     └────────────────────┘     │
│                                │
│  [  Copiar código  ]           │  ← acción principal
│                                │
│  Ir a la tienda de ENSO  ↗     │  ← secundaria, target=_blank
│                                │
│  Lo entrega ENSO Recovery.     │
│  Blox no vende ni cobra este   │
│  producto.                     │
└────────────────────────────────┘
```

Decisiones:

- **Copiar al portapapeles**, nunca un botón de WhatsApp.
- El sheet es el momento donde se registra el claim (§5) y donde aparece la
  aclaración de quién entrega — legalmente es el lugar correcto: justo antes
  de que el atleta actúe.
- Una vez obtenido, la card del listado muestra el chip **"Ya lo obtuviste"** y
  el detalle abre directo con el código a la vista.

---

## 5. Registro de canjes (`partner_claims`)

```sql
partner_claims (
  id          uuid pk,
  offer_id    uuid → partner_offers on delete cascade,
  client_id   uuid → clients        on delete cascade,
  revealed_at timestamptz not null default now(),
  unique (offer_id, client_id)
)
```

Para qué sirve, en orden de importancia:

1. **Mostrar "ya lo obtuviste"** y no volver a pedir la acción.
2. **Reportarle a la marca** cuántos atletas revelaron el código. Es el único
   número que tenemos de nuestro lado y es el que justifica la renovación del
   acuerdo.
3. Habilitar "una vez por atleta" si los términos lo piden.

El `unique` hace que revelar sea idempotente por diseño: reintentar cinco veces
sin señal registra un claim, no cinco.

> **Nota sobre el código compartido.** Hoy `partner_offers.code` es un código
> único para todos (`BLOX20`). Es lo correcto para un % de descuento, pero
> asumamos que se filtra: alguien lo postea y lo usa gente que no es de Blox.
> Eso es un problema **de la marca**, no nuestro, y hay que decirlo en el
> acuerdo. Si alguna marca pide códigos irrepetibles, se agrega una tabla
> `partner_codes` (pool precargado) sin tocar nada de lo de arriba.

---

## 6. Lo legal — la parte que no es opcional

Estamos intermediando una oferta comercial de un tercero. Hay tres capas y hay
que tener las tres:

**a) Condiciones de la marca** — el campo `terms` por beneficio. Ya existe.

**b) Términos del programa Beneficios** (`/beneficios/terminos`, borrador
nuestro). Cláusulas mínimas:

- Blox **no vende, no cobra y no entrega** el producto o servicio. La relación
  comercial es entre el atleta y la marca.
- La marca es responsable de honrar el beneficio, del stock y del soporte
  post-venta.
- El beneficio puede modificarse, suspenderse o terminarse sin previo aviso.
- No hay devoluciones ni reclamos por Blox; se canalizan con la marca.
- Qué datos se registran al obtener un beneficio (que revelaste el código y
  cuándo) y para qué (métrica agregada hacia la marca).
- Jurisdicción y ley aplicable (Argentina).

**c) Consumidor.** En Argentina rige la Ley 24.240 de Defensa del Consumidor.
Publicitar un descuento que después no se honra nos expone aunque el producto
no sea nuestro. De ahí que la aclaración de "lo entrega la marca" tenga que
estar **en el sheet de canje**, no escondida en un link.

---

## 7. Edge cases que hay que resolver sí o sí

| # | Caso | Resolución |
|---|---|---|
| 1 | Marca pausada con beneficios activos | La marca manda: se ocultan todos. Ya está en la función derivada. |
| 2 | Beneficio vence con el atleta mirándolo | Al abrir el detalle se revalida. Si venció: estado "Este beneficio terminó", sin CTA. |
| 3 | Vence **después** de que lo obtuvo | El código sigue visible en el detalle, con la fecha de fin. Sacarle algo que ya le dimos es un ticket de soporte asegurado. |
| 4 | Cero beneficios activos | Con el flag prendido pero sin beneficios, la pestaña es un tab muerto. **En el rollout general la pestaña solo aparece si hay al menos uno.** Durante el piloto siempre visible. |
| 5 | Sin señal (PWA en el gimnasio) | Listado con lo último cacheado + los códigos ya obtenidos legibles offline. Obtener uno nuevo requiere red. |
| 6 | Atleta sin coach (coachless) | Ver §8 — decisión abierta. |
| 7 | Fechas y zona horaria | Normalizar a `CLUB_TZ` al guardar (§2). |
| 8 | Logo roto o inexistente | Fallback a `PartnerMark` de iniciales. Nunca un `<img>` roto. |
| 9 | Dos beneficios de la misma marca | Se muestran los dos. La card lidera con la marca, así que se leen como hermanos. |
| 10 | Beneficio borrado con claims | `on delete cascade` borra los claims. Preferible: no borrar, pausar. El botón de borrar no existe en el admin. |

---

## 8. Decisiones tomadas

1. **Elegibilidad: todo atleta de Blox.** Sin importar el plan del coach.
   Beneficios es **adquisición**, no un perk de plan: "sumate a Blox y tenés
   esto". Además es el argumento fuerte para venderle a las marcas — cuanto
   más alcance, mejor el acuerdo. Consecuencia técnica: la API no filtra por
   plan; el único gate es el flag `beneficios` durante el piloto.

2. **Beneficios y Cronómetro salen del nav** y suben como cards a la Home
   (§4.1). Resuelve de paso el caso del atleta sin coach.

### Sigue abierto

- El set final de porcentajes de descuento se cierra con cada marca.
- Códigos irrepetibles por atleta (`partner_codes`): solo si alguna marca lo
  pide. El diseño actual no lo bloquea.
- Push cuando se activa un beneficio nuevo: la infra existe (§WebPush), pero
  es palanca de engagement con riesgo de molestar. No entra en v1.

---

## 9. Fases

| Fase | Qué entra | Visible para |
|---|---|---|
| **0** | Migración (`logo_url`, `partner_claims`) + `estadoEfectivo()` + fix de timezone | Nadie |
| **1** | Admin: hub sin segmentos, detalle con Editar/Pausar, editar marca, logo, confirmaciones | Superadmin |
| **2** | Atleta: listado, detalle, canje, claims. Flag `beneficios` en `false`. | Nadie |
| **3** | Nav: Beneficios entra, Cronómetro baja a Perfil | Con el flag |
| **4** | `/beneficios/terminos` (borrador legal) | Público |
| **5** | Piloto: flag prendido en la cuenta del founder | Founder |

El flag es `beneficios` en `FeatureFlags`, `false` en `BASE`, prendido por
cuenta en `trainers.features` — el mismo mecanismo de siempre, nunca
`is_superadmin`.
