-- RLS Fase 2 (trainers) — RPC público del coach para el atleta.
-- El atleta muestra el nombre/avatar de su coach. Una política de fila sobre
-- trainers expondría email/teléfono; por eso va por RPC que devuelve SOLO los
-- campos públicos (name, avatar_url). SECURITY DEFINER, sin tocar datos sensibles.
-- Pantallas: student-chat, student-dashboard.

CREATE OR REPLACE FUNCTION public.get_coach_public_info(p_trainer_id uuid)
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT jsonb_build_object('name', t.name, 'avatar_url', t.avatar_url)
  FROM   public.trainers t
  WHERE  t.id = p_trainer_id
  LIMIT  1;
$$;

GRANT EXECUTE ON FUNCTION public.get_coach_public_info(uuid) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
