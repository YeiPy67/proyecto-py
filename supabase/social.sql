-- Proyecto Py — Comunidad (perfiles, amigos, cartera compartida y publicaciones).
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr varias veces.
--
-- Quién ve qué:
--   • Perfil básico (usuario, nombre, símbolo, bio): toda persona con cuenta (para poder encontrarte y agregarte).
--   • Reparto en % y publicaciones: tus amigos; y, si tu perfil es público, cualquiera con cuenta.
--   • Montos reales: solo tus "amigos cercanos" (tú eliges quién).
--   • Bloquear a alguien le oculta todo lo tuyo y le impide escribirte.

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
create index if not exists social_posts_user on public.social_posts (user_id, creado desc);
create index if not exists social_posts_fecha on public.social_posts (creado desc);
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

-- 5) ¿Qué puede ver la persona que pregunta de "dueno"?  'yo' | 'cercano' | 'amigo' | 'publico' | null
create or replace function public.social_nivel(dueno uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then null
    when auth.uid() = dueno then 'yo'
    when exists (select 1 from social_bloqueos b where (b.quien = dueno and b.bloqueado = auth.uid()) or (b.quien = auth.uid() and b.bloqueado = dueno)) then null
    else coalesce(
      (select f.nivel from social_amigos f where f.de = dueno and f.a = auth.uid()),
      (select 'publico' from social_perfiles p where p.user_id = dueno and p.publico))
  end
$$;

alter table public.social_perfiles    enable row level security;
alter table public.social_amigos      enable row level security;
alter table public.social_solicitudes enable row level security;
alter table public.social_bloqueos    enable row level security;
alter table public.social_cartera     enable row level security;
alter table public.social_montos      enable row level security;
alter table public.social_posts       enable row level security;
alter table public.social_likes       enable row level security;
alter table public.social_reportes    enable row level security;

do $$ declare t text; begin
  foreach t in array array['social_perfiles','social_amigos','social_solicitudes','social_bloqueos','social_cartera','social_montos','social_posts','social_likes','social_reportes'] loop
    execute format('drop policy if exists "ver" on public.%I; drop policy if exists "propio" on public.%I; drop policy if exists "crear" on public.%I; drop policy if exists "borrar" on public.%I; drop policy if exists "cambiar" on public.%I;', t, t, t, t, t);
    execute format('revoke all on public.%I from anon', t);
  end loop; end $$;

-- Perfiles: cualquiera con cuenta ve el básico (menos quien te bloqueó); cada quien escribe el suyo.
create policy "ver" on public.social_perfiles for select to authenticated
  using (not exists (select 1 from social_bloqueos b where b.quien = user_id and b.bloqueado = auth.uid()));
create policy "propio" on public.social_perfiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Amigos: ves tus filas (las que das y las que recibes); solo cambias el nivel de las que das; crear/quitar va por funciones.
create policy "ver" on public.social_amigos for select to authenticated using (auth.uid() in (de, a));
create policy "cambiar" on public.social_amigos for update to authenticated using (auth.uid() = de) with check (auth.uid() = de);

-- Solicitudes: ves las tuyas; envías a nombre propio si no hay bloqueo; borras (cancelar/rechazar) si eres parte.
create policy "ver" on public.social_solicitudes for select to authenticated using (auth.uid() in (de, a));
create policy "crear" on public.social_solicitudes for insert to authenticated
  with check (auth.uid() = de and not exists (select 1 from social_bloqueos b where (b.quien = a and b.bloqueado = de) or (b.quien = de and b.bloqueado = a)));
create policy "borrar" on public.social_solicitudes for delete to authenticated using (auth.uid() in (de, a));

-- Bloqueos: solo los tuyos.
create policy "propio" on public.social_bloqueos for all to authenticated using (auth.uid() = quien) with check (auth.uid() = quien);

-- Cartera en %: tú, tus amigos y, si eres público, todos.  Montos: solo tú y tus amigos cercanos.
create policy "ver" on public.social_cartera for select to authenticated using (public.social_nivel(user_id) is not null);
create policy "propio" on public.social_cartera for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "ver" on public.social_montos for select to authenticated using (public.social_nivel(user_id) in ('yo','cercano'));
create policy "propio" on public.social_montos for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Publicaciones: las ve quien puede ver el perfil; escribes y borras las tuyas.
create policy "ver" on public.social_posts for select to authenticated using (public.social_nivel(user_id) is not null);
create policy "crear" on public.social_posts for insert to authenticated with check (auth.uid() = user_id);
create policy "borrar" on public.social_posts for delete to authenticated using (auth.uid() = user_id);
create policy "ver" on public.social_likes for select to authenticated using (true);
create policy "propio" on public.social_likes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Reportes: solo se crean (los revisa el dueño de la app desde Supabase).
create policy "crear" on public.social_reportes for insert to authenticated with check (auth.uid() = quien);

grant select, insert, update, delete on public.social_perfiles, public.social_bloqueos, public.social_cartera, public.social_montos, public.social_posts, public.social_likes to authenticated;
grant select on public.social_amigos to authenticated;
grant update (nivel) on public.social_amigos to authenticated;
grant select, insert, delete on public.social_solicitudes to authenticated;
grant insert on public.social_reportes to authenticated;

-- 6) Aceptar una solicitud: crea la amistad en las dos direcciones (nivel "amigo") y borra la solicitud.
create or replace function public.social_aceptar(otro uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if not exists (select 1 from social_solicitudes where de = otro and a = auth.uid()) then raise exception 'no hay solicitud'; end if;
  delete from social_solicitudes where (de = otro and a = auth.uid()) or (de = auth.uid() and a = otro);
  insert into social_amigos (de, a) values (auth.uid(), otro), (otro, auth.uid()) on conflict do nothing;
end $$;

-- 7) Quitar a alguien de amigos (en las dos direcciones).
create or replace function public.social_quitar(otro uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from social_amigos where (de = auth.uid() and a = otro) or (de = otro and a = auth.uid());
end $$;

-- 8) Bloquear: quita la amistad, borra solicitudes y guarda el bloqueo.
create or replace function public.social_bloquear(otro uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or otro = auth.uid() then raise exception 'no válido'; end if;
  delete from social_amigos where (de = auth.uid() and a = otro) or (de = otro and a = auth.uid());
  delete from social_solicitudes where (de = auth.uid() and a = otro) or (de = otro and a = auth.uid());
  insert into social_bloqueos (quien, bloqueado) values (auth.uid(), otro) on conflict do nothing;
end $$;

revoke all on function public.social_aceptar(uuid), public.social_quitar(uuid), public.social_bloquear(uuid), public.social_nivel(uuid) from public, anon;
grant execute on function public.social_aceptar(uuid), public.social_quitar(uuid), public.social_bloquear(uuid), public.social_nivel(uuid) to authenticated;
