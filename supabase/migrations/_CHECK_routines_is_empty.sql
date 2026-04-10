-- Verificación previa: cuántas filas hay en las tablas que el SQL v3 va a borrar.
-- Si ambas dan 0, podés correr el v3 sin miedo.
-- Si alguna da >0, pará y pegame el resultado antes de borrar nada.

select 'routines' as tabla, count(*) as filas from public.routines
union all
select 'routine_exercises' as tabla, count(*) as filas from public.routine_exercises;
