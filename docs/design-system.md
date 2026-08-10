# Blox Design System v1.0

> Fuente de verdad de diseño para Figma, producto y desarrollo.
> Nadie diseña "a ojo": todo sale de tokens, componentes y reglas.
> Complementa `CLAUDE.md` (fuente de verdad de producto).

## Dirección madre

**Blox es una plataforma premium de performance y cuidado para clubes, coaches, staffs y atletas.**

La marca vive en la tensión entre:

```txt
Rendimiento + cuidado
Data + humanidad
Gestión + performance
Precisión + calma
```

El producto no tiene que parecer una app fitness genérica. Tiene que sentirse como un **sistema operativo deportivo premium**.

---

# 1. Brand Modes

Blox trabaja con dos modos visuales. No son dos marcas distintas. Son dos expresiones del mismo sistema.

## Blox Dark Mode

### Nombre interno

```txt
Blox Stealth Mode
```

### Rol

Modo principal de marca. Es la expresión más potente de Blox.

Se usa para:

* Landing.
* Dashboard premium.
* Performance.
* Métricas.
* Pulso del plantel.
* RPE.
* Próximo entrenamiento.
* Match day.
* Analytics.
* Mobile home.
* Visualizaciones importantes.

### Sensación

```txt
Premium
Oscuro
Inmersivo
Deportivo
Tecnológico
Preciso
Calmo
Memorable
```

### Principio visual

El fondo oscuro es el escenario.
El mint es la señal viva.
El blanco es foco.
Los neutros verdosos son estructura.

## Blox Light Mode

### Nombre interno

```txt
Blox Editorial Mode
```

### Rol

Modo operativo. Es la versión clara, usable y editorial del sistema.

Se usa para:

* Tablas.
* Formularios.
* Carga de datos.
* Rutinas.
* Plantillas.
* Ejercicios.
* Gestión administrativa.
* Edición intensa.
* Backoffice.
* Configuración.

### Sensación

```txt
Claro
Editorial
Premium SaaS
Ordenado
Profesional
Fácil de leer
Sobrio
```

### Principio visual

Light Mode no es una marca aparte.
Es la misma identidad Blox con más claridad, más aire y menos inmersión.

---

# 2. Figma Variable Architecture

En Figma se organiza en estas collections:

```txt
01. Primitive
02. Semantic / Light
03. Semantic / Dark
04. Component
05. Status
06. Data Visualization
07. Typography
08. Spacing
09. Radius
10. Elevation
11. Motion
```

Regla obligatoria:

```txt
Nunca usar HEX directo en componentes.
Todo componente debe usar semantic tokens o component tokens.
```

---

# 3. Primitive Color Tokens

Colores crudos de Blox. No se usan directamente en componentes salvo excepciones controladas.

## Brand primitives

| Token                         |       Hex | Uso base                            |
| ----------------------------- | --------: | ----------------------------------- |
| `primitive.blox.ink`          | `#0C0E0C` | Fondo dark principal / texto fuerte |
| `primitive.blox.black-green`  | `#07110B` | Fondo hero / fondos premium         |
| `primitive.blox.deep-surface` | `#111A14` | Superficies dark profundas          |
| `primitive.blox.surface`      | `#18251D` | Cards dark                          |
| `primitive.blox.forest.950`   | `#002500` | Acción principal light              |
| `primitive.blox.forest.800`   | `#004C15` | Hover / navegación / foco light     |
| `primitive.blox.forest.700`   | `#007633` | Éxito / disponible                  |
| `primitive.blox.forest.600`   | `#00A158` | Acento controlado                   |
| `primitive.blox.mint.500`     | `#5AE493` | Señal viva / CTA energético         |
| `primitive.blox.mint.300`     | `#90F8B4` | Mint claro / estados dark           |
| `primitive.blox.mint.100`     | `#CFFCDE` | Fondos suaves                       |
| `primitive.blox.mint.50`      | `#F4FEF7` | Background suave light              |

## Neutral primitives

> **v1.1 — los neutros dejaron de ser verdes.** La rampa original tenía tinte
> verde (`#667069`, `#8A928C`, `#E7EAE6`…). Ese verde en el *neutro* era lo que
> hacía leer la interfaz como vieja: el ojo lo registra como gris sucio, no como
> marca. La rampa nueva es acromática y con más contraste en los dos grises de
> texto. **El verde sigue siendo la marca, pero solo como acento y señal —
> nunca como neutro.**

| Token                   |       Hex | Uso base                       |
| ----------------------- | --------: | ------------------------------ |
| `primitive.neutral.950` | `#0A0A0A` | Texto primario light / negro   |
| `primitive.neutral.900` | `#171717` | Superficie elevada dark        |
| `primitive.neutral.800` | `#262626` | Bordes fuertes dark            |
| `primitive.neutral.700` | `#404040` | Texto bajo dark                |
| `primitive.neutral.600` | `#525252` | Texto secundario light         |
| `primitive.neutral.500` | `#737373` | Texto terciario light          |
| `primitive.neutral.400` | `#A3A3A3` | Texto deshabilitado            |
| `primitive.neutral.300` | `#D4D4D4` | Bordes fuertes light           |
| `primitive.neutral.200` | `#E5E5E5` | Bordes suaves light            |
| `primitive.neutral.100` | `#F5F5F5` | Fondo secundario light         |
| `primitive.neutral.50`  | `#FAFAFA` | Fondo app light                |
| `primitive.white`       | `#FFFFFF` | Superficie / texto inverso     |

Equivalencias con la rampa vieja, por si aparece un HEX suelto:

| Verdoso (v1.0) | Puro (v1.1) | Rol                |
| -------------- | ----------- | ------------------ |
| `#0C0E0C`      | `#0A0A0A`   | texto primario     |
| `#667069`      | `#525252`   | texto secundario   |
| `#8A928C`      | `#737373`   | texto terciario    |
| `#D9DED9`      | `#D4D4D4`   | borde default      |
| `#E7EAE6`      | `#E5E5E5`   | borde suave        |
| `#F3F5F2`      | `#F5F5F5`   | fondo secundario   |
| `#FAFBF8`      | `#FAFAFA`   | fondo app          |

## Semantic colors primitives

| Token                  |       Hex | Uso                   |
| ---------------------- | --------: | --------------------- |
| `primitive.red.500`    | `#EF4444` | Error / lesión fuerte |
| `primitive.red.700`    | `#B42318` | Texto lesión light    |
| `primitive.red.200`    | `#F5B5B0` | Texto lesión dark     |
| `primitive.orange.500` | `#F59E0B` | Warning               |
| `primitive.orange.700` | `#B76A00` | Recuperación light    |
| `primitive.orange.200` | `#F7D69A` | Recuperación dark     |
| `primitive.blue.600`   | `#0277A8` | Restricción light     |
| `primitive.blue.200`   | `#B8E1F2` | Restricción dark      |
| `primitive.purple.600` | `#6941C6` | Suspendido light      |
| `primitive.purple.200` | `#D6BBFB` | Suspendido dark       |

---

# 4. Light Mode Semantic Tokens

## Backgrounds

| Token                 |                    Value |
| --------------------- | -----------------------: |
| `bg.app`              |                `#FAFAFA` |
| `bg.surface`          |                `#FFFFFF` |
| `bg.surface.soft`     |                `#F4FEF7` |
| `bg.surface.brand`    |                `#CFFCDE` |
| `bg.surface.elevated` |                `#FFFFFF` |
| `bg.surface.hover`    |                `#F4FEF7` |
| `bg.overlay`          | `rgba(12, 14, 12, 0.56)` |

## Text

| Token            |     Value |
| ---------------- | --------: |
| `text.primary`   | `#0A0A0A` |
| `text.secondary` | `#525252` |
| `text.tertiary`  | `#737373` |
| `text.disabled`  | `#A3A3A3` |
| `text.inverse`   | `#FFFFFF` |
| `text.brand`     | `#004C15` |
| `text.live`      | `#007633` |
| `text.danger`    | `#B42318` |
| `text.warning`   | `#B76A00` |

## Borders

| Token            |     Value |
| ---------------- | --------: |
| `border.subtle`  | `#E5E5E5` |
| `border.default` | `#D4D4D4` |
| `border.strong`  | `#A3A3A3` |
| `border.focus`   | `#004C15` |
| `border.brand`   | `#CFFCDE` |
| `border.danger`  | `#F5B5B0` |

## Actions

| Token                       |         Value |
| --------------------------- | ------------: |
| `action.primary.bg`         |     `#002500` |
| `action.primary.bg.hover`   |     `#004C15` |
| `action.primary.bg.pressed` |     `#001A00` |
| `action.primary.text`       |     `#FFFFFF` |
| `action.secondary.bg`       |     `#FFFFFF` |
| `action.secondary.bg.hover` |     `#F4FEF7` |
| `action.secondary.border`   |     `#E7EAE6` |
| `action.secondary.text`     |     `#0C0E0C` |
| `action.ghost.bg`           | `transparent` |
| `action.ghost.bg.hover`     |     `#F4FEF7` |
| `action.ghost.text`         |     `#004C15` |
| `action.energetic.bg`       |     `#5AE493` |
| `action.energetic.bg.hover` |     `#90F8B4` |
| `action.energetic.text`     |     `#0C0E0C` |
| `action.disabled.bg`        |     `#D9DED9` |
| `action.disabled.text`      |     `#8A928C` |

### Regla Light

El CTA principal general en Light Mode es **forest oscuro**, no mint.
El mint se usa para momentos especiales: progreso, entrenamiento, confirmación positiva o highlight de performance.

---

# 5. Dark Mode Semantic Tokens

## Backgrounds

| Token                 |                    Value |
| --------------------- | -----------------------: |
| `bg.app`              |                `#0C0E0C` |
| `bg.hero`             |                `#07110B` |
| `bg.surface`          |                `#111A14` |
| `bg.surface.soft`     |                `#171A18` |
| `bg.surface.elevated` |                `#18251D` |
| `bg.surface.hover`    | `rgba(255,255,255,0.04)` |
| `bg.surface.active`   |  `rgba(90,228,147,0.12)` |
| `bg.overlay`          |       `rgba(0,0,0,0.72)` |
| `bg.glow.mint`        |  `rgba(90,228,147,0.24)` |

## Text

| Token            |     Value |
| ---------------- | --------: |
| `text.primary`   | `#FFFFFF` |
| `text.secondary` | `#AEB5AF` |
| `text.tertiary`  | `#667069` |
| `text.disabled`  | `#454D47` |
| `text.inverse`   | `#0C0E0C` |
| `text.brand`     | `#5AE493` |
| `text.live`      | `#5AE493` |
| `text.danger`    | `#F5B5B0` |
| `text.warning`   | `#F7D69A` |

## Borders

| Token            |                    Value |
| ---------------- | -----------------------: |
| `border.subtle`  | `rgba(255,255,255,0.08)` |
| `border.default` | `rgba(255,255,255,0.12)` |
| `border.strong`  |                `#303631` |
| `border.focus`   |                `#5AE493` |
| `border.brand`   |  `rgba(90,228,147,0.24)` |
| `border.danger`  | `rgba(245,181,176,0.24)` |

## Actions

| Token                       |                    Value |
| --------------------------- | -----------------------: |
| `action.primary.bg`         |                `#FFFFFF` |
| `action.primary.bg.hover`   |                `#F4FEF7` |
| `action.primary.bg.pressed` |                `#D9DED9` |
| `action.primary.text`       |                `#0C0E0C` |
| `action.secondary.bg`       |            `transparent` |
| `action.secondary.bg.hover` | `rgba(255,255,255,0.04)` |
| `action.secondary.border`   | `rgba(255,255,255,0.16)` |
| `action.secondary.text`     |                `#FFFFFF` |
| `action.ghost.bg`           |            `transparent` |
| `action.ghost.bg.hover`     |  `rgba(90,228,147,0.10)` |
| `action.ghost.text`         |                `#5AE493` |
| `action.energetic.bg`       |                `#5AE493` |
| `action.energetic.bg.hover` |                `#90F8B4` |
| `action.energetic.text`     |                `#0C0E0C` |
| `action.disabled.bg`        |                `#303631` |
| `action.disabled.text`      |                `#667069` |

### Regla Dark

En Dark Mode, el forest oscuro no debe usarse como CTA principal porque se pierde contra el fondo.
Los botones principales son:

```txt
Blanco = acción estructural
Mint = acción energética / performance
```

---

# 6. Status Tokens

## Light Mode

| Estado          |        BG |      Text |    Border |
| --------------- | --------: | --------: | --------: |
| Disponible      | `#E8F8EF` | `#007633` | `#BCECCF` |
| Con restricción | `#E8F5FB` | `#0277A8` | `#B8E1F2` |
| Lesionado       | `#FDECEC` | `#B42318` | `#F5B5B0` |
| Recuperación    | `#FFF4DE` | `#B76A00` | `#F7D69A` |
| Suspendido      | `#F1ECFF` | `#6941C6` | `#D6BBFB` |
| Ausente         | `#F2F4F3` | `#667069` | `#D9DED9` |
| No seleccionado | `#F7F8F6` | `#8A928C` | `#E7EAE6` |

## Dark Mode

| Estado          |                       BG |      Text |                   Border |
| --------------- | -----------------------: | --------: | -----------------------: |
| Disponible      |  `rgba(90,228,147,0.12)` | `#90F8B4` |  `rgba(90,228,147,0.24)` |
| Con restricción |   `rgba(2,119,168,0.16)` | `#B8E1F2` | `rgba(184,225,242,0.24)` |
| Lesionado       |   `rgba(180,35,24,0.15)` | `#F5B5B0` | `rgba(245,181,176,0.24)` |
| Recuperación    |   `rgba(183,106,0,0.16)` | `#F7D69A` | `rgba(247,214,154,0.24)` |
| Suspendido      |  `rgba(105,65,198,0.16)` | `#D6BBFB` | `rgba(214,187,251,0.24)` |
| Ausente         | `rgba(255,255,255,0.06)` | `#AEB5AF` | `rgba(255,255,255,0.10)` |
| No seleccionado | `rgba(255,255,255,0.04)` | `#667069` | `rgba(255,255,255,0.08)` |

---

# 7. Data Visualization Tokens

## Light Mode

| Token                    |                   Value |
| ------------------------ | ----------------------: |
| `data.chart.line`        |               `#007633` |
| `data.chart.line.strong` |               `#004C15` |
| `data.chart.fill`        | `rgba(90,228,147,0.16)` |
| `data.chart.grid`        |               `#E7EAE6` |
| `data.chart.axis`        |               `#8A928C` |
| `data.point.default`     |               `#007633` |
| `data.point.live`        |               `#00A158` |
| `data.point.warning`     |               `#F59E0B` |
| `data.point.danger`      |               `#EF4444` |
| `data.ring.track`        |               `#E7EAE6` |
| `data.ring.fill`         |               `#007633` |

## Dark Mode

| Token                    |                                                        Value |
| ------------------------ | -----------------------------------------------------------: |
| `data.chart.line`        |                                                    `#5AE493` |
| `data.chart.line.strong` |                                                    `#90F8B4` |
| `data.chart.fill`        | `linear-gradient(rgba(90,228,147,0.22), rgba(90,228,147,0))` |
| `data.chart.grid`        |                                     `rgba(255,255,255,0.08)` |
| `data.chart.axis`        |                                                    `#667069` |
| `data.point.default`     |                                                    `#5AE493` |
| `data.point.live`        |                                                    `#90F8B4` |
| `data.point.warning`     |                                                    `#FFD166` |
| `data.point.danger`      |                                                    `#F97066` |
| `data.ring.track`        |                                                    `#303631` |
| `data.ring.fill`         |                                                    `#5AE493` |

### Regla Data

Los gráficos no deben ser decorativos. Deben comunicar señales.

```txt
Verde/mint = señal viva
Amarillo = atención
Rojo = riesgo
Gris = contexto
```

---

# 8. Typography Tokens

Tipografía recomendada:

```txt
Primary font: DM Sans
Fallback: Inter, system-ui, sans-serif
```

## Desktop

| Token        | Size | Line Height | Weight | Uso              |
| ------------ | ---: | ----------: | -----: | ---------------- |
| `display.lg` |   72 |          78 |    700 | Landing hero     |
| `display.md` |   56 |          62 |    700 | Headers premium  |
| `display.sm` |   44 |          50 |    700 | Dashboard hero   |
| `heading.h1` |   32 |          40 |    700 | Título de página |
| `heading.h2` |   24 |          32 |    700 | Secciones        |
| `heading.h3` |   20 |          28 |    700 | Card title       |
| `body.lg`    |   18 |          28 |    500 | Descripción hero |
| `body.md`    |   16 |          24 |    500 | Body principal   |
| `body.sm`    |   14 |          20 |    500 | Tablas, metadata |
| `label.md`   |   13 |          18 |    700 | Labels           |
| `label.sm`   |   12 |          16 |    700 | Badges           |
| `caption`    |   11 |          14 |    600 | Microcopy        |

## Mobile

| Token            | Size | Line Height | Weight | Uso                |
| ---------------- | ---: | ----------: | -----: | ------------------ |
| `mobile.display` |   44 |          48 |    700 | Nombre / home      |
| `mobile.h1`      |   32 |          38 |    700 | Pantalla principal |
| `mobile.h2`      |   24 |          30 |    700 | Cards grandes      |
| `mobile.h3`      |   18 |          24 |    700 | Card title         |
| `mobile.body`    |   16 |          24 |    500 | Texto principal    |
| `mobile.body.sm` |   14 |          20 |    500 | Metadata           |
| `mobile.label`   |   12 |          16 |    700 | Badges / tabs      |
| `mobile.caption` |   11 |          14 |    600 | Microcopy          |

## Reglas tipográficas

1. Usar bold para foco, no para todo.
2. El uppercase se reserva para labels cortos.
3. No usar letter spacing excesivo en textos largos.
4. En mobile, evitar todo en mayúsculas salvo badges.
5. Los números de métricas pueden tener más peso visual que los títulos.

---

# 9. Spacing Tokens

Base grid: `4px`

| Token      |  Value |
| ---------- | -----: |
| `space.0`  |  `0px` |
| `space.1`  |  `4px` |
| `space.2`  |  `8px` |
| `space.3`  | `12px` |
| `space.4`  | `16px` |
| `space.5`  | `20px` |
| `space.6`  | `24px` |
| `space.8`  | `32px` |
| `space.10` | `40px` |
| `space.12` | `48px` |
| `space.16` | `64px` |
| `space.20` | `80px` |
| `space.24` | `96px` |

## Layout spacing

| Token                   |  Value | Uso                      |
| ----------------------- | -----: | ------------------------ |
| `layout.page.desktop.x` | `32px` | Padding lateral desktop  |
| `layout.page.desktop.y` | `32px` | Padding vertical desktop |
| `layout.page.mobile.x`  | `24px` | Padding lateral mobile   |
| `layout.page.mobile.y`  | `24px` | Padding vertical mobile  |
| `layout.section.gap`    | `32px` | Separación secciones     |
| `layout.card.gap`       | `16px` | Separación entre cards   |
| `layout.form.gap`       | `20px` | Separación fields        |

---

# 10. Radius Tokens

| Token         |   Value | Uso                      |
| ------------- | ------: | ------------------------ |
| `radius.none` |   `0px` | Sin radio                |
| `radius.xs`   |   `6px` | Micro pills              |
| `radius.sm`   |   `8px` | Badges                   |
| `radius.md`   |  `12px` | Inputs chicos            |
| `radius.lg`   |  `16px` | Botones / cards pequeñas |
| `radius.xl`   |  `20px` | Cards                    |
| `radius.2xl`  |  `24px` | Modales / cards premium  |
| `radius.3xl`  |  `32px` | Mobile sheets            |
| `radius.full` | `999px` | Pills / avatares         |

## Regla

El producto debe sentirse redondeado, pero no infantil.

```txt
Cards principales: 20px
Modales: 24px
Inputs: 14px / 16px
Botones: 14px / 16px / full
```

---

# 11. Elevation Tokens

## Light Mode

| Token         | Value                             | Uso               |
| ------------- | --------------------------------- | ----------------- |
| `shadow.none` | none                              | Default           |
| `shadow.sm`   | `0 1px 2px rgba(12,14,12,0.04)`   | Inputs / buttons  |
| `shadow.md`   | `0 8px 24px rgba(12,14,12,0.08)`  | Dropdowns         |
| `shadow.lg`   | `0 24px 64px rgba(12,14,12,0.12)` | Modales           |
| `shadow.glow` | `0 0 40px rgba(90,228,147,0.16)`  | Highlight puntual |

## Dark Mode

En Dark Mode no se usan sombras negras para separar estructura.

| Token            | Value                            | Uso             |
| ---------------- | -------------------------------- | --------------- |
| `shadow.none`    | none                             | Default         |
| `shadow.glow.sm` | `0 0 24px rgba(90,228,147,0.12)` | Estados activos |
| `shadow.glow.md` | `0 0 48px rgba(90,228,147,0.18)` | Cards premium   |
| `shadow.glow.lg` | `0 0 96px rgba(90,228,147,0.22)` | Hero / landing  |

### Regla Dark

```txt
Elevación = superficie más clara + borde translúcido + glow puntual.
No usar sombras negras pesadas.
```

---

# 12. Component Tokens

## Button

### Sizes

| Token                | Height | Padding X |  Radius |
| -------------------- | -----: | --------: | ------: |
| `button.sm`          | `36px` |    `14px` |  `12px` |
| `button.md`          | `44px` |    `18px` |  `14px` |
| `button.lg`          | `52px` |    `24px` |  `16px` |
| `button.xl`          | `56px` |    `28px` | `999px` |
| `button.mobile`      | `56px` |    `24px` |  `18px` |
| `button.icon.sm`     | `36px` |     `0px` |  `12px` |
| `button.icon.md`     | `44px` |     `0px` |  `14px` |
| `button.icon.mobile` | `48px` |     `0px` |  `16px` |

### Variants

```txt
button.primary
button.secondary
button.ghost
button.energetic
button.destructive
button.icon
```

### Reglas

1. Cada pantalla debe tener una acción primaria clara.
2. No mostrar 4 botones con la misma jerarquía.
3. En cards, máximo 1 acción principal visible.
4. Acciones destructivas siempre separadas visualmente.
5. Mobile CTA principal full width cuando es acción de flujo.

## Card

### Base card

| Token          |     Light |                     Dark |
| -------------- | --------: | -----------------------: |
| `card.bg`      | `#FFFFFF` |                `#111A14` |
| `card.border`  | `#E7EAE6` | `rgba(255,255,255,0.08)` |
| `card.radius`  |    `20px` |                   `20px` |
| `card.padding` |    `24px` |                   `24px` |
| `card.shadow`  |    `none` |                   `none` |

### Card variants

```txt
card.default
card.metric
card.performance
card.event
card.match
card.training
card.empty
card.interactive
```

### Reglas

1. Cards no deben competir entre sí.
2. Las cards de datos tienen número dominante.
3. Las cards de acción tienen CTA claro.
4. Las cards dark pueden tener glow solo si son protagonistas.
5. Nunca usar fondos semánticos intensos en cards completas.

## Input

| Token                 |  Value |
| --------------------- | -----: |
| `input.height.sm`     | `40px` |
| `input.height.md`     | `48px` |
| `input.height.mobile` | `52px` |
| `input.radius`        | `14px` |
| `input.padding.x`     | `16px` |
| `input.gap`           |  `8px` |

### Light

```txt
input.bg: #FFFFFF
input.border: #E7EAE6
input.text: #0C0E0C
input.placeholder: #AEB5AF
input.focus.border: #004C15
input.focus.ring: rgba(0,76,21,0.12)
```

### Dark

```txt
input.bg: #111A14
input.border: rgba(255,255,255,0.10)
input.text: #FFFFFF
input.placeholder: #667069
input.focus.border: #5AE493
input.focus.ring: rgba(90,228,147,0.18)
```

## Modal

| Token           |                 Light |                     Dark |
| --------------- | --------------------: | -----------------------: |
| `modal.bg`      |             `#FFFFFF` |                `#111A14` |
| `modal.border`  |             `#E7EAE6` | `rgba(255,255,255,0.10)` |
| `modal.radius`  |                `24px` |                   `24px` |
| `modal.padding` |                `32px` |                   `32px` |
| `modal.overlay` | `rgba(12,14,12,0.56)` |       `rgba(0,0,0,0.72)` |

### Reglas

1. Modal debe tener una sola acción primaria.
2. El botón destructivo no debe ser el único CTA sin confirmación.
3. El contenido debe respirar.
4. En mobile, usar bottom sheet para formularios cortos.

## Sidebar

### Light

```txt
sidebar.bg: #FFFFFF
sidebar.border: #E7EAE6
sidebar.item.active.bg: #002500
sidebar.item.active.text: #FFFFFF
sidebar.item.inactive.text: #667069
sidebar.item.hover.bg: #F4FEF7
sidebar.item.radius: 16px
sidebar.item.height: 52px
```

### Dark

```txt
sidebar.bg: #0C0E0C
sidebar.border: rgba(255,255,255,0.08)
sidebar.item.active.bg: rgba(90,228,147,0.12)
sidebar.item.active.text: #5AE493
sidebar.item.active.border: rgba(90,228,147,0.24)
sidebar.item.inactive.text: #AEB5AF
sidebar.item.hover.bg: rgba(255,255,255,0.04)
sidebar.item.radius: 16px
sidebar.item.height: 52px
```

### Regla

Light usa navegación activa sólida.
Dark usa navegación activa luminosa y translúcida.

## Badge / Pill

| Token             |      Value |
| ----------------- | ---------: |
| `badge.height.sm` |     `24px` |
| `badge.height.md` |     `28px` |
| `badge.radius`    |    `999px` |
| `badge.padding.x` |     `10px` |
| `badge.font`      | `label.sm` |

### Variants

```txt
badge.brand
badge.status
badge.metadata
badge.category
badge.live
```

### Reglas

1. Status badge usa status tokens.
2. Metadata badge usa neutros.
3. Brand badge usa mint/forest.
4. No inventar colores por categoría sin token.

## Table

### Light

```txt
table.bg: #FFFFFF
table.header.bg: #FAFBF8
table.row.border: #E7EAE6
table.row.hover: #F4FEF7
table.text.primary: #0C0E0C
table.text.secondary: #667069
```

### Dark

```txt
table.bg: #111A14
table.header.bg: #171A18
table.row.border: rgba(255,255,255,0.08)
table.row.hover: rgba(255,255,255,0.04)
table.text.primary: #FFFFFF
table.text.secondary: #AEB5AF
```

### Reglas

1. No usar líneas verticales.
2. Reducir ruido visual.
3. Hover suave.
4. Badges dentro de tabla deben ser pequeños.
5. Acciones secundarias al final, preferentemente en menú.

## Bottom Navigation Mobile

### Light

```txt
bottomNav.bg: #FFFFFF
bottomNav.border: #E7EAE6
bottomNav.active.bg: #F4FEF7
bottomNav.active.text: #007633
bottomNav.inactive.text: #8A928C
bottomNav.radius: 28px
```

### Dark

```txt
bottomNav.bg: #111A14
bottomNav.border: rgba(255,255,255,0.08)
bottomNav.active.bg: rgba(90,228,147,0.12)
bottomNav.active.text: #5AE493
bottomNav.inactive.text: #AEB5AF
bottomNav.radius: 28px
```

---

# 13. Product Components

## Match Card

Para partidos, convocatorias y match day.

### Light

```txt
matchCard.bg: #FFFFFF
matchCard.border: #E7EAE6
matchCard.accent: #002500
matchCard.text.primary: #0C0E0C
matchCard.text.secondary: #667069
```

### Dark

```txt
matchCard.bg: #111A14
matchCard.border: rgba(90,228,147,0.18)
matchCard.accent: #5AE493
matchCard.glow: rgba(90,228,147,0.16)
matchCard.text.primary: #FFFFFF
matchCard.text.secondary: #AEB5AF
```

## Training Card

Próximo entrenamiento, rutina activa, sesión del día.

### Light

```txt
trainingCard.bg: #FFFFFF
trainingCard.header.bg: #002500
trainingCard.header.text: #FFFFFF
trainingCard.accent: #5AE493
```

### Dark

```txt
trainingCard.bg: #111A14
trainingCard.header.bg: #07110B
trainingCard.border: rgba(90,228,147,0.18)
trainingCard.accent: #5AE493
trainingCard.text.primary: #FFFFFF
```

## RPE Chart

### Light

```txt
rpe.bg: #FFFFFF
rpe.line: #007633
rpe.fill: rgba(90,228,147,0.16)
rpe.grid: #E7EAE6
rpe.axis: #8A928C
rpe.avg.badge.bg: #FFF4DE
rpe.avg.badge.text: #B76A00
```

### Dark

```txt
rpe.bg: #111A14
rpe.line: #5AE493
rpe.fill: linear-gradient(rgba(90,228,147,0.22), rgba(90,228,147,0))
rpe.grid: rgba(255,255,255,0.08)
rpe.axis: #667069
rpe.avg.badge.bg: rgba(245,158,11,0.14)
rpe.avg.badge.text: #F7D69A
```

## Player Status Card

```txt
playerStatus.avatar.size: 44px
playerStatus.card.radius: 20px
playerStatus.badge.radius: 999px
playerStatus.primaryAction: Ver perfil
playerStatus.secondaryActions: menú contextual
```

### Regla

El estado del jugador no debe pintar toda la fila.
Debe aparecer como badge o acento pequeño.

## Feedback Modal

Debe sentirse parte del sistema, no una pantalla aislada.

```txt
feedback.category.selected = action.primary.bg
feedback.upload.border = border.subtle
feedback.submit = action.primary.bg
```

En mobile puede usar bottom sheet con `radius.3xl`.

---

# 14. Iconography

Icon set recomendado: **Phosphor Icons**. Alternativa: **Lucide**. No mezclar ambas familias en producción.

## Tokens

| Token                 |    Value |
| --------------------- | -------: |
| `icon.size.xs`        |   `14px` |
| `icon.size.sm`        |   `16px` |
| `icon.size.md`        |   `20px` |
| `icon.size.lg`        |   `24px` |
| `icon.size.xl`        |   `32px` |
| `icon.stroke.default` | `1.75px` |
| `icon.stroke.mobile`  |    `2px` |

## Reglas

1. Íconos default usan `text.secondary`.
2. Íconos activos usan `text.brand`.
3. Íconos dentro de CTA usan color del botón.
4. No usar emojis en componentes core.
5. Emoji permitido solo en contenido editorial o mensajes humanos, no en navegación ni acciones principales.

---

# 15. Motion Tokens

| Token                    |                        Value | Uso                |
| ------------------------ | ---------------------------: | ------------------ |
| `motion.duration.fast`   |                      `120ms` | Hover              |
| `motion.duration.base`   |                      `180ms` | Botones / inputs   |
| `motion.duration.slow`   |                      `240ms` | Modales / dropdown |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` | General            |
| `motion.easing.exit`     | `cubic-bezier(0.4, 0, 1, 1)` | Salida             |
| `motion.easing.enter`    | `cubic-bezier(0, 0, 0.2, 1)` | Entrada            |

## Reglas

1. La UI debe sentirse rápida, no animada de más.
2. El glow puede aparecer suavemente en estados live.
3. Nada de rebotes exagerados.
4. Motion debe reforzar precisión.

---

# 16. Do / Don't

## Do

```txt
Usar mint como señal viva.
Usar fondos oscuros profundos en brand surfaces.
Usar off-white en Light Mode.
Usar semántica para estados.
Usar cards limpias con aire.
Usar números grandes para métricas.
Usar una acción primaria clara por pantalla.
```

## Don't

```txt
No usar muchos verdes distintos.
No usar HEX directos.
No usar emojis en UI core.
No usar sombras negras en Dark Mode.
No pintar cards enteras con colores de estado.
No mezclar estilos de íconos.
No usar CTAs mint en todas partes.
No hacer que Light Mode parezca otra marca.
No convertir Blox en una app fitness genérica.
```

---

# 17. Implementation Notes para Figma

## Naming recomendado

Usar `/` para jerarquía:

```txt
bg/app
bg/surface
text/primary
action/primary/bg
status/available/bg
data/chart/line
card/default/bg
button/primary/bg
```

## Modes

Crear dos modes dentro de Semantic:

```txt
Light
Dark
```

Mismo nombre de token, distinto valor. Ejemplo:

```txt
bg/app
Light = #FAFBF8
Dark = #0C0E0C
```

Esto permite cambiar toda la UI sin reemplazar componentes.

---

# 18. Implementation Notes para código

Estructura sugerida:

```css
:root {
  --bg-app: #FAFBF8;
  --bg-surface: #FFFFFF;
  --text-primary: #0C0E0C;
  --text-secondary: #667069;
  --action-primary-bg: #002500;
  --action-primary-text: #FFFFFF;
}
[data-theme="dark"] {
  --bg-app: #0C0E0C;
  --bg-surface: #111A14;
  --text-primary: #FFFFFF;
  --text-secondary: #AEB5AF;
  --action-primary-bg: #FFFFFF;
  --action-primary-text: #0C0E0C;
}
```

Regla:

```txt
Los componentes consumen variables semánticas.
Nunca consumen primitives directamente.
```

---

# 19. Prioridad de aplicación

## Fase 1 — Fundaciones

```txt
Primitive colors
Semantic Light/Dark
Typography
Spacing
Radius
Elevation
Iconography
Status
```

## Fase 2 — Componentes base

```txt
Button
Input
Card
Badge
Modal
Sidebar
Table
Tabs
Dropdown
Bottom Nav
```

## Fase 3 — Componentes Blox

```txt
Match Card
Training Card
RPE Chart
Player Status Card
Squad Summary
Routine Block
Event Card
Feedback Modal
Metric Card
```

## Fase 4 — Pantallas

```txt
Login
Dashboard
Plantel
Calendario
Rutinas
Editor de rutina
Ejercicios
Mobile Home
Mobile Plan
Mobile Session
Mobile Profile
```

---

# 20. Regla final del sistema

Cada nueva decisión visual debe responder esta pregunta:

```txt
¿Esto hace que Blox se sienta más premium, más claro y más orientado al cuidado del rendimiento?
```

Si la respuesta es no, no entra al sistema.

---

# Definición cerrada

```txt
Blox es dark-first en marca.
Blox es light-capable en operación.
El mint es señal viva.
El forest es estructura.
El blanco es foco.
Los neutros son aire.
Los estados son semánticos.
Los componentes mandan.
Los HEX sueltos desaparecen.
```
