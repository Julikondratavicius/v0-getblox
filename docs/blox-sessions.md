# Blox Sessions

Sistema de landings para las experiencias presenciales de Blox.
La primera edición es **Session Recovery 01 — KSC × Blox**, en el Club Los Caranchos.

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
lib/sessions/registration.ts   Inscripción: estados, adapter y deep link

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
  session-manifesto.tsx        Plate claro, tipografía grande
  session-experiences.tsx      Las cuatro estaciones de la mañana
  session-intelligence.tsx     Señales que se dibujan y resuelven en contexto
  session-featured-partner.tsx Partner principal de recovery (KSC)
  session-partners.tsx         Ecosistema de marcas
  session-details.tsx          Plate claro con la información del evento
  session-registration.tsx     Inscripción (el único componente con estado real)
  session-faq.tsx              Acordeón nativo, sin JavaScript
  session-final-cta.tsx        Cierre
  session-footer.tsx           Marca y coordenadas
  session-sticky-cta.tsx       CTA fijo de mobile
  ui/                          Section, eyebrow, CTA, slot de imagen, wordmark
```

El scope visual (`.blox-session`, `.session-plate`, `.session-card`) está en
`app/globals.css`, sobre la paleta de marca que ya existía. No agrega colores
nuevos ni repinta nada fuera de la landing.

---

## Ritmo visual

El lienzo es casi-negro y se corta dos veces con plates sólidos, para que la
página no sea una sola mancha oscura:

| Sección | Fondo |
|---|---|
| Hero | negro + foto |
| Manifiesto | **papel** `#F4FEF7` |
| Experiencias · Intelligence · KSC · Partners | negro |
| Información del evento | **papel** `#F4FEF7` |
| Inscripción | **verde profundo** `#002500` |
| FAQ · Cierre | negro |

---

## Cómo cargar las fotos

Todos los slots de imagen aceptan `{ src, alt }`. Mientras `src` sea `null`, el
componente dibuja una composición abstracta de marca — nunca un recuadro gris ni
un rótulo de "placeholder". Cargar una foto es una línea en `events.ts`:

```ts
hero: {
  media: { src: '/sessions/recovery-01/hero.jpg', alt: 'Plantel entrando en calor' },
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

Hoy la landing corre con `createLocalAdapter()`: la reserva se guarda en el
dispositivo, sin backend y sin costo. La UI **no habla con Supabase** — habla con
un adapter. Ese es el punto de integración.

### Los dos caminos

```
registration.bloxEventId = null   (hoy)
  → el CTA abre el formulario de reserva: nombre, apellido, WhatsApp o email

registration.bloxEventId = '<uuid del evento>'
  → todos los CTA de la página apuntan a /e/<uuid>
  → ese embudo ya existe: resuelve la identidad del jugador, pide login y lo
    deja respondiendo disponible / disponible con restricción / no disponible
  → la reserva queda como camino secundario ("todavía no tengo cuenta en Blox")
```

### Para conectarlo

1. Cargar la Session como evento del club en el calendario de Los Caranchos.
2. Pegar su uuid en `registration.bloxEventId` en `lib/sessions/events.ts`.

No hay que tocar ningún componente: `buildEventDeepLink()` decide y los cuatro
CTA de la página leen de ahí.

### Si además se quiere persistir la reserva de los no registrados

Escribir un adapter que implemente `SessionRegistrationAdapter` (dos métodos:
`getStatus` y `reserve`), pegándole a un route handler propio, y usarlo en lugar
de `createLocalAdapter()` en `session-registration.tsx`. Ahí conviene sumar el
honeypot que ya usa el resto de la web (`components/landing-honeypot-input.tsx`)
y el rate limit de `lib/security`.

---

## Lo que queda pendiente de cargar

| Qué | Dónde | Estado |
|---|---|---|
| Fotos reales del club | `public/sessions/session-recovery-01/` | falta — se dibuja la composición de marca |
| Logo de KSC | `featuredPartner.logo.src` | falta — se muestra el wordmark |
| Marcas del ecosistema | `partners.items` | nombres genéricos, listos para reemplazar |
| QR de escritorio | `registration.qr.src` | falta — se muestra el link + botón de copiar |
| Dirección del club | `venue.address` | opcional, mejora el structured data |
| Evento en Blox | `registration.bloxEventId` | falta — ver arriba |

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
