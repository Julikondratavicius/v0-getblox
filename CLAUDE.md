# BLOX — Product Intelligence File
> Este archivo es la fuente de verdad del proyecto para Claude Code.
> Leelo completo antes de tocar cualquier archivo del proyecto.

---

## ¿Qué es BLOX?

BLOX es una plataforma SaaS para entrenadores personales (PF) en LATAM que reemplaza el stack caótico de Excel + WhatsApp + bloc de notas con una herramienta unificada de gestión de clientes, rutinas, seguimiento y cobros.

**Problema central (validado con entrevistas reales):**
El PF llega a un punto de quiebre donde tiene entre 8 y 15 clientes y ya no puede crecer más porque su sistema manual colapsa. No es falta de clientes — es falta de infraestructura operativa. La frase textual de un PF entrevistado: *"Uf, ¿qué mierda tengo que hacer ahora?"* — ese es el momento que BLOX resuelve.

---

## Usuarios del sistema — 3 roles

### 1. PF Independiente (`role: "coach_solo"`)
- Trabaja solo, 8–15 clientes, presenciales y online
- Stack actual: Excel en Google Drive, WhatsApp, bloc de notas del celu, agenda física
- Pain #1: crear y enviar rutinas toma demasiado tiempo
- Pain #2: el seguimiento semanal es manual y se pierde
- Pain #3: los cobros los persigue por WhatsApp durante la primera semana del mes
- Pain #4: cuando un cliente falta, pierde plata sin sistema de alerta
- Objetivo ideal: 15 clientes bien gestionados. No quiere escalar más allá.

### 2. PF dentro de un Gimnasio (`role: "coach_gym"`)
- Mismo perfil que el independiente pero opera dentro de una o más sedes
- Fricción extra: traslado entre sedes le quita tiempo y dinero
- El gimnasio le da captación pero no le da herramientas de gestión — se las arregla solo
- Cobro 100% propio, fuera de la estructura del gimnasio

### 3. Dueño/Gerente de Gimnasio (`role: "gym_owner"`)
- Tiene equipo de PF a cargo
- Mide rendimiento via NPS (encuestas a socios)
- Necesita visibilidad sobre qué hacen sus PF sin micromanagearlos

> **Nota:** detalles finos de permisos/roles están pendientes de un audio que el founder tiene que transcribir. Cuando llegue, actualizar esta sección.

---

## Segmento objetivo ACTUAL (beachhead)

**PF independiente con 8–15 clientes en LATAM.**

Estrategia de expansión: Individual → Gym team → Gym owner (bottom-up).

---

## Jobs To Be Done (JTBD) — del PF

| Job | Contexto | Resultado esperado |
|-----|----------|-------------------|
| Crear una rutina nueva | Al inicio del mes o microciclo | En menos de 5 minutos, desde el celu |
| Enviar la rutina al cliente | Después de crearla | El cliente la recibe y puede verla sin instalar nada |
| Registrar el feedback del cliente | Al final de cada semana | RPE, cargas, notas en un solo lugar |
| Cobrar a tiempo | Primera semana del mes | Sin perseguir por WhatsApp, con recordatorio automático |
| Ajustar rutina según ciclo menstrual | Cada 3–4 semanas en clientas | Alerta antes de la semana de baja carga |
| Registrar datos de salud del cliente | Al onboarding | Lesiones, presión arterial, estudios siempre disponibles |
| Saber quién faltó hoy | Cualquier día | Alerta proactiva, no descubrir en el momento |

---

## Lo que BLOX NO es (decisiones deliberadas)

- No es una app de fitness para el usuario final (no compite con Strava, Nike Run, etc.)
- No es un sistema de turnos o booking (por ahora)
- No reemplaza WhatsApp para la relación humana — la complementa
- No requiere que el cliente instale nada — todo vía web o link
- No es complejo. Si algo tarda más de 3 taps en el celu del PF, está mal diseñado.

---

## Stack técnico (actual)

```
Framework:  Next.js 16 (App Router) + React 19 + TypeScript
UI:         Tailwind CSS v4 + shadcn/ui (Radix primitives) + lucide-react
Forms:      react-hook-form + zod
DB:         Postgres (Supabase)
Auth:       Supabase Auth  (hoy hay login propio con cookie firmada; roadmap: Supabase Auth)
Realtime:   Supabase Realtime
Storage:    Supabase Storage
Email:      Resend (waitlist)
Hosting:    Vercel
Package mgr: pnpm
```

### Cómo correr en local

```bash
pnpm install
cp .env.example .env.local   # completar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
pnpm dev
```

Seed de ejercicios (requiere `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`):
```bash
pnpm seed:exercises
```

---

## Modelo de datos (Postgres / Supabase)

### Tablas ya creadas (ver `supabase/migrations/`)

**`exercises`** — catálogo global + ejercicios custom del coach.
- `id uuid pk`, `name`, `muscle_group`, `video_url`, `measurement_type` (`time` | `distance` | `reps_weight`), `is_custom`, `description`, `created_by`

**`clients`** — alumnos del coach.
- `id uuid pk`, `trainer_id uuid`, `name`, `email`, `training_days_per_week`, `whatsapp`, `notes`, `avatar_url`, `current_routine_name`, `created_at`

### Tablas pendientes de crear (próximas migraciones)

**`trainers`** — perfil del coach (hoy `trainer_id` es un uuid demo fijo).
- `id uuid pk` (= `auth.users.id`), `name`, `email`, `role` (`coach_solo` | `coach_gym` | `gym_owner`), `plan`, `created_at`

**`routines`** — rutinas creadas por el coach, asignadas a un cliente.
- `id uuid pk`, `trainer_id`, `client_id`, `name`, `description`, `created_at`, `updated_at`

**`routine_exercises`** — tabla pivote N:M con metadatos (core del sistema).
- `id uuid pk`, `routine_id fk`, `exercise_id fk`, `order_index int`, `sets int`, `reps int`, `weight numeric`, `time_seconds int`, `rest_seconds int`, `notes text`

**`session_logs`** — cada sesión que el alumno completa.
- `id`, `client_id`, `routine_id`, `logged_at`, `rpe`, `comments`, `load_data jsonb`

**`payments`** — cobros del coach a sus clientes.
- `id`, `client_id`, `trainer_id`, `amount`, `currency`, `method`, `due_date`, `paid_date`, `status`

### Relaciones

```
trainers (1) ──< clients (N)
trainers (1) ──< routines (N)
clients  (1) ──< routines (N)
routines (1) ──< routine_exercises (N) >── (1) exercises
clients  (1) ──< session_logs (N)
clients  (1) ──< payments (N)
```

### Row Level Security (RLS) — política target

> **Estado actual:** RLS está **deshabilitado** en `clients` y `exercises` para desarrollo con un `trainer_id` demo fijo. Esto se cambia antes del MVP público.

Target al integrar Supabase Auth:
- `clients`, `routines`, `routine_exercises`, `session_logs`, `payments`: solo el coach dueño (`trainer_id = auth.uid()`).
- `exercises`: lectura pública del catálogo, escritura solo del creador cuando `is_custom = true`.

---

## Estructura de rutas (Next.js App Router)

```
app/
├── (landing)/              ← landing pública
├── blox/
│   ├── admin/              ← panel del coach (core del producto)
│   │   ├── (panel)/
│   │   │   ├── dashboard/
│   │   │   ├── clientes/
│   │   │   ├── ejercicios/
│   │   │   ├── rutinas/    ← incluye /nueva
│   │   │   ├── planes/
│   │   │   └── perfil/
│   │   └── login/
│   └── app/                ← vista del alumno (sesión, rutina, perfil)
│       ├── sesion/
│       ├── rutina/
│       └── perfil/
├── trainer/                ← legacy, a consolidar con /blox/admin
├── entrenar/               ← legacy cookie-auth demo, a migrar
├── admin/                  ← admin interno (gestión waitlist etc.)
├── login/
└── api/
    ├── blox-auth/
    ├── blox-admin/
    └── waitlist/
```

### Deuda técnica conocida
- Hay rutas paralelas (`/trainer`, `/entrenar`, `/blox/admin`) por historia del proyecto. La fuente de verdad es **`/blox/admin`** y **`/blox/app`**. Consolidar antes del MVP.
- Auth hoy es cookie firmada + contraseña única (demo). Migrar a **Supabase Auth** (Google + email) antes de abrir registro.
- `trainer_id` es un UUID demo fijo. Reemplazar por `auth.uid()` al activar Supabase Auth.

---

## Principios de diseño — no negociables

1. **Mobile first, siempre.** El PF usa el celu entre sesiones, no la compu.
2. **Máximo 3 taps para cualquier acción crítica.** Crear rutina, enviar, registrar RPE.
3. **Sin fricción para el cliente del PF.** Recibe un link, ve su rutina, registra. Sin registro, sin app.
4. **Feedback real > datos perfectos.** Mejor capturar el RPE con un número que un formulario de 10 campos.
5. **Paleta wellness green.** bg `#0c1e14`, accent `#72e0a0`, CTA `#3db870`. Tipografía: Syne + DM Sans.
6. **Realtime para el coach.** Cuando el atleta guarda, el coach lo ve sin recargar (usar Supabase Realtime).
7. **Ante la duda entre simple y completo: elegir simple.**

---

## Convenciones de código

- **TypeScript estricto**, nada de `any` salvo justificación.
- **Server Components por default.** Solo usar `"use client"` cuando hace falta estado, efectos o handlers.
- **Mutaciones via Server Actions** (o route handlers en `app/api/*`) — nunca exponer `service_role` al cliente.
- **Supabase client:**
  - Browser: `NEXT_PUBLIC_SUPABASE_ANON_KEY` (respeta RLS).
  - Server: `SUPABASE_SERVICE_ROLE_KEY` solo en route handlers/server actions/scripts.
- **Formularios:** `react-hook-form` + `zod` schemas en `lib/schemas/`.
- **UI:** shadcn/ui + Tailwind. No agregar otra librería de componentes.
- **Naming:** variables en inglés, comentarios y UI en **español rioplatense**.
- **Nada de frameworks nuevos.** Toda dependencia nueva se justifica.
- **Migraciones:** cada cambio de schema es una migración SQL nueva en `supabase/migrations/` con timestamp. Nunca editar una migración ya commiteada.

---

## Contexto de negocio — para decisiones de producto

- **Precio objetivo:** $12 USD/mes plan Fundador, $28 USD/mes plan Pro
- **Mercado:** LATAM — Argentina, México, Colombia, Chile
- **Competencia directa:** Trainerize, TrueCoach, PT Distinction — todos en inglés y caros
- **Ventaja competitiva:** en español, precio LATAM, más simple, diseñado desde entrevistas reales
- **Modelo de expansión:** PF individual → PF en gym → gym owner (bottom-up)
- **Métrica norte:** rutinas creadas por semana por coach activo

---

## Cuando Claude Code trabaje en este proyecto debe:

1. **Leer este archivo completo antes de cualquier tarea.**
2. Preguntar si algo no está claro antes de asumir.
3. No agregar dependencias sin justificación.
4. Mantener la paleta, tipografía y principios de diseño.
5. Priorizar mobile — testear mentalmente en pantalla de 390px.
6. Ante la duda entre simple y completo: elegir simple.
7. Cada feature nueva debe mapear a un JTBD de la tabla.
8. Si una feature no resuelve un pain validado, preguntar antes de construirla.
9. Los textos de la UI van en **español rioplatense** — no español neutro, no inglés.
10. Nunca commitear `service_role` keys ni `.env.local`.
11. Toda modificación de schema va como **nueva migración SQL**, nunca editar las viejas.
12. Server Components por default; client solo cuando hace falta.
