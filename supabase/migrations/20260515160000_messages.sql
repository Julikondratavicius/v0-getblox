-- Tabla de mensajes entre el coach y sus clientes
-- direction: 'outbound' = coach → cliente (via WA), 'inbound' = coach registra la respuesta del cliente
-- channel: 'whatsapp' | 'note' (nota interna, no va a WA)

CREATE TABLE IF NOT EXISTS public.messages (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id uuid        NOT NULL,
  client_id  uuid        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  direction  text        NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  body       text        NOT NULL CHECK (char_length(body) > 0),
  channel    text        NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'note')),
  sent_at    timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_client_sent_idx  ON public.messages (client_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS messages_trainer_idx       ON public.messages (trainer_id);

-- RLS (deshabilitado durante dev, igual que clients)
ALTER TABLE public.messages DISABLE ROW LEVEL SECURITY;
