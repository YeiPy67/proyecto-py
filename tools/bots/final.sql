
-- =====================================================================
-- 10) Que se muevan solos: pg_cron llama a private.bots_tick() cada 10 minutos.
--     (Si ya existía la tarea "seed-bots", se reemplaza: nunca quedan dos.)
-- =====================================================================
do $$ begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'seed-bots';
  perform cron.schedule('seed-bots', '*/10 * * * *', 'select private.bots_tick()');
end $$;

-- Primera vuelta ahora mismo (así ya te llegan las 5 solicitudes si tienes perfil en Comunidad).
do $$ declare r text; begin
  r := private.bots_tick();
  raise notice 'Primera vuelta de los bots: %', r;
end $$;

-- =====================================================================
-- 11) Comprobaciones: si algo no cuadra, se cancela TODO (no queda nada a medias).
-- =====================================================================
do $$ declare
  nb int; np int; nc int; nm int; npo int; nh int; nco int; nl int; nv int; na int; nj int; ns int;
begin
  select count(*) into nb  from auth.users where email like 'bot__@bots.seed.invalid' and raw_app_meta_data->>'bot' = 'true';
  select count(*) into np  from public.social_perfiles p join private.bots b using (user_id) where p.mostrar->>'bot' = 'true';
  select count(*) into nc  from public.social_cartera c join private.bots b using (user_id);
  select count(*) into nm  from public.social_montos c join private.bots b using (user_id);
  select count(*) into npo from public.social_posts p join private.bots b using (user_id) where p.tipo = 'post';
  select count(*) into nh  from public.social_posts p join private.bots b using (user_id) where p.tipo = 'historia' and p.creado > now() - interval '24 hours';
  select count(*) into nco from public.social_comentarios c join private.bots b using (user_id);
  select count(*) into nl  from public.social_likes l join private.bots b using (user_id);
  select count(*) into nv  from public.social_vistas v join private.bots b using (user_id);
  select count(*) into na  from public.social_amigos f where private.bots_es_bot(f.de) and private.bots_es_bot(f.a);
  select count(*) into ns  from public.social_solicitudes s where private.bots_es_bot(s.de) and not private.bots_es_bot(s.a);
  select count(*) into nj  from cron.job where jobname = 'seed-bots';
  raise notice 'Cuentas bot: % · perfiles: % · carteras: % · montos: %', nb, np, nc, nm;
  raise notice 'Publicaciones: % · historias activas: % · comentarios: % · reacciones: % · vistas: %', npo, nh, nco, nl, nv;
  raise notice 'Amistades entre bots (filas): % · solicitudes de bots a personas reales: % · tarea cron: %', na, ns, nj;
  if nb <> 30 or np <> 30 or nc <> 30 or nm <> 30 then
    raise exception 'Algo no cuadra (cuentas %, perfiles %, carteras %, montos %). No se guardó nada.', nb, np, nc, nm;
  end if;
  if npo < 60 or nco < 60 or nl < 200 or nh < 10 or na < 60 then
    raise exception 'Falta contenido (posts %, comentarios %, reacciones %, historias %, amistades %). No se guardó nada.', npo, nco, nl, nh, na;
  end if;
  if nj <> 1 then raise exception 'No quedó programada la tarea de pg_cron. No se guardó nada.'; end if;
  if exists (select 1 from pg_trigger
             where tgrelid in ('public.social_posts'::regclass, 'public.social_comentarios'::regclass,
                               'public.social_likes'::regclass, 'public.social_vistas'::regclass)
               and tgname in ('sellar', 'limite') and tgenabled = 'D') then
    raise exception 'Quedó un trigger apagado. No se guardó nada.';
  end if;
end $$;

commit;

-- Resumen (esto es lo que ves abajo en el SQL Editor)
select que, cuantos from (values
  (1,  'Cuentas de prueba (auth.users)',             (select count(*) from auth.users where email like 'bot__@bots.seed.invalid')),
  (2,  'Perfiles de prueba',                         (select count(*) from public.social_perfiles where mostrar->>'bot' = 'true')),
  (3,  'Perfiles públicos de prueba',                (select count(*) from public.social_perfiles where mostrar->>'bot' = 'true' and publico)),
  (4,  'Carteras en % de bots',                      (select count(*) from public.social_cartera c join private.bots b using (user_id))),
  (5,  'Publicaciones de bots',                      (select count(*) from public.social_posts p join private.bots b using (user_id) where p.tipo = 'post')),
  (6,  'Historias de bots (últimas 24 h)',           (select count(*) from public.social_posts p join private.bots b using (user_id) where p.tipo = 'historia' and p.creado > now() - interval '24 hours')),
  (7,  'Comentarios de bots',                        (select count(*) from public.social_comentarios c join private.bots b using (user_id))),
  (8,  'Reacciones de bots',                         (select count(*) from public.social_likes l join private.bots b using (user_id))),
  (9,  'Amistades entre bots (filas)',               (select count(*) from public.social_amigos f where private.bots_es_bot(f.de) and private.bots_es_bot(f.a))),
  (10, 'Solicitudes de bots a personas reales',      (select count(*) from public.social_solicitudes s where private.bots_es_bot(s.de) and not private.bots_es_bot(s.a))),
  (11, 'Tarea pg_cron "seed-bots"',                  (select count(*) from cron.job where jobname = 'seed-bots'))
) as t(orden, que, cuantos) order by orden;
