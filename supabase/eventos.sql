-- Proyecto Py — estadísticas de uso anónimas y OPCIONALES (solo con consentimiento en la app).
-- Nunca guarda montos, cantidades, correo ni nombre. La app solo puede INSERTAR: nadie puede leer
-- estas filas con la clave pública; se consultan desde el panel de Supabase (SQL Editor) o con
-- pipeline/estadisticas.py.

create table if not exists public.eventos (
  id        bigint generated always as identity primary key,
  creado    timestamptz not null default now(),
  anon      uuid not null,                      -- id aleatorio del navegador; no se une a la cuenta
  sesion    uuid not null,
  tipo      text not null check (char_length(tipo) between 1 and 40),
  vista     text check (char_length(vista) <= 40),
  dato      text check (char_length(dato) <= 60),
  idioma    text check (char_length(idioma) <= 5),
  disp      text check (disp in ('movil','tablet','pc')),
  instalada boolean,
  zona      text check (char_length(zona) <= 40),
  version   text check (char_length(version) <= 20)
);
create index if not exists eventos_creado on public.eventos (creado);
create index if not exists eventos_anon on public.eventos (anon);

alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;
grant insert on public.eventos to anon, authenticated;

drop policy if exists "solo insertar" on public.eventos;
create policy "solo insertar" on public.eventos for insert to anon, authenticated
  with check (creado between now() - interval '10 minutes' and now() + interval '10 minutes');

-- Borrar lo propio desde Ajustes › Privacidad (solo con el id aleatorio, que solo tiene ese navegador).
create or replace function public.borrar_mis_eventos(p_anon uuid) returns integer
language sql security definer set search_path = public as $$
  with d as (delete from public.eventos where anon = p_anon returning 1) select count(*)::int from d;
$$;
revoke all on function public.borrar_mis_eventos(uuid) from public;
grant execute on function public.borrar_mis_eventos(uuid) to anon, authenticated;

-- Retención: se borra todo lo que tenga más de 13 meses (lo promete la política de privacidad).
create extension if not exists pg_cron;
select cron.unschedule('py-eventos-13-meses') where exists (select 1 from cron.job where jobname = 'py-eventos-13-meses');
select cron.schedule('py-eventos-13-meses', '17 4 * * *', $$delete from public.eventos where creado < now() - interval '13 months'$$);
