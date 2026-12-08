-- SEED — Eliminar la cuenta desde la app + resumen semanal del dueño por notificación.
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Va en una transacción (si algo falla, no queda nada a medias)
-- y se puede correr varias veces sin problema.
-- Necesita que antes se hayan corrido: cuentas-push-contacto.sql, bot.sql, social.sql e imagenes.sql
-- (grupos.sql es opcional: si no está, esa parte se salta sola).
--
-- Qué hace:
--   1) public.borrar_mi_cuenta(): la llama la app (Ajustes › Cuenta › Eliminar mi cuenta) con la sesión de la persona.
--      Borra SU usuario de auth.users y, en cascada, todo lo suyo (datos sincronizados, perfil, Comunidad,
--      amistades, mensajes, grupos donde estaba…). Además borra lo que no cuelga en cascada (notificaciones push y
--      mensajes del formulario de contacto) y deja ANOTADAS sus imágenes del chat que sigan en el bucket
--      "chat-imagenes" (Supabase no deja borrar archivos con SQL; la app ya las borra antes con la API de Storage,
--      así que normalmente no queda ninguna). Solo puede borrarse a sí misma: no recibe ningún id.
--   2) public.mis_imagenes_chat(): lista las rutas de las imágenes que la persona envió (para que la app las borre).
--   3) Resumen semanal por notificación SOLO para el dueño (pipeline/avisos.py): columna push.ultimo_semanal y
--      funciones del bot bot_push_dueno / bot_push_semanal_hecho. A nadie más le cambia nada.

begin;

create schema if not exists private;
create extension if not exists pgcrypto with schema extensions;

-- =====================================================================
-- 0) Comprobaciones: que existan las tablas de antes
-- =====================================================================
do $$ begin
  if to_regclass('public.push') is null or to_regprocedure('public._bot_ok(text)') is null then
    raise exception 'Primero hay que correr supabase/cuentas-push-contacto.sql y supabase/bot.sql';
  end if;
end $$;

-- =====================================================================
-- 1) Imágenes de chat anotadas para borrar (de cuentas eliminadas)
--    Se borran a mano en Storage → chat-imagenes (o con la API), en máximo 30 días, como dice la política.
-- =====================================================================
create table if not exists private.imagenes_por_borrar (
  ruta    text primary key,
  bucket  text not null default 'chat-imagenes',
  user_id uuid,                              -- solo de referencia: la cuenta ya no existe
  creado  timestamptz not null default now()
);
alter table private.imagenes_por_borrar enable row level security;
revoke all on private.imagenes_por_borrar from public, anon, authenticated;

-- =====================================================================
-- 2) Rutas de mis imágenes del chat (1 a 1: <yo>/<otro>/<hora>.webp · grupos: grupos/<grupo>/<yo>/<hora>.webp)
-- =====================================================================
create or replace function public.mis_imagenes_chat() returns setof text
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
  where auth.uid() is not null and o.bucket_id = 'chat-imagenes'
    and ((storage.foldername(o.name))[1] = auth.uid()::text
         or ((storage.foldername(o.name))[1] = 'grupos' and (storage.foldername(o.name))[3] = auth.uid()::text))
  limit 5000;
$$;
revoke all on function public.mis_imagenes_chat() from public, anon;
grant execute on function public.mis_imagenes_chat() to authenticated;

-- =====================================================================
-- 3) Eliminar mi cuenta
-- =====================================================================
create or replace function public.borrar_mi_cuenta() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  n_img int := 0;
  grupos uuid[] := '{}';
begin
  if yo is null then
    raise exception 'Hay que iniciar sesión para eliminar la cuenta' using errcode = '28000';
  end if;

  -- a) Imágenes que aún queden en el bucket: se anotan para borrarlas (Storage no deja borrarlas desde SQL).
  insert into private.imagenes_por_borrar (ruta, bucket, user_id)
  select o.name, o.bucket_id, yo from storage.objects o
  where o.bucket_id = 'chat-imagenes'
    and ((storage.foldername(o.name))[1] = yo::text
         or ((storage.foldername(o.name))[1] = 'grupos' and (storage.foldername(o.name))[3] = yo::text))
  on conflict (ruta) do nothing;
  get diagnostics n_img = row_count;

  -- Que los archivos no queden "a nombre" de la cuenta (por si alguna versión de Storage lo impide al borrar el usuario).
  begin
    update storage.objects set owner = null, owner_id = null
    where owner = yo or owner_id = yo::text;
  exception when others then null;  -- si Storage no deja tocar la tabla, se sigue igual
  end;

  -- b) Lo que no se borra en cascada
  delete from public.push where user_id = yo;                               -- avisos push (si no, quedarían anónimos)
  if to_regclass('public.mensajes') is not null then
    execute 'delete from public.mensajes where user_id = $1' using yo;      -- formulario de contacto
  end if;

  -- c) Grupos donde estaba (para arreglarlos después)
  if to_regclass('public.social_grupo_miembros') is not null then
    execute 'select coalesce(array_agg(grupo_id), ''{}'') from public.social_grupo_miembros where user_id = $1'
      into grupos using yo;
  end if;

  -- d) La cuenta. En cascada: datos, perfiles, social_* (perfil, cartera, montos, publicaciones, comentarios,
  --    reacciones, vistas, amistades, solicitudes, bloqueos, reportes, mensajes), miembros de grupos…
  delete from auth.users where id = yo;

  -- e) Grupos: si quedaron vacíos se borran; si quedaron sin admin, lo es el miembro más antiguo.
  if cardinality(grupos) > 0 then
    execute 'delete from public.social_grupos g where g.id = any($1)
               and not exists (select 1 from public.social_grupo_miembros m where m.grupo_id = g.id)' using grupos;
    execute 'update public.social_grupo_miembros m set rol = ''admin''
             where (m.grupo_id, m.user_id) in (
               select distinct on (x.grupo_id) x.grupo_id, x.user_id from public.social_grupo_miembros x
               where x.grupo_id = any($1)
                 and not exists (select 1 from public.social_grupo_miembros y where y.grupo_id = x.grupo_id and y.rol = ''admin'')
               order by x.grupo_id, x.creado, x.user_id)' using grupos;
  end if;

  return jsonb_build_object('ok', true, 'imagenes_pendientes', n_img);
end $$;
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;

-- =====================================================================
-- 4) Resumen semanal por notificación, solo para el dueño
--    El bot pasa la huella SHA-256 del correo del dueño (la misma de app/dev.js); aquí se compara con el correo
--    de la cuenta dueña de cada suscripción. Nunca sale ningún correo de la base.
-- =====================================================================
alter table public.push add column if not exists ultimo_semanal timestamptz;

create or replace function public.bot_push_dueno(p text, p_huella text) returns setof text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  return query
    select x.endpoint from public.push x join auth.users u on u.id = x.user_id
    where p_huella ~ '^[0-9a-f]{64}$'
      and encode(extensions.digest(lower(btrim(coalesce(u.email, ''))), 'sha256'), 'hex') = p_huella;
end $$;

create or replace function public.bot_push_semanal_hecho(p text, p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  update public.push set ultimo_semanal = now() where endpoint = p_endpoint;
end $$;

revoke all on function public.bot_push_dueno(text, text), public.bot_push_semanal_hecho(text, text) from public;
grant execute on function public.bot_push_dueno(text, text), public.bot_push_semanal_hecho(text, text) to anon;

commit;
