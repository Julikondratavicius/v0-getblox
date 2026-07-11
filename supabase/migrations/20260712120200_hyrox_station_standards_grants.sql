-- Permite que el builder lea los estandares HYROX desde el cliente.
-- La tabla no guarda datos sensibles: es catalogo publico de estaciones/divisiones.

grant select on table public.hyrox_station_standards to anon, authenticated;

notify pgrst, 'reload schema';
