-- Tabla trainers: perfil del coach (id = auth.users.id)
CREATE TABLE IF NOT EXISTS public.trainers (
  id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name      text        NOT NULL DEFAULT '',
  email     text        NOT NULL DEFAULT '',
  role      text        NOT NULL DEFAULT 'coach_solo',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trainers: own profile" ON public.trainers
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- RLS en clients
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- Coaches: acceso total a sus clientes
CREATE POLICY "clients: coach owns" ON public.clients
  FOR ALL USING (auth.uid() = trainer_id) WITH CHECK (auth.uid() = trainer_id);

-- Alumnos: leer y actualizar su propia fila (por user_id)
CREATE POLICY "clients: student reads own" ON public.clients
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "clients: student updates own" ON public.clients
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Función SECURITY DEFINER para que el alumno vincule su cuenta por token
-- (bypasa RLS: permite UPDATE aunque user_id sea NULL)
CREATE OR REPLACE FUNCTION public.claim_client_by_token(p_token text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.clients
  SET user_id = auth.uid()
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL;
END;
$$;

-- RLS en routines
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routines: coach owns" ON public.routines
  FOR ALL USING (auth.uid() = trainer_id) WITH CHECK (auth.uid() = trainer_id);

-- Alumnos pueden leer rutinas que tienen asignadas
CREATE POLICY "routines: student reads assigned" ON public.routines
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.routine_assignments ra
      JOIN public.clients c ON c.id = ra.client_id
      WHERE ra.routine_id = routines.id
        AND c.user_id = auth.uid()
        AND ra.unassigned_at IS NULL
    )
  );

-- RLS en routine_assignments
ALTER TABLE public.routine_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routine_assignments: coach" ON public.routine_assignments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.routines r WHERE r.id = routine_id AND r.trainer_id = auth.uid())
  );
CREATE POLICY "routine_assignments: student reads" ON public.routine_assignments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id AND c.user_id = auth.uid())
  );

-- RLS en routine_days
ALTER TABLE public.routine_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routine_days: coach" ON public.routine_days
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.routines r WHERE r.id = routine_id AND r.trainer_id = auth.uid())
  );
CREATE POLICY "routine_days: student reads" ON public.routine_days
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.routine_assignments ra
      JOIN public.clients c ON c.id = ra.client_id
      WHERE ra.routine_id = routine_id AND c.user_id = auth.uid() AND ra.unassigned_at IS NULL
    )
  );

-- RLS en routine_sections
ALTER TABLE public.routine_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routine_sections: coach" ON public.routine_sections
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.routine_days rd
      JOIN public.routines r ON r.id = rd.routine_id
      WHERE rd.id = day_id AND r.trainer_id = auth.uid()
    )
  );
CREATE POLICY "routine_sections: student reads" ON public.routine_sections
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.routine_days rd
      JOIN public.routine_assignments ra ON ra.routine_id = rd.routine_id
      JOIN public.clients c ON c.id = ra.client_id
      WHERE rd.id = day_id AND c.user_id = auth.uid() AND ra.unassigned_at IS NULL
    )
  );

-- RLS en routine_exercises
ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routine_exercises: coach" ON public.routine_exercises
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.routine_sections rs
      JOIN public.routine_days rd ON rd.id = rs.day_id
      JOIN public.routines r ON r.id = rd.routine_id
      WHERE rs.id = section_id AND r.trainer_id = auth.uid()
    )
  );
CREATE POLICY "routine_exercises: student reads" ON public.routine_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.routine_sections rs
      JOIN public.routine_days rd ON rd.id = rs.day_id
      JOIN public.routine_assignments ra ON ra.routine_id = rd.routine_id
      JOIN public.clients c ON c.id = ra.client_id
      WHERE rs.id = section_id AND c.user_id = auth.uid() AND ra.unassigned_at IS NULL
    )
  );

-- RLS en session_logs
ALTER TABLE public.session_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "session_logs: coach" ON public.session_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id AND c.trainer_id = auth.uid())
  );
CREATE POLICY "session_logs: student" ON public.session_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.clients c WHERE c.id = client_id AND c.user_id = auth.uid())
  );
