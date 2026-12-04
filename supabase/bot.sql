-- Proyecto Py — funciones para el bot (avisos y estadísticas) por la API, sin conexión directa a la base.
-- El bot se identifica con una llave aleatoria; aquí solo se guarda su huella (sha256), nunca la llave.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.bot_llave (h text primary key);
alter table public.bot_llave enable row level security;
revoke all on public.bot_llave from anon, authenticated;
insert into public.bot_llave values ('__HUELLA__') on conflict do nothing;

create or replace function public._bot_ok(p text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from public.bot_llave where h = encode(extensions.digest(coalesce(p,''), 'sha256'), 'hex'));
$$;
revoke all on function public._bot_ok(text) from public, anon, authenticated;

create or replace function public.bot_push_lista(p text) returns setof public.push
language plpgsql security definer set search_path = public as $$
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if; return query select * from public.push; end $$;

create or replace function public.bot_push_hecho(p text, p_endpoint text, p_quitar text[], p_resumen boolean) returns void
language plpgsql security definer set search_path = public as $$
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  update public.push set alertas = alertas - coalesce(p_quitar, '{}'),
    ultimo_envio = case when p_resumen then now() else ultimo_envio end where endpoint = p_endpoint; end $$;

create or replace function public.bot_push_borrar(p text, p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if; delete from public.push where endpoint = p_endpoint; end $$;

create or replace function public.bot_resumen(p text, dias int default 30) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d timestamptz := now() - make_interval(days => dias); r jsonb;
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  select jsonb_build_object(
    'personas', (select count(distinct anon) from eventos where creado > d),
    'visitas',  (select count(distinct sesion) from eventos where creado > d),
    'acciones', (select count(*) from eventos where creado > d),
    'por_dia',  (select coalesce(jsonb_agg(x order by x->>'dia' desc), '[]') from (select jsonb_build_object('dia', to_char(date_trunc('day', creado), 'YYYY-MM-DD'), 'personas', count(distinct anon), 'visitas', count(distinct sesion)) x from eventos where creado > d group by date_trunc('day', creado) order by date_trunc('day', creado) desc limit 14) q),
    'pantallas', (select coalesce(jsonb_object_agg(vista, n), '{}') from (select vista, count(*) n from eventos where tipo = 'vista' and creado > d group by 1 order by 2 desc limit 12) q),
    'empresas',  (select coalesce(jsonb_object_agg(dato, n), '{}') from (select dato, count(distinct anon) n from eventos where tipo = 'vista' and vista in ('market','what','news') and dato <> '' and creado > d group by 1 order by 2 desc limit 12) q),
    'idiomas',   (select coalesce(jsonb_object_agg(coalesce(idioma,'?'), n), '{}') from (select idioma, count(distinct anon) n from eventos where creado > d group by 1) q),
    'aparatos',  (select coalesce(jsonb_object_agg(coalesce(disp,'?'), n), '{}') from (select disp, count(distinct anon) n from eventos where creado > d group by 1) q),
    'instalada', (select count(distinct anon) from eventos where instalada and creado > d),
    'zonas',     (select coalesce(jsonb_object_agg(coalesce(zona,'?'), n), '{}') from (select zona, count(distinct anon) n from eventos where creado > d group by 1 order by 2 desc limit 10) q),
    'otras',     (select coalesce(jsonb_object_agg(tipo, n), '{}') from (select tipo, count(*) n from eventos where tipo <> 'vista' and creado > d group by 1) q),
    'cuentas',   (select count(*) from perfiles),
    'aceptan_correos', (select count(*) from perfiles where acepta_correos),
    'avisos_activos',  (select count(*) from push),
    'mensajes',  (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'fecha', to_char(creado, 'YYYY-MM-DD HH24:MI'), 'tipo', tipo, 'correo', correo, 'texto', texto) order by creado desc), '[]') from mensajes where not leido)
  ) into r; return r; end $$;

create or replace function public.bot_leidos(p text) returns void
language plpgsql security definer set search_path = public as $$
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if; update public.mensajes set leido = true where not leido; end $$;

create or replace function public.bot_correos(p text) returns table (correo text, nombre text, idioma text)
language plpgsql security definer set search_path = public as $$
begin if not public._bot_ok(p) then raise exception 'no autorizado'; end if;
  return query select pf.correo, pf.nombre, pf.idioma from public.perfiles pf where pf.acepta_correos and pf.correo is not null; end $$;

revoke all on function public.bot_push_lista(text), public.bot_push_hecho(text,text,text[],boolean), public.bot_push_borrar(text,text),
  public.bot_resumen(text,int), public.bot_leidos(text), public.bot_correos(text) from public;
grant execute on function public.bot_push_lista(text), public.bot_push_hecho(text,text,text[],boolean), public.bot_push_borrar(text,text),
  public.bot_resumen(text,int), public.bot_leidos(text), public.bot_correos(text) to anon;
