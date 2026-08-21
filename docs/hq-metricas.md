# HQ — dashboard de métricas de negocio

Sala de control para decidir, no para mirar. Vive en `/hq`, fuera del producto:
no comparte diseño, no comparte navegación y no aparece en ningún menú de Blox.

- **Local:** http://localhost:3000/hq
- **Producción:** `hq.getblox.io` (el middleware ya reescribe ese subdominio a
  `/hq`; falta agregar el dominio en Vercel). Mientras tanto funciona en
  `getblox.io/hq`.

## Configuración

Dos variables de entorno:

```
HQ_PASSWORD=una-contraseña-larga     # sin esto, /hq responde 404
SUPABASE_SERVICE_ROLE_KEY=...        # ya existe en Vercel; falta en .env.local
```

`HQ_PASSWORD` cumple dos funciones: es la contraseña de entrada y es el secreto
con el que se firma la cookie de sesión (30 días). Cambiarla cierra todas las
sesiones abiertas.

El dashboard lee con `service_role` porque tiene que ver la plataforma entera,
por encima de RLS. Por eso está detrás de contraseña y por eso todas las
consultas corren en el servidor: la clave nunca viaja al navegador.

Sin `SUPABASE_SERVICE_ROLE_KEY` el dashboard igual levanta y avisa arriba de
todo qué le falta, en vez de romperse.

## Cómo se calcula todo

Blox no tiene tabla de eventos de producto y **no hace falta crear una**. Cada
acción que mueve la aguja ya deja una fila con timestamp. `lib/hq/metrics.ts`
reconstruye con eso un stream de actividad y calcula el resto encima:

| Lado | Acciones que se leen |
|---|---|
| Staff | alta de atleta, rutina creada/asignada, evento creado, convocatoria decidida, nota, testeo, WOD, planificación, mensaje, decisión sobre alerta, invitación |
| Atleta | RSVP, confirmación de convocatoria, Pulse, sesión registrada, marca, score de WOD, check-in de bienestar, mensaje, feedback |

Consecuencia buscada: **no hay page views**. Solo cosas que alguien hizo.

Definiciones que conviene tener a mano:

- **WARP** (North Star del beachhead): atletas únicos que respondieron a un
  evento del club —RSVP, confirmación o Pulse— en los últimos 7 días.
- **Cuenta**: un club o un coach. El staff de club opera la cuenta del club; sus
  cuentas de coach vacías se filtran para que no ensucien las tablas.
- **Identidad del atleta**: el jugador de club y el "cliente" del coach que están
  linkeados (`players.client_id`) son **una** persona. Sin eso, Caranchos
  contaría doble.
- **Primer valor (TTV)**: días entre que se crea la cuenta y que el primer atleta
  responde algo.
- **Estados**: activa (≤10 días sin actividad), en riesgo (≤21), dormida (>21),
  sin arrancar (nunca hizo nada).
- **Semanas**: arrancan el lunes, en hora de Argentina (UTC−3).

## Cuentas reales vs. laboratorio

Todo se decide en `lib/hq/config.ts`, en un solo lugar:

- `real` — cliente de verdad. Es el número que se muestra afuera.
- `equipo` — el founder operando un club real (Caranchos). Uso real, pero se
  puede sacar del cálculo con un click para ver el crecimiento puro. **Entra por
  default.**
- `lab` — demo, seeds, superadmin, emails de prueba. Nunca cuenta salvo que se
  pida. **Queda afuera por default.**

Los dos toggles de la barra lateral cambian el universo de cálculo y viven en la
URL, así que un link a `/hq/uso?equipo=0` es compartible tal cual.

Para marcar una cuenta nueva como laboratorio hay tres caminos: agregar el email
a `LAB_EMAIL_PATTERNS`, el id a `LAB_TRAINER_IDS`, o poner `{"lab": true}` en
`trainers.features` (sin deploy).

## Secciones

| Sección | Para qué |
|---|---|
| Vistazo | North Star, salud general y las dos o tres cosas para hacer esta semana |
| Crecimiento | altas por semana y canales de entrada (waitlist, Sessions, invitaciones) |
| Activación | embudos de cuenta y de atleta, tiempo hasta el primer valor, quién nunca arrancó |
| Uso | qué superficie se usa de verdad, cuentas y atletas más activos |
| Retención | cohortes semanales y quién se está apagando ahora |
| Cuentas | una fila por cliente, con ficha propia: plantel, actividad semanal y timeline |
| Voz y actividad | todo lo que la gente escribió y el pulso en vivo |

Cada lista accionable termina en un botón que copia los emails al portapapeles.

## Costo y performance

Cero migraciones, cero tablas nuevas, cero servicios pagos. Una carga son ~30
consultas que se cachean 5 minutos en memoria del proceso; los filtros se
recalculan sobre esa copia. El botón **Actualizar** fuerza una lectura fresca.

## Cómo agregarle una métrica

1. Si la acción todavía no se lee, sumar el `push(...)` correspondiente en
   `buildUniverse()` y su etiqueta en `TYPE_LABELS`.
2. Calcular el número en `buildMetrics()` y exponerlo en el tipo `Metrics`.
3. Pintarlo en la página que corresponda.

Toda métrica nueva debería poder responder: *si esto se mueve, ¿qué hago
distinto?* Si no hay respuesta, no va.
