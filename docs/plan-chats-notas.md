# Chats y notas rápidas — piloto super admin

## Estado al 6 de agosto de 2026

La base del módulo ya existe y no hace falta reconstruirla:

- bandeja del coach en `/blox/admin/mensajes`;
- chat bidireccional coach ↔ atleta dentro de BLOX;
- mensajes en tiempo real y aviso push al atleta;
- notas internas asociadas a cada atleta y excluidas de su app;
- plantillas rápidas de mensajes;
- historial único por atleta.

La feature `mensajes` está apagada globalmente y `resolveFeatures()` la habilita
automáticamente para `is_superadmin`. Por lo tanto, el piloto queda visible sólo
para super admin sin abrirlo todavía al resto de los planes.

## JTBD y dolor que resuelve

Se conecta con el JTBD de registrar feedback semanal en un solo lugar. El chat
captura el ida y vuelta operativo y la nota rápida permite guardar contexto que
el coach no quiere enviar: molestias, acuerdos, recordatorios o próximos ajustes.
BLOX complementa WhatsApp; no intenta reemplazar la relación humana.

## Alcance del piloto

1. Entrar a Chats desde desktop o desde la barra mobile.
2. Elegir un atleta.
3. Enviar un mensaje que llega a la app de BLOX.
4. Cambiar a `Nota interna` y guardar una nota privada en un toque.
5. Alternar entre todo el historial y sólo las notas.
6. Recibir mensajes nuevos sin recargar.

## Fuera de alcance por ahora

- integración oficial de envío o sincronización con WhatsApp;
- adjuntos, audio y video;
- chats grupales;
- edición o borrado de mensajes y notas;
- automatizaciones o resúmenes con IA;
- acceso transversal del super admin a conversaciones de otros coaches.

## Criterios de aceptación del piloto

- un coach super admin ve `Chats y notas`; un coach común no ve el módulo;
- una nota interna nunca aparece en la app del atleta;
- enviar un mensaje o guardar una nota requiere como máximo tres taps desde la
  navegación principal;
- la interfaz funciona a 390 px sin perder el compositor ni la navegación;
- mensajes nuevos actualizan el historial y la bandeja en tiempo real;
- los estados vacío, cargando, error y envío deshabilitado son comprensibles.

## Qué medir antes de abrirlo a un plan

- coaches que abren Chats por semana;
- conversaciones activas por coach;
- notas internas creadas por coach y por atleta;
- tiempo entre mensaje del atleta y respuesta del coach;
- errores de envío y entregas de push fallidas;
- entrevistas cortas: si el módulo evitó buscar información en WhatsApp o en
  notas sueltas.

## Próxima decisión

Después del piloto, decidir si `mensajes` se abre al plan Coach removiéndolo de
`GLOBAL_DISABLED_FEATURES`. Antes de hacerlo conviene auditar permisos de lectura
y marcado como leído, privacidad de datos sensibles y comportamiento de push en
iOS y Android reales.
