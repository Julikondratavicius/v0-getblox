# marketing/ — pipeline de contenido

Sirve para una sola cosa: convertir **capturas del producto real** en piezas de
marca listas para subir a Instagram (feed, story, carrusel).

La regla que ordena todo esto: nunca se dibuja una UI parecida al producto. Si
la pantalla no se capturó corriendo, no va. Un mockup dibujado siempre se nota.

```
marketing/
├── componer.mjs          el compositor (Node, cero dependencias)
├── plantillas/post.html  la plantilla de marca — no se edita a mano
├── capturas/             capturas crudas del producto (entrada)
└── salida/               piezas compuestas: .html y .png (salida)
```

## Cómo se usa

Lo normal es pedirle a Claude Code:

```
/capturas dashboard coach mobile
```

y hace las tres partes: captura, compone y entrega los PNG.

## Cómo se usa a mano

**1. Poné la captura en `capturas/`.**

Viewports que importan, porque definen la nitidez del asset final:

| Pieza | Viewport | Por qué |
|---|---|---|
| Mobile para mockup | **430 × 932** | El marco de la plantilla mide 560px de ancho: a 390px la imagen se estira y se ve blanda |
| Web para mockup | **1280 × 800** | Encaja en el marco de navegador |

**2. Componé.**

```bash
node marketing/componer.mjs \
  --img capturas/dashboard-coach-mobile.png \
  --titulo "Sabés quién <em>faltó</em> hoy" \
  --kicker "Panel del coach" \
  --bajada "Sin planillas. Sin perseguir por WhatsApp." \
  --formato feed
```

Sale un HTML autocontenido en `salida/` (la imagen va embebida como data URI,
así que el archivo se abre en cualquier navegador y no depende de nada).

| Flag | Default | |
|---|---|---|
| `--img` | — | **obligatorio.** Ruta relativa a `marketing/` o absoluta |
| `--titulo` | — | **obligatorio.** Acepta `<em>palabra</em>` para pintar en menta |
| `--kicker` | vacío | Volanta chica arriba |
| `--bajada` | vacío | Una línea de apoyo |
| `--formato` | `feed` | `feed` 1080×1350 · `story` 1080×1920 · `cuadrado` 1080×1080 |
| `--dispositivo` | deducido | `telefono` · `web` · `ninguno` |
| `--url` | `app.getblox.io` | Texto de la barra del navegador (solo `web`) |
| `--pie` | `getblox.io` | Handle del pie |
| `--fondo` | `oscuro` | `oscuro` · `claro` |
| `--salida` | derivado del titular | Nombre del archivo |

**3. Exportá el PNG.**

El lienzo mide **exactamente** el tamaño final, así que el screenshot del
viewport ya es el asset: no hay que reescalar ni exportar nada. Abrí el HTML con
el viewport en el tamaño del formato y capturá.

## Reglas de copy

Esto es lo que separa una pieza que vende de un banner:

- **Español rioplatense**, igual que el producto.
- El titular habla del **problema del coach**, no de la feature.
  Mal: "Nuevo módulo de asistencia". Bien: "Sabés quién faltó hoy".
- Máximo ~7 palabras, y **una sola** palabra en `<em>`.
- Serio y directo. Sin rótulos-chiste, sin tono de agencia.
- Hablando de equipos: siempre **"atletas"**, neutro, nunca "jugadores".

## Antes de publicar

Las capturas salen del producto real, así que pueden traer **datos de atletas
reales**: nombres completos, teléfonos, DNI, emails. Revisá cada pieza antes de
subirla. Si hay datos personales identificables, tapalos o usá otra pantalla.

## Video

El pipeline no genera video. Para un Reel de "mirá lo rápido que es", se captura
el flujo paso por paso (tap 1, tap 2, tap 3), se compone cada frame con el mismo
titular numerando la salida (`-01`, `-02`, `-03`), y se arma en CapCut.

## Qué NO vive acá

`salida/` y `capturas/` son material de trabajo, no código: van ignoradas por
git. Si una pieza vale la pena guardarla, subila al drive de marketing.
