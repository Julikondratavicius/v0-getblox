-- ─────────────────────────────────────────────────────────────────────────────
-- Reparar URLs de Storage que quedaron apuntando al custom domain dado de baja.
--
-- CONTEXTO
-- Mientras el proyecto estuvo en Supabase Pro teníamos el add-on de custom
-- domain: la API respondía en https://auth.getblox.io. Todo lo que se subió en
-- ese período guardó en la base la URL pública ABSOLUTA con ese host, porque
-- `storage.getPublicUrl()` arma la URL a partir de la URL del cliente.
--
-- Al dar de baja el add-on, auth.getblox.io deja de resolver. Cambiar
-- NEXT_PUBLIC_SUPABASE_URL en Vercel arregla las subidas nuevas, pero NO toca lo
-- ya guardado: esas filas siguen con el host viejo y las imágenes se ven rotas
-- (avatares de coaches y atletas, logos de partners, capturas de feedback).
--
-- Este script reescribe SOLO el origen de la URL. El path del objeto y el
-- cache-buster (?v=, ?t=) quedan intactos. ES IDEMPOTENTE.
--
-- CÓMO USARLO — en el SQL Editor de Supabase:
--   https://supabase.com/dashboard/project/xxqugejhburtqvqgfaep/sql/new
--
--   1. Corré el PASO 1. Devuelve una tabla con un número por fila.
--   2. Si todo da 0 → no hay nada que reparar, terminaste.
--   3. Si algo da distinto de 0 → corré el PASO 2, y después el PASO 1 otra vez
--      para confirmar que quedó en cero.
-- ─────────────────────────────────────────────────────────────────────────────


-- ═══ PASO 1 — Diagnóstico ════════════════════════════════════════════════════
-- No escribe nada. Es un SELECT común: el resultado se ve en la grilla del
-- editor. También sirve como verificación después del PASO 2.

SELECT 'trainers.avatar_url'    AS donde, count(*) AS pendientes FROM public.trainers WHERE avatar_url     LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'clients.avatar_url',         count(*) FROM public.clients  WHERE avatar_url     LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'partners.logo_url',          count(*) FROM public.partners WHERE logo_url       LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'feedback.screenshot_url',    count(*) FROM public.feedback WHERE screenshot_url LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'auth.users (metadata)',      count(*) FROM auth.users      WHERE raw_user_meta_data ->> 'avatar_url' LIKE 'https://auth.getblox.io%';


-- ═══ PASO 2 — Reparación ═════════════════════════════════════════════════════
-- Correr SOLO si el PASO 1 devolvió algún número distinto de cero.
--
-- Toca únicamente las filas que empiezan con el host viejo, así que es seguro
-- correrlo de más. Si una tabla o columna no existiera, la saltea sin romper.

DO $$
DECLARE
  old_origin CONSTANT text := 'https://auth.getblox.io';
  new_origin CONSTANT text := 'https://xxqugejhburtqvqgfaep.supabase.co';
  pares      CONSTANT text[][] := ARRAY[
    ['public', 'trainers', 'avatar_url'],
    ['public', 'clients',  'avatar_url'],
    ['public', 'partners', 'logo_url'],
    ['public', 'feedback', 'screenshot_url']
  ];
  i int;
  n int;
BEGIN
  FOR i IN 1 .. array_length(pares, 1) LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = pares[i][1]
        AND table_name   = pares[i][2]
        AND column_name  = pares[i][3]
    ) THEN
      EXECUTE format(
        'UPDATE %I.%I SET %I = $1 || substring(%I from length($2) + 1) WHERE %I LIKE $3',
        pares[i][1], pares[i][2], pares[i][3], pares[i][3], pares[i][3]
      ) USING new_origin, old_origin, old_origin || '%';
      GET DIAGNOSTICS n = ROW_COUNT;
      RAISE NOTICE '% .% → % fila(s) reparada(s)', pares[i][2], pares[i][3], n;
    END IF;
  END LOOP;

  -- El panel de club también espeja el avatar en la metadata de auth.
  UPDATE auth.users
  SET raw_user_meta_data = jsonb_set(
        raw_user_meta_data,
        '{avatar_url}',
        to_jsonb(new_origin || substring(raw_user_meta_data ->> 'avatar_url' from length(old_origin) + 1))
      )
  WHERE raw_user_meta_data ->> 'avatar_url' LIKE old_origin || '%';
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'auth.users → % fila(s) reparada(s)', n;
END $$;
