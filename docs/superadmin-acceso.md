# El superadmin no es una llave maestra

> Estado: **plan, nada tocado**. Documento de diseño.
> Fecha: 2026-08-06. Disparado por la decisión del founder: *"ese mail no tiene
> que tener acceso a ningún otro admin más allá que el propio"*.

---

## 1. La decisión

`getbloxapp@gmail.com` (`trainers.is_superadmin = true`) hoy puede leer y
escribir los datos de **todos** los clubes de la plataforma. Eso deja de ser
así. El superadmin queda reducido a **administración de plataforma**, sin
acceso a los datos de clubes de los que no es miembro.

Dos motivos, y el segundo es el que importa:

1. **Higiene.** Nadie necesita poder leer las fichas médicas de los jugadores
   de un club cliente desde una cuenta de servicio.
2. **Es un compromiso que vamos a tener que sostener por escrito.** En cuanto
   un club pregunte "¿quién puede ver esto?", la respuesta tiene que ser "el
   cuerpo técnico que ustedes autorizan", no "el cuerpo técnico y nosotros".
   Con la capa legal (privacidad / AAIP) todavía pendiente, es mejor no
   escribir una promesa que el código no cumple.

## 2. Lo que puede hoy — verificado en el código

**Bypass en la capa de aplicación**
- `canReadClub()` en [access.ts](lib/club/access.ts) devuelve `true` para
  superadmin antes de mirar membresías. Como **todas** las rutas de
  `/api/club/*` pegan con service_role y validan con esa función, el
  superadmin entra a cualquier club.
- [`/api/blox-admin/clubs`](app/api/blox-admin/clubs/route.ts) lista **todos**
  los clubes de la plataforma.
- `resolveFeatures()` corta en la primera línea: `if (isSuperadmin) return
  ALL_FEATURES`.

**Bypass en la base — ~20 tablas con política `FOR ALL`**

`clubs` · `squads` · `squad_staff` · `players` · `player_position_group` ·
`player_medical_records` · `player_marks` · `mark_validations` ·
`position_groups` · `workspace_memberships` · `club_invitations` ·
`club_events` · `event_call_ups` · `event_checkins` ·
`event_notifications_sent` · `test_sessions` · `test_session_athletes` ·
`test_session_movements` · `test_results` · `organizations`

Todas con la misma forma:

```sql
CREATE POLICY "superadmin_manage_x" ON public.x
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );
```

> ⚠️ Esta lista sale de leer las migraciones del repo. Como las migraciones se
> corren a mano en Supabase, **el estado real de la base puede diferir**. Antes
> de tocar nada hay que listar las políticas vivas en producción.

## 3. Lo que sí tiene que poder seguir haciendo

Acá está el riesgo de pasarse de rosca. Hay cosas que son administración de
plataforma legítima y que si se rompen, se rompe el producto:

| Sigue | Se va |
|---|---|
| Crear clubes y darles de alta | Leer el plantel de un club ajeno |
| Gestionar planes, organizaciones y feature flags | Leer eventos, convocatorias, Pulse de un club ajeno |
| Partners y beneficios | Leer fichas médicas o marcas de jugadores ajenos |
| Waitlist, soporte, panel `/admin` | Escribir cualquier dato de un club ajeno |
| Ver **métricas agregadas** (cuántos clubes, cuántas notas) | Ver el **contenido** que produce un club |
| Todas las features prendidas **en su propia cuenta** | Entrar al panel de un club del que no es miembro |

La línea es simple: **puede administrar la plataforma, no puede leer el
contenido de los clientes.**

## 4. El caso incómodo: soporte

Cuando un club escriba "no me aparece la convocatoria", alguien va a necesitar
mirar. Tres opciones, de menor a mayor esfuerzo:

1. **Que el club invite a la cuenta de soporte** como staff, y la saque
   después. Cero código, deja rastro en el propio panel del club, y el
   consentimiento es explícito. **Es la que propongo para empezar.**
2. **Acceso temporal con vencimiento** — un `support_grants` con TTL que el
   club aprueba. Es la versión buena, pero es una feature entera.
3. Dejar el bypass y confiar. Es lo de hoy.

## 5. Plan por fases

**Fase 1 — Cortar el bypass de aplicación** *(chico, reversible, alto impacto)*
Sacar el `if (trainer.is_superadmin) return true` de `canReadClub()`. Con eso
solo, el superadmin ya no entra a `/api/club/*` de clubes ajenos, porque todas
las rutas pasan por ahí. Es una línea y es el 80% del beneficio.

**Fase 2 — Auditar y podar las políticas RLS**
Listar las políticas vivas en producción, y bajar las `FOR ALL` de las tablas
de contenido (plantel, eventos, check-ins, marcas, fichas médicas). Se
conservan en las de plataforma (`clubs`, `organizations`, `club_invitations`).
Cada baja va como migración nueva e idempotente.

**Fase 3 — Separar "administrar" de "leer"**
Revisar `/api/blox-admin/*`: que listar clubes devuelva metadata (nombre, plan,
alta, conteos) y **no** contenido.

**Fase 4 — Soporte con consentimiento**
Solo si la opción 1 de §4 resulta molesta en la práctica.

## 6. Cómo se prueban las features nuevas a partir de ahora

Esto es lo que destraba el diseño de la Libreta, y **no depende de nada de lo
anterior**: el mecanismo ya existe.

`resolveFeatures()` resuelve cinco niveles, y el nivel 3 es
**`trainers.features` (JSONB) — overrides por cuenta**. Para probar una feature
nueva:

1. Se agrega al tipo `FeatureFlags`.
2. Queda en `false` en todos los planes.
3. Se prende en `trainers.features` de la cuenta que la prueba:
   `{"libreta": true}`.

**Regla nueva: las features en testing se gatean por cuenta, no por
`is_superadmin`.** Colgarlas del flag de superadmin las esconde justo de la
cuenta con la que se usa el producto todos los días, y las ata a un flag que
está por perder poder.

Las que hoy están colgadas de `is_superadmin` (testeos, armador v2, partners,
pegar-plan, grupos, colaboradores) se pueden migrar de a una, sin apuro. No es
bloqueante.

## 7. Riesgos

- **Quedarse afuera.** Si la cuenta con la que se administra pierde acceso
  antes de tener membresía real en el club que quiere ver, no entra más. Orden
  correcto: **primero** asegurar la membresía, **después** cortar el bypass.
- **El self-heal de invitaciones** hace UNION de permisos y nunca los baja
  (migración `20260714170000`). Hay que confirmar que sacar el bypass no lo
  deja en un estado raro.
- **`canEditRoster` y `getAccess` tienen que seguir coincidiendo** — cuando
  estas reglas divergen aparecen bugs de permisos difíciles de rastrear.
- **Deriva entre repo y base.** Las políticas vivas mandan, no las migraciones
  del repo.

## 8. Decisiones tomadas (founder, 2026-08-06)

1. **La cuenta de prueba es `getbloxapp`, con un club propio.** Ahí se prenden
   los flags de las features nuevas y ahí se prueban.
2. **Club de prueba nuevo**, no Caranchos. Hay que cargarle plantel y algún
   evento, si no el contexto automático de la Libreta no tiene qué detectar.
3. **El corte va primero**, antes de construir la Libreta.
4. **Soporte:** empieza con "que el club te invite" (§4.1). El acceso temporal
   con vencimiento queda para cuando moleste.

---

## 9. Orden de ejecución — y por qué este orden

Verificado en el código, dos cosas rompen el camino obvio. Si se corta el
bypass sin arreglarlas antes, **la cuenta queda afuera de su propio club**.

### 🔴 Bloqueante 1 — crear un club no te hace miembro

`POST /api/blox-admin/clubs`
([route.ts](app/api/blox-admin/clubs/route.ts)) inserta el club y el squad
"Plantel", y **nunca inserta una fila en `workspace_memberships`** para quien
lo crea. Las membresías solo nacen del flujo de invitación
(`accept_club_invitation`) y del self-heal.

Hoy no se nota porque el bypass de superadmin tapa el agujero. En cuanto se
corte, `getbloxapp` crea su club de prueba y **no puede entrar**.

*Arreglo:* que la creación de club deje al creador como miembro del workspace
**y** como `squad_staff` del Plantel con permisos completos. Es la operación
que ya hace `accept_club_invitation`, aplicada al que crea. Sirve para
cualquiera que cree un club, no solo para la cuenta de prueba.

### 🔴 Bloqueante 2 — el panel de club no lee las features de la cuenta

[app/club/(panel)/layout.tsx:43](app/club/(panel)/layout.tsx:43) hardcodea:

```tsx
plan="club"  is_superadmin={false}  dbFeatures={{}}  orgFeatures={{}}
```

O sea: **adentro del panel de club, `useFeatures()` resuelve solo desde
`PLAN_FEATURES.club`.** Los overrides por cuenta (`trainers.features`) no
llegan. Por eso las features de club que hoy están en testing se gatean con
chequeos sueltos de `is_superadmin` adentro de cada componente y cada API, en
vez de por flag.

*Arreglo:* que el layout cargue la fila de `trainers` (features, plan, org) y
la pase al `CoachProvider`, como ya hace `blox-admin-access-gate`. Sin esto,
**el gating por cuenta de la Libreta no funciona** y volvemos a los chequeos
sueltos.

### La secuencia

| # | Paso | Estado |
|---|---|---|
| 0 | Arreglar los dos bloqueantes de arriba | ✅ **hecho** (ver abajo) |
| 1 | Crear el club de prueba de `getbloxapp` con plantel y eventos | ⬜ correr `supabase/scripts/seed-club-laboratorio.sql` a mano |
| 2 | Verificar que entra sin depender del bypass | ⬜ **el paso que no se saltea** |
| 3 | Cortar el bypass de `canReadClub()` | ⬜ una línea, 80% del beneficio |
| 4 | Podar las políticas RLS de las tablas de contenido | ⬜ listar primero las políticas vivas en prod |
| 5 | Recién ahí, la Libreta | ⬜ nace en el mundo nuevo |

### Paso 0 — qué se tocó

- **`lib/club/staff-roles.ts`** (nuevo): `ROLE_DEFAULTS` / `ROLE_LABELS` en un
  solo lugar. Estaban embebidos en el route de invitaciones y ahora los
  comparte quien crea el club.
- **`app/api/blox-admin/clubs/route.ts`**: al crear un club, el creador queda
  como `workspace_memberships` (rol `club_admin`) **y** como `squad_staff` del
  Plantel con permisos completos, salvo `can_view_medical`. Ambos upsert, así
  que es idempotente. Si falla la membresía devuelve 500 con mensaje claro en
  vez de dejar un club fantasma sin dueño.
- **`app/club/(panel)/layout.tsx`**: carga la fila de `trainers` y pasa
  `is_superadmin`, `features` y `avatar_url` al `CoachProvider`. `plan` sigue
  siendo `"club"` a propósito — adentro del panel manda el plan del workspace,
  no el personal del coach. Espera esa carga antes de renderizar, para que una
  feature gateada por cuenta no aparezca y desaparezca; si la consulta falla,
  cae a los defaults de antes en vez de colgarse.

### Paso 1 — el club de prueba

`supabase/scripts/seed-club-laboratorio.sql`, idempotente, con **datos
inventados**: Club Laboratorio (slug `laboratorio`), squads Plantel y Primera,
12 jugadores de nombres obviamente falsos (Ana Prueba, Bruno Ensayo…) con
estados variados para que el semáforo tenga qué mostrar, y 3 eventos — uno
**hoy** 19:00–21:00, para que la detección de "evento en curso" de la Libreta
tenga qué detectar.

Busca la cuenta por email y falla ruidosamente si no existe. Termina con un
SELECT de verificación: **si devuelve 0 filas, no cortes el bypass todavía.**

Los pasos 3 y 4 se pueden revertir sin perder datos. El paso 0 es un arreglo
que conviene igual, con o sin este plan.
