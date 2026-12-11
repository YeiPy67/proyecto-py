-- SEED — Comunidad 2: responder mensajes, instantáneas (fotos que se ven una vez), comunidades y seguir.
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Va DESPUÉS de social.sql, mensajes.sql, imagenes.sql, adjuntos.sql y grupos.sql.
-- Se puede correr varias veces (no duplica ni borra nada tuyo). Todo va en UNA transacción.
-- La app funciona igual sin este archivo: si faltan estas tablas o columnas, simplemente no muestra estas funciones.
--
-- Reglas:
--   • Responder: el mensaje guarda reply_to (el id del mensaje citado). Solo se puede citar un mensaje de la MISMA conversación
--     (o del mismo grupo); si no, la cita se descarta en el servidor.
--   • Instantáneas: adjunto {t:"snap", path, w, h}. La foto vive en el bucket privado "chat-imagenes":
--       1 a 1  → snap/<quien envía>/<quien recibe>/<hora>.webp
--       grupo  → snapg/<grupo>/<quien envía>/<hora>.webp
--     Quien recibe puede pedir la foto SOLO mientras no la haya abierto (tabla social_instantaneas_vistas).
--     La app pide un enlace firmado de 60 s, la muestra y enseguida la marca como vista con instantanea_vista().
--     Quien envía ve si ya la abrieron, pero no puede volver a abrirla desde la app.
--   • Comunidades: un contenedor de grupos sobre un tema. Tiene nombre, ícono, descripción, miembros, un grupo "General"
--     y otros grupos que crean los admin. Se entra con enlace (siempre activo, el admin puede cambiarlo).
--     Los miembros de la comunidad ven sus grupos y se pueden unir a ellos (sin tener que ser amigos de todos).
--     Salir de la comunidad te saca también de sus grupos.
--   • Seguir: distinto de ser amigos. Seguir a alguien muestra SUS PUBLICACIONES en tu feed ("Siguiendo"). Nada más.
--     Nunca da acceso a su cartera, porcentajes ni montos (social_cartera y social_montos no cambian).
--     Perfil público → seguir es inmediato. Perfil privado → queda como solicitud hasta que la persona la acepte
--     (así se respeta que eligió ser privada). Un bloqueo corta el seguimiento en los dos sentidos.
--     Los contadores (seguidores / siguiendo) son solo números de personas, nunca de dinero.

begin;

-- =====================================================================
-- 0) Comprobaciones: tiene que estar lo anterior
-- =====================================================================
do $$ begin
  if to_regclass('public.social_perfiles') is null or to_regclass('public.social_mensajes') is null
     or to_regclass('public.social_grupos') is null or to_regclass('public.social_grupo_mensajes') is null then
    raise exception 'Primero hay que correr social.sql, mensajes.sql, imagenes.sql y grupos.sql';
  end if;
  if to_regprocedure('private.chat_img_carpeta(text,integer)') is null or to_regprocedure('private.grupo_mis()') is null
     or to_regprocedure('private.grupo_filtro()') is null or to_regprocedure('private.social_hay_bloqueo(uuid,uuid)') is null then
    raise exception 'Faltan funciones de imagenes.sql / grupos.sql / social.sql. Vuelve a correrlos completos';
  end if;
end $$;

-- =====================================================================
-- 1) Responder un mensaje concreto
-- =====================================================================
alter table public.social_mensajes       add column if not exists reply_to bigint references public.social_mensajes(id) on delete set null;
alter table public.social_grupo_mensajes add column if not exists reply_to bigint references public.social_grupo_mensajes(id) on delete set null;
grant insert (de, a, texto, adjunto, reply_to) on public.social_mensajes to authenticated;
grant insert (grupo_id, de, texto, adjunto, reply_to) on public.social_grupo_mensajes to authenticated;

-- La cita tiene que ser de la misma conversación (o del mismo grupo); si no, se quita.
create or replace function private.respuesta_ok() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is null then return new; end if;
  if tg_table_name = 'social_mensajes' then
    if not exists (select 1 from public.social_mensajes m where m.id = new.reply_to
                   and ((m.de = new.de and m.a = new.a) or (m.de = new.a and m.a = new.de))) then
      new.reply_to := null;
    end if;
  else
    if not exists (select 1 from public.social_grupo_mensajes m where m.id = new.reply_to and m.grupo_id = new.grupo_id) then
      new.reply_to := null;
    end if;
  end if;
  return new;
end $$;
revoke all on function private.respuesta_ok() from public, anon, authenticated;
drop trigger if exists respuesta on public.social_mensajes;
create trigger respuesta before insert on public.social_mensajes for each row execute function private.respuesta_ok();
drop trigger if exists respuesta on public.social_grupo_mensajes;
create trigger respuesta before insert on public.social_grupo_mensajes for each row execute function private.respuesta_ok();

-- =====================================================================
-- 2) Instantáneas: adjunto "snap" (mismos tipos de antes + snap)
-- =====================================================================
alter table public.social_mensajes drop constraint if exists social_mensajes_adjunto;
alter table public.social_mensajes add constraint social_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200
  and adjunto->>'t' in ('post', 'news', 'asset', 'img', 'sim', 'date', 'ins', 'iap', 'snap')
  and (adjunto->>'t' <> 'img' or (
        (adjunto->>'path') like (de::text || '/' || a::text || '/%')
        and (adjunto->>'path') ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096))
  and (adjunto->>'t' <> 'snap' or (
        (adjunto->>'path') like ('snap/' || de::text || '/' || a::text || '/%')
        and (adjunto->>'path') ~ '^snap/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096)), false));

alter table public.social_grupo_mensajes drop constraint if exists social_grupo_mensajes_adjunto;
alter table public.social_grupo_mensajes add constraint social_grupo_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200
  and adjunto->>'t' in ('post', 'news', 'asset', 'img', 'sim', 'date', 'ins', 'iap', 'snap')
  and (adjunto->>'t' <> 'img' or (
        (adjunto->>'path') like ('grupos/' || grupo_id::text || '/' || de::text || '/%')
        and (adjunto->>'path') ~ '^grupos/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096))
  and (adjunto->>'t' <> 'snap' or (
        (adjunto->>'path') like ('snapg/' || grupo_id::text || '/' || de::text || '/%')
        and (adjunto->>'path') ~ '^snapg/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096)), false));

-- Quién ya abrió cada instantánea (una fila por foto y persona).
create table if not exists public.social_instantaneas_vistas (
  path    text not null check (char_length(path) <= 160),
  user_id uuid not null references auth.users(id) on delete cascade,
  visto   timestamptz not null default now(),
  primary key (path, user_id)
);
alter table public.social_instantaneas_vistas enable row level security;
revoke all on public.social_instantaneas_vistas from public, anon, authenticated;
drop policy if exists "ver" on public.social_instantaneas_vistas;
-- Ves tus propias vistas y quién abrió las instantáneas que TÚ enviaste.
create policy "ver" on public.social_instantaneas_vistas for select to authenticated
  using (user_id = (select auth.uid())
         or (path like 'snap/%'  and split_part(path, '/', 2) = (select auth.uid())::text)
         or (path like 'snapg/%' and split_part(path, '/', 3) = (select auth.uid())::text));
grant select on public.social_instantaneas_vistas to authenticated;
-- (Nadie inserta directo: se marca con instantanea_vista(), que revisa que seas quien la recibió.)

-- ¿Ya abrí esta instantánea? (para la política del bucket)
create or replace function private.instantanea_ya_vista(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_instantaneas_vistas v where v.path = p and v.user_id = auth.uid())
$$;
revoke all on function private.instantanea_ya_vista(text) from public, anon;
grant execute on function private.instantanea_ya_vista(text) to authenticated;

-- Marcar como vista (la llama la app justo al mostrarla).
create or replace function public.instantanea_vista(p_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); g uuid;
begin
  if yo is null or p_path is null then raise exception 'no válido'; end if;
  if p_path ~ '^snap/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$' then
    if split_part(p_path, '/', 3) <> yo::text
       or not exists (select 1 from public.social_mensajes m where m.a = yo and m.adjunto->>'t' = 'snap' and m.adjunto->>'path' = p_path) then
      raise exception 'no válido';
    end if;
  elsif p_path ~ '^snapg/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$' then
    g := split_part(p_path, '/', 2)::uuid;
    if split_part(p_path, '/', 3) = yo::text or g not in (select private.grupo_mis())
       or not exists (select 1 from public.social_grupo_mensajes m where m.grupo_id = g and m.adjunto->>'t' = 'snap' and m.adjunto->>'path' = p_path) then
      raise exception 'no válido';
    end if;
  else
    raise exception 'no válido';
  end if;
  insert into public.social_instantaneas_vistas (path, user_id) values (p_path, yo) on conflict do nothing;
end $$;

-- Bucket: subir y ver instantáneas.
drop policy if exists "chat-instantanea subir" on storage.objects;
drop policy if exists "chat-instantanea ver" on storage.objects;
drop policy if exists "chat-instantanea borrar" on storage.objects;
create policy "chat-instantanea subir" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-imagenes' and (
      ((storage.foldername(name))[1] = 'snap'
        and private.chat_img_carpeta(name, 2) = (select auth.uid())
        and private.chat_img_carpeta(name, 3) is not null
        and private.social_es_amigo(private.chat_img_carpeta(name, 3))
        and not private.social_hay_bloqueo((select auth.uid()), private.chat_img_carpeta(name, 3)))
      or ((storage.foldername(name))[1] = 'snapg'
        and private.chat_img_carpeta(name, 3) = (select auth.uid())
        and private.chat_img_carpeta(name, 2) in (select private.grupo_mis()))));
-- Quien la recibe la puede pedir mientras no la haya abierto.
create policy "chat-instantanea ver" on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-imagenes' and not private.instantanea_ya_vista(name) and (
      ((storage.foldername(name))[1] = 'snap' and private.chat_img_carpeta(name, 3) = (select auth.uid()))
      or ((storage.foldername(name))[1] = 'snapg'
        and private.chat_img_carpeta(name, 2) in (select private.grupo_mis())
        and private.chat_img_carpeta(name, 3) <> (select auth.uid()))));
create policy "chat-instantanea borrar" on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-imagenes' and (
      ((storage.foldername(name))[1] = 'snap'  and private.chat_img_carpeta(name, 2) = (select auth.uid()))
      or ((storage.foldername(name))[1] = 'snapg' and private.chat_img_carpeta(name, 3) = (select auth.uid()))));

-- =====================================================================
-- 3) Comunidades
-- =====================================================================
create table if not exists public.social_comunidades (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  emoji       text not null default '🏘️',
  descripcion text not null default '',
  creador     uuid references auth.users(id) on delete set null,
  codigo      text unique,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
alter table public.social_comunidades drop constraint if exists social_comunidades_nombre;
alter table public.social_comunidades add constraint social_comunidades_nombre check (char_length(btrim(nombre)) between 1 and 50);
alter table public.social_comunidades drop constraint if exists social_comunidades_emoji;
alter table public.social_comunidades add constraint social_comunidades_emoji
  check (char_length(emoji) between 1 and 16 and emoji !~ '[[:alnum:][:space:]<>"''&]');
alter table public.social_comunidades drop constraint if exists social_comunidades_desc;
alter table public.social_comunidades add constraint social_comunidades_desc check (char_length(descripcion) <= 300);
alter table public.social_comunidades drop constraint if exists social_comunidades_codigo;
alter table public.social_comunidades add constraint social_comunidades_codigo check (codigo is null or codigo ~ '^[0-9a-f]{12}$');

create table if not exists public.social_comunidad_miembros (
  comunidad_id uuid not null references public.social_comunidades(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  rol          text not null default 'miembro' check (rol in ('admin', 'miembro')),
  creado       timestamptz not null default now(),
  primary key (comunidad_id, user_id)
);
create index if not exists social_comunidad_miembros_user on public.social_comunidad_miembros (user_id);

-- Un grupo puede pertenecer a una comunidad.
alter table public.social_grupos add column if not exists comunidad_id uuid references public.social_comunidades(id) on delete set null;
create index if not exists social_grupos_comunidad on public.social_grupos (comunidad_id);

alter table public.social_comunidades        enable row level security;
alter table public.social_comunidad_miembros enable row level security;
revoke all on public.social_comunidades, public.social_comunidad_miembros from public, anon, authenticated;

drop trigger if exists sellar on public.social_comunidades;
create trigger sellar before insert or update on public.social_comunidades for each row execute function private.social_sellar();
drop trigger if exists filtro on public.social_comunidades;
create trigger filtro before insert or update on public.social_comunidades for each row execute function private.grupo_filtro();

create or replace function private.comunidad_mis() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.comunidad_id from public.social_comunidad_miembros m where m.user_id = auth.uid()
$$;
create or replace function private.comunidad_es_admin(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_comunidad_miembros m where m.comunidad_id = c and m.user_id = auth.uid() and m.rol = 'admin')
$$;
revoke all on function private.comunidad_mis(), private.comunidad_es_admin(uuid) from public, anon;
grant execute on function private.comunidad_mis(), private.comunidad_es_admin(uuid) to authenticated;

-- Máximo 2000 miembros por comunidad.
create or replace function private.comunidad_cupo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform 1 from public.social_comunidades c where c.id = new.comunidad_id for update;
  select count(*) into n from public.social_comunidad_miembros m where m.comunidad_id = new.comunidad_id;
  if n >= 2000 then raise exception 'comunidad llena (máximo 2000)'; end if;
  return new;
end $$;
revoke all on function private.comunidad_cupo() from public, anon, authenticated;
drop trigger if exists cupo on public.social_comunidad_miembros;
create trigger cupo before insert on public.social_comunidad_miembros for each row execute function private.comunidad_cupo();

-- Al salir: te saca de sus grupos; si no queda nadie se borra; si no queda admin, el más antiguo pasa a admin.
create or replace function private.comunidad_tras_salir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.social_grupo_miembros gm using public.social_grupos g
  where gm.grupo_id = g.id and g.comunidad_id = old.comunidad_id and gm.user_id = old.user_id;
  if not exists (select 1 from public.social_comunidad_miembros m where m.comunidad_id = old.comunidad_id) then
    delete from public.social_comunidades c where c.id = old.comunidad_id;
  elsif not exists (select 1 from public.social_comunidad_miembros m where m.comunidad_id = old.comunidad_id and m.rol = 'admin') then
    update public.social_comunidad_miembros set rol = 'admin'
    where comunidad_id = old.comunidad_id
      and user_id = (select m.user_id from public.social_comunidad_miembros m where m.comunidad_id = old.comunidad_id order by m.creado, m.user_id limit 1);
  end if;
  return null;
end $$;
revoke all on function private.comunidad_tras_salir() from public, anon, authenticated;
drop trigger if exists tras_salir on public.social_comunidad_miembros;
create trigger tras_salir after delete on public.social_comunidad_miembros for each row execute function private.comunidad_tras_salir();

drop policy if exists "ver" on public.social_comunidades;
drop policy if exists "cambiar" on public.social_comunidades;
create policy "ver" on public.social_comunidades for select to authenticated using (id in (select private.comunidad_mis()));
create policy "cambiar" on public.social_comunidades for update to authenticated
  using (private.comunidad_es_admin(id)) with check (private.comunidad_es_admin(id));
drop policy if exists "ver" on public.social_comunidad_miembros;
drop policy if exists "salir" on public.social_comunidad_miembros;
create policy "ver" on public.social_comunidad_miembros for select to authenticated using (comunidad_id in (select private.comunidad_mis()));
create policy "salir" on public.social_comunidad_miembros for delete to authenticated
  using (user_id = (select auth.uid()) or private.comunidad_es_admin(comunidad_id));
grant select on public.social_comunidades to authenticated;
grant update (nombre, emoji, descripcion) on public.social_comunidades to authenticated;
grant select, delete on public.social_comunidad_miembros to authenticated;
-- El código de la comunidad solo lo ven sus admin (la columna se lee por comunidad_enlace()).
revoke select on public.social_comunidades from authenticated;
grant select (id, nombre, emoji, descripcion, creador, creado) on public.social_comunidades to authenticated;

-- Crear comunidad (con su grupo General). Devuelve el id.
create or replace function public.comunidad_crear(p_nombre text, p_emoji text, p_descripcion text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c uuid; g uuid; n int;
begin
  if yo is null then raise exception 'no válido'; end if;
  if not exists (select 1 from public.social_perfiles p where p.user_id = yo) then raise exception 'primero crea tu perfil'; end if;
  select count(*) into n from public.social_comunidades x where x.creador = yo and x.creado > now() - interval '1 day';
  if n >= 3 then raise exception 'espera un rato antes de crear otra comunidad'; end if;
  insert into public.social_comunidades (nombre, emoji, descripcion, creador, codigo)
  values (btrim(coalesce(p_nombre, '')), coalesce(nullif(btrim(p_emoji), ''), '🏘️'), btrim(coalesce(p_descripcion, '')), yo,
          substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
  returning id into c;
  insert into public.social_comunidad_miembros (comunidad_id, user_id, rol) values (c, yo, 'admin');
  insert into public.social_grupos (nombre, emoji, descripcion, creador, comunidad_id)
  values ('General', '📣', '', yo, c) returning id into g;
  insert into public.social_grupo_miembros (grupo_id, user_id, rol, agregado_por) values (g, yo, 'admin', yo);
  return c;
end $$;

-- Ver por enlace (antes de unirse).
create or replace function public.comunidad_por_enlace(p_codigo text)
returns table (id uuid, nombre text, emoji text, descripcion text, miembros int, grupos int, ya_estoy boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nombre, c.emoji, c.descripcion,
         (select count(*)::int from public.social_comunidad_miembros m where m.comunidad_id = c.id),
         (select count(*)::int from public.social_grupos g where g.comunidad_id = c.id),
         exists (select 1 from public.social_comunidad_miembros m where m.comunidad_id = c.id and m.user_id = auth.uid())
  from public.social_comunidades c
  where auth.uid() is not null and c.codigo = lower(btrim(p_codigo))
$$;

-- Unirse con el enlace: entras a la comunidad y a su grupo más antiguo (General). Devuelve el id.
create or replace function public.comunidad_unirse(p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c uuid; g uuid;
begin
  if yo is null then raise exception 'no válido'; end if;
  if not exists (select 1 from public.social_perfiles p where p.user_id = yo) then raise exception 'primero crea tu perfil'; end if;
  select x.id into c from public.social_comunidades x where x.codigo = lower(btrim(p_codigo));
  if c is null then raise exception 'enlace no válido'; end if;
  insert into public.social_comunidad_miembros (comunidad_id, user_id) values (c, yo) on conflict do nothing;
  select x.id into g from public.social_grupos x where x.comunidad_id = c order by x.creado limit 1;
  if g is not null then
    insert into public.social_grupo_miembros (grupo_id, user_id) values (g, yo) on conflict do nothing;
  end if;
  return c;
end $$;

-- Grupos de una comunidad (para sus miembros): nombre, ícono, cuántos son y si ya estoy.
create or replace function public.comunidad_grupos(p_comunidad uuid)
returns table (id uuid, nombre text, emoji text, descripcion text, miembros int, estoy boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.nombre, g.emoji, g.descripcion,
         (select count(*)::int from public.social_grupo_miembros m where m.grupo_id = g.id),
         exists (select 1 from public.social_grupo_miembros m where m.grupo_id = g.id and m.user_id = auth.uid())
  from public.social_grupos g
  where g.comunidad_id = p_comunidad and p_comunidad in (select private.comunidad_mis())
  order by g.creado
$$;

-- Crear un grupo dentro de la comunidad (solo admin de la comunidad).
create or replace function public.comunidad_grupo_crear(p_comunidad uuid, p_nombre text, p_emoji text, p_descripcion text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); g uuid; n int;
begin
  if yo is null or not private.comunidad_es_admin(p_comunidad) then raise exception 'solo los admin pueden crear grupos aquí'; end if;
  select count(*) into n from public.social_grupos x where x.comunidad_id = p_comunidad;
  if n >= 50 then raise exception 'la comunidad ya tiene 50 grupos'; end if;
  insert into public.social_grupos (nombre, emoji, descripcion, creador, comunidad_id)
  values (btrim(coalesce(p_nombre, '')), coalesce(nullif(btrim(p_emoji), ''), '💬'), btrim(coalesce(p_descripcion, '')), yo, p_comunidad)
  returning id into g;
  insert into public.social_grupo_miembros (grupo_id, user_id, rol, agregado_por) values (g, yo, 'admin', yo);
  return g;
end $$;

-- Unirse a un grupo de una comunidad en la que estás.
create or replace function public.comunidad_grupo_unirse(p_grupo uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c uuid;
begin
  select g.comunidad_id into c from public.social_grupos g where g.id = p_grupo;
  if yo is null or c is null or c not in (select private.comunidad_mis()) then raise exception 'no válido'; end if;
  insert into public.social_grupo_miembros (grupo_id, user_id) values (p_grupo, yo) on conflict do nothing;
end $$;

-- Enlace de la comunidad: lo ve cualquier miembro; el admin puede cambiarlo (el viejo deja de servir).
create or replace function public.comunidad_enlace(p_comunidad uuid, p_nuevo boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  if auth.uid() is null or p_comunidad not in (select private.comunidad_mis()) then raise exception 'no válido'; end if;
  if coalesce(p_nuevo, false) then
    if not private.comunidad_es_admin(p_comunidad) then raise exception 'solo los admin pueden cambiar esto'; end if;
    update public.social_comunidades set codigo = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) where id = p_comunidad;
  end if;
  select c.codigo into k from public.social_comunidades c where c.id = p_comunidad;
  return k;
end $$;

-- Cuántos miembros tiene cada una de mis comunidades.
create or replace function public.comunidad_mias()
returns table (id uuid, nombre text, emoji text, descripcion text, miembros int, admin boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nombre, c.emoji, c.descripcion,
         (select count(*)::int from public.social_comunidad_miembros m where m.comunidad_id = c.id),
         private.comunidad_es_admin(c.id)
  from public.social_comunidades c
  where c.id in (select private.comunidad_mis())
  order by c.creado
$$;

-- =====================================================================
-- 4) Seguir (solo publicaciones; nunca cartera ni montos)
-- =====================================================================
create table if not exists public.social_seguidores (
  seguidor uuid not null references auth.users(id) on delete cascade,
  seguido  uuid not null references auth.users(id) on delete cascade,
  aceptado boolean not null default false,
  creado   timestamptz not null default now(),
  primary key (seguidor, seguido),
  check (seguidor <> seguido)
);
create index if not exists social_seguidores_seguido on public.social_seguidores (seguido);
alter table public.social_seguidores enable row level security;
revoke all on public.social_seguidores from public, anon, authenticated;

-- Al seguir: público → aceptado al tiro; privado → queda pendiente. Con bloqueo no se puede.
create or replace function private.seguir_antes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.social_hay_bloqueo(new.seguidor, new.seguido) then raise exception 'no válido'; end if;
  if tg_op = 'INSERT' then
    new.aceptado := coalesce((select p.publico from public.social_perfiles p where p.user_id = new.seguido), false);
    new.creado := now();
  end if;
  return new;
end $$;
revoke all on function private.seguir_antes() from public, anon, authenticated;
drop trigger if exists antes on public.social_seguidores;
create trigger antes before insert on public.social_seguidores for each row execute function private.seguir_antes();

drop policy if exists "ver" on public.social_seguidores;
drop policy if exists "seguir" on public.social_seguidores;
drop policy if exists "aceptar" on public.social_seguidores;
drop policy if exists "quitar" on public.social_seguidores;
-- Ves a quién sigues y quién te sigue (o te pidió seguirte).
create policy "ver" on public.social_seguidores for select to authenticated
  using ((select auth.uid()) in (seguidor, seguido));
create policy "seguir" on public.social_seguidores for insert to authenticated
  with check (seguidor = (select auth.uid()));
-- Solo quien es seguido acepta (columna aceptado).
create policy "aceptar" on public.social_seguidores for update to authenticated
  using (seguido = (select auth.uid())) with check (seguido = (select auth.uid()));
-- Dejas de seguir, o quitas/rechazas a alguien que te sigue.
create policy "quitar" on public.social_seguidores for delete to authenticated
  using ((select auth.uid()) in (seguidor, seguido));
grant select, delete on public.social_seguidores to authenticated;
grant insert (seguidor, seguido) on public.social_seguidores to authenticated;
grant update (aceptado) on public.social_seguidores to authenticated;

-- Publicaciones: quien te sigue (aceptado) también las ve. Solo posts, no historias ni cartera.
create or replace function private.social_seguidos() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.seguido from public.social_seguidores s
  where s.seguidor = auth.uid() and s.aceptado
    and not private.social_hay_bloqueo(s.seguidor, s.seguido)
$$;
revoke all on function private.social_seguidos() from public, anon;
grant execute on function private.social_seguidos() to authenticated;
drop policy if exists "seguidores ver" on public.social_posts;
create policy "seguidores ver" on public.social_posts for select to authenticated
  using (tipo = 'post' and user_id in (select private.social_seguidos()));

-- Contadores públicos (solo personas, nunca dinero). Con bloqueo devuelve 0.
create or replace function public.social_seguidores_n(p_user uuid)
returns table (seguidores int, siguiendo int)
language sql stable security definer set search_path = '' as $$
  select case when private.social_hay_bloqueo(auth.uid(), p_user) then 0 else
           (select count(*)::int from public.social_seguidores s where s.seguido = p_user and s.aceptado) end,
         case when private.social_hay_bloqueo(auth.uid(), p_user) then 0 else
           (select count(*)::int from public.social_seguidores s where s.seguidor = p_user and s.aceptado) end
  where auth.uid() is not null
$$;

-- Bloquear corta el seguimiento en los dos sentidos.
create or replace function private.seguir_tras_bloqueo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.social_seguidores s
  where (s.seguidor = new.quien and s.seguido = new.bloqueado) or (s.seguidor = new.bloqueado and s.seguido = new.quien);
  return null;
end $$;
revoke all on function private.seguir_tras_bloqueo() from public, anon, authenticated;
drop trigger if exists seguir_corta on public.social_bloqueos;
create trigger seguir_corta after insert on public.social_bloqueos for each row execute function private.seguir_tras_bloqueo();

-- =====================================================================
-- 5) Permisos de las funciones
-- =====================================================================
revoke all on function public.instantanea_vista(text), public.comunidad_crear(text, text, text), public.comunidad_por_enlace(text),
  public.comunidad_unirse(text), public.comunidad_grupos(uuid), public.comunidad_grupo_crear(uuid, text, text, text),
  public.comunidad_grupo_unirse(uuid), public.comunidad_enlace(uuid, boolean), public.comunidad_mias(), public.social_seguidores_n(uuid)
  from public, anon;
grant execute on function public.instantanea_vista(text), public.comunidad_crear(text, text, text), public.comunidad_por_enlace(text),
  public.comunidad_unirse(text), public.comunidad_grupos(uuid), public.comunidad_grupo_crear(uuid, text, text, text),
  public.comunidad_grupo_unirse(uuid), public.comunidad_enlace(uuid, boolean), public.comunidad_mias(), public.social_seguidores_n(uuid)
  to authenticated;

commit;

select 'reply_to' as que, (select count(*) from information_schema.columns where table_name in ('social_mensajes','social_grupo_mensajes') and column_name = 'reply_to') as hay
union all select 'instantaneas', (select count(*) from information_schema.tables where table_name = 'social_instantaneas_vistas')
union all select 'comunidades', (select count(*) from information_schema.tables where table_name in ('social_comunidades','social_comunidad_miembros'))
union all select 'seguidores', (select count(*) from information_schema.tables where table_name = 'social_seguidores');
