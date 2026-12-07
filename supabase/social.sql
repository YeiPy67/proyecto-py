-- Proyecto Py — Comunidad (perfiles, amigos, cartera compartida y publicaciones).
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr varias veces
-- (también encima de la versión anterior: la migra).
--
-- Quién ve qué:
--   • Perfil básico (usuario, nombre, símbolo, bio): toda persona con cuenta, salvo que haya bloqueo (en cualquier sentido).
--   • Reparto en % y publicaciones (y sus "me sirvió"): tus amigos; y, si tu perfil es público, cualquiera con cuenta.
--   • Montos reales: solo tú y tus "amigos cercanos" (tú eliges quién).
--   • Un bloqueo corta todo en los dos sentidos: perfil, %, montos, posts, likes y solicitudes.
--   • anon (sin sesión) no ve ni puede nada.

-- 0) Esquema privado para funciones auxiliares (PostgREST no lo expone: no se pueden llamar como RPC).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 1) Perfil social (opcional: solo se crea si la persona entra a Comunidad).
create table if not exists public.social_perfiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  usuario     text not null unique check (usuario ~ '^[a-z0-9_]{3,20}$'),
  nombre      text check (char_length(nombre) <= 40),
  bio         text check (char_length(bio) <= 160),
  publico     boolean not null default false,
  mostrar     jsonb not null default '{"reparto":true,"ganancia":true}'::jsonb,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- 2) Amistades. Una fila por dirección: "de" comparte con "a" al nivel indicado.
create table if not exists public.social_amigos (
  de     uuid not null references auth.users(id) on delete cascade,
  a      uuid not null references auth.users(id) on delete cascade,
  nivel  text not null default 'amigo' check (nivel in ('amigo','cercano')),
  creado timestamptz not null default now(),
  primary key (de, a),
  check (de <> a)
);
create table if not exists public.social_solicitudes (
  de     uuid not null references auth.users(id) on delete cascade,
  a      uuid not null references auth.users(id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (de, a),
  check (de <> a)
);
create table if not exists public.social_bloqueos (
  quien     uuid not null references auth.users(id) on delete cascade,
  bloqueado uuid not null references auth.users(id) on delete cascade,
  creado    timestamptz not null default now(),
  primary key (quien, bloqueado)
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'social_bloqueos_distintos' and conrelid = 'public.social_bloqueos'::regclass) then
    delete from public.social_bloqueos where quien = bloqueado;
    alter table public.social_bloqueos add constraint social_bloqueos_distintos check (quien <> bloqueado);
  end if;
end $$;

-- 3) Lo que se comparte de la cartera (la app lo actualiza sola; nunca se comparte el resto de tus datos).
--    pesos: [{"s":"NVDA","p":31.5,"g":120.4}]  (p = % de lo invertido, g = % de ganancia si anotaste el precio)
create table if not exists public.social_cartera (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  pesos       jsonb not null default '[]'::jsonb check (jsonb_array_length(pesos) <= 120),
  ganancia    numeric,
  actualizado timestamptz not null default now()
);
--    montos: [{"s":"NVDA","v":1234.5}] en dólares; total en dólares.
create table if not exists public.social_montos (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  montos      jsonb not null default '[]'::jsonb check (jsonb_array_length(montos) <= 120),
  total       numeric,
  actualizado timestamptz not null default now()
);

-- 4) Publicaciones cortas y "me sirvió".
create table if not exists public.social_posts (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  texto   text not null check (char_length(texto) between 1 and 500),
  simbolo text check (char_length(simbolo) <= 12),
  creado  timestamptz not null default now()
);
create table if not exists public.social_likes (
  post_id bigint not null references public.social_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);
create table if not exists public.social_reportes (
  id      bigint generated always as identity primary key,
  quien   uuid not null references auth.users(id) on delete cascade,
  usuario uuid references auth.users(id) on delete cascade,
  post_id bigint references public.social_posts(id) on delete set null,
  motivo  text check (char_length(motivo) <= 300),
  creado  timestamptz not null default now()
);

-- Índices para que las políticas y los borrados en cascada no recorran tablas enteras.
create index if not exists social_posts_user        on public.social_posts (user_id, creado desc);
create index if not exists social_posts_fecha       on public.social_posts (creado desc);
create index if not exists social_amigos_a          on public.social_amigos (a, nivel, de);
create index if not exists social_solicitudes_a     on public.social_solicitudes (a);
create index if not exists social_bloqueos_bloq     on public.social_bloqueos (bloqueado, quien);
create index if not exists social_likes_user        on public.social_likes (user_id);
create index if not exists social_reportes_quien    on public.social_reportes (quien);
create index if not exists social_reportes_usuario  on public.social_reportes (usuario);
create index if not exists social_reportes_post     on public.social_reportes (post_id);
create index if not exists social_perfiles_publicos on public.social_perfiles (actualizado desc) where publico;

-- 5) Fechas puestas por el servidor (nadie puede fechar un post en 2099 para quedar arriba).
create or replace function private.social_sellar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new := jsonb_populate_record(new, jsonb_build_object('creado', now(), 'actualizado', now()));
  else
    new := jsonb_populate_record(new, jsonb_build_object('creado', to_jsonb(old)->'creado', 'actualizado', now()));
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['social_perfiles','social_amigos','social_solicitudes','social_bloqueos','social_cartera','social_montos','social_posts','social_reportes'] loop
    execute format('drop trigger if exists sellar on public.%I', t);
    execute format('create trigger sellar before insert or update on public.%I for each row execute function private.social_sellar()', t);
  end loop; end $$;

-- 6) Funciones auxiliares de visibilidad (security definer: leen bloqueos/amistades ajenas sin exponerlas).
--    Devuelven conjuntos para que Postgres las evalúe una vez por consulta y no una vez por fila.

-- Personas con las que tengo bloqueo, en cualquier sentido.
create or replace function private.social_bloqueados() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select b.bloqueado from public.social_bloqueos b where b.quien = auth.uid()
  union
  select b.quien from public.social_bloqueos b where b.bloqueado = auth.uid()
$$;

-- Dueños cuyo % y publicaciones puedo ver: yo, quienes me comparten (amigo o cercano) y perfiles públicos; menos bloqueos.
create or replace function private.social_visibles() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select v.id from (
    select auth.uid() as id
    union select f.de from public.social_amigos f where f.a = auth.uid()
    union select p.user_id from public.social_perfiles p where p.publico
  ) v
  where v.id is not null
    and not exists (select 1 from public.social_bloqueos b
                    where (b.quien = v.id and b.bloqueado = auth.uid())
                       or (b.quien = auth.uid() and b.bloqueado = v.id))
$$;

-- Dueños cuyos montos puedo ver: yo y quienes me marcaron "cercano"; menos bloqueos.
create or replace function private.social_cercanos() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select v.id from (
    select auth.uid() as id
    union select f.de from public.social_amigos f where f.a = auth.uid() and f.nivel = 'cercano'
  ) v
  where v.id is not null
    and not exists (select 1 from public.social_bloqueos b
                    where (b.quien = v.id and b.bloqueado = auth.uid())
                       or (b.quien = auth.uid() and b.bloqueado = v.id))
$$;

-- ¿Hay bloqueo entre x e y?
create or replace function private.social_hay_bloqueo(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_bloqueos b
                 where (b.quien = x and b.bloqueado = y) or (b.quien = y and b.bloqueado = x))
$$;

revoke all on function private.social_bloqueados(), private.social_visibles(), private.social_cercanos(),
  private.social_hay_bloqueo(uuid, uuid), private.social_sellar() from public, anon;
grant execute on function private.social_bloqueados(), private.social_visibles(), private.social_cercanos(),
  private.social_hay_bloqueo(uuid, uuid) to authenticated;

-- 7) RLS.
alter table public.social_perfiles    enable row level security;
alter table public.social_amigos      enable row level security;
alter table public.social_solicitudes enable row level security;
alter table public.social_bloqueos    enable row level security;
alter table public.social_cartera     enable row level security;
alter table public.social_montos      enable row level security;
alter table public.social_posts       enable row level security;
alter table public.social_likes       enable row level security;
alter table public.social_reportes    enable row level security;

-- Borra TODAS las políticas existentes de estas tablas (aunque tengan otro nombre) y TODOS los permisos;
-- después se dan solo los necesarios. Supabase por defecto da ALL (incluido TRUNCATE) a anon y authenticated.
do $$ declare t text; p record; begin
  foreach t in array array['social_perfiles','social_amigos','social_solicitudes','social_bloqueos','social_cartera','social_montos','social_posts','social_likes','social_reportes'] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop; end $$;
revoke all on sequence public.social_posts_id_seq, public.social_reportes_id_seq from public, anon, authenticated;

-- La función vieja quedaba expuesta como RPC: se retira (ya no la usa ninguna política).
drop function if exists public.social_nivel(uuid);

-- Perfiles: los ve cualquiera con cuenta salvo que haya bloqueo (en cualquier sentido); cada quien escribe el suyo.
create policy "ver" on public.social_perfiles for select to authenticated
  using (user_id = (select auth.uid()) or user_id not in (select private.social_bloqueados()));
create policy "crear" on public.social_perfiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cambiar" on public.social_perfiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "borrar" on public.social_perfiles for delete to authenticated using (user_id = (select auth.uid()));

-- Amigos: ves tus filas (las que das y las que recibes); solo cambias el nivel de las que das; crear/quitar va por funciones.
create policy "ver" on public.social_amigos for select to authenticated using ((select auth.uid()) in (de, a));
create policy "cambiar" on public.social_amigos for update to authenticated
  using (de = (select auth.uid())) with check (de = (select auth.uid()));

-- Solicitudes: ves las tuyas; envías a nombre propio si no hay bloqueo (en ningún sentido) ni amistad; borras si eres parte.
create policy "ver" on public.social_solicitudes for select to authenticated using ((select auth.uid()) in (de, a));
create policy "crear" on public.social_solicitudes for insert to authenticated
  with check (de = (select auth.uid()) and not private.social_hay_bloqueo(de, a));
create policy "borrar" on public.social_solicitudes for delete to authenticated using ((select auth.uid()) in (de, a));

-- Bloqueos: ves y quitas los tuyos; se crean solo con social_bloquear() (que además corta amistad y solicitudes).
create policy "ver" on public.social_bloqueos for select to authenticated using (quien = (select auth.uid()));
create policy "borrar" on public.social_bloqueos for delete to authenticated using (quien = (select auth.uid()));

-- Cartera en %: tú, quienes te comparten y, si son públicos, todos; menos bloqueos.
create policy "ver" on public.social_cartera for select to authenticated
  using (user_id in (select private.social_visibles()));
create policy "crear" on public.social_cartera for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cambiar" on public.social_cartera for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "borrar" on public.social_cartera for delete to authenticated using (user_id = (select auth.uid()));

-- Montos: solo tú y quienes te marcaron "cercano".
create policy "ver" on public.social_montos for select to authenticated
  using (user_id in (select private.social_cercanos()));
create policy "crear" on public.social_montos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cambiar" on public.social_montos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "borrar" on public.social_montos for delete to authenticated using (user_id = (select auth.uid()));

-- Publicaciones: las ve quien puede ver el % del dueño; escribes y borras las tuyas.
create policy "ver" on public.social_posts for select to authenticated
  using (user_id in (select private.social_visibles()));
create policy "crear" on public.social_posts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "borrar" on public.social_posts for delete to authenticated using (user_id = (select auth.uid()));

-- "Me sirvió": solo sobre posts que puedes ver (la subconsulta pasa por la RLS de social_posts),
-- y no se muestran los de personas con las que hay bloqueo.
create policy "ver" on public.social_likes for select to authenticated
  using (exists (select 1 from public.social_posts p where p.id = post_id)
         and (user_id = (select auth.uid()) or user_id not in (select private.social_bloqueados())));
create policy "crear" on public.social_likes for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.social_posts p where p.id = post_id));
create policy "cambiar" on public.social_likes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.social_posts p where p.id = post_id));
create policy "borrar" on public.social_likes for delete to authenticated using (user_id = (select auth.uid()));

-- Reportes: solo se crean, a nombre propio (los revisa el dueño de la app desde Supabase).
create policy "crear" on public.social_reportes for insert to authenticated with check (quien = (select auth.uid()));

-- Permisos mínimos por columna (user_id va en update porque el upsert de PostgREST lo reescribe; la política lo fija a ti).
-- creado/actualizado los pone el trigger aunque el cliente los mande.
grant select on public.social_perfiles to authenticated;
grant insert (user_id, usuario, nombre, bio, publico, mostrar, actualizado),
      update (user_id, usuario, nombre, bio, publico, mostrar, actualizado), delete on public.social_perfiles to authenticated;
grant select on public.social_amigos to authenticated;
grant update (nivel) on public.social_amigos to authenticated;
grant select, delete on public.social_solicitudes to authenticated;
grant insert (de, a) on public.social_solicitudes to authenticated;
grant select, delete on public.social_bloqueos to authenticated;
grant select, delete on public.social_cartera, public.social_montos to authenticated;
grant insert (user_id, pesos, ganancia, actualizado), update (user_id, pesos, ganancia, actualizado) on public.social_cartera to authenticated;
grant insert (user_id, montos, total, actualizado), update (user_id, montos, total, actualizado) on public.social_montos to authenticated;
grant select, delete on public.social_posts to authenticated;
grant insert (user_id, texto, simbolo) on public.social_posts to authenticated;
grant select, delete on public.social_likes to authenticated;
grant insert (post_id, user_id), update (post_id, user_id) on public.social_likes to authenticated;
grant insert (quien, usuario, post_id, motivo) on public.social_reportes to authenticated;

-- 8) Aceptar una solicitud: crea la amistad en las dos direcciones (nivel "amigo") y borra la solicitud.
create or replace function public.social_aceptar(otro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();
begin
  if yo is null or otro is null or otro = yo then raise exception 'no válido'; end if;
  if private.social_hay_bloqueo(yo, otro) then raise exception 'no válido'; end if;
  delete from public.social_solicitudes where de = otro and a = yo;
  if not found then raise exception 'no hay solicitud'; end if;
  delete from public.social_solicitudes where de = yo and a = otro;
  insert into public.social_amigos (de, a) values (yo, otro), (otro, yo) on conflict do nothing;
end $$;

-- 9) Quitar a alguien de amigos (en las dos direcciones).
create or replace function public.social_quitar(otro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();
begin
  if yo is null then raise exception 'sin sesión'; end if;
  delete from public.social_amigos where (de = yo and a = otro) or (de = otro and a = yo);
end $$;

-- 10) Bloquear: quita la amistad, borra solicitudes y "me sirvió" cruzados, y guarda el bloqueo.
create or replace function public.social_bloquear(otro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();
begin
  if yo is null or otro is null or otro = yo then raise exception 'no válido'; end if;
  delete from public.social_amigos      where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_solicitudes where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_likes l using public.social_posts p
    where l.post_id = p.id and ((l.user_id = otro and p.user_id = yo) or (l.user_id = yo and p.user_id = otro));
  insert into public.social_bloqueos (quien, bloqueado) values (yo, otro) on conflict do nothing;
end $$;

revoke all on function public.social_aceptar(uuid), public.social_quitar(uuid), public.social_bloquear(uuid) from public, anon;
grant execute on function public.social_aceptar(uuid), public.social_quitar(uuid), public.social_bloquear(uuid) to authenticated;

-- =====================================================================
-- 11) Comunidad v2: historias de 24 h ("movimientos"), reacciones y comentarios.
--     Se puede volver a correr sin problema (todo es "if not exists" / "or replace").
-- =====================================================================

-- Historias = publicaciones con tipo 'historia' (la app solo muestra las de las últimas 24 h).
-- mov = el movimiento que la persona eligió compartir: {"s":"NVDA","k":"bien","g":42.1} (sin montos).
alter table public.social_posts add column if not exists tipo text not null default 'post';
alter table public.social_posts add column if not exists mov jsonb;
do $$ begin
  alter table public.social_posts add constraint social_posts_tipo check (tipo in ('post','historia'));
exception when duplicate_object then null; end $$;
alter table public.social_posts drop constraint if exists social_posts_mov;
alter table public.social_posts add constraint social_posts_mov check (mov is null or coalesce(
  jsonb_typeof(mov) = 'object' and pg_column_size(mov) < 200
  and (mov - array['s','k','g']) = '{}'::jsonb
  and jsonb_typeof(mov->'s') = 'string' and char_length(mov->>'s') <= 12
  and mov->>'k' in ('bien','mal','compre','vendi','aguanto')
  and (mov->'g' is null or jsonb_typeof(mov->'g') = 'number'), false));
create index if not exists social_posts_tipo on public.social_posts (tipo, creado desc);
grant insert (user_id, texto, simbolo, tipo, mov) on public.social_posts to authenticated;
-- Las historias vencidas (más de 24 h) ya no se pueden leer por la API (salvo las tuyas).
drop policy if exists "ver" on public.social_posts;
create policy "ver" on public.social_posts for select to authenticated
  using (user_id in (select private.social_visibles())
         and (tipo = 'post' or user_id = (select auth.uid()) or creado > now() - interval '24 hours'));

-- Reacciones: una por persona y publicación ("me sirvió" = 'util').
alter table public.social_likes add column if not exists emoji text not null default 'util';
do $$ begin
  alter table public.social_likes add constraint social_likes_emoji check (emoji in ('util','fuego','aplauso','ups','abrazo','cerebro'));
exception when duplicate_object then null; end $$;
grant insert (post_id, user_id, emoji), update (post_id, user_id, emoji) on public.social_likes to authenticated;

-- Comentarios: los ve quien ve la publicación (menos los de gente con bloqueo); borra el autor o el dueño del post.
create table if not exists public.social_comentarios (
  id      bigint generated always as identity primary key,
  post_id bigint not null references public.social_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  texto   text not null check (char_length(texto) between 1 and 300),
  creado  timestamptz not null default now()
);
create index if not exists social_comentarios_post on public.social_comentarios (post_id, creado);
create index if not exists social_comentarios_user on public.social_comentarios (user_id);
alter table public.social_comentarios enable row level security;
revoke all on public.social_comentarios from public, anon, authenticated;
revoke all on sequence public.social_comentarios_id_seq from public, anon, authenticated;
drop trigger if exists sellar on public.social_comentarios;
create trigger sellar before insert or update on public.social_comentarios for each row execute function private.social_sellar();
drop policy if exists "ver" on public.social_comentarios;
drop policy if exists "crear" on public.social_comentarios;
drop policy if exists "borrar" on public.social_comentarios;
create policy "ver" on public.social_comentarios for select to authenticated
  using (exists (select 1 from public.social_posts p where p.id = post_id)
         and (user_id = (select auth.uid()) or user_id not in (select private.social_bloqueados())));
create policy "crear" on public.social_comentarios for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.social_posts p where p.id = post_id));
create policy "borrar" on public.social_comentarios for delete to authenticated
  using (user_id = (select auth.uid())
         or exists (select 1 from public.social_posts p where p.id = post_id and p.user_id = (select auth.uid())));
grant select, delete on public.social_comentarios to authenticated;
grant insert (post_id, user_id, texto) on public.social_comentarios to authenticated;

-- Al bloquear, también se borran los comentarios cruzados.
create or replace function public.social_bloquear(otro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();
begin
  if yo is null or otro is null or otro = yo then raise exception 'no válido'; end if;
  delete from public.social_amigos      where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_solicitudes where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_likes l using public.social_posts p
    where l.post_id = p.id and ((l.user_id = otro and p.user_id = yo) or (l.user_id = yo and p.user_id = otro));
  delete from public.social_comentarios c using public.social_posts p
    where c.post_id = p.id and ((c.user_id = otro and p.user_id = yo) or (c.user_id = yo and p.user_id = otro));
  insert into public.social_bloqueos (quien, bloqueado) values (yo, otro) on conflict do nothing;
end $$;
revoke all on function public.social_bloquear(uuid) from public, anon;
grant execute on function public.social_bloquear(uuid) to authenticated;

-- Límite contra spam: máximo 5 publicaciones/historias y 10 comentarios por minuto por persona.
create or replace function private.social_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if tg_table_name = 'social_comentarios' then
    select count(*) into n from public.social_comentarios where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 10 then raise exception 'espera un minuto'; end if;
  else
    select count(*) into n from public.social_posts where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 5 then raise exception 'espera un minuto'; end if;
  end if;
  return new;
end $$;
revoke all on function private.social_limite() from public, anon, authenticated;
drop trigger if exists limite on public.social_posts;
create trigger limite before insert on public.social_posts for each row execute function private.social_limite();
drop trigger if exists limite on public.social_comentarios;
create trigger limite before insert on public.social_comentarios for each row execute function private.social_limite();

-- =====================================================================
-- 12) Comunidad v3: racha de constancia y "Visto por" en historias.
-- =====================================================================
-- Racha = meses seguidos en los que la persona anotó al menos una compra (la calcula la app).
alter table public.social_cartera add column if not exists racha smallint;
alter table public.social_cartera drop constraint if exists social_cartera_racha;
alter table public.social_cartera add constraint social_cartera_racha check (racha is null or racha between 0 and 600);
grant insert (user_id, pesos, ganancia, actualizado, racha), update (user_id, pesos, ganancia, actualizado, racha) on public.social_cartera to authenticated;

-- Vistas de historias: cada quien registra solo la suya y solo en lo que puede ver; las lee solo el dueño de la historia.
create table if not exists public.social_vistas (
  post_id bigint not null references public.social_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  creado  timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists social_vistas_user on public.social_vistas (user_id);
alter table public.social_vistas enable row level security;
revoke all on public.social_vistas from public, anon, authenticated;
drop trigger if exists sellar on public.social_vistas;
create trigger sellar before insert or update on public.social_vistas for each row execute function private.social_sellar();
drop policy if exists "ver" on public.social_vistas;
drop policy if exists "crear" on public.social_vistas;
create policy "ver" on public.social_vistas for select to authenticated
  using (user_id = (select auth.uid())
         or exists (select 1 from public.social_posts p where p.id = post_id and p.user_id = (select auth.uid())));
create policy "crear" on public.social_vistas for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.social_posts p where p.id = post_id));
grant select on public.social_vistas to authenticated;
grant insert (post_id, user_id) on public.social_vistas to authenticated;

-- =====================================================================
-- 13) Endurecimiento tras prueba adversarial.
-- =====================================================================
-- Vistas: el dueño no ve las de gente con bloqueo; solo se registran en historias ajenas.
drop policy if exists "ver" on public.social_vistas;
create policy "ver" on public.social_vistas for select to authenticated
  using (user_id = (select auth.uid())
         or (exists (select 1 from public.social_posts p where p.id = post_id and p.user_id = (select auth.uid()))
             and user_id not in (select private.social_bloqueados())));
drop policy if exists "crear" on public.social_vistas;
create policy "crear" on public.social_vistas for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.social_posts p where p.id = post_id and p.tipo = 'historia' and p.user_id <> (select auth.uid())));

-- Historias de máximo 120 caracteres (como en la app).
alter table public.social_posts drop constraint if exists social_posts_hist_largo;
alter table public.social_posts add constraint social_posts_hist_largo check (tipo <> 'historia' or char_length(texto) <= 120);

-- Bloquear también borra las vistas cruzadas.
create or replace function public.social_bloquear(otro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();
begin
  if yo is null or otro is null or otro = yo then raise exception 'no válido'; end if;
  delete from public.social_amigos      where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_solicitudes where (de = yo and a = otro) or (de = otro and a = yo);
  delete from public.social_likes l using public.social_posts p
    where l.post_id = p.id and ((l.user_id = otro and p.user_id = yo) or (l.user_id = yo and p.user_id = otro));
  delete from public.social_comentarios c using public.social_posts p
    where c.post_id = p.id and ((c.user_id = otro and p.user_id = yo) or (c.user_id = yo and p.user_id = otro));
  delete from public.social_vistas v using public.social_posts p
    where v.post_id = p.id and ((v.user_id = otro and p.user_id = yo) or (v.user_id = yo and p.user_id = otro));
  insert into public.social_bloqueos (quien, bloqueado) values (yo, otro) on conflict do nothing;
end $$;
revoke all on function public.social_bloquear(uuid) from public, anon;
grant execute on function public.social_bloquear(uuid) to authenticated;

-- Filtro en la base (por si alguien escribe sin pasar por la app): contactos externos, señales y referidos.
create or replace function private.social_filtro() returns trigger
language plpgsql set search_path = '' as $$
declare n text; sq text;
begin
  n := lower(regexp_replace(normalize(concat_ws(' ', to_jsonb(new)->>'texto', to_jsonb(new)->>'nombre', to_jsonb(new)->>'bio'), NFKD),
             '[\u0300-\u036f\u200b-\u200f\u2060\ufeff\u00ad]', '', 'g'));
  sq := regexp_replace(translate(n, '013457@$' || chr(1072) || chr(1077) || chr(1086) || chr(1088) || chr(1089) || chr(1093), 'oieastasaeopcx'), '[^a-z]', '', 'g');
  if sq ~ '(whatsapp|watsap|wasap|telegram|tlgrm|grupovip|vipgroup|canalvip|senal(es)?(de|para)?(compra|venta|comprar|vender)|(buy|sell|trading)signals?|signals?(group|channel|vip)|codigo(de)?(referid|invitaci|ref)|(mi|tu|link|enlace)(de)?referid|referral|reflink|invitecode)'
     or n ~ '(\m(wa|t)\s*\.\s*me\M|bit\s*\.\s*ly|\+\s*\d[\d\s().-]{7,}\d)'
  then raise exception 'texto no permitido' using errcode = '23514'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['social_posts','social_comentarios','social_perfiles'] loop
    execute format('drop trigger if exists filtro on public.%I', t);
    execute format('create trigger filtro before insert or update on public.%I for each row execute function private.social_filtro()', t);
  end loop; end $$;

-- =====================================================================
-- 14) Actividad: fecha en las reacciones (para "Valentina reaccionó hace 5 min").
-- =====================================================================
alter table public.social_likes add column if not exists creado timestamptz not null default now();
drop trigger if exists sellar on public.social_likes;
create trigger sellar before insert or update on public.social_likes for each row execute function private.social_sellar();
create index if not exists social_comentarios_fecha on public.social_comentarios (creado desc);

-- =====================================================================
-- 15) Mensajes: chats 1 a 1 entre amigos (texto y adjuntos: publicación, noticia o empresa; nunca montos).
-- =====================================================================
create table if not exists public.social_mensajes (
  id      bigint generated always as identity primary key,
  de      uuid not null references auth.users(id) on delete cascade,
  a       uuid not null references auth.users(id) on delete cascade,
  texto   text not null default '' check (char_length(texto) <= 1000),
  adjunto jsonb,
  leido   timestamptz,
  creado  timestamptz not null default now(),
  check (de <> a),
  check (char_length(texto) > 0 or adjunto is not null)
);
alter table public.social_mensajes drop constraint if exists social_mensajes_adjunto;
alter table public.social_mensajes add constraint social_mensajes_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object' and pg_column_size(adjunto) < 1200 and adjunto->>'t' in ('post','news','asset'), false));
create index if not exists social_mensajes_a  on public.social_mensajes (a, creado desc);
create index if not exists social_mensajes_de on public.social_mensajes (de, creado desc);
create index if not exists social_mensajes_noleidos on public.social_mensajes (a) where leido is null;
alter table public.social_mensajes enable row level security;
revoke all on public.social_mensajes from public, anon, authenticated;
revoke all on sequence public.social_mensajes_id_seq from public, anon, authenticated;
drop trigger if exists sellar on public.social_mensajes;
create trigger sellar before insert or update on public.social_mensajes for each row execute function private.social_sellar();

-- ¿Le comparto a esta persona (es mi amigo)?
create or replace function private.social_es_amigo(x uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_amigos f where f.de = auth.uid() and f.a = x)
$$;
revoke all on function private.social_es_amigo(uuid) from public, anon;
grant execute on function private.social_es_amigo(uuid) to authenticated;

drop policy if exists "ver" on public.social_mensajes;
drop policy if exists "crear" on public.social_mensajes;
drop policy if exists "leer" on public.social_mensajes;
drop policy if exists "borrar" on public.social_mensajes;
-- Ves los mensajes en los que participas, salvo que haya bloqueo.
create policy "ver" on public.social_mensajes for select to authenticated
  using ((de = (select auth.uid()) or a = (select auth.uid())) and not private.social_hay_bloqueo(de, a));
-- Solo escribes a tus amigos, a tu nombre y sin bloqueo.
create policy "crear" on public.social_mensajes for insert to authenticated
  with check (de = (select auth.uid()) and private.social_es_amigo(a) and not private.social_hay_bloqueo(de, a));
-- Quien recibe marca como leído (solo puede cambiar la columna leido).
create policy "leer" on public.social_mensajes for update to authenticated
  using (a = (select auth.uid())) with check (a = (select auth.uid()));
-- Borras los que tú enviaste.
create policy "borrar" on public.social_mensajes for delete to authenticated using (de = (select auth.uid()));
grant select, delete on public.social_mensajes to authenticated;
grant insert (de, a, texto, adjunto) on public.social_mensajes to authenticated;
grant update (leido) on public.social_mensajes to authenticated;

-- Límite contra spam: también 20 mensajes por minuto.
create or replace function private.social_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if tg_table_name = 'social_comentarios' then
    select count(*) into n from public.social_comentarios where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 10 then raise exception 'espera un minuto'; end if;
  elsif tg_table_name = 'social_mensajes' then
    select count(*) into n from public.social_mensajes where de = new.de and creado > now() - interval '1 minute';
    if n >= 20 then raise exception 'espera un minuto'; end if;
  else
    select count(*) into n from public.social_posts where user_id = new.user_id and creado > now() - interval '1 minute';
    if n >= 5 then raise exception 'espera un minuto'; end if;
  end if;
  return new;
end $$;
revoke all on function private.social_limite() from public, anon, authenticated;
drop trigger if exists limite on public.social_mensajes;
create trigger limite before insert on public.social_mensajes for each row execute function private.social_limite();

-- Para que los mensajes lleguen al instante (Supabase Realtime respeta las reglas de arriba).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_mensajes') then
    alter publication supabase_realtime add table public.social_mensajes;
  end if;
end $$;
