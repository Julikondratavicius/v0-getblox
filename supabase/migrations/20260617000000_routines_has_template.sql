-- Marca las rutinas que ya fueron guardadas como plantilla (evita duplicados en UI)
ALTER TABLE routines ADD COLUMN IF NOT EXISTS has_template boolean NOT NULL DEFAULT false;
