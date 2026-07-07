update public.routines
set template_meta = template_meta - 'reviewStatus'
where is_template = true
  and is_global = true
  and template_meta ? 'reviewStatus';

notify pgrst, 'reload schema';
