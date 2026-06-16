-- ──────────────────────────────────────────────────────────────
-- Plantillas de rutina (mesociclos reutilizables).
--
-- Una plantilla NO es una tabla nueva: es una rutina con is_template=true
-- y sin asignaciones. Aplicarla a un cliente = duplicarla a una rutina normal
-- (is_template=false) y asignarla. Así reusa todo el árbol existente
-- (días/secciones/ejercicios/progresión) sin lógica duplicada.
--
--   is_template      → true: es un molde reutilizable, no se le entrena directo.
--   template_category→ etiqueta libre ('hipertrofia', 'fuerza', 'general', …).
--   is_global        → plantilla provista por BLOX, visible para todos los coaches.
-- ──────────────────────────────────────────────────────────────

alter table public.routines
  add column if not exists is_template boolean not null default false;

alter table public.routines
  add column if not exists template_category text;

alter table public.routines
  add column if not exists is_global boolean not null default false;

comment on column public.routines.is_template is 'true = plantilla reutilizable (no se asigna ni entrena directo).';
comment on column public.routines.template_category is 'Etiqueta libre de la plantilla (hipertrofia, fuerza, etc).';
comment on column public.routines.is_global is 'true = plantilla provista por BLOX, visible para todos los coaches.';

-- Índice para listar plantillas rápido (propias o globales).
create index if not exists routines_templates_idx
  on public.routines (trainer_id, is_template)
  where is_template = true;

create index if not exists routines_global_templates_idx
  on public.routines (is_global)
  where is_global = true;

-- Recargar el schema cache de PostgREST.
notify pgrst, 'reload schema';
