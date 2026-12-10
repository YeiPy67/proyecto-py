-- Seed — Constancia compartida (app/ideas.js): "racha juntos" con un amigo y "N amigos invirtieron este mes".
-- Pegar completo en Supabase → SQL Editor → Run, DESPUÉS de social.sql. Se puede correr varias veces.
--
-- Qué se comparte (y nada más):
--   • social_constancia: los meses ('AAAA-MM') en que anotaste al menos una compra. Sin montos, sin símbolos, sin ganancias.
--     La ven las mismas personas que ya ven tu reparto en % (tus amigos y, si tu perfil es público, cualquiera con cuenta).
--   • social_racha: con qué amigo tienes una "racha juntos". La ven solo los dos.
--   • Un bloqueo o dejar de ser amigos borra la racha.

begin;

-- 1) Meses con compra
create table if not exists public.social_constancia (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  meses       text[] not null default '{}',
  actualizado timestamptz not null default now()
);
alter table public.social_constancia drop constraint if exists social_constancia_meses;
alter table public.social_constancia add constraint social_constancia_meses check (
  cardinality(meses) <= 36
  and (cardinality(meses) = 0 or array_to_string(meses, ',') ~ '^[0-9]{4}-(0[1-9]|1[0-2])(,[0-9]{4}-(0[1-9]|1[0-2]))*$'));

alter table public.social_constancia enable row level security;
revoke all on public.social_constancia from public, anon, authenticated;
drop trigger if exists sellar on public.social_constancia;
create trigger sellar before insert or update on public.social_constancia for each row execute function private.social_sellar();

drop policy if exists "ver" on public.social_constancia;
drop policy if exists "crear" on public.social_constancia;
drop policy if exists "cambiar" on public.social_constancia;
drop policy if exists "borrar" on public.social_constancia;
create policy "ver" on public.social_constancia for select to authenticated
  using (user_id in (select private.social_visibles()));
create policy "crear" on public.social_constancia for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cambiar" on public.social_constancia for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "borrar" on public.social_constancia for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.social_constancia to authenticated;
grant insert (user_id, meses, actualizado), update (user_id, meses, actualizado) on public.social_constancia to authenticated;

-- 2) Racha juntos: "de" invita a "a"; empieza cuando "a" acepta. Una sola invitación hecha por persona.
create table if not exists public.social_racha (
  de        uuid not null references auth.users(id) on delete cascade,
  a         uuid not null references auth.users(id) on delete cascade,
  aceptada  boolean not null default false,
  creado    timestamptz not null default now(),
  primary key (de, a),
  check (de <> a)
);
create unique index if not exists social_racha_par on public.social_racha (least(de, a), greatest(de, a));
create unique index if not exists social_racha_de_uno on public.social_racha (de);
create index if not exists social_racha_a on public.social_racha (a);

alter table public.social_racha enable row level security;
revoke all on public.social_racha from public, anon, authenticated;
drop trigger if exists sellar on public.social_racha;
create trigger sellar before insert or update on public.social_racha for each row execute function private.social_sellar();

drop policy if exists "ver" on public.social_racha;
drop policy if exists "crear" on public.social_racha;
drop policy if exists "aceptar" on public.social_racha;
drop policy if exists "borrar" on public.social_racha;
create policy "ver" on public.social_racha for select to authenticated using ((select auth.uid()) in (de, a));
-- Solo a un amigo de verdad (amistad en los dos sentidos) y sin bloqueos.
create policy "crear" on public.social_racha for insert to authenticated
  with check (de = (select auth.uid()) and aceptada = false
              and exists (select 1 from public.social_amigos f where f.de = social_racha.de and f.a = social_racha.a)
              and exists (select 1 from public.social_amigos f where f.de = social_racha.a and f.a = social_racha.de)
              and not private.social_hay_bloqueo(de, a));
-- Solo quien recibió la invitación puede aceptarla.
create policy "aceptar" on public.social_racha for update to authenticated
  using (a = (select auth.uid())) with check (a = (select auth.uid()));
create policy "borrar" on public.social_racha for delete to authenticated using ((select auth.uid()) in (de, a));
grant select, delete on public.social_racha to authenticated;
grant insert (de, a) on public.social_racha to authenticated;
grant update (aceptada) on public.social_racha to authenticated;

-- 3) Al dejar de ser amigos (o al bloquear, que borra la amistad) se borra la racha.
create or replace function private.social_racha_limpiar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.social_racha r
   where (r.de = old.de and r.a = old.a) or (r.de = old.a and r.a = old.de);
  return null;
end $$;
revoke all on function private.social_racha_limpiar() from public, anon, authenticated;
drop trigger if exists racha_limpiar on public.social_amigos;
create trigger racha_limpiar after delete on public.social_amigos
  for each row execute function private.social_racha_limpiar();

commit;

-- 4) Recordatorio de la racha por notificación push (pipeline/avisos.py).
--    A mitad de mes, si a alguno de los dos le falta su compra del mes, el bot avisa a cada uno (un aviso por mes como
--    máximo). Solo a quien tiene las notificaciones activas y unidas a su cuenta (push.user_id) y no apagó este aviso
--    (push.racha, el interruptor "Racha con un amigo" de Ajustes). Necesita cuentas-push-contacto.sql y bot.sql.
--    Se puede correr varias veces.
begin;

do $$ begin
  if to_regclass('public.push') is null or to_regprocedure('public._bot_ok(text)') is null then
    raise exception 'Primero hay que correr supabase/cuentas-push-contacto.sql y supabase/bot.sql';
  end if;
end $$;

alter table public.push add column if not exists racha boolean not null default true;   -- false = no quiere este aviso
alter table public.push add column if not exists ultimo_racha text;                     -- 'AAAA-MM' del último aviso

-- Prender o apagar el aviso desde la app (el endpoint funciona como llave, igual que guardar_push).
create or replace function public.push_racha(p_endpoint text, p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.push set racha = coalesce(p_on, true), actualizado = now() where endpoint = p_endpoint;
$$;
revoke all on function public.push_racha(text, boolean) from public;
grant execute on function public.push_racha(text, boolean) to anon, authenticated;

-- Para el bot: una fila por suscripción de cada persona con racha aceptada, con lo justo para escribir el aviso
-- (primer nombre o usuario del amigo y los meses con compra de los dos). Nada de montos ni símbolos.
create or replace function public.bot_racha_lista(p text)
returns table (endpoint text, p256dh text, auth text, idioma text, zona text, user_id uuid, ultimo_racha text,
               amigo text, amigo_usuario text, mis_meses text[], sus_meses text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  return query
    select x.endpoint, x.p256dh, x.auth, x.idioma, x.zona, x.user_id, x.ultimo_racha,
           coalesce(nullif(split_part(btrim(f.nombre), ' ', 1), ''), f.usuario)::text, f.usuario::text,
           coalesce(cm.meses, '{}'::text[]), coalesce(cf.meses, '{}'::text[])
      from public.social_racha r
      cross join lateral (values (r.de, r.a), (r.a, r.de)) as v(yo, otro)
      join public.push x on x.user_id = v.yo and x.racha
      left join public.social_perfiles f on f.user_id = v.otro
      left join public.social_constancia cm on cm.user_id = v.yo
      left join public.social_constancia cf on cf.user_id = v.otro
     where r.aceptada;
end $$;

-- Para el bot: deja anotado el mes del aviso en todas las suscripciones de esa persona (así es uno por mes).
create or replace function public.bot_racha_hecho(p text, p_user uuid, p_mes text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  if p_mes !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'mes no válido'; end if;
  update public.push set ultimo_racha = p_mes where user_id = p_user;
end $$;
revoke all on function public.bot_racha_lista(text), public.bot_racha_hecho(text, uuid, text) from public;
grant execute on function public.bot_racha_lista(text), public.bot_racha_hecho(text, uuid, text) to anon;

commit;
