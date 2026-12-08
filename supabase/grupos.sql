-- SEED — Grupos de chat (de verdad). Pegar COMPLETO en Supabase → SQL Editor → Run.
-- Va DESPUÉS de social.sql, mensajes.sql e imagenes.sql. Se puede correr varias veces (no duplica ni borra nada tuyo).
-- Todo va en UNA transacción: si algo falla, no queda nada a medias. Al final muestra una tabla con lo que hay.
-- Esto SÍ se queda al lanzar la app (los bots en grupos van aparte, en grupos-bots.sql).
--
-- Reglas:
--   • Solo los miembros ven el grupo, sus miembros y sus mensajes (y solo los mensajes desde que entraron).
--   • Solo los miembros escriben. Máximo 20 mensajes por minuto por persona (como en los chats 1 a 1).
--   • Crear grupo y agregar: solo a TUS AMIGOS, sin bloqueo. Máximo 100 miembros por grupo.
--   • Los admin agregan, quitan, cambian nombre/ícono/descripción y activan el enlace para unirse.
--   • Cualquiera puede salir. Si sale el último admin, pasa a ser admin el miembro más antiguo.
--     Si sale el último miembro, el grupo se borra.
--   • Si bloqueaste a alguien (o te bloqueó), no ves sus mensajes en los grupos.
--   • "Escribiendo…" va por Realtime broadcast en canales privados "grupo:<id>" (no se guarda en ninguna tabla).
--   • Imágenes: mismo bucket privado "chat-imagenes", en grupos/<grupo>/<quien envía>/<hora>.webp; solo las ven los miembros.

begin;

-- =====================================================================
-- 0) Comprobaciones: tiene que estar lo anterior
-- =====================================================================
do $$ begin
  if to_regclass('public.social_perfiles') is null or to_regclass('public.social_mensajes') is null then
    raise exception 'Primero hay que correr supabase/social.sql y supabase/mensajes.sql';
  end if;
  if to_regprocedure('private.social_hay_bloqueo(uuid,uuid)') is null or to_regprocedure('private.social_es_amigo(uuid)') is null
     or to_regprocedure('private.social_bloqueados()') is null or to_regprocedure('private.social_sellar()') is null then
    raise exception 'Faltan funciones de social.sql / mensajes.sql. Vuelve a correrlos completos';
  end if;
  if to_regprocedure('private.chat_img_carpeta(text,integer)') is null
     or not exists (select 1 from storage.buckets where id = 'chat-imagenes') then
    raise exception 'Primero hay que correr supabase/imagenes.sql';
  end if;
end $$;

-- =====================================================================
-- 1) Tablas
-- =====================================================================
create table if not exists public.social_grupos (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  emoji       text not null default '💬',
  descripcion text not null default '',
  creador     uuid references auth.users(id) on delete set null,
  con_enlace  boolean not null default false,   -- false = privado (solo entra quien agrega un admin)
  codigo      text unique,                        -- código del enlace para unirse (solo si con_enlace)
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
alter table public.social_grupos drop constraint if exists social_grupos_nombre;
alter table public.social_grupos add constraint social_grupos_nombre check (char_length(btrim(nombre)) between 1 and 40);
alter table public.social_grupos drop constraint if exists social_grupos_emoji;
alter table public.social_grupos add constraint social_grupos_emoji
  check (char_length(emoji) between 1 and 16 and emoji !~ '[[:alnum:][:space:]<>"''&]');
alter table public.social_grupos drop constraint if exists social_grupos_desc;
alter table public.social_grupos add constraint social_grupos_desc check (char_length(descripcion) <= 200);
alter table public.social_grupos drop constraint if exists social_grupos_codigo;
alter table public.social_grupos add constraint social_grupos_codigo
  check ((codigo is null or codigo ~ '^[0-9a-f]{12}$') and (not con_enlace or codigo is not null));

create table if not exists public.social_grupo_miembros (
  grupo_id     uuid not null references public.social_grupos(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  rol          text not null default 'miembro' check (rol in ('admin', 'miembro')),
  leido_hasta  timestamptz not null default now(),   -- "leídos": todo lo anterior a esta hora ya lo vio
  agregado_por uuid references auth.users(id) on delete set null,
  creado       timestamptz not null default now(),   -- desde cuándo está (ve mensajes desde aquí)
  primary key (grupo_id, user_id)
);
create index if not exists social_grupo_miembros_user on public.social_grupo_miembros (user_id);

create table if not exists public.social_grupo_mensajes (
  id       bigint generated always as identity primary key,
  grupo_id uuid not null references public.social_grupos(id) on delete cascade,
  de       uuid not null references auth.users(id) on delete cascade,
  texto    text not null default '' check (char_length(texto) <= 1000),
  adjunto  jsonb,
  creado   timestamptz not null default now(),
  check (char_length(texto) > 0 or adjunto is not null)
);
-- Los mismos adjuntos que en los chats 1 a 1 (sin montos). La imagen tiene que estar en la carpeta de ESTE grupo y de quien envía.
alter table public.social_grupo_mensajes drop constraint if exists social_grupo_mensajes_adjunto;
alter table public.social_grupo_mensajes add constraint social_grupo_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200
  and adjunto->>'t' in ('post', 'news', 'asset', 'img', 'sim', 'date', 'ins', 'iap')
  and (adjunto->>'t' <> 'img' or (
        (adjunto->>'path') like ('grupos/' || grupo_id::text || '/' || de::text || '/%')
        and (adjunto->>'path') ~ '^grupos/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096)), false));
create index if not exists social_grupo_mensajes_grupo on public.social_grupo_mensajes (grupo_id, creado desc);
create index if not exists social_grupo_mensajes_de    on public.social_grupo_mensajes (de, creado desc);

alter table public.social_grupos         enable row level security;
alter table public.social_grupo_miembros enable row level security;
alter table public.social_grupo_mensajes enable row level security;
revoke all on public.social_grupos, public.social_grupo_miembros, public.social_grupo_mensajes from public, anon, authenticated;
revoke all on sequence public.social_grupo_mensajes_id_seq from public, anon, authenticated;

-- =====================================================================
-- 2) Funciones auxiliares (security definer: leen la membresía sin pasar por RLS, así no hay bucles)
-- =====================================================================
-- Grupos en los que estoy.
create or replace function private.grupo_mis() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.grupo_id from public.social_grupo_miembros m where m.user_id = auth.uid()
$$;
-- ¿Soy admin de este grupo?
create or replace function private.grupo_es_admin(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_grupo_miembros m where m.grupo_id = g and m.user_id = auth.uid() and m.rol = 'admin')
$$;
-- ¿Puedo usar este canal de Realtime? (solo "grupo:<id>" de un grupo en el que estoy)
create or replace function private.grupo_topic_ok(t text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if t is null or t !~ '^grupo:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return exists (select 1 from public.social_grupo_miembros m where m.grupo_id = substr(t, 7)::uuid and m.user_id = auth.uid());
end $$;
revoke all on function private.grupo_mis(), private.grupo_es_admin(uuid), private.grupo_topic_ok(text) from public, anon;
grant execute on function private.grupo_mis(), private.grupo_es_admin(uuid), private.grupo_topic_ok(text) to authenticated;

-- =====================================================================
-- 3) Triggers: fechas del servidor, filtro de textos, límite por minuto, máximo 100, y qué pasa al salir
-- =====================================================================
drop trigger if exists sellar on public.social_grupos;
create trigger sellar before insert or update on public.social_grupos for each row execute function private.social_sellar();
drop trigger if exists sellar on public.social_grupo_mensajes;
create trigger sellar before insert or update on public.social_grupo_mensajes for each row execute function private.social_sellar();

-- Filtro (misma regla que private.social_filtro de social.sql): contactos externos, "señales" y referidos.
-- Revisa el texto del mensaje, el nombre y la descripción del grupo.
create or replace function private.grupo_filtro() returns trigger
language plpgsql set search_path = '' as $$
declare n text; sq text;
begin
  n := lower(regexp_replace(normalize(concat_ws(' ', to_jsonb(new)->>'texto', to_jsonb(new)->>'nombre', to_jsonb(new)->>'descripcion'), NFKD),
             '[̀-ͯ​-‏⁠﻿­]', '', 'g'));
  sq := regexp_replace(translate(n, '013457@$' || chr(1072) || chr(1077) || chr(1086) || chr(1088) || chr(1089) || chr(1093), 'oieastasaeopcx'), '[^a-z]', '', 'g');
  if sq ~ '(whatsapp|watsap|wasap|telegram|tlgrm|grupovip|vipgroup|canalvip|senal(es)?(de|para)?(compra|venta|comprar|vender)|(buy|sell|trading)signals?|signals?(group|channel|vip)|codigo(de)?(referid|invitaci|ref)|(mi|tu|link|enlace)(de)?referid|referral|reflink|invitecode)'
     or n ~ '(\m(wa|t)\s*\.\s*me\M|bit\s*\.\s*ly|\+\s*\d[\d\s().-]{7,}\d)'
  then raise exception 'texto no permitido' using errcode = '23514'; end if;
  return new;
end $$;
revoke all on function private.grupo_filtro() from public, anon, authenticated;
drop trigger if exists filtro on public.social_grupos;
create trigger filtro before insert or update on public.social_grupos for each row execute function private.grupo_filtro();
drop trigger if exists filtro on public.social_grupo_mensajes;
create trigger filtro before insert or update on public.social_grupo_mensajes for each row execute function private.grupo_filtro();

-- Límite contra spam: 20 mensajes de grupo por minuto por persona. (Función propia: no toca private.social_limite.)
create or replace function private.grupo_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  select count(*) into n from public.social_grupo_mensajes where de = new.de and creado > now() - interval '1 minute';
  if n >= 20 then raise exception 'espera un minuto'; end if;
  return new;
end $$;
revoke all on function private.grupo_limite() from public, anon, authenticated;
drop trigger if exists limite on public.social_grupo_mensajes;
create trigger limite before insert on public.social_grupo_mensajes for each row execute function private.grupo_limite();

-- Máximo 100 miembros. Se bloquea la fila del grupo para que dos altas a la vez no pasen de 100.
create or replace function private.grupo_cupo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform 1 from public.social_grupos g where g.id = new.grupo_id for update;
  select count(*) into n from public.social_grupo_miembros m where m.grupo_id = new.grupo_id;
  if n >= 100 then raise exception 'grupo lleno (máximo 100)'; end if;
  return new;
end $$;
revoke all on function private.grupo_cupo() from public, anon, authenticated;
drop trigger if exists cupo on public.social_grupo_miembros;
create trigger cupo before insert on public.social_grupo_miembros for each row execute function private.grupo_cupo();

-- Al salir alguien: si no queda nadie, se borra el grupo; si no queda admin, el miembro más antiguo pasa a admin.
create or replace function private.grupo_tras_salir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.social_grupo_miembros m where m.grupo_id = old.grupo_id) then
    delete from public.social_grupos g where g.id = old.grupo_id;
  elsif not exists (select 1 from public.social_grupo_miembros m where m.grupo_id = old.grupo_id and m.rol = 'admin') then
    update public.social_grupo_miembros set rol = 'admin'
    where grupo_id = old.grupo_id
      and user_id = (select m.user_id from public.social_grupo_miembros m where m.grupo_id = old.grupo_id order by m.creado, m.user_id limit 1);
  end if;
  return null;
end $$;
revoke all on function private.grupo_tras_salir() from public, anon, authenticated;
drop trigger if exists tras_salir on public.social_grupo_miembros;
create trigger tras_salir after delete on public.social_grupo_miembros for each row execute function private.grupo_tras_salir();

-- =====================================================================
-- 4) RLS: quién ve y quién cambia qué
-- =====================================================================
drop policy if exists "ver" on public.social_grupos;
drop policy if exists "cambiar" on public.social_grupos;
-- Ves los grupos en los que estás.
create policy "ver" on public.social_grupos for select to authenticated
  using (id in (select private.grupo_mis()));
-- Los admin cambian nombre, ícono y descripción (nada más: ver los grant de abajo).
create policy "cambiar" on public.social_grupos for update to authenticated
  using (private.grupo_es_admin(id)) with check (private.grupo_es_admin(id));

drop policy if exists "ver" on public.social_grupo_miembros;
drop policy if exists "leer" on public.social_grupo_miembros;
drop policy if exists "salir" on public.social_grupo_miembros;
-- Ves quién está en tus grupos.
create policy "ver" on public.social_grupo_miembros for select to authenticated
  using (grupo_id in (select private.grupo_mis()));
-- Marcas tus propios leídos (solo la columna leido_hasta).
create policy "leer" on public.social_grupo_miembros for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- Sales tú (cualquiera) o te quita un admin.
create policy "salir" on public.social_grupo_miembros for delete to authenticated
  using (user_id = (select auth.uid()) or private.grupo_es_admin(grupo_id));
-- (Agregar gente va por las funciones grupo_crear / grupo_agregar / grupo_unirse: revisan amistad y bloqueos.)

drop policy if exists "ver" on public.social_grupo_mensajes;
drop policy if exists "crear" on public.social_grupo_mensajes;
drop policy if exists "borrar" on public.social_grupo_mensajes;
-- Ves los mensajes de tus grupos desde que entraste, menos los de gente con bloqueo.
create policy "ver" on public.social_grupo_mensajes for select to authenticated
  using (exists (select 1 from public.social_grupo_miembros m
                 where m.grupo_id = social_grupo_mensajes.grupo_id and m.user_id = (select auth.uid())
                   and m.creado <= social_grupo_mensajes.creado)
         and de not in (select private.social_bloqueados()));
-- Escribes a tu nombre y solo en tus grupos.
create policy "crear" on public.social_grupo_mensajes for insert to authenticated
  with check (de = (select auth.uid()) and grupo_id in (select private.grupo_mis()));
-- Borras los que tú enviaste.
create policy "borrar" on public.social_grupo_mensajes for delete to authenticated
  using (de = (select auth.uid()));

grant select on public.social_grupos to authenticated;
grant update (nombre, emoji, descripcion) on public.social_grupos to authenticated;
grant select, delete on public.social_grupo_miembros to authenticated;
grant update (leido_hasta) on public.social_grupo_miembros to authenticated;
grant select, delete on public.social_grupo_mensajes to authenticated;
grant insert (grupo_id, de, texto, adjunto) on public.social_grupo_mensajes to authenticated;

-- =====================================================================
-- 5) Funciones que llama la app (RPC)
-- =====================================================================
-- Crear un grupo con amigos. Devuelve el id del grupo.
create or replace function public.grupo_crear(p_nombre text, p_emoji text, p_descripcion text, p_miembros uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); g uuid; n int; ids uuid[];
begin
  if yo is null then raise exception 'no válido'; end if;
  if not exists (select 1 from public.social_perfiles p where p.user_id = yo) then raise exception 'primero crea tu perfil'; end if;
  select count(*) into n from public.social_grupos x where x.creador = yo and x.creado > now() - interval '1 day';
  if n >= 10 then raise exception 'espera un rato antes de crear otro grupo'; end if;
  select coalesce(array_agg(distinct u.id), '{}') into ids from unnest(coalesce(p_miembros, '{}'::uuid[])) u(id) where u.id is not null and u.id <> yo;
  if cardinality(ids) > 99 then raise exception 'grupo lleno (máximo 100)'; end if;
  if exists (select 1 from unnest(ids) u(id) where not private.social_es_amigo(u.id) or private.social_hay_bloqueo(yo, u.id)) then
    raise exception 'solo puedes agregar a tus amigos';
  end if;
  insert into public.social_grupos (nombre, emoji, descripcion, creador)
  values (btrim(coalesce(p_nombre, '')), coalesce(nullif(btrim(p_emoji), ''), '💬'), btrim(coalesce(p_descripcion, '')), yo)
  returning id into g;
  insert into public.social_grupo_miembros (grupo_id, user_id, rol, agregado_por) values (g, yo, 'admin', yo);
  insert into public.social_grupo_miembros (grupo_id, user_id, agregado_por) select g, u.id, yo from unnest(ids) u(id)
  on conflict (grupo_id, user_id) do nothing;
  return g;
end $$;

-- Agregar amigos a un grupo (solo admin). Devuelve cuántos entraron.
create or replace function public.grupo_agregar(p_grupo uuid, p_miembros uuid[])
returns int language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); n int; ids uuid[];
begin
  if yo is null or not private.grupo_es_admin(p_grupo) then raise exception 'solo los admin pueden agregar'; end if;
  select coalesce(array_agg(distinct u.id), '{}') into ids from unnest(coalesce(p_miembros, '{}'::uuid[])) u(id) where u.id is not null and u.id <> yo;
  if exists (select 1 from unnest(ids) u(id) where not private.social_es_amigo(u.id) or private.social_hay_bloqueo(yo, u.id)) then
    raise exception 'solo puedes agregar a tus amigos';
  end if;
  insert into public.social_grupo_miembros (grupo_id, user_id, agregado_por) select p_grupo, u.id, yo from unnest(ids) u(id)
  on conflict (grupo_id, user_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Hacer o quitar admin (solo admin). Siempre queda al menos un admin.
create or replace function public.grupo_admin(p_grupo uuid, p_user uuid, p_admin boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.grupo_es_admin(p_grupo) then raise exception 'solo los admin pueden cambiar esto'; end if;
  if not coalesce(p_admin, false) and not exists (select 1 from public.social_grupo_miembros m
       where m.grupo_id = p_grupo and m.rol = 'admin' and m.user_id <> p_user) then
    raise exception 'el grupo necesita al menos un admin';
  end if;
  update public.social_grupo_miembros set rol = case when p_admin then 'admin' else 'miembro' end
  where grupo_id = p_grupo and user_id = p_user;
end $$;

-- Activar (código nuevo) o desactivar el enlace para unirse (solo admin). Devuelve el código o null.
create or replace function public.grupo_enlace(p_grupo uuid, p_activar boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null or not private.grupo_es_admin(p_grupo) then raise exception 'solo los admin pueden cambiar esto'; end if;
  if coalesce(p_activar, false) then c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12); end if;
  update public.social_grupos set con_enlace = c is not null, codigo = c where id = p_grupo;
  return c;
end $$;

-- Ver un grupo por su enlace (antes de unirse): nombre, ícono, descripción y cuántos son.
create or replace function public.grupo_por_enlace(p_codigo text)
returns table (id uuid, nombre text, emoji text, descripcion text, miembros int, ya_estoy boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.nombre, g.emoji, g.descripcion,
         (select count(*)::int from public.social_grupo_miembros m where m.grupo_id = g.id),
         exists (select 1 from public.social_grupo_miembros m where m.grupo_id = g.id and m.user_id = auth.uid())
  from public.social_grupos g
  where auth.uid() is not null and g.con_enlace and g.codigo = lower(btrim(p_codigo))
$$;

-- Unirse con el enlace. Devuelve el id del grupo.
create or replace function public.grupo_unirse(p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); g uuid;
begin
  if yo is null then raise exception 'no válido'; end if;
  if not exists (select 1 from public.social_perfiles p where p.user_id = yo) then raise exception 'primero crea tu perfil'; end if;
  select x.id into g from public.social_grupos x where x.con_enlace and x.codigo = lower(btrim(p_codigo));
  if g is null then raise exception 'enlace no válido'; end if;
  insert into public.social_grupo_miembros (grupo_id, user_id) values (g, yo) on conflict (grupo_id, user_id) do nothing;
  return g;
end $$;

-- Mensajes sin leer por grupo (con las reglas de RLS de quien pregunta).
create or replace function public.grupo_no_leidos()
returns table (grupo_id uuid, no_leidos int)
language sql stable security invoker set search_path = '' as $$
  select m.grupo_id,
         (select count(*)::int from public.social_grupo_mensajes x
          where x.grupo_id = m.grupo_id and x.creado > m.leido_hasta and x.de <> m.user_id)
  from public.social_grupo_miembros m
  where m.user_id = (select auth.uid())
$$;

revoke all on function public.grupo_crear(text, text, text, uuid[]), public.grupo_agregar(uuid, uuid[]),
  public.grupo_admin(uuid, uuid, boolean), public.grupo_enlace(uuid, boolean), public.grupo_por_enlace(text),
  public.grupo_unirse(text), public.grupo_no_leidos() from public, anon;
grant execute on function public.grupo_crear(text, text, text, uuid[]), public.grupo_agregar(uuid, uuid[]),
  public.grupo_admin(uuid, uuid, boolean), public.grupo_enlace(uuid, boolean), public.grupo_por_enlace(text),
  public.grupo_unirse(text), public.grupo_no_leidos() to authenticated;

-- =====================================================================
-- 6) Imágenes en grupos (mismo bucket privado "chat-imagenes")
--    Ruta: grupos/<id del grupo>/<quien envía>/<hora>.webp — subes solo a tu carpeta de un grupo tuyo; la ven los miembros.
-- =====================================================================
drop policy if exists "chat-imagenes grupo subir" on storage.objects;
drop policy if exists "chat-imagenes grupo ver" on storage.objects;
drop policy if exists "chat-imagenes grupo borrar" on storage.objects;
create policy "chat-imagenes grupo subir" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-imagenes'
    and (storage.foldername(name))[1] = 'grupos'
    and private.chat_img_carpeta(name, 3) = (select auth.uid())
    and private.chat_img_carpeta(name, 2) in (select private.grupo_mis())
  );
create policy "chat-imagenes grupo ver" on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-imagenes'
    and (storage.foldername(name))[1] = 'grupos'
    and private.chat_img_carpeta(name, 2) in (select private.grupo_mis())
  );
create policy "chat-imagenes grupo borrar" on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-imagenes'
    and (storage.foldername(name))[1] = 'grupos'
    and private.chat_img_carpeta(name, 3) = (select auth.uid())
  );

-- =====================================================================
-- 7) Realtime
-- =====================================================================
-- a) Mensajes nuevos al instante (Realtime respeta la RLS de arriba: solo les llegan a los miembros).
--    La tabla de miembros NO se publica (los "borrados" de Realtime no pasan por RLS).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_grupo_mensajes') then
    alter publication supabase_realtime add table public.social_grupo_mensajes;
  end if;
end $$;

-- b) "Escribiendo…": canales privados "grupo:<id>" (broadcast). Solo los miembros pueden escuchar y enviar.
do $$ begin
  if to_regclass('realtime.messages') is not null and to_regprocedure('realtime.topic()') is not null then
    execute 'drop policy if exists "seed grupos escribiendo leer" on realtime.messages';
    execute 'drop policy if exists "seed grupos escribiendo enviar" on realtime.messages';
    execute $p$create policy "seed grupos escribiendo leer" on realtime.messages for select to authenticated
      using (realtime.messages.extension = 'broadcast' and private.grupo_topic_ok(realtime.topic()))$p$;
    execute $p$create policy "seed grupos escribiendo enviar" on realtime.messages for insert to authenticated
      with check (realtime.messages.extension = 'broadcast' and private.grupo_topic_ok(realtime.topic()))$p$;
  else
    raise notice 'Este proyecto no tiene Realtime Authorization (realtime.messages): todo funciona, menos el "escribiendo…" de grupos';
  end if;
end $$;

-- =====================================================================
-- 8) Comprobaciones: si algo no cuadra, se cancela TODO
-- =====================================================================
do $$ declare np int; nt int; nf int; begin
  select count(*) into np from pg_policies where schemaname = 'public'
    and tablename in ('social_grupos', 'social_grupo_miembros', 'social_grupo_mensajes');
  select count(*) into nt from pg_trigger where not tgisinternal and tgenabled <> 'D'
    and tgrelid in ('public.social_grupos'::regclass, 'public.social_grupo_miembros'::regclass, 'public.social_grupo_mensajes'::regclass);
  select count(*) into nf from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.proname in ('grupo_crear', 'grupo_agregar', 'grupo_admin', 'grupo_enlace', 'grupo_por_enlace', 'grupo_unirse', 'grupo_no_leidos');
  raise notice 'Reglas (RLS): % · triggers: % · funciones: %', np, nt, nf;
  if np <> 8 then raise exception 'Se esperaban 8 reglas RLS en las tablas de grupos y hay %. No se guardó nada.', np; end if;
  if nt <> 7 then raise exception 'Se esperaban 7 triggers activos en las tablas de grupos y hay %. No se guardó nada.', nt; end if;
  if nf <> 7 then raise exception 'Se esperaban 7 funciones grupo_* y hay %. No se guardó nada.', nf; end if;
  if exists (select 1 from pg_class c where c.oid in ('public.social_grupos'::regclass, 'public.social_grupo_miembros'::regclass,
             'public.social_grupo_mensajes'::regclass) and not c.relrowsecurity) then
    raise exception 'Una tabla de grupos quedó sin RLS. No se guardó nada.';
  end if;
  if has_table_privilege('anon', 'public.social_grupo_mensajes', 'select') or has_table_privilege('anon', 'public.social_grupos', 'select') then
    raise exception 'anon (sin sesión) podría leer grupos. No se guardó nada.';
  end if;
end $$;

commit;

-- Resumen (esto es lo que ves abajo en el SQL Editor)
select que, cuantos from (values
  (1, 'Grupos',                                   (select count(*) from public.social_grupos)),
  (2, 'Miembros (filas)',                         (select count(*) from public.social_grupo_miembros)),
  (3, 'Mensajes de grupo',                        (select count(*) from public.social_grupo_mensajes)),
  (4, 'Reglas RLS de grupos (deben ser 8)',       (select count(*) from pg_policies where schemaname = 'public' and tablename like 'social_grupo%')),
  (5, 'Reglas de imágenes de grupo (deben ser 3)', (select count(*) from pg_policies where schemaname = 'storage' and policyname like 'chat-imagenes grupo%')),
  (6, 'Realtime de mensajes de grupo (1 = sí)',   (select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'social_grupo_mensajes')),
  (7, '"Escribiendo…" en grupos (2 = sí)',        (select count(*) from pg_policies where schemaname = 'realtime' and policyname like 'seed grupos escribiendo%'))
) as t(orden, que, cuantos) order by orden;
