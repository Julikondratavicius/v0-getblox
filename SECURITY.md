# Seguridad

## Secretos

- Valores reales solo en **`.env.local`** o en variables del host (p. ej. Vercel). Ese archivo **no** debe commitearse.
- El repositorio solo incluye **`.env.example`** con datos de ejemplo; nunca pegues claves privadas ahí.

## Si filtraste una clave

1. **Rotá** la clave en el proveedor correspondiente (dashboard del servicio) y actualizá `.env.local` / variables del host.
2. Si llegó a un commit público, asumí que está comprometida aunque borres el archivo después.

## Reportar vulnerabilidades

Si encontrás un problema de seguridad en este proyecto, escribinos por un canal privado del equipo (no en un issue público) hasta que haya corrección.
