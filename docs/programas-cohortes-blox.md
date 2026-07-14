# BLOX Programas / Cohortes

## Tesis

Programas es la capa que convierte un objetivo con fecha en un sistema operativo para el coach: atletas, evento, semanas, sesiones, rutinas, adherencia, alertas y reporte.

No es una app nueva para atletas y no reemplaza el core de BLOX. El core se mantiene: clientes, ejercicios, rutinas, seguimiento y pagos. Programas usa esas piezas para vender y ejecutar bloques de entrenamiento con una promesa comercial mas clara.

## Posicionamiento

Para el coach:

> Armá una cohorte para un objetivo concreto, prepará a tus atletas durante 8-12 semanas y llegá al evento con seguimiento real.

Para el gimnasio o box:

> Convertí una carrera, competencia o desafío interno en un programa de retención con control de adherencia y alertas.

## Arquitectura de producto

```txt
Core BLOX
  clientes
  ejercicios
  rutinas
  sesiones
  pagos

Programas
  evento objetivo opcional
  vertical
  atletas asignados
  semanas
  sesiones
  rutinas vinculadas
  check-ins
  alertas
  reportes

Verticales
  Hybrid Performance
  HYROX
  CrossFit
  Running 10K / 21K
  Fuerza / hipertrofia
  Vuelta de lesión
  Desafío de gimnasio
```

## Decisiones

- `Rutinas` sigue existiendo como recurso core reutilizable.
- Un programa puede vincular rutinas existentes o crear sesiones propias por semana.
- Las verticales son templates de comportamiento, no productos separados.
- El catálogo de eventos arranca curado/manual y permite eventos propios del coach o club.
- La selección de eventos muestra solo fechas posteriores al día actual.
- El atleta no necesita instalar nada; la experiencia futura debe seguir siendo por link.
- Durante testing, la feature queda solo para superadmin con `GLOBAL_DISABLED_FEATURES`.

## MVP

1. Crear programa
   - nombre
   - vertical
   - evento o fecha objetivo
   - duración
   - atletas

2. Vista del programa
   - estado
   - semana actual
   - atletas asignados
   - adherencia
   - alertas
   - foco operativo

3. Planificación semanal
   - semanas
   - sesiones
   - vínculo opcional con rutina
   - tipo de sesión: fuerza, running, hybrid, skill, recovery, test, competencia

4. Check-in
   - sueño
   - fatiga
   - dolor
   - estrés
   - motivación
   - RPE
   - readiness verde/amarillo/rojo

5. Alertas
   - no respondió
   - baja adherencia
   - fatiga alta
   - dolor
   - taper

6. Reporte
   - resumen del programa
   - resultado del evento
   - aprendizajes para el próximo ciclo

## Vertical inicial recomendada

La primera vertical comercial debería ser `Hybrid Performance / HYROX`.

Motivos:

- Es una oportunidad concreta y vendible.
- Encaja con la base actual de BLOX: rutinas, marcas, WODs, Hyrox y seguimiento.
- Da una excusa natural para vender programas de 8-12 semanas.
- Permite diferenciarse frente a herramientas genéricas de fitness.

## Fases

### Fase 1: superadmin

- pantalla `/blox/admin/programas`
- feature flag `programas` apagada globalmente
- datos demo + roster real cuando esté disponible
- migración fundacional
- validación de UX y lenguaje comercial

### Fase 2: persistencia real

- repositorio Supabase `programsRepo`
- crear/editar programas
- asignar atletas
- crear semanas/sesiones
- vincular rutinas existentes
- listar eventos publicados

### Fase 3: experiencia del atleta

- link público de programa
- check-in simple
- sesión del día
- readiness visible
- feedback post-evento

### Fase 4: inteligencia de performance

- baseline tests por vertical
- simulaciones parciales
- pacing
- comparación contra estándares
- race report avanzado

## Modelo de datos inicial

La migración `20260714120000_programs_cohorts_foundation.sql` crea:

- `program_events`
- `programs`
- `program_members`
- `program_weeks`
- `program_sessions`
- `program_checkins`
- `program_alerts`
- `program_reports`

La relación clave es:

```txt
programs
  -> program_events (opcional)
  -> program_members -> clients
  -> program_weeks
  -> program_sessions -> routines (opcional)
  -> program_checkins
  -> program_alerts
  -> program_reports
```

## Criterio comercial

Programas permite empaquetar valor:

- Free: sin programas.
- Coach/Pro: programas individuales limitados.
- Box/Studio: programas con cohortes y más atletas.
- Gym/Club: múltiples coaches, reportes y eventos propios.

La feature está preparada para ser Pro+, pero queda oculta por `GLOBAL_DISABLED_FEATURES` hasta terminar testing.
