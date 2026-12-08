-- SEED — Comunidad de PRUEBA: 30 personas ficticias (bots) que existen de verdad en Supabase y se mueven solas.
-- ⚠️ SOLO PARA PROBAR. Antes de lanzar la app hay que correr supabase/bots-borrar.sql (quita todo esto).
--
-- Pegar COMPLETO en Supabase → SQL Editor → Run, DESPUÉS de social.sql, mensajes.sql e imagenes.sql.
-- Se puede correr varias veces: no duplica nada (vuelve a poner perfiles/carteras y solo agrega lo que falte).
-- Todo va en UNA transacción: si algo falla, no queda nada a medias. Al final muestra una tabla con lo que hay.
--
-- Qué hace:
--   1) Crea 30 cuentas falsas en auth.users (bot01@bots.seed.invalid … bot30@…), marcadas {"bot":true}, que no pueden iniciar sesión.
--   2) Les pone los mismos perfiles de app/gente.js (nombre, @usuario, bio, foto "bot:<n>" dibujada por la app, cartera en %).
--   3) Carga publicaciones, comentarios, reacciones e historias de los últimos 10 días, y amistades entre ellos.
--   4) Programa private.bots_tick() con pg_cron cada 10 minutos: publican, comentan, reaccionan, ven y suben historias,
--      aceptan solicitudes de amistad de personas reales, responden mensajes y le mandan 5 solicitudes a cada persona nueva.
--   Los perfiles de bots muestran una etiqueta discreta "Perfil de prueba" en la app (mostrar.bot = true, lo pone la base).

begin;

-- =====================================================================
-- 0) Comprobaciones y extensiones
-- =====================================================================
do $$ begin
  if to_regclass('public.social_perfiles') is null or to_regclass('public.social_comentarios') is null
     or to_regclass('public.social_vistas') is null or to_regclass('public.social_mensajes') is null then
    raise exception 'Primero hay que correr supabase/social.sql y supabase/mensajes.sql';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'social_likes' and column_name = 'creado') then
    raise exception 'social.sql está incompleto (falta la sección 14). Vuelve a correr social.sql completo';
  end if;
  -- Estos 6 triggers se apagan un momento durante la carga (sección 9): tienen que existir.
  if (select count(*) from pg_trigger
      where (tgname = 'sellar' and tgrelid in ('public.social_posts'::regclass, 'public.social_comentarios'::regclass,
                                               'public.social_likes'::regclass, 'public.social_vistas'::regclass))
         or (tgname = 'limite' and tgrelid in ('public.social_posts'::regclass, 'public.social_comentarios'::regclass))) <> 6 then
    raise exception 'Faltan triggers de social.sql. Vuelve a correr social.sql completo';
  end if;
  if to_regprocedure('private.social_hay_bloqueo(uuid,uuid)') is null then
    raise exception 'Falta private.social_hay_bloqueo (social.sql)';
  end if;
end $$;

-- pg_cron viene en el plan gratis de Supabase (es lo mismo que activarlo en Database → Extensions).
create extension if not exists pg_cron with schema pg_catalog;

-- =====================================================================
-- 1) Tablas privadas de los bots (esquema "private": la API no lo expone)
-- =====================================================================
create table if not exists private.bots (
  n       smallint primary key check (n between 1 and 99),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  usuario text not null,
  estilo  text not null,
  cartera jsonb not null default '[]'::jsonb
);
-- Personas reales a las que ya se les mandaron las 5 solicitudes de bienvenida.
create table if not exists private.bots_saludados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado  timestamptz not null default now()
);
-- Frases para publicar, comentar, historias y chat.
create table if not exists private.bots_textos (
  id      bigint generated always as identity primary key,
  tipo    text not null,
  clave   text not null,
  texto   text not null,
  simbolo text
);
create index if not exists bots_textos_tipo on private.bots_textos (tipo, clave);
revoke all on private.bots, private.bots_saludados, private.bots_textos from public, anon, authenticated;
