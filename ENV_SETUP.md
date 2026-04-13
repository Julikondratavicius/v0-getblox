# Setup de `.env.local` y Supabase — troubleshooting

Guía específica para los problemas que vienen dando vueltas con el `.env.local` en este proyecto.

---

## 1. Qué variables necesitás

Copiá `.env.example` a `.env.local` y completá **solo lo necesario**:

```bash
# .env.local (en la raíz del proyecto, al lado de package.json)

# Supabase — obligatorias para que el admin hable con la DB
NEXT_PUBLIC_SUPABASE_URL="https://xxxxxxxxxxxxxxxxxxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGci...la-anon-key-publica..."

# Solo si vas a correr el seed de ejercicios o scripts server-side.
# NUNCA commitear. NUNCA exponer al browser.
SUPABASE_SERVICE_ROLE_KEY="eyJhbGci...la-service-role...jamás-en-frontend..."

# Auth demo del panel (opcional, solo si querés proteger con contraseña).
# Si no definís BLOX_AUTH_SECRET, el middleware te deja pasar sin login.
BLOX_AUTH_DISABLE="true"
```

### Dónde conseguir las keys de Supabase
1. Entrá a https://supabase.com/dashboard
2. Seleccioná tu proyecto BLOX
3. Settings (engranaje) → **API**
4. Copiá:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (solo si vas a correr scripts)

---

## 2. Los 5 errores típicos (por orden de frecuencia)

### ❌ Error 1: editaste `.env.local` y no reiniciaste `pnpm dev`
**Síntoma:** sigue diciendo "Supabase no configurado" aunque ya pusiste las keys.
**Fix:** Next.js **solo lee `.env.local` al arrancar**. Si lo editás con `pnpm dev` corriendo:
```bash
# Ctrl+C para parar el dev server
pnpm dev
```
Cada vez que tocás `.env.local`, reiniciá. No hay hot reload para env vars.

### ❌ Error 2: pusiste las keys con comillas mal formateadas
**Síntoma:** la app crashea al arrancar o dice que la key es inválida.
**Fix:** usá comillas dobles simples, **sin** `export`:
```bash
# ✅ BIEN
NEXT_PUBLIC_SUPABASE_URL="https://abc.supabase.co"

# ❌ MAL — no va `export`
export NEXT_PUBLIC_SUPABASE_URL="https://abc.supabase.co"

# ❌ MAL — comillas simples no funcionan en todos los parsers
NEXT_PUBLIC_SUPABASE_URL='https://abc.supabase.co'

# ❌ MAL — espacios alrededor del igual
NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co"
```

### ❌ Error 3: nombre de variable viejo en Vercel
**Síntoma:** funciona en local pero en producción (Vercel) falla.
**Fix:** `lib/supabaseClient.ts` soporta DOS nombres:
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (el estándar)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` (el que Vercel inyecta cuando integrás Supabase desde el marketplace)

Si en Vercel tenés una y en local otra, funciona igual. Pero verificá en Vercel → Project → Settings → Environment Variables que tengas **al menos una de las dos**. Si no tenés ninguna, el deploy levanta pero la app no puede hablar con la DB.

### ❌ Error 4: `.env.local` está en la carpeta incorrecta
**Síntoma:** Next.js simplemente ignora el archivo.
**Fix:** tiene que estar en la **raíz del repo**, al lado de `package.json`. No en `/app`, no en `/lib`. En este proyecto, la ruta exacta es:
```
C:\Users\kondr\v0-getblox\.env.local
```
Verificá con:
```bash
ls -la .env.local
```

### ❌ Error 5: copiaste la `service_role` key al frontend
**Síntoma:** funciona pero es un **agujero de seguridad gravísimo**.
**Fix:** la `service_role` key **rompe RLS** — quien la tenga puede leer/escribir todo. NUNCA la pongas en una variable `NEXT_PUBLIC_*`. Solo va en `SUPABASE_SERVICE_ROLE_KEY` y solo se usa desde:
- Scripts de Node (`scripts/*.mjs`)
- Route handlers server-side (`app/api/*`)
- Server Actions / Server Components

Si ya la expusiste sin querer, **rotala inmediatamente** desde Supabase → Settings → API → Reset service_role key.

---

## 3. Cómo verificar que todo anda

Con `pnpm dev` corriendo, abrí la DevTools del browser en el panel admin y tipeá en la consola:

```js
// Debería imprimir tu URL de Supabase, no undefined
console.log(window.next?.props?.pageProps ?? 'ok')
```

O más directo: entrá a `/blox/admin/clientes` y tratá de crear un cliente. Si te tira el error:
> "Supabase no configurado: NEXT_PUBLIC_SUPABASE_URL y clave pública..."

es el **Error 1** o el **Error 4** de arriba.

---

## 4. Aplicar migraciones al correr el proyecto

Las migraciones nuevas (`20260415*`) necesitan correrse en tu proyecto de Supabase. Dos opciones:

### Opción A — SQL Editor del dashboard (recomendado para arrancar)
1. Abrí https://supabase.com/dashboard/project/_/sql/new
2. Copiá y pegá el contenido de cada archivo, **en orden cronológico**:
   - `supabase/migrations/20260415120000_create_trainers.sql`
   - `supabase/migrations/20260415120100_create_routines.sql`
   - `supabase/migrations/20260415120200_create_routine_structure.sql`
3. Corré cada uno con "Run". Confirmá que diga "Success. No rows returned" o similar.
4. Chequeá que aparezcan en Table Editor: `trainers`, `routines`, `routine_days`, `routine_sections`, `routine_exercises`, `routine_assignments`.

### Opción B — Supabase CLI (cuando quieras workflow pro)
```bash
# Una vez: instalar CLI
npm install -g supabase

# Linkear este repo a tu proyecto
supabase login
supabase link --project-ref <tu-project-ref>

# Aplicar todas las migraciones pendientes
supabase db push
```

---

## 5. Checklist final antes de desarrollar

- [ ] `.env.local` existe en la raíz del repo
- [ ] Tiene `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Las mismas keys están en Vercel → Settings → Environment Variables
- [ ] `pnpm dev` se reinició después de la última edición de `.env.local`
- [ ] En `/blox/admin/clientes` podés crear un cliente sin error
- [ ] Las 3 migraciones nuevas están aplicadas en Supabase (Table Editor muestra las tablas)
- [ ] `.env.local` **está en `.gitignore`** (verificá con `git status`, no debe aparecer como modificado)
