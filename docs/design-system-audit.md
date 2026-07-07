# Blox — Auditoría de cumplimiento del Design System v1.0

> Estado del producto (app de atletas + admines) frente a `docs/design-system.md`.
> Objetivo: mapear TODO lo que no coincide, para atacarlo con criterio y dejar de construir "a ojo".
> Fecha de relevamiento: 2026-07-07. Evidencia por `grep` sobre `components/`.

> **Estado:** Fases 0–2 + kill list de emojis — **HECHO y verificado** (2026-07-07): tokens del DS, DM Sans en todo, barrido de paleta (1.637 hex), migración Lucide→Tabler (85 archivos), emojis de UI core eliminados. Falta Fase 3 (componentes/radios). Ver "Progreso" al final.

## TL;DR — la brecha en una imagen

El producto **funciona pero no se siente premium** porque conviven **cuatro sistemas de tokens que no hablan entre sí**, la iconografía está **mayoritariamente en Lucide** (el DS/founder pide **Tabler**), hay **~1.800 HEX hardcodeados** y los colores de estado usan **paleta Tailwind genérica** en vez de los status tokens de Blox. La web nueva (Teams) sí está alineada; el producto quedó atrás.

| Eje | Estado hoy | Target DS | Severidad |
|-----|-----------|-----------|-----------|
| Iconografía | ~~Lucide en 130~~ → **Tabler** en producto (85 archivos migrados), emojis UI core eliminados | Tabler única, sin emojis salvo Pulse | ✅ Resuelto (Fase 1) |
| Tokens de color | Capa semántica DS única agregada (Light/Dark) sobre los namespaces viejos | 1 capa semántica Light/Dark | ✅ Base (Fase 0) |
| Paleta base | ~~Cálidos~~ → **verde-fríos** del DS (1.637 hex migrados en producto) | Neutros verde-fríos (#0C0E0C, #667069, #E7EAE6) | ✅ Resuelto (Fase 2) |
| Colores de estado (club) | ~~Tailwind genérico~~ → **Status tokens DS §6** + Tabler | Status tokens Blox (§6 DS) | ✅ Club listo · resto en Fase 3 |
| CTA principal (light) | `#123528` (verde azulado claro) | Forest `#002500` / hover `#004C15` | 🟠 Media |
| Mint / energético | `#5AE493` | `#5AE493` | 🟢 OK |
| Tipografía | ~~Satoshi en todo el producto (inline)~~ → **DM Sans everywhere** ✅ | DM Sans everywhere (fallback Inter) | ✅ Resuelto (Fase 0) |
| Radios / espaciado | Mayormente Tailwind, algo de arbitrario | Escala de tokens del DS | 🟡 Baja |

---

## Eje 1 — Iconografía y emojis 🔴

### 1.1 Familia de íconos: hay que unificar en Tabler

- **`lucide-react`: 130 archivos.** Es la familia dominante hoy (admines, club, UI de shadcn, web legacy).
- **`@tabler/icons-react`: 8 archivos**, todos en `components/client-app` (app del atleta), vía el wrapper `app-icons.tsx`.

El DS v1.0 dice "Phosphor (o Lucide), no mezclar". **El founder overridea eso: la familia única es Tabler.** Por lo tanto:

- Migrar los 130 archivos Lucide → Tabler.
- Extender el patrón de `components/client-app/app-icons.tsx` (fuente única, clasificación semántica) a un wrapper compartido para admines.
- Los `components/ui/*` (shadcn) importan Lucide internamente (chevrons, checks). Decidir: (a) parchear los que se ven, o (b) reemplazar por Tabler en un fork de esos componentes. Recomendado: solo los íconos visibles en superficies core, no reescribir todo shadcn de una.

> Nota: `app-icons.tsx` ya es un modelo a seguir — outline-rounded, `stroke={1.75}`, `currentColor`. Alineado con §14 del DS (`icon.stroke.default: 1.75px`).

### 1.2 Emojis en UI core — kill list

El DS permite emoji **solo** en contenido editorial / mensajes humanos. En navegación, acciones y estados NO.

**Permitidos (se quedan):**
- Emojis del **Pulse** (`pulse-checkin-card.tsx` 😣😕😐🙂😄) — excepción explícita.
- **Banderas de país** (`new-client-drawer.tsx` 🇦🇷🇲🇽…) — excepción de datos.
- **Texto de mensajes de WhatsApp** (`mensajes-page-client.tsx`, `referidos-page-client.tsx`, `convocatoria-builder.tsx`) — es copy humano que sale por WhatsApp, no UI.

**A eliminar / reemplazar por Tabler + token (UI core):**

| Archivo | Emoji | Reemplazo |
|---------|-------|-----------|
| `client-app/client-session-view.tsx` | 🎉 (sesión registrada), 🎉/status colors | Icono Tabler de éxito + status tokens |
| `blox-admin/blox-admin-access-gate.tsx` | 📬 | `IconMail` |
| `blox-admin/blox-admin-dashboard-client.tsx` | 👋 (saludo), 🎉 (sub) | Quitar o `IconConfetti`/copy |
| `blox-admin/blox-admin-perfil-client.tsx` | ✓ como texto | `IconCheck` |
| `blox-admin/clientes-page-client.tsx` | 📱 📋 ⚠ | `IconDeviceMobile`, `IconClipboard`, `IconAlertTriangle` |
| `blox-admin/nueva-rutina-wizard.tsx` | 🔥💪❤️🎯🧘 (secciones), ✓, 📈 | Usar el mapa `SECTION_ICON` de `app-icons.tsx` |
| `blox-admin/referidos-page-client.tsx` | 🎉 | Icono o quitar |
| `blox-admin/grupos-tab.tsx` | 🗂️ 📋 | `IconFolders`, `IconClipboard` |
| `club/brand.tsx` | ✅⚠️🩹🔄🚫🏠 (status jugador) | **Status tokens §6** + Tabler |
| `club/event-card.tsx` | ❌❓ (asistencia) | Tabler + status |
| `club/club-dashboard-client.tsx` | 👋 🎉 | Quitar / icono |
| `blox-app/*` (legacy) | 👋🔥🎉 + share-routine | Legacy — ver Eje 6 antes de tocar |

> `club/brand.tsx` es el caso más importante: hoy define estados de jugador con emoji + HEX Tailwind. El DS tiene una tabla de **Status Tokens** (§6) exacta para esto (Disponible / Con restricción / Lesionado / Recuperación / Suspendido / Ausente). Es un reemplazo 1:1.

---

## Eje 2 — Tokens de color 🔴

### 2.1 Cuatro sistemas de tokens paralelos

En `app/globals.css` conviven, sin puente entre sí:

1. `--color-*` + shadcn (`--background`, `--foreground`, `--primary`…) → **admines, light**.
2. `--app-*` (light + **dark**) → **app del atleta `/c/[token]`** (ya migrada a dark mode).
3. `--blox-*` + `--teams-*` → **web Teams** (dark, premium, la que "está increíble").
4. Tailwind arbitrario (`text-[#1a1917]`, `bg-[#fef3c7]`) → disperso en componentes.

El DS pide **una sola capa semántica** con modes Light/Dark (`--bg-app`, `--bg-surface`, `--text-primary`, `--action-primary-bg`, `--action-energetic-bg`, status, data-viz…). Ninguno de los 4 usa los nombres del DS.

### 2.2 HEX hardcodeados (evidencia)

| Superficie | Archivos | HEX sueltos |
|-----------|---------:|------------:|
| `components/blox-admin` | 29 | **1.330** |
| `components/club` | 9 | **365** |
| `components/client-app` (atleta) | 17 | 110 |
| **Total relevado** | 55 | **~1.805** |

El admin es el gran ofensor. La app del atleta está más limpia (usa `--app-*`) pero **no libre**: aún tiene `text-[#1a1917]`, colores de estado Tailwind y badges hardcodeados.

### 2.3 Deriva de paleta: cálido vs verde-frío

El producto actual usa neutros **cálidos** (marroncitos); el DS especifica neutros **verde-fríos**. Cercanos pero no iguales, y el DS es el target.

| Rol | Hoy (var / hardcode) | DS v1.0 | ¿Coincide? |
|-----|----------------------|---------|-----------|
| bg.app (light) | `#fafaf8` | `#FAFBF8` | ≈ sí |
| text.primary (light) | `#302F2B` / `#1a1917` | `#0C0E0C` | ❌ cálido vs ink |
| text.secondary | `#726f6b` | `#667069` | ❌ cálido vs frío |
| border.subtle | `#edece7` | `#E7EAE6` | ❌ leve |
| action.primary.bg (light) | `#123528` | `#002500` (hover `#004C15`) | ❌ más claro/azulado |
| energetic / mint | `#5AE493` | `#5AE493` | ✅ |
| Status (recup/lesión/susp) | Tailwind `#d97706`/`#dc2626`/`#7c3aed` | `#B76A00`/`#B42318`/`#6941C6` | ❌ genérico |

---

## Eje 3 — Tipografía ✅ (resuelto en Fase 0)

**Diagnóstico corregido:** el relevamiento inicial dijo "DM Sans everywhere" — era falso. El producto entero corría en **Satoshi**, aplicado inline (`fontFamily: "'Satoshi', system-ui, sans-serif"`) en **78 lugares / 52 archivos** (client-app, club, equipo, blox-admin, blox-app) + cargado por Fontshare en 5 layouts. DM Sans se cargaba en root pero las superficies lo pisaban. Además `var(--font-general-sans)` en headings estaba **indefinido** (caía a herencia).

**Resuelto (decisión: DM Sans en todo, incluida la web):**
- Codemod `'Satoshi', system-ui, sans-serif` → `var(--font-dm-sans), system-ui, sans-serif` en los 52 archivos del repo (worktrees de otras sesiones **excluidos y restaurados**).
- Eliminadas las 5 cargas Fontshare de Satoshi.
- `h1–h4` → `var(--font-dm-sans)`; alias puente `--font-general-sans: var(--font-dm-sans)` para no tocar los ~8 componentes que aún lo referencian.
- Verificado en vivo: `h1` del home = `"DM Sans"`, body = `"DM Sans"`.

---

## Eje 4 — Radios, espaciado, elevación 🟡

- **Radios:** `--radius: 0.75rem` (12px) como base shadcn; web Teams usa 20px (`--teams-radius-md`). El DS pide **cards 20px, modales 24px, inputs/botones 14–16px** (§10). Hay que fijar la escala del DS y mapear los `rounded-*` a esos valores. Solo 2 archivos del admin usan radio arbitrario, así que el grueso es reglable vía tokens.
- **Espaciado:** el DS define escala base 4px (§9). Hoy es Tailwind default (4px) → compatible, solo falta formalizar `layout.*` (padding de página, gaps).
- **Elevación:** el DS prohíbe sombras negras en dark y usa glow mint (§11). La web ya lo hace; el admin (light) usa sombras suaves — aceptable en Light Mode. Revisar que ninguna superficie dark use sombra negra.

---

## Eje 5 — Modo de marca (dark-first) vs operación (light) 🟠

El DS es **dark-first en marca, light-capable en operación**:

- **Web Teams** → dark premium ✅ (ya alineada).
- **App del atleta `/c/[token]`** → tiene light + dark (`--app-*`) ✅ estructura; falta pulir colores al target DS.
- **Admines** → **solo light**. Según el DS esto es correcto (Editorial Mode = tablas/formularios/backoffice). **El problema no es que falte dark, es la calidad del light:** paleta cálida, HEX sueltos, status genéricos, CTA fuera de token. Ahí está el "lejos de premium".

---

## Plan de remediación (fases, alineado al DS §19)

### Fase 0 — Fundaciones de token (habilita todo lo demás)
1. Escribir la **capa semántica única** en `globals.css` con los nombres del DS (Light + Dark), tomando valores exactos del DS (§4–§7).
2. Puentear los namespaces existentes: `--app-*`, `--color-*` → apuntar a los nuevos semánticos (alias), para migrar sin romper.
3. Agregar **status tokens** y **data-viz tokens** (hoy no existen como sistema).

### Fase 1 — Iconografía
4. Crear wrapper compartido `components/shared/icons.tsx` (patrón de `app-icons.tsx`) sobre Tabler.
5. Migrar admines + club de Lucide → Tabler.
6. Ejecutar la **kill list de emojis** (Eje 1.2).

### Fase 2 — Barrido de color por superficie
7. `club/brand.tsx` → status tokens (mayor impacto visible, reemplazo 1:1).
8. `blox-admin/*` → reemplazar los 1.330 HEX por semánticos (empezar por shell, sidebar, dashboard, clientes).
9. `client-app/*` → terminar de migrar los HEX residuales (status Tailwind → status tokens, `#1a1917` → `--text-primary`).

### Fase 3 — Componentes premium
10. Normalizar Button / Card / Input / Badge / Table / Modal a los component tokens del DS (§12).
11. Fijar radios (cards 20px, modales 24px) y elevación.

### Fase 4 — Pantallas
12. Pasada de pulido por pantalla (Dashboard, Plantel/Clientes, Rutinas, Editor, App home/session/profile).

---

## Recomendación de arranque

Empezar por **Fase 0 (tokens)** + **`club/brand.tsx` con status tokens** como piloto vertical: es el cambio de mayor ROI visual (estados de jugador en toda la app del club) y valida la capa semántica antes del barrido masivo. Con eso probado, el resto es mecánico.

> Decisiones tomadas por el founder (2026-07-07): (a) **DM Sans en todo, incluida la web** (Satoshi eliminado); (b) **legacy `blox-app`/`entrenar` se deja morir** — no se rediseña.

---

## Progreso

### ✅ Fase 0 — Fundaciones de token + tipografía (HECHO, verificado en vivo 2026-07-07)

**`app/globals.css`:**
- Capa semántica única del DS en `:root` (Light) y `.dark, .app-dark` (Dark): backgrounds, text, borders, actions, con los valores exactos del DS §4/§5.
- **Status tokens** `--status-{available,restriction,injured,recovery,suspended,absent,unselected}-{bg,text,border}` (Light + Dark, §6) — no existían.
- **Data-viz tokens** `--data-chart-*`, `--data-point-*`, `--data-ring-*` (Light + Dark, §7) — no existían.
- Radios de superficie `--radius-{card,modal,pill}`.
- Verificado por `getComputedStyle`: light y dark resuelven al spec exacto (`--text-primary` #0C0E0C light / #FFFFFF dark, `--action-primary-bg` #002500 / #FFFFFF, `--action-energetic-bg` #5AE493, etc.).

**Tipografía:** Satoshi → DM Sans en 52 archivos + 5 Fontshare removidos + headings + alias puente. Ver Eje 3.

**Piloto `components/club/brand.tsx`:** `STATUS_CONFIG` / `AVAILABILITY_OPTIONS` / `FED_STATUS_CONFIG` migrados a los colores de status del DS §6 (hex, porque los consumidores concatenan alpha) + íconos **Tabler** (`IconCircleCheck`, `IconBandage`, `IconBan`…) reemplazando emojis (✅⚠️🩹🔄🚫🏠). Consumidores actualizados: `event-card.tsx`, `club-dashboard-client.tsx` (4 usos de `.emoji` → ícono). `ClubTag` a tokens. Typecheck limpio.

### ✅ Fase 1 — Iconografía Tabler + emojis (HECHO, verificado 2026-07-07)
- **Lucide → Tabler** en las superficies de producto (client-app, club, blox-admin, blox-app, equipo, admin, shared, feedback, auth): **85 archivos**. Técnica: alias de import (`IconBarbell as Dumbbell`) — el JSX no se toca, cero riesgo de corromper identificadores. Los 108 íconos usados mapeados y **verificados contra el paquete instalado** (0 faltantes). La web de marketing (teams/landing) queda en Lucide a propósito (superficie separada, ya premium).
- **Kill list de emojis (UI core):** dashboards (👋🎉), access-gate (📬→IconMail), perfil (✓→IconCheck), clientes (📱📋⚠), grupos (🗂️→IconFolders, 📋), wizard de rutina (secciones 🔥💪❤️🎯🧘→IconFlame/Barbell/Heartbeat/Target/Stretching, ✓, 📈), session del atleta (🎉→IconCheck), club (brand.tsx status). Se **mantienen** los permitidos: Pulse, banderas de país, y cuerpos de mensajes de WhatsApp.

### ✅ Fase 2 — Barrido de paleta cálida → verde-fría (HECHO, verificado 2026-07-07)
- Codemod de neutros en superficies de producto: **1.637 reemplazos / 65 archivos** (`#302f2b`/`#1a1917`→`#0C0E0C`, `#726f6b`/`#5f5e59`/`#5e5d5c`→`#667069`, `#edece7`/`#f0efea`→`#E7EAE6`, `#fafaf8`→`#FAFBF8`, `#8a8985`/`#828383`→`#8A928C`, etc.). Greens/mint intactos; marketing intacto.
- Legacy token values (`--color-*`, `--app-*`, blox-admin.css, blox-app.css) actualizados a los neutros del DS.
- Typecheck limpio, sin errores de runtime, rutas de producto 200.

### ✅ Fase 1b — shadcn `components/ui/*` a Tabler (HECHO, verificado 2026-07-07)
- **20 archivos** de `components/ui` migrados de Lucide → Tabler (chevrons, check, x, grip, panel, dots…), con fallback para el sufijo `Icon` de shadcn (`CheckIcon`→`IconCheck as CheckIcon`). Cero Lucide restante en `components/ui`. Con esto **todo el producto + los primitivos shadcn están en Tabler**; solo la web de marketing (teams/landing) queda en Lucide a propósito.
- Nota: reapareció el bug de gluing de imports; corregido y verificado (tsc limpio, server reiniciado sin errores de compilación, rutas 200).

### ✅ Estados semánticos de `client-session-view` (HECHO)
- Deload badge y error de guardado migrados de Tailwind genérico (`#fef3c7`/`#d97706`, `#fef2f2`/`#dc2626`) a `--status-recovery-*` / `--status-injured-*`. Bonus: ahora flipean correcto en el modo noche del atleta (antes eran colores light hardcodeados).

### Pendiente (Fase 3–4) — necesita CRITERIO VISUAL, no búsqueda-y-reemplazo
- **Componentes:** normalizar Button/Card/Input/Badge/Table/Modal a los component tokens del DS (§12) + radios (cards 20 / modales 24). Los legacy token values ya cargan la paleta DS; falta que los componentes consuman los semánticos (`--action-primary-bg`, etc.). **Ojo:** el admin usa radios de 12px a propósito (aesthetic flat, ver `blox-admin.css`) — el salto a 20px del DS es una decisión de diseño a validar con el founder.
- **Paleta de bloques de `getSectionAccent`** (client-session-view): rainbow categórico (warmup/cardio/core…) en Tailwind genérico. El DS desaconseja "muchos colores distintos" — unificar es decisión de diseño, no swap mecánico.
- **Brand green hardcodeado** (`#2a6b4a`, `#123528`, `#1a3829`) en muchos lugares: ya es valor de token (`--color-primary`/`--app-accent-fg`); tokenizar es consistencia sin cambio visual. El DS lo querría en forest `#004C15` — decisión de marca.
- **Wrapper Tabler compartido** (`components/shared/icons.tsx`) como fuente semántica única — infra opcional (la migración por aliases ya logra Tabler-everywhere).
