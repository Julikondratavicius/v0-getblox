# Flujo de trabajo — BLOX

Guía corta para trabajar sin romper producción. La idea: **nada llega a prod sin pasar por staging primero.**

## Entornos

| Entorno | Rama / origen | URL | Base de datos |
|---------|---------------|-----|---------------|
| **Producción** | `main` | getblox.io | Supabase **prod** |
| **Staging** | cualquier rama / PR | preview de Vercel (`*.vercel.app` o `staging.getblox.io`) | Supabase **staging** |
| **Local** | tu compu | localhost:3000 | la que pongas en `.env.local` |

> ⚠️ Las env vars de **Preview** en Vercel deben apuntar a la Supabase **staging**.
> Si no, los previews pegan contra la base de prod.

## Flujo para cada cambio

```
1. git checkout -b feat/lo-que-sea      # rama desde main
2. ... trabajás, commiteás ...
3. git push -u origin feat/lo-que-sea
4. Abrís un PR  →  Vercel crea un preview automático (staging)
5. Probás en el preview (con DB staging)  +  CI verde
6. Merge a main  →  Vercel deploya a producción
```

Nunca pushear directo a `main`. `main` = producción.

## Checklist antes de mergear a prod

- [ ] El CI está en verde (build pasa).
- [ ] Lo probaste en el deploy de **preview**, no solo en local.
- [ ] Si el cambio toca la base de datos: **corriste el SQL en Supabase staging primero** y funcionó.
- [ ] Mobile testeado (el coach y el alumno usan el celular — pantalla de 360–390px).
- [ ] Textos de UI en español rioplatense.

## Migraciones de base de datos

Hoy las migraciones de `supabase/migrations/` y los scripts de `supabase/scripts/`
se corren **a mano** en el SQL Editor de Supabase. Reglas:

1. El SQL debe ser **idempotente** (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`, `ON CONFLICT`, etc.).
2. Correr **siempre en staging primero**, verificar, recién después en prod.
3. Nunca editar una migración ya commiteada — crear una nueva con timestamp.

> Roadmap: migrar a Supabase CLi (`supabase db push`) para aplicar migraciones
> de forma versionada por entorno y dejar de correrlas a mano.

## Notas

- `next.config.mjs` tiene `ignoreBuildErrors: true` → errores de TypeScript **no**
  frenan el build. El job `typecheck` del CI los muestra (sin bloquear) para ir
  limpiando la deuda hasta poder apagar ese flag.
- No commitear `.env.local` ni claves `service_role`.
