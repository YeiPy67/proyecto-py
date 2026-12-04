-- Proyecto Py — perfiles (permiso para correos), notificaciones push y mensajes de contacto.

-- 1) Perfil de cada cuenta. El correo ya lo guarda Supabase en auth.users; aquí va lo útil para escribirle
--    y su PERMISO para correos de novedades (obligatorio por ley para enviarle publicidad).
create table if not exists public.perfiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  correo         text,
  nombre         text check (char_length(nombre) <= 60),
  idioma         text check (char_length(idioma) <= 5),
  moneda         text check (char_length(moneda) <= 5),
  zona           text check (char_length(zona) <= 40),
  acepta_correos boolean not null default false,
  acepta_fecha   timestamptz,
  creado         timestamptz not null default now(),
  actualizado    timestamptz not null default now()
);
alter table public.perfiles enable row level security;
drop policy if exists "perfil propio" on public.perfiles;
create policy "perfil propio" on public.perfiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.perfiles to authenticated;

-- 2) Suscripciones a notificaciones push del navegador / app instalada.
--    El "endpoint" lo da el navegador y funciona como llave: solo ese aparato lo conoce.
create table if not exists public.push (
  endpoint    text primary key check (char_length(endpoint) <= 600),
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  idioma      text check (char_length(idioma) <= 5),
  zona        text check (char_length(zona) <= 40),
  alertas     jsonb not null default '{}'::jsonb,   -- {"NVDA": {"precio": 180}, ...}
  resumen     boolean not null default true,         -- resumen diario de lo que sigue
  seguidas    text[] not null default '{}',
  user_id     uuid references auth.users(id) on delete set null,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  ultimo_envio timestamptz
);
alter table public.push enable row level security;
revoke all on public.push from anon, authenticated;

create or replace function public.guardar_push(p_endpoint text, p_p256dh text, p_auth text, p_idioma text,
  p_zona text, p_alertas jsonb, p_resumen boolean, p_seguidas text[]) returns void
language sql security definer set search_path = public as $$
  insert into public.push (endpoint, p256dh, auth, idioma, zona, alertas, resumen, seguidas, user_id)
  values (p_endpoint, p_p256dh, p_auth, left(p_idioma,5), left(p_zona,40), coalesce(p_alertas,'{}'::jsonb),
          coalesce(p_resumen,true), coalesce(p_seguidas[1:40],'{}'), auth.uid())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, idioma = excluded.idioma,
    zona = excluded.zona, alertas = excluded.alertas, resumen = excluded.resumen, seguidas = excluded.seguidas,
    user_id = coalesce(auth.uid(), public.push.user_id), actualizado = now();
$$;
create or replace function public.borrar_push(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from public.push where endpoint = p_endpoint; $$;
revoke all on function public.guardar_push(text,text,text,text,text,jsonb,boolean,text[]) from public;
revoke all on function public.borrar_push(text) from public;
grant execute on function public.guardar_push(text,text,text,text,text,jsonb,boolean,text[]) to anon, authenticated;
grant execute on function public.borrar_push(text) to anon, authenticated;

-- 3) Mensajes del formulario de contacto (en vez de publicar un correo).
create table if not exists public.mensajes (
  id      bigint generated always as identity primary key,
  creado  timestamptz not null default now(),
  tipo    text not null check (tipo in ('privacidad','soporte','idea','otro')),
  correo  text check (char_length(correo) <= 120),
  texto   text not null check (char_length(texto) between 3 and 3000),
  idioma  text check (char_length(idioma) <= 5),
  user_id uuid default auth.uid(),
  leido   boolean not null default false
);
alter table public.mensajes enable row level security;
revoke all on public.mensajes from anon, authenticated;
grant insert (tipo, correo, texto, idioma) on public.mensajes to anon, authenticated;
drop policy if exists "enviar mensaje" on public.mensajes;
create policy "enviar mensaje" on public.mensajes for insert to anon, authenticated with check (true);
