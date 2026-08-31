# Baja del custom domain de Supabase

> Análisis del impacto de dar de baja el plan Pro (31 ago 2026) y runbook para
> volver a dejar todo en pie. Escrito con el sistema roto en la mano, no de memoria.

---

## Decisión tomada: volver a Pro, sin el add-on de custom domain

El 31 de agosto se pasó a Free y, a la vista del impacto, se decidió **volver a Pro
pero sin el add-on de custom domain** ($10/mes que no se justificaban).

**Lo que hay que entender:** volver a Pro **no resucita `auth.getblox.io`**. El host
venía del add-on, no del plan. Se dio de baja, su configuración se borró, y volver a
tenerlo exigiría contratarlo de nuevo y re-verificar el dominio.

Por eso el runbook de abajo **sigue valiendo entero**. La app queda caída hasta que
se haga el paso 1, esté en Pro o en Free.

La contracara es buena: esto pasa a ser una **migración de una sola vez**. Se hace,
y no se piensa nunca más. Queda un host menos que mantener, una verificación menos
que renovar y $10/mes menos.

| | Free (donde estamos) | Pro sin add-on (a donde vamos) |
|---|---|---|
| `auth.getblox.io` | muerto | **sigue muerto** — el arreglo es el mismo |
| Backups diarios + PITR | no hay | **vuelven** |
| Pausa a los 7 días | sí | no |
| Techos (base / storage / egress) | 500 MB / 1 GB / 5 GB | 8 GB / 100 GB / 250 GB |
| Retención de logs | 1 día | 7 días |
| Rate limit de mails de Auth | fijo y bajo | configurable |

Un detalle honesto: los backups **empiezan a correr desde que reactivás Pro**. No hay
backup que cubra la ventana en que estuviste en Free.

---

## Qué pasó, en una línea

El plan Pro incluía el add-on de **custom domain**: la API de Supabase respondía en
`https://auth.getblox.io`. Al pasar a Free ese add-on se cae, el host deja de
existir, y **producción sigue apuntando ahí**. La web carga; nada que hable con la
base funciona. Por eso no podés entrar.

---

## Evidencia (chequeado en producción)

| Chequeo | Resultado | Lectura |
|---|---|---|
| `auth.getblox.io/auth/v1/health` | no responde (`000`) | el custom domain está muerto |
| `xxqugejhburtqvqgfaep.supabase.co/auth/v1/health` | `401` | el proyecto está **vivo** y no pausado |
| `getblox.io`, `coach.`, `club.` | `200` | Vercel deploya bien, el front está sano |
| `GET /api/push/test` en prod | `"tableError": "TypeError: fetch failed"` | el server **no llega** a Supabase |

Ese último es el clavo: no es una tabla que falta ni una migración sin correr. Es
que `NEXT_PUBLIC_SUPABASE_URL` en Vercel vale `https://auth.getblox.io` y ese host
ya no resuelve.

---

## Runbook — estado al 31 ago 2026

### P0 · Devolver la app a la vida

1. ✅ **HECHO — Vercel → Environment Variables**
   `NEXT_PUBLIC_SUPABASE_URL` = `https://xxqugejhburtqvqgfaep.supabase.co` + redeploy.
   Verificado: `/api/push/test` en producción devuelve `tableExists: true` y lee
   filas. La base responde.

2. ✅ **NO HACE FALTA — Google Cloud Console**
   Se probó el flujo real contra Google: Supabase manda
   `redirect_uri=https://xxqugejhburtqvqgfaep.supabase.co/auth/v1/callback` y Google
   devuelve la pantalla de login normal, sin `redirect_uri_mismatch`. Esa URI ya
   estaba autorizada en el cliente OAuth `433546585622-p2dh3ldfko5…`. No hay nada que
   tocar.

3. ⚠️ **VERIFICAR — Supabase → Authentication → URL Configuration**
   Es la lista blanca de "a dónde puede volver el usuario después de autenticarse".
   Si una URL no está acá, Supabase la ignora y manda a todos al *Site URL*. Afecta
   dos cosas: el login con Google de atletas y los links de recuperar contraseña.

   - **Site URL:** `https://www.getblox.io`
   - **Redirect URLs** (uno por línea, el `/**` es comodín):
     ```
     https://www.getblox.io/**
     https://getblox.io/**
     https://athletes.getblox.io/**
     https://coach.getblox.io/**
     https://club.getblox.io/**
     http://localhost:3000/**
     ```
   Si aparece algo con `auth.getblox.io`, borralo. La forma rápida de probarlo:
   entrar a `athletes.getblox.io/login` y darle a "Continuar con Google" — si volvés
   a la app logueado, está bien.

### P1 · Reparar lo que quedó guardado

4. **Correr `supabase/scripts/fix-storage-urls-custom-domain.sql`** en el SQL Editor.
   Todo lo que se subió mientras el custom domain estuvo activo guardó la URL
   pública **absoluta** con ese host: avatares de coaches y atletas, logos de
   partners, capturas de feedback. Cambiar la env var no toca esas filas — esas
   imágenes quedan rotas hasta que corras el script. Es idempotente y trae un paso
   de diagnóstico que solo cuenta antes de escribir.

5. **DNS: borrar el CNAME de `auth.getblox.io`.** Cosmético, pero evita que dentro
   de seis meses alguien crea que ese host debería andar.

6. 🔴 **Vercel → Environment Variables → `CRON_SECRET`.**
   No tiene que ver con el downgrade, pero salió a la luz revisándolo:
   **`CRON_SECRET` no está seteado en producción.** El chequeo viejo era "si hay
   secreto validalo, si no hay dejá pasar", así que
   `https://www.getblox.io/api/cron/routine-kickoff` respondía `200` a cualquiera
   desde internet — una ruta que corre con el service role y manda mails a atletas.

   Ya está arreglado en el código (`lib/cron-auth.ts`): en producción, sin secreto,
   la ruta devuelve 503 en vez de ejecutarse. **Hay que cargar la variable**, con
   cualquier string largo y aleatorio; Vercel se lo manda solo a los crons. Hasta que
   la cargues, los dos crons no corren.

---

## Efectos colaterales que ya están ocurriendo

- **Todos quedan deslogueados, una sola vez.** `supabase-js` deriva la clave de
  sesión del host: era `sb-auth-auth-token`, pasa a ser `sb-<ref>-auth-token`. Las
  sesiones viejas no se pueden leer con la clave nueva. Es inevitable y no tiene
  arreglo — conviene avisarles a los clubes antes de que lo descubran solos.
- **Cookies espejo huérfanas.** El SSO entre subdominios espeja la sesión en
  cookies `blox_sso__*` sobre `.getblox.io` con 400 días de vida. Las de la clave
  vieja quedaban viajando en cada request a cada subdominio. **Ya está arreglado**
  en `lib/supabase/cross-domain-storage.ts` (barrido automático).
- **Los dos crons diarios están fallando** desde el downgrade: pegan contra la app,
  la app no llega a la base. Ver el punto de la pausa más abajo.

---

## Riesgos de la ventana en Free

Todo esto **se cierra solo al reactivar Pro**. Vale mientras tanto — y el punto 1
importa incluso después, porque deja un agujero histórico.

1. **Sin backups diarios ni PITR.** El más grave y el más silencioso. En Free no hay
   backups automáticos: si algo se borra, no hay de dónde traerlo. Al volver a Pro
   los backups arrancan de cero: **la ventana en Free queda sin cobertura para
   siempre**. Si en estos días se tocó algo delicado, no hay red.
2. **Pausa por inactividad a los 7 días.** Free pausa el proyecto si no registra
   actividad. Los crons diarios normalmente lo mantienen despierto — pero **ahora
   están fallando**, así que el contador está corriendo. Se termina al volver a Pro.
3. **Techos duros:** 500 MB de base, 1 GB de storage, 5 GB de egress por mes. Si la
   base pasa los 500 MB el proyecto se pone en **read-only**.
4. **Retención de logs: 1 día** (eran 7). Menos margen para debuggear algo de ayer.
5. **2 proyectos activos por organización.** Tenés prod + staging: estás justo en el
   límite, no entra un tercero.

## Lo que conviene hacer igual, esté en Pro o en Free

**Emails de Auth por SMTP propio.** `resetPasswordForEmail` (login de coach y de
atleta) y `signInWithOtp` (login de equipo) salen por el SMTP compartido de Supabase,
que Supabase mismo declara **no apto para producción** en cualquier plan: en Pro se
puede subir el rate limit, pero la entrega sigue siendo de un remitente compartido y
cae en spam con facilidad.

Ya tenés `RESEND_API_KEY` y el dominio andando. Configurar Resend en
*Auth → SMTP Settings* saca el cuello de botella, mejora la entrega y no suma un
peso. Es la mejora de mayor retorno que queda pendiente acá.

---

## Lo que NO se rompe

Buenas noticias, y son varias:

- **No hay una sola URL de Supabase hardcodeada en el repo.** Todo sale de
  `NEXT_PUBLIC_SUPABASE_URL`. El arreglo es una variable de entorno, no código.
- **No hay Edge Functions, ni `pg_cron`, ni extensiones** — nada que dependa del plan.
- **Realtime** (convocatorias) entra cómodo en los límites de Free.
- **El service worker** detecta Supabase por *path*, no por dominio, así que
  sobrevive el cambio de host sin tocar nada. Incluso los SW viejos cacheados en
  celulares de atletas siguen funcionando.
- **Vercel, los subdominios y el DNS del producto** no los toca este downgrade.

---

## Cierre

Con la vuelta a Pro queda una sola cosa por decidir, y es de fondo, no de esta
urgencia: **si los backups de Supabase alcanzan como única red**. Un GitHub Action
con `pg_dump` diario contra un artifact privado da una copia fuera de Supabase a
costo cero. No es obligatorio teniendo PITR, pero es la diferencia entre "puedo
recuperar" y "puedo recuperar aunque el problema sea Supabase".

Lo demás ya está: el runbook de arriba y el SMTP propio.
