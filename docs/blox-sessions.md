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
Después del alta, la API espera dos envíos de Resend: el aviso operativo a la
casilla configurada y la confirmación al email que completó la persona. Si un
envío falla, la inscripción sigue existiendo y se ve en
[`/hq/sessions`](#dónde-ver-quién-se-anotó). `notified_at` queda en null cuando
el aviso operativo no fue aceptado por Resend.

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

### Configuración de correo

Por defecto, ambos correos salen desde
`Blox Sessions <noreply@getblox.io>`. `SESSIONS_EMAIL_FROM` permite cambiar el
remitente sin modificar el código y `SESSIONS_NOTIFICATION_EMAIL` define la
casilla que recibe cada nueva alta (por defecto `getbloxapp@gmail.com`).

El dominio del remitente tiene que estar verificado en la cuenta de Resend. Si
se configura el remitente compartido `onboarding@resend.dev`, el aviso sólo
puede llegar a la casilla dueña de esa cuenta y la confirmación al inscripto se
bloquea de forma explícita.

Los dos envíos son **best-effort a propósito**: si uno falla, se registra el
error y la inscripción queda guardada. La persona no pierde su lugar por un
problema temporal del proveedor de correo.

La clave única `(event_id, email_normalized)` impide que un mismo email se
registre dos veces en la misma Session. El email se normaliza en minúsculas; si
la persona repite el envío, se actualizan sus datos y se vuelven a intentar los
correos sin crear una fila duplicada.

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
(`{ error, field }`) y se pintan en el mismo lugar. Lo que no pertenece a
ningún campo (sin conexión, servidor caído) va a un aviso general arriba del
botón.

---

## Lo que queda pendiente de cargar

| Qué | Dónde | Estado |
|---|---|---|
| **Foto de KSC (baño de hielo)** | `public/sessions/session-recovery-01/ksc-recovery.jpg` | **ruta ya configurada** — falta subir el archivo |
| Dominio verificado en Resend | `noreply@getblox.io` | requerido para aviso y confirmación |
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
