-- ─────────────────────────────────────────────────────────────────────────────
-- Reparar URLs de Storage que quedaron apuntando al custom domain dado de baja.
--
-- CONTEXTO
-- Mientras el proyecto estuvo en Supabase Pro teníamos el add-on de custom
-- domain: la API respondía en https://auth.getblox.io. Todo lo que se subió en
-- ese período guardó en la base la URL pública ABSOLUTA con ese host, porque
-- `storage.getPublicUrl()` arma la URL a partir de la URL del cliente.
--
-- Al pasar a Free el add-on se cae y auth.getblox.io deja de resolver. Cambiar
-- NEXT_PUBLIC_SUPABASE_URL en Vercel arregla la app de acá en adelante, pero NO
-- toca lo ya guardado: esas filas siguen con el host viejo y las imágenes rompen
-- (avatares de coaches y atletas, logos de partners, capturas de feedback).
--
-- Este script reescribe SOLO el origen de la URL. El path del objeto y el
-- cache-buster (?v=, ?t=) quedan intactos.
--
-- ES IDEMPOTENTE: correrlo dos veces no cambia nada la segunda vez.
--
-- CÓMO USARLO
--   1. Ajustá las dos constantes de abajo si el ref del proyecto no es ese.
--   2. Corré primero el bloque "PASO 1" (solo cuenta, no escribe).
--   3. Si los números tienen sentido, corré "PASO 2".
--   4. Corré "PASO 3" para verificar que quedó en cero.
-- ─────────────────────────────────────────────────────────────────────────────

-- Host viejo (custom domain dado de baja) y host nuevo (URL nativa del proyecto).
--   OLD → 'https://auth.getblox.io'
--   NEW → 'https://xxqugejhburtqvqgfaep.supabase.co'


-- ═══ PASO 1 — Diagnóstico: cuántas filas quedaron con el host viejo ═══════════
-- No escribe nada. Si una tabla o columna no existe, la saltea sin romper.

DO $$
DECLARE
  old_origin CONSTANT text := 'https://auth.getblox.io';
  pares      CONSTANT text[][] := ARRAY[
    ['public', 'trainers', 'avatar_url'],
    ['public', 'clients',  'avatar_url'],
    ['public', 'partners', 'logo_url'],
    ['public', 'feedback', 'screenshot_url']
  ];
  i     int;
  n     bigint;
  total bigint := 0;
BEGIN
  FOR i IN 1 .. array_length(pares, 1) LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = pares[i][1]
        AND table_name   = pares[i][2]
        AND column_name  = pares[i][3]
    ) THEN
      EXECUTE format(
        'SELECT count(*) FROM %I.%I WHERE %I LIKE $1',
        pares[i][1], pares[i][2], pares[i][3]
      ) INTO n USING old_origin || '%';
      total := total + n;
      RAISE NOTICE '% .% → % fila(s) con el host viejo', pares[i][2], pares[i][3], n;
    ELSE
      RAISE NOTICE '% .% → no existe, se saltea', pares[i][2], pares[i][3];
    END IF;
  END LOOP;

  -- Metadata de auth: el panel de club también espeja el avatar acá.
  SELECT count(*) INTO n
  FROM auth.users
  WHERE raw_user_meta_data ->> 'avatar_url' LIKE old_origin || '%';
  total := total + n;
  RAISE NOTICE 'auth.users.raw_user_meta_data->avatar_url → % fila(s)', n;

  RAISE NOTICE '───────────── TOTAL a reparar: % fila(s)', total;
END $$;


-- ═══ PASO 2 — Reparación ═════════════════════════════════════════════════════
-- Reemplaza el origen viejo por el nuevo. Solo toca filas que empiezan con el
-- host viejo, así que es seguro correrlo de más.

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


-- ═══ PASO 3 — Verificación: esto tiene que dar 0 en todo ═════════════════════

SELECT 'trainers.avatar_url'  AS donde, count(*) AS pendientes FROM public.trainers WHERE avatar_url     LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'clients.avatar_url',        count(*) FROM public.clients  WHERE avatar_url     LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'partners.logo_url',         count(*) FROM public.partners WHERE logo_url       LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'feedback.screenshot_url',   count(*) FROM public.feedback WHERE screenshot_url LIKE 'https://auth.getblox.io%'
UNION ALL
SELECT 'auth.users.avatar_url',     count(*) FROM auth.users      WHERE raw_user_meta_data ->> 'avatar_url' LIKE 'https://auth.getblox.io%';
