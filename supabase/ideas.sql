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
