-- Seed — informe y semana escritos con IA (función supabase/functions/informe).
-- NO está aplicado. Pegar en el editor SQL de Supabase solo al activar la función (ver docs/informe-ia.md).

-- 1) Quién es Premium, decidido en el servidor (la app hoy lo guarda solo en el teléfono).
--    Lo escribe el proceso de pagos o el dueño a mano; el usuario no puede tocarlo.
create table if not exists public.premium (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hasta   timestamptz not null,
  creado  timestamptz not null default now()
);
alter table public.premium enable row level security;
drop policy if exists premium_leer on public.premium;
create policy premium_leer on public.premium for select using (auth.uid() = user_id);

-- 2) Textos guardados (el último de cada tipo por usuario y día).
create table if not exists public.informe_ia (
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo    text not null check (tipo in ('informe','semana')),
  dia     date not null default (now() at time zone 'utc')::date,
  idioma  text not null,
  texto   jsonb not null,
  tokens_in  int not null default 0,
  tokens_out int not null default 0,
  usd     numeric(10,6) not null default 0,
  primary key (user_id, tipo, dia, idioma)
);
alter table public.informe_ia enable row level security;
drop policy if exists informe_ia_leer on public.informe_ia;
create policy informe_ia_leer on public.informe_ia for select using (auth.uid() = user_id);

-- 3) Registro de uso para los topes (por usuario y global).
create table if not exists public.informe_uso (
  id      bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo    text not null,
  cuando  timestamptz not null default now(),
  usd     numeric(10,6) not null default 0
);
create index if not exists informe_uso_user on public.informe_uso (user_id, tipo, cuando);
create index if not exists informe_uso_cuando on public.informe_uso (cuando);
alter table public.informe_uso enable row level security;  -- sin políticas: solo la función (service role) la usa

-- 4) Reserva atómica: comprueba Premium y topes, y anota el uso antes de llamar a la IA.
--    Devuelve 'ok' o el motivo ('no_premium', 'tope_dia', 'tope_mes', 'tope_semana', 'tope_global').
create or replace function public.informe_reservar(p_user uuid, p_tipo text, p_usd_est numeric, p_tope_global numeric)
returns text language plpgsql security definer set search_path = public as $$
declare n_dia int; n_mes int; n_sem int; g numeric;
begin
  perform pg_advisory_xact_lock(hashtext('informe_uso:' || p_user::text));
  if not exists (select 1 from premium where user_id = p_user and hasta > now()) then return 'no_premium'; end if;
  select coalesce(sum(usd),0) into g from informe_uso where cuando > date_trunc('day', now());
  if g + p_usd_est > p_tope_global then return 'tope_global'; end if;
  if p_tipo = 'informe' then
    select count(*) into n_dia from informe_uso where user_id = p_user and tipo = 'informe' and cuando > date_trunc('day', now());
    if n_dia >= 1 then return 'tope_dia'; end if;
    select count(*) into n_mes from informe_uso where user_id = p_user and tipo = 'informe' and cuando > now() - interval '30 days';
    if n_mes >= 10 then return 'tope_mes'; end if;
  else
    select count(*) into n_sem from informe_uso where user_id = p_user and tipo = 'semana' and cuando > now() - interval '7 days';
    if n_sem >= 1 then return 'tope_semana'; end if;
  end if;
  insert into informe_uso (user_id, tipo, usd) values (p_user, p_tipo, p_usd_est);
  return 'ok';
end $$;
revoke all on function public.informe_reservar(uuid, text, numeric, numeric) from public, anon, authenticated;
