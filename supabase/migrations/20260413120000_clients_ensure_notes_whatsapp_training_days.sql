-- Alineá la tabla con el panel (nuevo cliente): columnas que PostgREST espera en el insert.
-- Idempotente: seguro ejecutar varias veces en SQL Editor.

alter table public.clients add column if not exists notes text;
alter table public.clients add column if not exists whatsapp text;
alter table public.clients add column if not exists training_days text;

update public.clients set notes = coalesce(notes, '') where notes is null;
update public.clients set whatsapp = coalesce(whatsapp, '') where whatsapp is null;
