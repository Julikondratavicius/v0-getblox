-- BLOX - Seed del catálogo de eventos de Programas
--
-- Eventos curados iniciales (source = 'blox', status = 'published') para que el
-- Camino A del wizard tenga fechas reales desde el arranque. Idempotente: se
-- puede correr varias veces sin duplicar (match por nombre + fecha).
--
-- Nota: las fechas son de referencia para la demo/testing. Actualizar cuando se
-- confirmen los calendarios oficiales.

insert into public.program_events (name, vertical, event_date, city, country, modality, category, organizer, source, status)
select v.name, v.vertical, v.event_date::date, v.city, v.country, v.modality, v.category, v.organizer, 'blox', 'published'
from (values
  ('HYROX Buenos Aires',      'hyrox',              '2026-09-19', 'Buenos Aires', 'Argentina', 'Individual / Dobles / Relevos', 'Pro / Open',       'HYROX'),
  ('HYROX São Paulo',         'hyrox',              '2026-10-24', 'São Paulo',    'Brasil',    'Individual / Dobles',           'Pro / Open',       'HYROX'),
  ('HYROX Santiago',          'hyrox',              '2026-11-14', 'Santiago',     'Chile',     'Individual / Dobles',           'Open',             'HYROX'),
  ('HYROX Ciudad de México',  'hyrox',              '2026-12-05', 'CDMX',         'México',    'Individual / Dobles / Relevos', 'Pro / Open',       'HYROX'),
  ('Hybrid Race Buenos Aires','hybrid_performance', '2026-10-04', 'Buenos Aires', 'Argentina', 'Individual / Equipos',          'Elite / Amateur',  'Blox'),
  ('21K Buenos Aires',        'running',            '2026-08-30', 'Buenos Aires', 'Argentina', '21K',                           '21K',              'Maratón BA'),
  ('42K Buenos Aires',        'running',            '2026-09-20', 'Buenos Aires', 'Argentina', '42K',                           'Maratón',          'Maratón BA'),
  ('10K Nocturna Córdoba',    'running',            '2026-11-15', 'Córdoba',      'Argentina', '10K',                           '10K',              'Córdoba Corre')
) as v(name, vertical, event_date, city, country, modality, category, organizer)
where not exists (
  select 1 from public.program_events e
  where e.name = v.name and e.event_date = v.event_date::date
);

notify pgrst, 'reload schema';
