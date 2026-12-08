-- SEED — Plazos de conservación que promete la política de privacidad (app/legal.html, sección 2.6).
-- Pegar en Supabase → SQL Editor → Run (después de social.sql, mensajes.sql y cuentas-push-contacto.sql). Se puede correr varias veces.
-- Corre todos los días a las 4:27 (hora del servidor) con pg_cron:
--   • Historias: se ven 24 h; se borran del servidor a los 30 días.
--   • Reportes de Comunidad: 24 meses.
--   • Mensajes del formulario de contacto: 24 meses.
--   • Suscripciones push sin cambios ni avisos enviados en 12 meses.
-- (Las estadísticas de 13 meses ya las borra eventos.sql. Las imágenes de chat de una cuenta eliminada se borran
--  a mano en Storage → chat-imagenes → carpeta <id de usuario>, en máximo 30 días.)

create extension if not exists pg_cron;
select cron.unschedule('seed-retencion') where exists (select 1 from cron.job where jobname = 'seed-retencion');
select cron.schedule('seed-retencion', '27 4 * * *', $$
  delete from public.social_posts    where tipo = 'historia' and creado < now() - interval '30 days';
  delete from public.social_reportes where creado < now() - interval '24 months';
  delete from public.mensajes        where creado < now() - interval '24 months';
  delete from public.push            where actualizado < now() - interval '12 months'
                                       and coalesce(ultimo_envio, actualizado) < now() - interval '12 months';
$$);
