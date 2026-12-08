-- SEED — Noticias casi en tiempo real, GRATIS, desde la propia base de Supabase (pg_cron + pg_net).
--
-- Pegar COMPLETO en Supabase → SQL Editor → Run. Se puede correr varias veces (no duplica nada).
-- Todo va en UNA transacción: si algo falla, no queda nada a medias. Al final muestra una tabla de control.
-- Cómo apagarlo y cómo funciona: docs/tiempo-real.md.
--
-- Qué hace, cada minuto (tarea "seed-noticias-vivo" de pg_cron):
--   1) LEER: toma las respuestas que ya llegaron (net._http_response) de los pedidos del minuto anterior,
--      saca los titulares del XML (xmltable + XPath) y guarda los nuevos en public.noticias_vivo (sin repetidos).
--   2) PEDIR: lanza como mucho "tope_por_minuto" pedidos (por defecto 5): 1 feed general de mercado y 4 de
--      Yahoo Finance por símbolo, rotando (cada símbolo se repasa más o menos cada 11 minutos).
--      pg_net es asíncrono: el pedido sale cuando termina la transacción y la respuesta se lee el minuto siguiente,
--      por eso hay una tabla de pendientes (private.vivo_pendientes).
--   3) LIMPIAR: borra noticias de más de 3 días y pendientes que nunca respondieron (10 min).
--   Si un feed responde 403/429 o falla 3 veces seguidas, se pausa 15-120 min solo.
--
-- La app (app/noticias-vivo.js) lee public.noticias_vivo y se suscribe por Realtime: las nuevas salen arriba en
-- Noticias e Inicio, y si tienes ese símbolo te avisa dentro de la app. El bot de GitHub (cada 3 h) sigue de respaldo.

begin;

-- =====================================================================
-- 0) Comprobaciones y extensiones
-- =====================================================================
do $$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_net') then
    raise exception 'Este proyecto no tiene pg_net disponible (Database → Extensions). No se guardó nada.';
  end if;
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise exception 'Este proyecto no tiene pg_cron disponible (Database → Extensions). No se guardó nada.';
  end if;
end $$;

-- Las dos vienen en el plan gratis (es lo mismo que activarlas en Database → Extensions).
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create schema if not exists private;

-- =====================================================================
-- 1) Tabla pública: los titulares (solo lectura para la app)
-- =====================================================================
create table if not exists public.noticias_vivo (
  id      bigint generated always as identity primary key,
  simbolo text check (simbolo is null or simbolo ~ '^[A-Z0-9.^=-]{1,15}$'),  -- null = mercado en general
  fuente  text not null check (char_length(fuente) between 2 and 40),         -- "Yahoo Finance", "CNBC"…
  titulo  text not null check (char_length(titulo) between 5 and 400),
  url     text not null check (url ~ '^https?://' and char_length(url) <= 1000),
  fecha   timestamptz not null,                                                -- la que publica el medio
  creado  timestamptz not null default now(),                                 -- cuando la vio Seed
  clave   text not null                                                        -- md5(símbolo | url sin parámetros)
);
create unique index if not exists noticias_vivo_clave on public.noticias_vivo (clave);
create index if not exists noticias_vivo_creado on public.noticias_vivo (creado desc);
create index if not exists noticias_vivo_simbolo on public.noticias_vivo (simbolo, fecha desc);

alter table public.noticias_vivo enable row level security;
revoke all on public.noticias_vivo from public, anon, authenticated;
revoke all on sequence public.noticias_vivo_id_seq from public, anon, authenticated;
grant select on public.noticias_vivo to anon, authenticated;
drop policy if exists "noticias_vivo lectura publica" on public.noticias_vivo;
create policy "noticias_vivo lectura publica" on public.noticias_vivo for select to anon, authenticated using (true);

-- Realtime: la app recibe cada titular nuevo al instante.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                     and schemaname = 'public' and tablename = 'noticias_vivo') then
    alter publication supabase_realtime add table public.noticias_vivo;
  end if;
end $$;

-- =====================================================================
-- 2) Tablas privadas (esquema "private": la API no lo expone)
-- =====================================================================
create table if not exists private.vivo_ajustes (
  id              boolean primary key default true check (id),
  activo          boolean  not null default true,              -- false = no pide nada (apagado suave)
  tope_por_minuto smallint not null default 5 check (tope_por_minuto between 1 and 20),
  dias_guardar    smallint not null default 3 check (dias_guardar between 1 and 14),
  agente          text     not null default 'Mozilla/5.0 (compatible; SeedNoticias/1.0)'
);
insert into private.vivo_ajustes (id) values (true) on conflict (id) do nothing;

create table if not exists private.vivo_fuentes (
  id           serial primary key,
  simbolo      text,                    -- null = feed general de mercado
  nombre       text not null,           -- lo que la app muestra como fuente
  url          text not null unique,
  activo       boolean not null default true,
  ultima       timestamptz,             -- último pedido
  pausa_hasta  timestamptz,             -- pausa automática tras 403/429 o 3 fallos seguidos
  fallos       smallint not null default 0,
  nuevas_total integer  not null default 0
);

create table if not exists private.vivo_pendientes (
  request_id bigint primary key,        -- id de net.http_get = id en net._http_response
  fuente_id  integer not null references private.vivo_fuentes (id) on delete cascade,
  pedido     timestamptz not null default now()
);

revoke all on private.vivo_ajustes, private.vivo_fuentes, private.vivo_pendientes from public, anon, authenticated;

-- Feeds generales (RSS públicos, sin clave)
insert into private.vivo_fuentes (simbolo, nombre, url) values
  (null, 'CNBC',        'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114'),
  (null, 'CNBC',        'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258'),
  (null, 'CNBC',        'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664'),
  (null, 'MarketWatch', 'https://feeds.content.dowjones.io/public/rss/mw_topstories')
on conflict (url) do nothing;

-- Yahoo Finance por símbolo (los más comunes en la app; para agregar uno, ver docs/tiempo-real.md)
insert into private.vivo_fuentes (simbolo, nombre, url)
select s, 'Yahoo Finance', 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=' || s || '&region=US&lang=en-US'
from unnest(array[
  'NVDA','AAPL','MSFT','GOOGL','AMZN','META','TSLA','NFLX','AMD','AVGO','TSM','ASML','PLTR','ANT',
  'JPM','V','KO','MELI','NU','EC','CIB','ORCL','CRM','INTC','UBER','SHOP','PYPL','BABA','COIN','HOOD','MSTR',
  'BRK-B','WMT','COST','LLY','DIS','XOM','PBR','VALE',
  'BTC-USD','ETH-USD','SOL-USD','XRP-USD','DOGE-USD'
]) as s
on conflict (url) do nothing;

-- =====================================================================
-- 3) Funciones
-- =====================================================================
-- Fecha de un <pubDate> ("Tue, 08 Dec 2026 07:36:18 +0000", "Mon, 07 Dec 2026 22:27 GMT"). null si no se entiende.
create or replace function private.vivo_fecha(x text) returns timestamptz
language plpgsql stable set search_path = pg_catalog as $$
begin
  if x is null or btrim(x) = '' then return null; end if;
  begin
    return btrim(x)::timestamptz;
  exception when others then
    begin  -- sin el día de la semana ni la zona: se toma como UTC
      return to_timestamp(substring(btrim(x) from '\d{1,2} [A-Za-z]{3} \d{4} \d{2}:\d{2}'), 'DD Mon YYYY HH24:MI')::timestamp at time zone 'UTC';
    exception when others then
      return null;
    end;
  end;
end $$;

-- Titulares de un RSS 2.0 (XPath /rss/channel/item). Devuelve 0 filas si el texto no es XML válido (p. ej. una página de error).
create or replace function private.vivo_items(txt text)
returns table (titulo text, url text, fecha timestamptz)
language plpgsql stable set search_path = pg_catalog as $$
declare doc xml;
begin
  if txt is null or length(txt) > 3000000 then return; end if;
  -- la declaración <?xml … encoding=…?> y el DOCTYPE molestan al convertir texto a xml: se quitan
  txt := regexp_replace(txt, '^\s*<\?xml[^>]*\?>', '');
  txt := regexp_replace(txt, '<!DOCTYPE[^>]*>', '', 'i');
  if not xml_is_well_formed_document(txt) then return; end if;
  doc := xmlparse(document txt);
  return query
    select left(btrim(regexp_replace(x.t, '\s+', ' ', 'g')), 400), btrim(x.u), private.vivo_fecha(x.f)
    from xmltable('/rss/channel/item' passing doc
                  columns t text path 'title', u text path 'link', f text path 'pubDate') as x
    limit 40;
exception when others then
  return;  -- XML raro: se ignora esta respuesta
end $$;

-- Paso 1: leer las respuestas que ya llegaron y guardar titulares nuevos. Devuelve cuántos guardó.
create or replace function private.vivo_leer() returns integer
language plpgsql set search_path = pg_catalog, public as $$
declare
  a private.vivo_ajustes;
  p record;
  k integer;
  total integer := 0;
begin
  select * into a from private.vivo_ajustes;
  for p in
    select pe.request_id, pe.fuente_id, f.simbolo, f.nombre, f.fallos, r.status_code, r.content
    from private.vivo_pendientes pe
    join private.vivo_fuentes f on f.id = pe.fuente_id
    join net._http_response r on r.id = pe.request_id
  loop
    k := 0;
    if p.status_code = 200 then
      insert into public.noticias_vivo (simbolo, fuente, titulo, url, fecha, clave)
      select p.simbolo, p.nombre, i.titulo, i.url, least(i.fecha, now()),
             md5(coalesce(p.simbolo, '') || '|' || lower(regexp_replace(i.url, '[?#].*$', '')))
      from (select distinct on (lower(it.titulo)) it.*
            from private.vivo_items(p.content) it
            where char_length(it.titulo) >= 5 and it.url ~ '^https?://' and char_length(it.url) <= 1000
              and it.fecha > now() - make_interval(days => a.dias_guardar)
              and it.fecha < now() + interval '1 hour'
            order by lower(it.titulo), it.fecha desc) i
      where not exists (select 1 from public.noticias_vivo v
                        where v.simbolo is not distinct from p.simbolo and lower(v.titulo) = lower(i.titulo))
      on conflict (clave) do nothing;
      get diagnostics k = row_count;
      update private.vivo_fuentes set fallos = 0, pausa_hasta = null, nuevas_total = nuevas_total + k
      where id = p.fuente_id;
    else
      update private.vivo_fuentes
      set fallos = least(fallos + 1, 100),
          pausa_hasta = case when p.status_code in (403, 429) or p.fallos + 1 >= 3
                             then now() + make_interval(mins => least(120, 15 * (p.fallos + 1))) end
      where id = p.fuente_id;
    end if;
    total := total + k;
    delete from private.vivo_pendientes where request_id = p.request_id;
  end loop;
  -- pedidos que nunca respondieron (pg_net los descarta por tiempo) y limpieza de lo viejo
  delete from private.vivo_pendientes where pedido < now() - interval '10 minutes';
  delete from public.noticias_vivo where fecha < now() - make_interval(days => a.dias_guardar);
  return total;
end $$;

-- Paso 2: lanzar los pedidos de este minuto (1 general + el resto por símbolo, los más atrasados primero).
create or replace function private.vivo_pedir() returns integer
language plpgsql set search_path = pg_catalog, public as $$
declare
  a private.vivo_ajustes;
  f record;
  libres integer;
  n integer := 0;
  rid bigint;
begin
  select * into a from private.vivo_ajustes;
  if not found or not a.activo then return 0; end if;
  -- tope: como mucho tope_por_minuto pedidos por pasada (la tarea corre 1 vez por minuto),
  -- y si las respuestas no llegan, no se acumulan más de 3 minutos de pedidos
  libres := least(a.tope_por_minuto, 3 * a.tope_por_minuto - (select count(*) from private.vivo_pendientes)::integer);
  if libres <= 0 then return 0; end if;
  for f in
    select q.id, q.url from (
      (select id, url, 0 as orden from private.vivo_fuentes
       where activo and simbolo is null and (pausa_hasta is null or pausa_hasta < now())
       order by ultima nulls first limit 1)
      union all
      (select id, url, 1 as orden from private.vivo_fuentes
       where activo and simbolo is not null and (pausa_hasta is null or pausa_hasta < now())
       order by ultima nulls first limit greatest(libres - 1, 1))
    ) q
    order by q.orden
  loop
    exit when n >= libres;
    rid := net.http_get(
      url := f.url,
      headers := jsonb_build_object('User-Agent', a.agente, 'Accept', 'application/rss+xml, application/xml, text/xml'),
      timeout_milliseconds := 8000);
    insert into private.vivo_pendientes (request_id, fuente_id) values (rid, f.id);
    update private.vivo_fuentes set ultima = now() where id = f.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Lo que corre pg_cron cada minuto: primero lee lo del minuto anterior, después pide lo de este.
create or replace function private.vivo_tick() returns text
language plpgsql set search_path = pg_catalog, public as $$
declare g integer; p integer;
begin
  g := private.vivo_leer();
  p := private.vivo_pedir();
  return format('%s nuevas, %s pedidos', g, p);
end $$;

revoke all on function private.vivo_fecha(text), private.vivo_items(text), private.vivo_leer(),
                       private.vivo_pedir(), private.vivo_tick() from public, anon, authenticated;

-- =====================================================================
-- 4) Tarea programada (cada minuto)
-- =====================================================================
do $$ begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'seed-noticias-vivo';
  perform cron.schedule('seed-noticias-vivo', '* * * * *', 'select private.vivo_tick()');
end $$;

-- =====================================================================
-- 5) Comprobaciones (si algo falla, se deshace todo)
-- =====================================================================
do $$
declare
  ok_xml integer;
  ok_url text;
  ok_raro integer;
begin
  -- fechas de RSS reales (Yahoo, CNBC, MarketWatch)
  if private.vivo_fecha('Tue, 08 Dec 2026 07:36:18 +0000') is distinct from '2026-12-08 07:36:18+00'::timestamptz
     or private.vivo_fecha('Mon, 07 Dec 2026 22:27 GMT') is distinct from '2026-12-07 22:27:00+00'::timestamptz
     or private.vivo_fecha('basura') is not null then
    raise exception 'private.vivo_fecha no entiende las fechas de los RSS. No se guardó nada.';
  end if;
  -- XML de muestra con declaración, espacios de nombres, CDATA y entidades (&apos; &#x2019; &amp;)
  select count(*), max(url) filter (where titulo = 'The Fed''s rate path — what’s next & why')
  into ok_xml, ok_url
  from private.vivo_items($x$<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>Prueba</title>
<item><title>The Fed&apos;s rate path — what&#x2019;s next &amp; why</title><link>https://example.com/a?mod=rss</link>
<description><![CDATA[<p>hola</p>]]></description><pubDate>Mon, 07 Dec 2026 22:27 GMT</pubDate><dc:creator>X</dc:creator><media:content url="https://example.com/i.jpg"/></item>
<item><title>Second   headline
 here</title><link>https://example.com/b</link><pubDate>Tue, 08 Dec 2026 07:36:18 +0000</pubDate></item>
</channel></rss>$x$);
  if ok_xml <> 2 or ok_url is distinct from 'https://example.com/a?mod=rss' then
    raise exception 'private.vivo_items no leyó bien el RSS de prueba (% filas, url %). No se guardó nada.', ok_xml, ok_url;
  end if;
  select count(*) into ok_raro from private.vivo_items('<!DOCTYPE html><html><body><p>Error 404</p></body></html>');
  if ok_raro <> 0 then raise exception 'private.vivo_items aceptó una página de error. No se guardó nada.'; end if;

  if (select count(*) from private.vivo_fuentes where simbolo is null) < 3
     or (select count(*) from private.vivo_fuentes where simbolo is not null) < 30 then
    raise exception 'Faltan feeds en private.vivo_fuentes. No se guardó nada.';
  end if;
  if (select count(*) from cron.job where jobname = 'seed-noticias-vivo') <> 1 then
    raise exception 'No quedó programada la tarea de pg_cron. No se guardó nada.';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.noticias_vivo'::regclass) then
    raise exception 'public.noticias_vivo quedó sin RLS. No se guardó nada.';
  end if;
  if has_table_privilege('anon', 'public.noticias_vivo', 'insert')
     or has_table_privilege('authenticated', 'public.noticias_vivo', 'delete') then
    raise exception 'public.noticias_vivo quedó escribible desde la app. No se guardó nada.';
  end if;
  if to_regprocedure('net.http_get(text,jsonb,jsonb,integer)') is null or to_regclass('net._http_response') is null then
    raise exception 'pg_net no expone net.http_get / net._http_response como se esperaba. No se guardó nada.';
  end if;
end $$;

commit;

-- Resumen (esto es lo que ves abajo en el SQL Editor). Vuelve a correr solo este select en 2-3 minutos para ver
-- cómo llegan las primeras noticias.
select que, valor from (values
  (1, 'Tarea pg_cron "seed-noticias-vivo" (1 = programada)', (select count(*)::text from cron.job where jobname = 'seed-noticias-vivo')),
  (2, 'Encendido',                                           (select activo::text from private.vivo_ajustes)),
  (3, 'Feeds generales / por símbolo',                       (select count(*) filter (where simbolo is null) || ' / ' || count(*) filter (where simbolo is not null) from private.vivo_fuentes)),
  (4, 'Feeds en pausa por errores',                          (select count(*)::text from private.vivo_fuentes where pausa_hasta > now())),
  (5, 'Pedidos esperando respuesta',                         (select count(*)::text from private.vivo_pendientes)),
  (6, 'Noticias guardadas (últimos 3 días)',                 (select count(*)::text from public.noticias_vivo)),
  (7, 'Noticias nuevas en la última hora',                   (select count(*)::text from public.noticias_vivo where creado > now() - interval '1 hour')),
  (8, 'En Realtime (1 = sí)',                                (select count(*)::text from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'noticias_vivo'))
) as t(orden, que, valor) order by orden;
