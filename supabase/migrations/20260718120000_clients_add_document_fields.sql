-- Documento del atleta en `clients`.
--
-- Hasta ahora el documento vivía solo en `players` (alta de club). El alta de
-- atletas del coach ahora lo pide obligatorio, así que la columna tiene que
-- existir también acá.
--
-- Idempotente: se puede correr varias veces sin romper nada.

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS document_type text,
  ADD COLUMN IF NOT EXISTS document_number text;

CREATE INDEX IF NOT EXISTS idx_clients_document_number
  ON public.clients (document_number)
  WHERE document_number IS NOT NULL;
