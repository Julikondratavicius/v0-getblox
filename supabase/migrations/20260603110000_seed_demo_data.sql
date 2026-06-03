-- Re-inserta datos demo eliminados en 20260417040000_delete_demo_data.
-- Necesarios para que la sesión demo en /blox/app pueda guardarse contra la DB.
-- Idempotente — ON CONFLICT garantiza que no falle si ya existen.

INSERT INTO public.trainers (id, name, email, role, plan)
VALUES ('00000000-0000-0000-0000-000000000001', 'Coach Demo', 'demo@blox.local', 'coach_solo', 'fundador')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.clients (id, trainer_id, name, email, client_token, whatsapp, notes)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'Martina García',
  'martina@demo.getblox.io',
  'demotoken2026martinagarcia',
  '',
  ''
)
ON CONFLICT (id) DO UPDATE SET
  client_token     = 'demotoken2026martinagarcia',
  trainer_id       = EXCLUDED.trainer_id;

NOTIFY pgrst, 'reload schema';
