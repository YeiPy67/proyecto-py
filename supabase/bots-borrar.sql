-- SEED — Borrar la comunidad de PRUEBA (todo lo que creó supabase/bots.sql). OBLIGATORIO antes de lanzar la app.
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr varias veces (y aunque bots.sql nunca se haya corrido).
--
-- Qué borra:
--   • La tarea de pg_cron "seed-bots" (los bots dejan de moverse).
--   • Las 30 cuentas bot01…bot30@bots.seed.invalid marcadas {"bot":true}. Al borrarlas, Postgres borra en cascada
--     TODO lo suyo: perfiles, carteras, montos, publicaciones, historias, comentarios, reacciones, vistas, amistades,
--     solicitudes y mensajes (también los comentarios, reacciones y mensajes que personas reales les dejaron a ellos).
--   • Los 2 grupos de chat de prueba ("Constantes 🌱" y "Aprendiendo juntos 📚") y cualquier grupo creado por un bot;
--     de los grupos de personas reales solo salen los bots.
--   • Las funciones private.bots_*, el trigger bots_marca y las tablas private.bots*.
-- Qué NO toca: ninguna cuenta real ni nada de personas reales entre sí. Deja instalada la extensión pg_cron
-- (no molesta; si quieres quitarla: Database → Extensions → pg_cron).

begin;

-- 1) Parar el cron (si pg_cron está instalado)
do $$ begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'seed-bots';
  end if;
end $$;

-- 2) Quitar el trigger que marca perfiles de bots
drop trigger if exists bots_marca on public.social_perfiles;

-- 2b) Grupos de chat de prueba (si se corrió grupos-bots.sql): los 2 grupos de bots y los que crearon bots.
--     Se borran con sus miembros y mensajes. Los grupos de personas reales NO se tocan (solo salen de ellos los bots).
do $$ declare n int; begin
  if to_regclass('public.social_grupos') is not null then
    delete from public.social_grupos g
    where g.id in ('b0700000-0000-4000-8000-0000000000c1', 'b0700000-0000-4000-8000-0000000000c2')
       or g.creador in (select u.id from auth.users u where u.email ~ '^bot[0-9]{2}@bots\.seed\.invalid$' and u.raw_app_meta_data->>'bot' = 'true');
    get diagnostics n = row_count;
    raise notice 'Grupos de prueba borrados: %', n;
  end if;
end $$;

-- 3) Borrar las cuentas de prueba (cascada a todo lo suyo). Doble condición: correo de prueba Y marca "bot" puesta
--    por el servidor (raw_app_meta_data no lo puede cambiar ninguna persona desde la app).
do $$ declare n int; begin
  delete from auth.users
  where email ~ '^bot[0-9]{2}@bots\.seed\.invalid$' and raw_app_meta_data->>'bot' = 'true';
  get diagnostics n = row_count;
  raise notice 'Cuentas de prueba borradas: %', n;
end $$;

-- 3b) Grupos reales donde había bots: si quedaron sin admin, pasa a serlo el miembro más antiguo.
do $$ begin
  if to_regclass('public.social_grupo_miembros') is not null then
    update public.social_grupo_miembros m set rol = 'admin'
    where (m.grupo_id, m.user_id) in (
      select distinct on (x.grupo_id) x.grupo_id, x.user_id from public.social_grupo_miembros x
      where not exists (select 1 from public.social_grupo_miembros y where y.grupo_id = x.grupo_id and y.rol = 'admin')
      order by x.grupo_id, x.creado, x.user_id);
  end if;
end $$;

-- 4) Funciones y tablas privadas de los bots
drop function if exists private.bots_tick();
drop function if exists private.bots_grupos_tick();
drop function if exists private.bots_grupos_sumar();
drop function if exists private.bots_grupos_texto(text, text);
drop function if exists private.bots_accion();
drop function if exists private.bots_publicar();
drop function if exists private.bots_historia();
drop function if exists private.bots_comentar();
drop function if exists private.bots_reaccionar();
drop function if exists private.bots_ver();
drop function if exists private.bots_respuesta(text, jsonb);
drop function if exists private.bots_clave_chat(text, jsonb);
drop function if exists private.bots_clave_post(text);
drop function if exists private.bots_texto(text, text);
drop function if exists private.bots_norm(text);
drop function if exists private.bots_puede_ver(uuid, uuid);
drop function if exists private.bots_es_bot(uuid);
drop function if exists private.bots_marca();
drop table if exists private.bots_textos;
drop table if exists private.bots_grupos_textos;
drop table if exists private.bots_grupos_saludados;
drop table if exists private.bots_saludados;
drop table if exists private.bots;

-- 5) Por si acaso: los triggers de fechas y de límite quedan encendidos (bots.sql los apaga solo un momento).
do $$ declare t text; begin
  foreach t in array array['social_posts','social_comentarios','social_likes','social_vistas'] loop
    if exists (select 1 from pg_trigger where tgname = 'sellar' and tgrelid = ('public.' || t)::regclass) then
      execute format('alter table public.%I enable trigger sellar', t);
    end if;
    if exists (select 1 from pg_trigger where tgname = 'limite' and tgrelid = ('public.' || t)::regclass) then
      execute format('alter table public.%I enable trigger limite', t);
    end if;
  end loop;
end $$;

-- 6) Comprobación: no puede quedar nada de bots. Si queda algo, se cancela todo.
do $$ declare n int; begin
  select count(*) into n from auth.users where email like 'bot__@bots.seed.invalid';
  if n > 0 then raise exception 'Quedan % cuentas bot__@bots.seed.invalid sin la marca "bot": revísalas a mano', n; end if;
  select count(*) into n from public.social_perfiles where mostrar ? 'bot';
  if n > 0 then
    -- Solo podría ser una persona real con la marca vieja (el trigger ya no existe): se le quita la marca.
    update public.social_perfiles set mostrar = mostrar - 'bot' where mostrar ? 'bot';
    raise notice 'Se quitó la marca "bot" de % perfiles', n;
  end if;
  if to_regclass('cron.job') is not null and exists (select 1 from cron.job where jobname = 'seed-bots') then
    raise exception 'La tarea seed-bots sigue programada';
  end if;
end $$;

commit;

-- Resumen: todo debería estar en 0.
select que, cuantos from (values
  (1, 'Cuentas de prueba que quedan',        (select count(*) from auth.users where email like 'bot__@bots.seed.invalid')),
  (2, 'Perfiles marcados como prueba',       (select count(*) from public.social_perfiles where mostrar ? 'bot')),
  (3, 'Tablas private.bots* que quedan',     (select count(*) from pg_tables where schemaname = 'private' and tablename like 'bots%')),
  (4, 'Funciones private.bots_* que quedan', (select count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace
                                              where s.nspname = 'private' and p.proname like 'bots\_%'))
) as t(orden, que, cuantos) order by orden;
