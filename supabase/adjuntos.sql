-- Seed: permitir compartir por chat fechas (date), simulaciones (sim) y análisis Premium (ins, iap).
-- Pegar en Supabase → SQL Editor → Run. Se puede correr varias veces.
begin;
alter table public.social_mensajes drop constraint if exists social_mensajes_adjunto;
alter table public.social_mensajes add constraint social_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200
  and adjunto->>'t' in ('post', 'news', 'asset', 'img', 'sim', 'date', 'ins', 'iap')
  and (adjunto->>'t' <> 'img' or (
        (adjunto->>'path') like (de::text || '/' || a::text || '/%')
        and (adjunto->>'path') ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9]{10,16}\.(webp|jpg)$'
        and coalesce((adjunto->>'w')::int, 0) between 1 and 4096
        and coalesce((adjunto->>'h')::int, 0) between 1 and 4096)), false));
commit;
select 'adjuntos ok' as estado;
