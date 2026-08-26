# Blox Sessions

Sistema de landings para las experiencias presenciales de Blox.
La primera edición es **Session Recovery 01 — Recovery × Performance**.

URL canónica: `/session-recovery-01`

La ruta reutilizable `/sessions/[slug]` sigue disponible como alias para esta
edición y como base para las próximas Sessions.

La landing no está hardcodeada: toda la edición vive en un objeto de config.
Para lanzar la Session 02 se copia ese objeto, se cambian fecha, sede, partner y
copy, y la página se arma sola.

---

## Dónde está cada cosa

```
lib/sessions/types.ts          Tipos del sistema (BloxSession y sus partes)
lib/sessions/events.ts         Las ediciones. Acá se edita el contenido.
lib/sessions/email.ts          Validación y normalización del email
lib/sessions/registration.ts   Inscripción: adapter API, estado local y deep link

app/api/sessions/register/
  route.ts                     Persistencia, deduplicación y email de aviso

supabase/migrations/
  20260814170000_session_registrations.sql

app/(landing)/sessions/[slug]/
  layout.tsx                   Scope .blox-session + themeColor del navegador
  page.tsx                     Alias dinámico + metadata

app/(landing)/session-recovery-01/
  layout.tsx                   Scope de la URL canónica
  page.tsx                     Entrada pública de Session Recovery 01

components/sessions/
  session-landing.tsx          Orden compartido de secciones + JSON-LD
  session-header.tsx           Logo, tres anclas y el CTA siempre visible
  session-hero.tsx             Casi pantalla completa, entrada escalonada
  session-manifesto.tsx        Manifiesto oscuro, tipografía grande
  session-experiences.tsx      Las cuatro estaciones de la mañana
  session-intelligence.tsx     Señales que se dibujan y resuelven en contexto
  session-featured-partner.tsx Partner principal de recovery (KSC)
  session-partners.tsx         Ecosistema de marcas
  session-details.tsx          Información del evento sobre fondo oscuro
  session-registration.tsx     Inscripción (el único componente con estado real)
  session-faq.tsx              Acordeón nativo, sin JavaScript
  session-final-cta.tsx        Cierre
  session-footer.tsx           Marca y coordenadas
  session-sticky-cta.tsx       CTA fijo de mobile
  ui/                          Section, eyebrow, CTA, slot de imagen, wordmark
```

El scope visual (`.blox-session`, `.session-card`) está en
`app/globals.css`, sobre la paleta de marca que ya existía. No agrega colores
nuevos ni repinta nada fuera de la landing.

---

## Ritmo visual

El lienzo es casi-negro y mantiene continuidad durante toda la experiencia. La
inscripción usa un verde profundo para marcar la acción sin introducir cortes blancos:

| Sección | Fondo |
|---|---|
| Hero | negro + foto |
| Manifiesto · Experiencias · Intelligence · KSC · Partners | negro |
| Información del evento | negro |
| Inscripción | **verde profundo** `#002500` |
| FAQ · Cierre | negro |

---

## Cómo cargar las fotos

Todos los slots de imagen aceptan `{ src, alt }`. Mientras `src` sea `null`, el
componente dibuja una composición abstracta de marca — nunca un recuadro gris ni
un rótulo de "placeholder". Cargar una foto es una línea en `events.ts`:

```ts
hero: {
  media: { src: '/sessions/recovery-01/hero.jpg', alt: 'Atletas entrando en calor' },
}
```

Poner los archivos en `public/sessions/<slug>/`. Slots disponibles:

| Config | Dónde aparece | Encuadre |
|---|---|---|
| `hero.media` | fondo del hero | horizontal, con aire arriba a la izquierda |
| `featuredPartner.image` | bloque de KSC | 4:5 en desktop, 4:3 en mobile |
| `featuredPartner.logo` | lockup junto al texto de KSC | logo con fondo transparente |
| `finalCta.media` | cierre | horizontal, se oscurece al 78% |
| `registration.qr` | aside de escritorio | cuadrado |

**Dirección fotográfica:** documental, atletas reales, esfuerzo y preparación.
Nada de poses de gimnasio, stock evidente ni luces futuristas.

## Cómo cargar los logos de partners

En `partners.items`, agregar `logoSrc` (y `href` si la marca lleva link):

```ts
{ name: 'Nombre real', category: 'Nutrition', logoSrc: '/sessions/recovery-01/partner-01.svg', href: 'https://…' }
```

Sin `logoSrc`, se muestra el nombre en versalitas dentro de un contenedor de la
misma altura — la sección se ve terminada antes de que lleguen los archivos.

---

## Inscripción: cómo se enchufa a Blox

La landing corre con `createApiAdapter()`. El formulario envía nombre, apellido
y email a `POST /api/sessions/register`; el route handler guarda la alta en
`session_registrations` usando `service_role` y después notifica por Resend.

### La regla: el mail NO es el registro

**Una inscripción se responde `ok` únicamente si quedó guardada en Postgres.**
El mail es un aviso; si falla, la inscripción sigue existiendo y se ve en
[`/hq/sessions`](#dónde-ver-quién-se-anotó), con `notified_at` en null para
saber a quién no se le avisó.

Antes era al revés y estaba mal: había un "respaldo durable" sobre `rate_limits`
para cuando la migración no estaba corrida. **No era durable.** Si la función
`consume_rate_limit` tampoco existe, el limiter cae a memoria, y en serverless
la memoria muere con la lambda. Resultado: la API devolvía `ok: true` y la
inscripción no existía en ninguna parte. Ese camino se eliminó: sin tabla, la
API responde 503 con un mensaje claro. Es preferible una landing que avisa que
no puede anotar a una que pierde gente en silencio.

> **Si `/hq/sessions` dice que la tabla FALTA, el formulario está rechazando
> inscripciones.** Correr `supabase/migrations/20260814170000_session_registrations.sql`.

### Dónde ver quién se anotó

`/hq/sessions` (dentro del panel interno, protegido por `HQ_PASSWORD`) lista las
inscripciones leídas de Postgres, con botón para copiar todos los emails, y un
bloque de diagnóstico que dice en el momento: si la tabla existe, si
`RESEND_API_KEY` está cargada, cuál es el remitente efectivo, a qué casilla va
el aviso interno y si se le puede escribir o no al inscripto.

### El límite del remitente compartido (importante)

Hoy se envía desde `Blox Sessions <onboarding@resend.dev>`, el remitente
compartido de Resend. Tiene un límite duro, verificado contra la API:

> *You can only send testing emails to your own email address
> (getbloxapp@gmail.com). To send emails to other recipients, please verify a
> domain at resend.com/domains.*

Dos consecuencias:

1. **El aviso interno llega sólo a `getbloxapp@gmail.com`.** No a una cuenta
   personal. Si parece que "no llega nada", hay que mirar esa casilla.
2. **Quien se anota NO recibe confirmación.** El único mail que sale es el
   interno. Es la razón por la que la landing parecía muda.

**Cómo se levanta:** verificar `getblox.io` en resend.com/domains y setear
`SESSIONS_EMAIL_FROM` en Vercel (ej: `Blox Sessions <sessions@getblox.io>`).
Desde ese momento la confirmación al inscripto sale sola, sin tocar código:
el handler la envía cuando el remitente ya no es el compartido.
`SESSIONS_NOTIFICATION_EMAIL` cambia el destino del aviso interno.

El mail al inscripto es **best-effort a propósito**: si falla, se loguea y la
inscripción queda igual. Sólo el aviso interno es crítico — si Resend lo
rechaza, la API revierte el alta y devuelve error, así la UI nunca confirma
una inscripción que nadie recibió.

La clave única `(event_id, email_normalized)` impide que un mismo email se
registre dos veces en la misma Session. El email se normaliza en minúsculas.

Como las migraciones se aplican manualmente, el endpoint tiene un respaldo
temporal sobre `rate_limits`: si `session_registrations` todavía no existe,
mantiene la deduplicación durable y envía igualmente la notificación. Al aplicar
la migración, el alta pasa automáticamente a la tabla y suma el total exacto en
el asunto del email.

Todos los CTA de confirmación abren un único modal compartido con tres campos:
nombre, apellido y email. El adapter conserva una marca en `localStorage` sólo
para reconocer el estado en ese dispositivo; la fuente de verdad y la
deduplicación viven en Postgres.

### Errores del formulario

Cada error se muestra **debajo del input que lo provocó**, nunca como un cartel
suelto al final. `validateRegistration()` (en `lib/sessions/registration.ts`)
devuelve todos los errores juntos, así quien deja dos campos vacíos los ve
señalados a la vez y no de a uno por intento. Al corregir un campo su error
desaparece solo, sin esperar al próximo submit.

Los errores del servidor que pertenecen a un campo viajan etiquetados
(`{ error, field }`) y se pintan en el mismo lugar — por ejemplo el 409 de
email repetido cae bajo el campo Email. Lo que no pertenece a ningún campo
(sin conexión, servidor caído) va a un aviso general arriba del botón.

---

## Lo que queda pendiente de cargar

| Qué | Dónde | Estado |
|---|---|---|
| **Foto de KSC (baño de hielo)** | `public/sessions/session-recovery-01/ksc-recovery.jpg` | **ruta ya configurada** — falta subir el archivo |
| Dominio verificado en Resend | `SESSIONS_EMAIL_FROM` en Vercel | falta — sin esto el inscripto no recibe confirmación |
| Resto de las fotos | `public/sessions/session-recovery-01/` | falta — se dibuja la composición de marca |
| Logo de KSC | `featuredPartner.logo.src` | falta — se muestra el wordmark |
| Marcas del ecosistema | `partners.items` | nombres genéricos, listos para reemplazar |
| QR de escritorio | `registration.qr.src` | falta — se muestra el link + botón de copiar |
| Ubicación final | `venue.name` / `venue.address` | a confirmar |

Los slots de imagen toleran que el archivo todavía no exista: si la ruta
devuelve 404, `SessionMedia` cae en la composición de marca en vez de mostrar
un ícono de imagen rota. Por eso la ruta de la foto de KSC ya quedó apuntada —
subiendo el archivo con ese nombre exacto, la foto aparece sin tocar código.

El QR se genera con cualquier herramienta apuntando a
`registration.publicUrl` y se guarda como PNG cuadrado. Sirve para cartelería,
historias y WhatsApp; en mobile la landing **no** lo muestra (escanear un QR
desde el mismo teléfono es un paso de más).

---

## Lanzar la próxima edición

1. En `lib/sessions/events.ts`, copiar `SESSION_RECOVERY_01` con un `slug` nuevo.
2. Cambiar fecha, sede, público, partner, copy y `publicUrl`.
3. Agregarlo al array `SESSIONS`.

`generateStaticParams` levanta la ruta sola y la landing queda publicada en
`/sessions/<slug>`.
