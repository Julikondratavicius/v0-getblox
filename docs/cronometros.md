# Cronómetros — plan de producto y arquitectura

> Estado: **F0 implementada** (07-08-2026). F1 a F4 pendientes.
> Fecha del plan: 2026-08-07

## Decisiones tomadas (07-08-2026)

| Decisión | Resuelto |
|---|---|
| **Acceso** | Entrada propia en la **nav inferior** de la app del atleta. Es la feature de mayor frecuencia de uso: a dos taps se muere. |
| **Alcance de la primera entrega** | **F0 completa** — motor + los 8 modos + pantalla standalone + audio + wake lock + media session + persistencia. Autónoma, no toca la pantalla de sesión. |
| **Rollout** | **Abierto a todos desde el día 1**, free incluido (decisión del founder al cerrar F0). El flag `cronometro` queda igual en el config: `true` en `BASE`, con lo cual un `{"cronometro": false}` en `trainers.features` sirve de interruptor de emergencia por cuenta, sin deploy. |

> Nota sobre el flag: va en `BASE` como `false` y **no** en `GLOBAL_DISABLED_FEATURES`
> — esa lista se aplica después del merge y pisaría el override por cuenta.
> Misma mecánica que se usó para `notas` ([features.config.ts:31](../lib/config/features.config.ts)).
> Cuando se valide: pasarlo a `true` en todos los bundles de plan, flag incluida en free.

---

## 1. Qué estamos construyendo

Un **cronómetro de entrenamiento** que sirve solo (sin rutina, sin coach, sin nada) y que
además **se enciende con lo que el coach ya prescribió**: si el bloque es un Tabata, el
atleta no configura nada — aprieta un botón y arranca 20/10 × 8.

Dos verdades que ordenan todo el diseño:

1. **El cronómetro es la app que se abre al lado de BLOX.** Hoy el atleta entrena con
   nuestra pantalla de sesión abierta *y* el timer del celular. Cada app que se abre al
   lado nuestro es una app que nos puede reemplazar.
2. **El cronómetro es la única parte del producto que tiene valor sin coach.** Es la
   puerta de entrada más barata que tenemos: alguien baja BLOX porque necesita un EMOM,
   y se queda porque descubre el resto.

---

## 2. Decisiones no negociables

| # | Decisión | Por qué |
|---|---|---|
| 1 | **El tiempo se calcula por reloj absoluto, nunca acumulando ticks** | Un `setInterval` que suma 1s por tick se atrasa con throttling del navegador y se congela con la pantalla bloqueada. Guardamos `startedAt` (epoch) y derivamos la posición. Un Tabata de 4 min tras 3 min de pantalla apagada tiene que mostrar el segundo exacto. |
| 2 | **Los beeps se pre-agendan en el reloj del AudioContext, no con `setTimeout`** | El `AudioContext` tiene reloj de hardware propio. Si al arrancar el Tabata agendamos los 16 beeps con `source.start(when)`, suenan aunque el JS esté congelado. Es la diferencia entre un timer que sirve con el celu en el bolsillo y uno que no. |
| 3 | **El cronómetro está disponible para todos, sin feature flag ni plan** | Es adquisición, no monetización. Gatearlo mata el único gancho que funciona sin coach. |
| 4 | **Sin dependencias nuevas ni assets de audio** | Los 3 sonidos se sintetizan con Web Audio (osciladores). Cero KB, cero proveedor, cero costo incremental. |
| 5 | **Cero migraciones en la Fase 1** | `routine_sections.config` ya tiene todo lo que necesita el motor. Derivamos, no duplicamos. |
| 6 | **El coach primero, Blox asiste** | Los presets (Tabata, EMOM 12', AMRAP 20') están a un tap en el builder, pero nunca pre-tildados. El coach configura si quiere; el preset está ahí si lo necesita. |

---

## 3. El modelo mental

```
                    ┌──────────────────────────┐
                    │   MOTOR (lib/timer/)     │
                    │  TimerSpec → Timeline    │
                    │  puro, sin React, sin DOM│
                    └────────────┬─────────────┘
                                 │
        ┌────────────────┬───────┴────────┬─────────────────┐
        │                │                │                 │
   ┌────▼─────┐    ┌─────▼──────┐   ┌─────▼──────┐   ┌──────▼──────┐
   │ Standalone│   │  Bloque de  │   │ Descanso   │   │  Preview    │
   │/c/../timer│   │  la sesión  │   │entre series│   │ del builder │
   └───────────┘   └─────────────┘   └────────────┘   └─────────────┘
     el atleta       derivado del      automático         el coach ve
     configura       config del        con rest_seconds   la línea de
     lo que quiera   bloque            del ejercicio      tiempo
```

**Un solo motor, cuatro puertas.** Todo lo que se ve en pantalla es un `TimerSpec`
distinto entrando al mismo motor. Nunca escribimos dos veces la lógica de un EMOM.

---

## 4. Modos de cronómetro

Los 8 modos cubren el 100% de lo que un PF de CrossFit/HYROX/fuerza necesita.

| Modo | Qué hace | Configura | Resultado que deja |
|---|---|---|---|
| **Cronómetro** | Cuenta para arriba, libre | — | Tiempo final + vueltas |
| **Cuenta regresiva** | Cuenta para abajo hasta 0 | Duración | — |
| **For Time** | Cuenta para arriba, corta en el cap | Time cap | Tiempo final, o "cap" |
| **AMRAP** | Cuenta para abajo, el atleta suma rondas | Duración | Rondas + reps |
| **EMOM** | Reinicia cada X, N veces | Intervalo, rondas | Rondas completadas |
| **Intervalos / Tabata** | Trabajo/descanso × rondas | Work, rest, rondas | Reps por ronda (opcional) |
| **Death by** | Intervalo fijo, +1 rep por ronda | Intervalo, rep inicial | Ronda alcanzada |
| **Descanso** | Regresiva corta entre series | 60/90/120/180 o custom | — |

**Comunes a todos:**
- **Preparación** configurable (0 / 3 / 5 / 10s) antes de arrancar — "3, 2, 1, YA".
- **Controles**: arrancar · pausar · reanudar · reiniciar · saltar segmento · cerrar.
  Igual que el cronómetro nativo del celular. Nada nuevo que aprender.
- **Vueltas (laps)** en modo cronómetro y For Time.
- **Sonido y vibración** por evento, con toggle de silencio.

**Lo que el usuario cuenta durante el timer** (calorías, reps, metros) se resuelve con un
**contador de rondas de un tap** — un botón gigante que ocupa la mitad inferior de la
pantalla. No pedimos que escriba números con las manos sudadas: tapea y listo. El detalle
fino (cuántas calorías, cuántos metros) se carga al cerrar el bloque, no durante.

---

## 5. El contrato: `TimerSpec`

Es lo que une el builder con la app. Un objeto plano, serializable, sin dependencias.

```ts
type TimerSpec = {
  mode: 'stopwatch' | 'countdown' | 'for_time' | 'amrap'
      | 'emom' | 'intervals' | 'death_by' | 'rest'
  prepareSec?: number       // cuenta atrás inicial
  totalSec?: number         // countdown / amrap / cap de for_time
  rounds?: number           // emom / intervals / death_by
  workSec?: number          // intervals / emom
  restSec?: number          // intervals
  label?: string            // "Metcon · Tabata"
  source?: {                // de dónde vino, para devolver el score
    routineId: string
    sectionId: string
  }
}
```

### Derivación desde el bloque (sin migración)

```ts
deriveTimerSpec(section.type, section.config) → TimerSpec | null
```

| Bloque del builder | `TimerSpec` que sale |
|---|---|
| `metcon` + `for_time` + `timeCapSec` | `for_time`, cap |
| `metcon` + `amrap` + `timeCapSec` | `amrap`, total |
| `metcon` + `emom` + `rounds` + `intervalWorkSec` | `emom` |
| `metcon` + `tabata` | `intervals` 20/10 × 8 (default si no hay config) |
| `metcon` + `death_by` + `intervalWorkSec` | `death_by` |
| `metcon` + `rft` + `rounds` + `timeCapSec` | `for_time` con rondas |
| `running` / `erg` / `hyrox_sim` con intervalos | `intervals` |
| Cualquier bloque con `durationSec` (nuevo, opcional) | `countdown` |
| Ejercicio de fuerza con `rest_seconds` | `rest` |
| Resto | `null` → el bloque no muestra botón de timer |

**Único campo nuevo, y es opcional:** `BlockConfig.durationSec`, para poder ponerle
duración a un warm-up o a un cooldown. Va en el mismo jsonb: cero migración.

---

## 6. Arquitectura técnica

```
lib/timer/
  types.ts        TimerSpec, TimerSegment, TimerState
  engine.ts       buildTimeline(spec) → TimerSegment[]
                  resolveAt(timeline, elapsedMs) → { segment, index, remaining }
                  ⟵ funciones puras, testeables, sin React
  audio.ts        AudioScheduler: pre-agenda beeps en el AudioContext
  presets.ts      Tabata, EMOM 12', AMRAP 20', Fight Gone Bad…
  persist.ts      snapshot en localStorage (startedAt absoluto)

hooks/
  useTimer.ts     máquina de estados + rAF para el render
  useWakeLock.ts  screen wake lock con re-adquisición al volver de background

components/timer/
  timer-provider.tsx    contexto global (vive en el shell de la app)
  timer-screen.tsx      la pantalla completa
  timer-bar.tsx         la barra persistente cuando navegás con el timer corriendo
  timer-setup.tsx       selector de modo + configuración
  round-tap.tsx         el botón gigante de contar rondas
```

**El estado que persiste** (localStorage, no DB):

```ts
{ spec, startedAt: 1754... , pausedAt: null, pausedAccumMs: 0, rounds: 4 }
```

Con eso, cerrar la app y volver 8 minutos después reconstruye el timer **exacto**. Es la
misma idea offline-first que ya usamos en Notas.

**El render usa `requestAnimationFrame`**, no `setInterval`: se detiene solo cuando la
pestaña está en background (que es justo cuando no hay nada que dibujar) y el reloj real
lo sigue llevando `Date.now()`.

---

## 7. El problema de la pantalla bloqueada

Es el punto más difícil y donde hay que ser honesto. **La web no puede correr JavaScript
con la pantalla bloqueada.** Ninguna app web puede. Lo que sí podemos hacer es que eso no
importe. Cinco capas, de la más importante a la menos:

### Capa A — Que la pantalla no se apague (Wake Lock)
`navigator.wakeLock.request('screen')` mientras el timer corre. La pantalla queda
encendida. Es la solución principal y la que usa cualquier app de intervalos.
Soporte: Chrome/Android ✅, Safari iOS 16.4+ ✅.
Se libera al pausar y se re-adquiere al volver de background (el SO la suelta sola).
**Toggle en ajustes** — consume batería, y hay gente que prefiere apagar la pantalla.

### Capa B — Que el audio suene igual (beeps pre-agendados)
Los beeps de todo el bloque se agendan al arrancar en el reloj del `AudioContext`. Si el
JS se congela, el audio ya está en la cola del hardware y suena igual. Para que iOS no
suspenda el contexto al bloquear, mantenemos un **source silencioso en loop** mientras el
timer corre — el sistema trata la pestaña como "reproduciendo audio" y la deja viva.
Al pausar: cancelar la cola y reagendar al reanudar.

**3 sonidos, sintetizados:** *tick* (últimos 3s), *beep* (cambio de segmento),
*final* (doble, más grave).

### Capa C — Control en la pantalla de bloqueo (Media Session API) ⭐

> **Tres condiciones, no dos.** El sistema publica el widget solo si: (1) hay audio
> efectivamente reproduciéndose, (2) ese medio dura **más de 5 segundos**, y (3) no está
> silenciado. La primera versión fallaba en las tres: el keep-alive era un loop de 1s a
> volumen 0.001 creado con `new Audio()` y nunca insertado en el documento. Ahora son 10s
> de silencio digital real, a volumen 1, con el elemento enganchado al `<body>`.
>
> **Y la clave del "tiempo vivo": `setPositionState()`.** Le pasamos duración, posición y
> `playbackRate: 1`, y **el sistema operativo hace avanzar el contador por su cuenta** —
> sin JavaScript, con la pantalla bloqueada. Al pausar se manda `playbackRate: 0` y se
> congela. Eso es lo más cerca que llega la web de un cronómetro vivo en la pantalla de
> bloqueo, y no requiere que corra nada nuestro.
Esto es lo que el founder pidió: *"algo chiquitito ahí, como una notificación"*.
Con `navigator.mediaSession.metadata` + el audio de la Capa B, aparece un widget en la
pantalla de bloqueo / centro de control con:

```
   ●  BLOX
      EMOM 12' · Ronda 4 de 12
      [ ⏸ ]  [ ⏭ ]
```

Se actualiza en cada cambio de segmento (no cada segundo — el sistema no lo permite ni
lo necesita) y los botones de play/pause del sistema controlan el timer de verdad.
Es la respuesta más cercana a lo pedido y funciona con la pantalla bloqueada en iOS y
Android.

### Capa D — Recuperación al volver
Si nada de lo anterior sobrevivió (batería, SO agresivo, tab descartada), al volver a
abrir la app el timer se reconstruye desde `startedAt` y muestra el estado correcto —
incluso "terminó hace 2 minutos". **Nunca muestra un tiempo equivocado.**

### Capa E — Vibración
`navigator.vibrate` en los cambios de segmento. Android ✅ / iOS ❌ (no lo soporta, punto).

### Lo que NO vamos a prometer

| Idea | Veredicto |
|---|---|
| Contador vivo, segundo a segundo, en una notificación del sistema | ❌ No se puede en web. El service worker no puede actualizar una notificación cada segundo de forma confiable, y iOS directamente no lo permite. **La Capa C es el sustituto, y es bueno.** |
| Timer corriendo con la app cerrada del todo (swipe up) | ❌ No. Al reabrir se reconstruye correcto (Capa D), pero no suena mientras estuvo cerrada. |
| Vibración en iPhone | ❌ Safari no expone la API. |

**Matriz honesta de soporte:**

| | Android/Chrome | iOS Safari/PWA | Desktop |
|---|---|---|---|
| Wake lock | ✅ | ✅ (16.4+) | ✅ |
| Beeps con pantalla bloqueada | ✅ | ⚠️ frágil, mejora mucho con Capa B | n/a |
| Widget en pantalla de bloqueo | ✅ | ✅ | ✅ (media keys) |
| Vibración | ✅ | ❌ | ❌ |
| Reconstrucción al volver | ✅ | ✅ | ✅ |

---

## 8. Las cuatro puertas de entrada (UX)

### Puerta 1 — Standalone: `/c/[token]/timer`
**Sin rutina, sin nada.** Entrada propia en la nav inferior.

Tres pantallas encadenadas: **menú → configuración → reloj**.

```
  MENÚ (nav visible, sin volver)   CONFIG (overlay, con volver)   RELOJ (overlay, con ✕)
┌─────────────────────────────┐  ┌──────────────────────────┐  ┌────────────────────┐
│ ENTRENAMIENTO               │  │ ‹  EMOM                  │  │ ✕   EMOM   🔊  💡  │
│ Cronómetro                  │  │    Cada minuto una ronda │  │      Sonido Pantalla│
│                             │  │                          │  │                    │
│ ÚLTIMOS USADOS              │  │  Rondas        − 12 +    │  │   RONDA 4 DE 12    │
│ ⏱ Tabata          20/10×8 › │  │  Intervalo   − 1:00 +    │  │      ╭─────╮       │
│                             │  │  Cuenta atrás  Sin 5 10  │  │     │ 0:38  │      │
│ ⏱ Cronómetro     libre    › │  │                          │  │      ╰─────╯       │
│ ⚡ Tabata      20s/10s×8  › │  │  (explica el foquito)    │  │                    │
│ ⏱ EMOM        cada min    › │  │                          │  │  ⟲      ▶      ⏭   │
│ ↻ AMRAP       máx rondas  › │  ├──────────────────────────┤  │ Rein. Empezar Ronda│
│ ⚡ Intervalos  a tu medida › │  │      EMOM 12 × 1 min     │  └────────────────────┘
│ ⚑ For Time    lo más ráp. › │  │  ┌────────────────────┐  │
│ ⧗ Cuenta atrás hasta cero › │  │  │      Empezar       │  │   Config y reloj son
│ ↗ Death by    +1 por ronda› │  │  └────────────────────┘  │   overlays: tapan la
└─────────────────────────────┘  └──────────────────────────┘   nav, así el botón
                                                                nunca queda abajo.
```

**Reglas que salieron de la primera prueba en el celu:**
- El título del menú usa la jerarquía del resto de la app (eyebrow 11px + h1 26px,
  igual que "Mis sesiones"). Antes era más chico y desentonaba.
- **Una sola lista vertical.** Nada de secciones ni carruseles: en una app de una
  columna, nada se mueve para el costado.
- Los formatos con nombre propio (Tabata) son entradas directas, no una variante
  escondida de "Intervalos". Que por debajo sean el mismo modo es problema nuestro.
- **Volver solo donde hay a dónde volver:** el menú es destino de nav, no lleva flecha.
  La configuración sí.
- El cronómetro libre no tiene nada que configurar: va derecho al reloj.
- **Reiniciar ≠ salir.** Del reloj se sale con la ✕ y con nada más.
- Nada de cartel de "en pausa": el botón ya muestra play.
- Los controles van con nombre debajo. Un ícono de "reiniciar" y otro de "saltar" no
  se distinguen con el pulso a 170.
- **Sin "últimos usados".** Ocupaba el lugar más valioso de la pantalla para repetir lo
  que ya está tres centímetros más abajo.
- Los campos dicen qué son y en qué unidad: "Cada cuánto arranca una ronda · 1 min", no
  "Intervalo · 1:00", que no aclara si es un minuto o un segundo.
- **Death by no promete rondas ni total.** Las 60 rondas son un tope técnico para no
  armar un array infinito; mostrarle al atleta "ronda 1 de 60" y un total de 60:10 es
  mentirle sobre lo que va a hacer. Sale "Ronda 3" y las reps que le tocan.
- La confirmación de salida usa el `Drawer` del design system, igual que el resto de la
  app del atleta — no un cartel inventado ahí.

### Puerta 2 — Desde el bloque de la sesión
En la pantalla de sesión, todo bloque cuyo `deriveTimerSpec` devuelva algo muestra un
botón de arranque en el header del bloque:

```
┌─────────────────────────────┐
│ ⚡ METCON                    │
│    AMRAP 20:00              │
│                    [ ▶ ]    │  ← arranca ya configurado, cero taps de setup
├─────────────────────────────┤
│  · 5 Pull ups               │
│  · 10 Push ups              │
│  · 15 Air squats            │
└─────────────────────────────┘
```

Al terminar → **"¿Cuántas rondas hiciste?"** con el contador ya pre-cargado con lo que
tapeó durante el WOD. Ese es el score del bloque. **Esto es lo que ningún cronómetro
genérico puede hacer**, y es la razón por la que el atleta usa el nuestro.

### Puerta 3 — Descanso entre series (el que más se va a usar)
Dentro de un ejercicio de fuerza, al marcar una serie como hecha, aparece abajo una barra
discreta con la cuenta regresiva del `rest_seconds` prescripto. No abre pantalla, no
interrumpe: es una barra que se llena y hace un beep al llegar a cero.

```
├─────────────────────────────┤
│  Descanso  ▓▓▓▓▓▓░░░░  0:47 │  [+30s] [✕]
└─────────────────────────────┘
```

### Puerta 4 — Barra persistente
Si el timer está corriendo y navegás por la app (a ver un video del ejercicio, a cargar
una carga, al historial), una barra sticky arriba muestra el estado y vuelve a la pantalla
completa con un tap.

```
┌─────────────────────────────┐
│ ⏱ EMOM · R4/12 · 0:38   [⏸] │  ← tap = volver a pantalla completa
└─────────────────────────────┘
```

Esto vive en el `TimerProvider` montado en `client-app-shell.tsx`, así que sobrevive a
toda la navegación interna de la app.

---

## 9. Anatomía de la pantalla del cronómetro

```
┌─────────────────────────────┐
│ ✕                    🔇  ☀️ │   cerrar · silenciar · wake lock
│                             │
│      RONDA 4 de 12          │   contexto: dónde estás
│                             │
│        ╭───────╮            │
│       ╱         ╲           │   Anillo de progreso del segmento actual.
│      │   0:38    │          │   El número es LO ÚNICO importante:
│      │           │          │   tipografía enorme, tabular, legible
│       ╲  TRABAJO╱           │   a 2 metros con el celu en el piso.
│        ╰───────╯            │
│                             │
│      Total  4:22 / 12:00    │   progreso global, chico
│                             │
│  ┌───────────────────────┐  │
│  │                       │  │   El botón de rondas ocupa media pantalla.
│  │      + RONDA          │  │   Un tap con la mano sudada, sin apuntar.
│  │         4             │  │   (solo en AMRAP / intervalos / death by)
│  └───────────────────────┘  │
│                             │
│   [ ⟲ ]    [ ⏸ ]    [ ⏭ ]  │   reiniciar · pausar · saltar
└─────────────────────────────┘
```

**Estados visuales del anillo** (color = qué tenés que hacer, sin leer):
- Preparación → gris, pulsa
- Trabajo → menta (`--app-accent`)
- Descanso → azul frío
- Últimos 3s → el anillo late + tick por segundo
- Terminado → verde lleno, sonido final, la pantalla no se apaga

**Reglas de UX duras:**
- Todos los controles en el tercio inferior (pulgar).
- El número nunca se mueve de lugar ni cambia de ancho (`tabular-nums`).
- Nada de modales encima del timer corriendo.
- Salir pide confirmación **solo** si el timer está corriendo.
- Respeta el modo noche que ya existe (tokens `--app-*`, nunca HEX suelto).
- Diseñado a 360px de ancho.

---

## 10. El lado del admin (builder)

Lo que ya existe funciona. Falta el último centímetro:

1. **Presets de un tap** en el selector de formato: `Tabata 20/10 × 8`, `EMOM 12'`,
   `AMRAP 20'`, `Fight Gone Bad`. Disponibles, **no pre-tildados**.
2. **Preview de la línea de tiempo** en el builder: el coach ve la barra segmentada de lo
   que le va a llegar al atleta.
   ```
   ▓▓░▓▓░▓▓░▓▓░▓▓░▓▓░▓▓░▓▓░   Tabata · 4:00 total · 8 rondas
   ```
   Es la validación más barata contra el error de configuración.
3. **Validaciones**: un EMOM sin `intervalWorkSec` produce un timer roto. El builder tiene
   que avisar *antes* de guardar, no cuando el atleta está en el gimnasio.
4. **`durationSec` en bloques no-metcon**: poder decir "warm-up de 8 minutos" y que el
   atleta tenga su cuenta regresiva.
5. **Cronómetro proyectable en el admin** (`/blox/admin/timer`) para el coach que da clase
   grupal con la compu o una TV. Mismo motor, tipografía gigante, sin controles de atleta.
   → Fase posterior, pero el motor ya lo permite gratis.

---

## 11. Datos y score

**Fase 1: cero migraciones.** El resultado del timer entra en el jsonb que ya existe:

```ts
session_logs.exercises_completed → agregar
{ block_id, block_type, format, result: { timeSec | rounds | reps }, capped: bool }
```

**Fase 3 (cuando haya datos que valgan):** tabla `block_results` propia, para poder hacer
"tu mejor Fran", progresión de metcons y leaderboard por WOD — que conecta con el motor de
Marcas que ya existe. Expand/contract: lo escribimos en los dos lados un tiempo, después
migramos.

---

## 12. Fases de entrega

| Fase | Qué entra | Por qué en ese orden |
|---|---|---|
| ✅ **F0 · El motor y el cronómetro solo** | `lib/timer/` completo, pantalla standalone en `/c/[token]/timer`, los 8 modos, audio pre-agendado, wake lock, media session, persistencia. | Es la parte con valor autónomo y sin dependencias. Sale a producción sola y ya sirve. Todo lo demás se apoya acá. |
| **F1 · Enganchado a la rutina** | `deriveTimerSpec`, botón de arranque en cada bloque de la sesión, barra persistente, `TimerProvider` en el shell. | Es lo que ningún cronómetro genérico puede hacer. Sin F0 no existe. |
| **F2 · Descanso entre series** | Micro-timer con `rest_seconds`, barra inferior, +30s. | El de mayor frecuencia de uso, pero depende de que el logging por serie exista. Va con la Fase 2 del builder v2. |
| **F3 · El score vuelve** | Resultado del bloque → `session_logs`, "¿cuántas rondas?" al cerrar. | Cierra el loop con el coach: el timer deja de ser una herramienta y pasa a ser captura de datos. |
| **F4 · Builder + proyectable** | Presets, preview de timeline, validaciones, `durationSec`, `/blox/admin/timer`. | Mejora al coach, no bloquea al atleta. |

---

## 13. Trampas conocidas

1. **El `setInterval` de [client-session-view.tsx:471](../components/client-app/client-session-view.tsx)
   ya tiene este bug.** El cronómetro de la sesión se atrasa. En F1 hay que migrarlo al
   motor nuevo, no dejar dos relojes conviviendo.
2. **El `AudioContext` necesita un gesto del usuario para arrancar.** Se crea en el tap de
   "Empezar", nunca antes. Si se crea en el `useEffect` de montaje, iOS lo deja suspendido
   y no suena nada jamás.
3. **El wake lock se suelta solo** cuando la pestaña va a background. Hay que re-adquirirlo
   en `visibilitychange`, si no vuelve sin él y nadie entiende por qué se apaga.
4. **Tabata sin config.** Todo `format: 'tabata'` sin `intervalWorkSec` tiene que caer a
   20/10 × 8 por default. El coach que elige "Tabata" y no completa nada quiso decir eso.
5. **`death_by` no tiene fin.** El timeline es infinito por definición: hay que generarlo
   perezosamente o poner un tope duro (60 rondas) para no armar un array infinito.
6. **El botón de rondas y el de pausa no pueden estar cerca.** Cortar un AMRAP por error a
   los 14 minutos es una experiencia que no se perdona.
7. **Modo noche.** Nada de HEX directo — tokens `--app-*`, igual que el resto de la app
   del atleta.

---

## 14. Qué quedó construido en F0

| Archivo | Qué es |
|---|---|
| `lib/timer/types.ts` | `TimerSpec`, `Timeline`, `TimerSnapshot` — los contratos |
| `lib/timer/engine.ts` | `buildTimeline` · `resolveAt` · `buildCueSheet` — puro, sin React |
| `lib/timer/presets.ts` | metadata de los 8 modos + presets de un tap |
| `lib/timer/audio.ts` | `TimerAudio`: beeps pre-agendados + keep-alive silencioso |
| `lib/timer/persist.ts` | snapshot del timer en curso, preferencias, `elapsedFrom` |
| `hooks/useTimer.ts` | la máquina de estados |
| `hooks/useWakeLock.ts` | pantalla encendida, con re-adquisición al volver |
| `hooks/useMediaSession.ts` | widget en la pantalla de bloqueo |
| `hooks/useAthleteFeatures.ts` | flags del coach, del lado del atleta |
| `app/api/client/features/route.ts` | token del atleta → features de su coach |
| `components/timer/*` | anillo, pantalla, configuración, orquestador |
| `app/c/[token]/timer/page.tsx` | la ruta |
| `scripts/check-timer-engine.ts` | 39 chequeos del motor (`npx tsx scripts/check-timer-engine.ts`) |

**Verificado:** typecheck limpio · 39/39 chequeos del motor · restauración end-to-end
en el browser (snapshot con `startedAt` 100s en el pasado → "Ronda 4 de 8, trabajo,
quedan 13s", exacto) · flujo de presets y de configuración manual.

**Sin verificar (no se puede sin un dispositivo real):** el tick en vivo (requiere un
viewport visible: `requestAnimationFrame` no dispara con el panel oculto), los beeps con
la pantalla bloqueada, el widget de Media Session, el wake lock y la vibración. Todo eso
es la prueba de gimnasio del piloto.

**Ya está prendido para todos** — no hay SQL que correr. Si hiciera falta apagarlo para
una cuenta puntual (interruptor de emergencia, sin deploy):
```sql
update trainers set features = coalesce(features, '{}'::jsonb) || '{"cronometro": false}'::jsonb
where email = 'la-cuenta@ejemplo.com';
```

---

## 15. Decisiones abiertas

| Pregunta | Estado |
|---|---|
| ¿Nav inferior o entrada desde la home? | ✅ **Resuelto: nav inferior.** |
| ¿Alcance de la primera entrega? | ✅ **Resuelto: F0 completa.** |
| ¿Abierto a todos o flag? | ✅ **Resuelto: flag `cronometro` por cuenta primero.** |
| ¿Se puede usar sin haber iniciado sesión? | **No** — todo BLOX requiere login (regla ya establecida). Pero es el argumento más fuerte que tenemos para justificar el registro. |
| ¿Sonido con voz ("tres, dos, uno") o solo beeps? | **Solo beeps** en F0. La voz requiere assets de audio o `speechSynthesis` (calidad impredecible en español rioplatense). Evaluar después. |
| ¿El coach puede crear presets propios y mandárselos al atleta? | **F4 o más adelante.** Es tentador pero agrega un modelo de datos entero para un caso que todavía no está validado. |
