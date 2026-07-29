-- ============================================================================
-- Rate limiting durable para endpoints sensibles (recuperación de contraseña,
-- creación de cuenta). Sin esto, el OTP de 6 dígitos del panel de club es
-- fuerza-bruteable: un millón de combinaciones sin límite de intentos.
--
-- IDEMPOTENTE: se puede correr más de una vez sin romper nada.
--
-- Mientras esta migración NO esté corrida, la app usa un limitador en memoria
-- (ver lib/security/rate-limit.ts). Al correrla, el código la detecta solo y
-- pasa a contar de forma durable y compartida entre lambdas. No hay que
-- deployar nada después.
-- ============================================================================

create table if not exists public.rate_limits (
  -- Clave opaca: 'scope:sha256(identificador)'. Nunca guarda email ni IP en claro.
  key           text        primary key,
  count         integer     not null default 0,
  window_start  timestamptz not null default now()
);

comment on table public.rate_limits is
  'Contadores de rate limiting. La key viene hasheada desde la app — no contiene PII.';

-- Para poder limpiar ventanas viejas sin escanear toda la tabla.
create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

-- Solo el service_role (y funciones SECURITY DEFINER) tocan esta tabla.
-- RLS prendido sin políticas = nadie con anon/authenticated entra.
alter table public.rate_limits enable row level security;

revoke all on public.rate_limits from anon, authenticated;

-- ----------------------------------------------------------------------------
-- consume_rate_limit: incrementa y decide, en una sola transacción.
--
-- Va todo en SQL a propósito. Hacer "leer, comparar, escribir" desde la app
-- abre una ventana de carrera: dos requests simultáneos leen el mismo contador
-- y ambos pasan. El `for update` serializa por clave y cierra esa ventana.
-- ----------------------------------------------------------------------------
create or replace function public.consume_rate_limit(
  p_key             text,
  p_limit           integer,
  p_window_seconds  integer
)
returns table (
  allowed              boolean,
  remaining            integer,
  retry_after_seconds  integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now      timestamptz := now();
  v_window   interval    := make_interval(secs => p_window_seconds);
  v_count    integer;
  v_start    timestamptz;
begin
  -- Crear la fila si no existe. El `do nothing` evita fallar en carrera.
  insert into public.rate_limits (key, count, window_start)
  values (p_key, 0, v_now)
  on conflict (key) do nothing;

  -- Lock por clave: a partir de acá nadie más toca este contador.
  select rl.count, rl.window_start
    into v_count, v_start
    from public.rate_limits rl
   where rl.key = p_key
   for update;

  -- Ventana vencida → arranca de cero.
  if v_start + v_window <= v_now then
    v_count := 0;
    v_start := v_now;
  end if;

  -- Pasado el límite: no se incrementa (así el bloqueo no se auto-extiende
  -- para siempre mientras el atacante sigue intentando).
  if v_count >= p_limit then
    update public.rate_limits
       set count = v_count, window_start = v_start
     where key = p_key;

    return query
      select false,
             0,
             greatest(1, ceil(extract(epoch from (v_start + v_window - v_now)))::integer);
    return;
  end if;

  v_count := v_count + 1;

  update public.rate_limits
     set count = v_count, window_start = v_start
   where key = p_key;

  return query select true, (p_limit - v_count), 0;
end;
$$;

comment on function public.consume_rate_limit is
  'Consume un intento y devuelve si está permitido. Atómico por clave (for update).';

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- ----------------------------------------------------------------------------
-- Limpieza. Correr cada tanto (o desde un cron) para que la tabla no crezca:
--   delete from public.rate_limits where window_start < now() - interval '1 day';
-- ----------------------------------------------------------------------------
