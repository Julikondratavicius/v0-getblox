-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX · Puente Testeo → Leaderboard del atleta
--
-- Cuando el coach carga un resultado de testeo (test_results, keyed a client_id),
-- si el movimiento tiene equivalente en el leaderboard (athlete_movements.leaderboard_key)
-- y el cliente es jugador de un club (players.client_id), la marca se refleja en
-- player_marks del jugador, validada por coach → el atleta la ve en su app
-- (/c/[token]/marcas). NO unifica los 3 sistemas de marcas: es un puente mínimo,
-- best-effort y unidireccional (testeo → leaderboard).
--
-- Requiere el sistema de leaderboard: 20260701140000_club_marks_leaderboard.sql
-- y 20260702130000_player_marks_reps.sql.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Mapa movimiento del catálogo → ejercicio del leaderboard ──────────────
alter table public.athlete_movements
  add column if not exists leaderboard_key text;

-- Seed best-effort: mapea por slug los levantamientos que ya existen en el
-- catálogo del leaderboard (lib/marks/catalog.ts). Sólo setea donde el slug
-- normalizado coincide exactamente; el resto lo ajusta el founder a mano.
update public.athlete_movements a
set leaderboard_key = m.key
from (values
  ('back_squat'), ('front_squat'), ('bench_press'), ('incline_press'),
  ('overhead_press'), ('deadlift'), ('rdl'), ('hip_thrust'),
  ('barbell_row'), ('pullup'), ('power_clean'), ('power_snatch')
) as m(key)
where a.leaderboard_key is null
  and replace(a.slug, '-', '_') = m.key;

-- ── 2. Idempotencia del puente: una player_mark por resultado de testeo ──────
alter table public.player_marks
  add column if not exists source_test_result_id uuid
  references public.test_results(id) on delete set null;

create unique index if not exists uq_player_marks_source_test_result
  on public.player_marks(source_test_result_id)
  where source_test_result_id is not null;

-- ── 3. RPC: sincroniza un resultado de testeo al leaderboard ─────────────────
create or replace function public.sync_testeo_result_to_leaderboard(p_result_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_client_id   uuid;
  v_movement_id uuid;
  v_value       numeric;
  v_reps        smallint;
  v_recorded    date;
  v_session_id  uuid;
  v_trainer_id  uuid;
  v_key         text;
  v_player_id   uuid;
  v_club_id     uuid;
  v_mark_id     uuid;
begin
  select client_id, movement_id, value, reps, recorded_at, test_session_id
    into v_client_id, v_movement_id, v_value, v_reps, v_recorded, v_session_id
  from public.test_results
  where id = p_result_id;

  if v_client_id is null then
    return jsonb_build_object('ok', false, 'reason', 'result_not_found');
  end if;

  -- Autorización: dueño de la jornada o superadmin (bridge best-effort del coach).
  select trainer_id into v_trainer_id from public.test_sessions where id = v_session_id;
  if not (
    v_trainer_id = auth.uid()
    or exists (select 1 from public.trainers t where t.id = auth.uid() and t.is_superadmin = true)
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_authorized');
  end if;

  -- Sólo movimientos con equivalente en el leaderboard.
  select leaderboard_key into v_key from public.athlete_movements where id = v_movement_id;
  if v_key is null then
    return jsonb_build_object('ok', false, 'reason', 'no_leaderboard_key');
  end if;

  -- El leaderboard es en kg (>0, <1000).
  if v_value is null or v_value <= 0 or v_value >= 1000 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_value');
  end if;

  -- El cliente tiene que ser jugador de un club.
  select id, club_id into v_player_id, v_club_id
  from public.players
  where client_id = v_client_id
  limit 1;
  if v_player_id is null then
    return jsonb_build_object('ok', false, 'reason', 'not_a_club_player');
  end if;

  -- Upsert por source_test_result_id (editar el resultado actualiza la misma marca).
  select id into v_mark_id
  from public.player_marks
  where source_test_result_id = p_result_id
  limit 1;

  if v_mark_id is null then
    insert into public.player_marks
      (player_id, club_id, exercise_key, value_kg, reps, achieved_at, note, source_test_result_id)
    values
      (v_player_id, v_club_id, v_key, v_value, v_reps, coalesce(v_recorded, current_date),
       'Cargada desde un testeo', p_result_id)
    returning id into v_mark_id;

    -- Validación del coach → el trigger recompute_mark_status la promueve a validada.
    insert into public.mark_validations (mark_id, validator_role, validator_user_id)
    values (v_mark_id, 'coach', auth.uid())
    on conflict do nothing;
  else
    update public.player_marks
    set value_kg    = v_value,
        reps        = v_reps,
        achieved_at = coalesce(v_recorded, current_date)
    where id = v_mark_id;
  end if;

  return jsonb_build_object('ok', true, 'mark_id', v_mark_id);
end;
$$;

grant execute on function public.sync_testeo_result_to_leaderboard(uuid) to authenticated;

notify pgrst, 'reload schema';
