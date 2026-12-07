-- Proyecto Py — Mensajes (sección 15 de social.sql). Pegar en Supabase → SQL Editor → Run. Se puede correr varias veces.
-- =====================================================================
-- 15) Mensajes: chats 1 a 1 entre amigos (texto y adjuntos: publicación, noticia o empresa; nunca montos).
-- =====================================================================
create table if not exists public.social_mensajes (
  id      bigint generated always as identity primary key,
  de      uuid not null references auth.users(id) on delete cascade,
  a       uuid not null references auth.users(id) on delete cascade,
  texto   text not null default '' check (char_length(texto) <= 1000),
  adjunto jsonb,
  leido   timestamptz,
  creado  timestamptz not null default now(),
  check (de <> a),
  check (char_length(texto) > 0 or adjunto is not null)
);
alter table public.social_mensajes drop constraint if exists social_mensajes_adjunto;
alter table public.social_mensajes add constraint social_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200 and adjunto->>'t' in ('post','news','asset'), false));
create index if not exists social_mensajes_a  on public.social_mensajes (a, creado desc);
create index if not exists social_mensajes_de on public.social_mensajes (de, creado desc);
create index if not exists social_mensajes_noleidos on public.social_mensajes (a) where leido is null;
alter table public.social_mensajes enable row level security;
revoke all on public.social_mensajes from public, anon, authenticated;
revoke all on sequence public.social_mensajes_id_seq from public, anon, authenticated;
drop trigger if exists sellar on public.social_mensajes;
create trigger sellar before insert or update on public.social_mensajes for each row execute function private.social_sellar();

-- ¿Le comparto a esta persona (es mi amigo)?
create or replace function private.social_es_amigo(x uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_amigos f where f.de = auth.uid() and f.a = x)
$$;
revoke all on function private.social_es_amigo(uuid) from public, anon;
grant execute on function private.social_es_amigo(uuid) to authenticated;

drop policy if exists "ver" on public.social_mensajes;
drop policy if exists "crear" on public.social_mensajes;
drop policy if exists "leer" on public.social_mensajes;
drop policy if exists "borrar" on public.social_mensajes;
-- Ves los mensajes en los que participas, salvo que haya bloqueo.
create policy "ver" on public.social_mensajes for select to authenticated
  using ((de = (select auth.uid()) or a = (select auth.uid())) and not private.social_hay_bloqueo(de, a));
-- Solo escribes a tus amigos, a tu nombre y sin bloqueo.
create policy "crear" on public.social_mensajes for insert to authenticated
  with check (de = (select auth.uid()) and private.social_es_amigo(a) and not private.social_hay_bloqueo(de, a));
-- Quien recibe marca como leído (solo puede cambiar la columna leido).
create policy "leer" on public.social_mensajes for update to authenticated
  using (a = (select auth.uid())) with check (a = (select auth.uid()));
-- Borras los que tú enviaste.
create policy "borrar" on public.social_mensajes for delete to authenticated using (de = (select auth.uid()));
grant select, delete on public.social_mensajes to authenticated;
grant insert (de, a, texto, adjunto) on public.social_mensajes to authenticated;
grant update (leido) on public.social_mensajes to authenticated;

-- Límite contra spam: también 20 mensajes por minuto.
create or replace function private.social_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if tg_table_name = 'social_comentarios' then
    select count(*) into n from public.social_comentarios where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 10 then raise exception 'espera un minuto'; end if;
  elsif tg_table_name = 'social_mensajes' then
    select count(*) into n from public.social_mensajes where de = new.de and creado > now() - interval '1 minute';
    if n >= 20 then raise exception 'espera un minuto'; end if;
  else
    select count(*) into n from public.social_posts where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 5 then raise exception 'espera un minuto'; end if;
  end if;
  return new;
end $$;
revoke all on function private.social_limite() from public, anon, authenticated;
drop trigger if exists limite on public.social_mensajes;
create trigger limite before insert on public.social_mensajes for each row execute function private.social_limite();

-- Para que los mensajes lleguen al instante (Supabase Realtime respeta las reglas de arriba).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_mensajes') then
    alter publication supabase_realtime add table public.social_mensajes;
  end if;
end $$;
