# Blox Check-in · Session Recovery 01

Experiencia efímera y mobile-first disponible en:

`/session-recovery/check-in`

## Flujo

`QR → intro → 6 preguntas → procesamiento → resultado → fin`

- Una pregunta por pantalla.
- Selección de una respuesta con un toque y avance automático.
- Corrección con el botón volver.
- Score determinístico de 0 a 100.
- Resultado individual con seis señales y disclaimer informacional.

## Privacidad

Esta versión no persiste datos. Las respuestas viven únicamente en el estado
React de la pestaña mientras la experiencia está abierta:

- no usa Supabase ni route handlers;
- no usa `localStorage`, `sessionStorage`, cookies ni IndexedDB;
- no solicita datos personales;
- no envía respuestas a analytics;
- cerrar o recargar descarta todo.

La página general puede conservar la medición de visita ya instalada en el sitio,
pero ninguna respuesta ni score se incluye en esos eventos.

## Score

Cada respuesta vale de 1 a 5, siempre ordenada de peor a mejor estado percibido.

```ts
average = sum(answers) / 6
score = Math.round(((average - 1) / 4) * 100)
```

Fuente auditable: `lib/sessions/check-in.ts`.

## Fuera de alcance

La persistencia anónima y las estadísticas agregadas del evento no se implementan
porque la decisión actual es no guardar las respuestas en ningún lado. Si esa
decisión cambia, debe diseñarse como un flujo separado y explícito.
