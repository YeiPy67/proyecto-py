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
--      Si además corriste grupos-bots.sql, en cada vuelta también hablan en los grupos de chat (paso h de bots_tick).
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

-- =====================================================================
-- 2) Las 30 cuentas de prueba en auth.users
-- =====================================================================
-- RIESGO: auth.users es de Supabase Auth. Se insertan solo columnas básicas (como hacen los "seeds" de Supabase);
-- las demás tienen valor por defecto. Las cuentas NO pueden iniciar sesión: sin contraseña (''), sin identidad
-- (auth.identities), correo .invalid (no existe) y además quedan bloqueadas (banned_until) si esa columna existe.
-- Si una versión futura de Supabase Auth cambia la tabla, este paso falla y NO se guarda nada (todo va en una transacción).
insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, email_confirmed_at)
select b.id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated', b.email,
       jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'bot', true),
       jsonb_build_object('full_name', b.nombre, 'avatar', 'bot:' || b.n),
       now() - interval '40 days', now(), now() - interval '40 days'
from (values
  ('b0700000-0000-4000-8000-000000000001'::uuid, 'bot01@bots.seed.invalid', 'Valentina Ríos', 1),
  ('b0700000-0000-4000-8000-000000000002'::uuid, 'bot02@bots.seed.invalid', 'Andrés Mejía', 2),
  ('b0700000-0000-4000-8000-000000000003'::uuid, 'bot03@bots.seed.invalid', 'Carolina Paz', 3),
  ('b0700000-0000-4000-8000-000000000004'::uuid, 'bot04@bots.seed.invalid', 'Juan Esteban', 4),
  ('b0700000-0000-4000-8000-000000000005'::uuid, 'bot05@bots.seed.invalid', 'María Fernanda', 5),
  ('b0700000-0000-4000-8000-000000000006'::uuid, 'bot06@bots.seed.invalid', 'Hernán Salgado', 6),
  ('b0700000-0000-4000-8000-000000000007'::uuid, 'bot07@bots.seed.invalid', 'Guadalupe Torres', 7),
  ('b0700000-0000-4000-8000-000000000008'::uuid, 'bot08@bots.seed.invalid', 'Rodrigo Vial', 8),
  ('b0700000-0000-4000-8000-000000000009'::uuid, 'bot09@bots.seed.invalid', 'Camila Herrera', 9),
  ('b0700000-0000-4000-8000-000000000010'::uuid, 'bot10@bots.seed.invalid', 'Thiago Almeida', 10),
  ('b0700000-0000-4000-8000-000000000011'::uuid, 'bot11@bots.seed.invalid', 'Marisol Quispe', 11),
  ('b0700000-0000-4000-8000-000000000012'::uuid, 'bot12@bots.seed.invalid', 'Pablo Ortega', 12),
  ('b0700000-0000-4000-8000-000000000013'::uuid, 'bot13@bots.seed.invalid', 'Núria Puig', 13),
  ('b0700000-0000-4000-8000-000000000014'::uuid, 'bot14@bots.seed.invalid', 'Sebastián Ruiz', 14),
  ('b0700000-0000-4000-8000-000000000015'::uuid, 'bot15@bots.seed.invalid', 'Inés Cárdenas', 15),
  ('b0700000-0000-4000-8000-000000000016'::uuid, 'bot16@bots.seed.invalid', 'Fernanda Lagos', 16),
  ('b0700000-0000-4000-8000-000000000017'::uuid, 'bot17@bots.seed.invalid', 'Nicolás Ferreyra', 17),
  ('b0700000-0000-4000-8000-000000000018'::uuid, 'bot18@bots.seed.invalid', 'Daniela Souza', 18),
  ('b0700000-0000-4000-8000-000000000019'::uuid, 'bot19@bots.seed.invalid', 'Mateo Rincón', 19),
  ('b0700000-0000-4000-8000-000000000020'::uuid, 'bot20@bots.seed.invalid', 'Ana Beltrán', 20),
  ('b0700000-0000-4000-8000-000000000021'::uuid, 'bot21@bots.seed.invalid', 'Luis Chávez', 21),
  ('b0700000-0000-4000-8000-000000000022'::uuid, 'bot22@bots.seed.invalid', 'Sofía Domínguez', 22),
  ('b0700000-0000-4000-8000-000000000023'::uuid, 'bot23@bots.seed.invalid', 'José Manuel Prieto', 23),
  ('b0700000-0000-4000-8000-000000000024'::uuid, 'bot24@bots.seed.invalid', 'Karen Ospina', 24),
  ('b0700000-0000-4000-8000-000000000025'::uuid, 'bot25@bots.seed.invalid', 'Gabriel Moraes', 25),
  ('b0700000-0000-4000-8000-000000000026'::uuid, 'bot26@bots.seed.invalid', 'Valeria Muñoz', 26),
  ('b0700000-0000-4000-8000-000000000027'::uuid, 'bot27@bots.seed.invalid', 'Tomás Aguirre', 27),
  ('b0700000-0000-4000-8000-000000000028'::uuid, 'bot28@bots.seed.invalid', 'Paola Medina', 28),
  ('b0700000-0000-4000-8000-000000000029'::uuid, 'bot29@bots.seed.invalid', 'Ricardo Benítez', 29),
  ('b0700000-0000-4000-8000-000000000030'::uuid, 'bot30@bots.seed.invalid', 'Clara Jiménez', 30)
) as b(id, email, nombre, n)
on conflict (id) do nothing;

-- Por si acaso: una cuenta con algún bot@... que NO sea de prueba haría fallar todo (correo repetido).
do $$ begin
  if (select count(*) from auth.users where email like 'bot__@bots.seed.invalid' and coalesce(raw_app_meta_data->>'bot', '') <> 'true') > 0 then
    raise exception 'Hay cuentas bot__@bots.seed.invalid que no son de prueba: revisa antes de seguir';
  end if;
end $$;

-- Columnas de texto que Supabase Auth espera vacías ('') y no NULL (si no, el panel de Usuarios puede fallar al listarlas).
-- Solo se tocan las que existen en tu versión. Y se bloquean para siempre (no pueden iniciar sesión).
do $$ declare c text; begin
  foreach c in array array['encrypted_password','confirmation_token','recovery_token','email_change_token_new','email_change',
                           'email_change_token_current','phone_change','phone_change_token','reauthentication_token'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users'
               and column_name = c and is_generated = 'NEVER' and data_type in ('text', 'character varying')) then
      execute format('update auth.users set %I = %L where %I is null and email like %L and raw_app_meta_data->>''bot'' = ''true''',
                     c, '', c, 'bot__@bots.seed.invalid');
    end if;
  end loop;
  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'banned_until') then
    update auth.users set banned_until = '2999-01-01'::timestamptz
    where email like 'bot__@bots.seed.invalid' and raw_app_meta_data->>'bot' = 'true';
  end if;
end $$;

-- =====================================================================
-- 3) Registro de bots (estilo y cartera para que sus historias sean coherentes)
-- =====================================================================
insert into private.bots (n, user_id, usuario, estilo, cartera)
values
  (1, 'b0700000-0000-4000-8000-000000000001'::uuid, 'valen_invierte', 'tech', '[{"s":"VOO","p":45,"g":38.2},{"s":"NVDA","p":25,"g":310.4},{"s":"BTC-USD","p":15,"g":121.5},{"s":"CASH","p":15,"g":null}]'::jsonb),
  (2, 'b0700000-0000-4000-8000-000000000002'::uuid, 'andres_dca', 'indices', '[{"s":"VOO","p":70,"g":22.1},{"s":"QQQ","p":20,"g":30.8},{"s":"CASH","p":10,"g":null}]'::jsonb),
  (3, 'b0700000-0000-4000-8000-000000000003'::uuid, 'caro_cripto', 'cripto', '[{"s":"BTC-USD","p":40,"g":85.3},{"s":"ETH-USD","p":30,"g":-12.4},{"s":"SOL-USD","p":15,"g":44},{"s":"CASH","p":15,"g":null}]'::jsonb),
  (4, 'b0700000-0000-4000-8000-000000000004'::uuid, 'juanes_ahorra', 'principiante', '[{"s":"VOO","p":100,"g":4.2}]'::jsonb),
  (5, 'b0700000-0000-4000-8000-000000000005'::uuid, 'mafe_tech', 'tech', '[{"s":"NVDA","p":30,"g":95},{"s":"MSFT","p":25,"g":41.7},{"s":"AAPL","p":20,"g":18.3},{"s":"GOOGL","p":15,"g":27.9},{"s":"AMZN","p":10,"g":-3.1}]'::jsonb),
  (6, 'b0700000-0000-4000-8000-000000000006'::uuid, 'don_hernan', 'dividendos', '[{"s":"KO","p":25,"g":31},{"s":"JNJ","p":20,"g":8.4},{"s":"PG","p":20,"g":19.6},{"s":"SCHD","p":25,"g":12.2},{"s":"CASH","p":10,"g":null}]'::jsonb),
  (7, 'b0700000-0000-4000-8000-000000000007'::uuid, 'lupita_aprende', 'principiante', '[{"s":"VOO","p":80,"g":1.2},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (8, 'b0700000-0000-4000-8000-000000000008'::uuid, 'rodrigo_etf', 'indices', '[{"s":"VT","p":40,"g":24.5},{"s":"VEA","p":20,"g":15.1},{"s":"VWO","p":20,"g":6.8},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (9, 'b0700000-0000-4000-8000-000000000009'::uuid, 'cami_notas', 'aprender', '[{"s":"VT","p":60,"g":12.3},{"s":"IVV","p":30,"g":18},{"s":"CASH","p":10,"g":null}]'::jsonb),
  (10, 'b0700000-0000-4000-8000-000000000010'::uuid, 'thiago_btc', 'cripto', '[{"s":"BTC-USD","p":35,"g":64},{"s":"ETH-USD","p":15,"g":-8},{"s":"IVV","p":40,"g":17.2},{"s":"CASH","p":10,"g":null}]'::jsonb),
  (11, 'b0700000-0000-4000-8000-000000000011'::uuid, 'marisol_div', 'dividendos', '[{"s":"KO","p":20,"g":14},{"s":"PEP","p":20,"g":6.5},{"s":"JNJ","p":20,"g":4.1},{"s":"SCHD","p":30,"g":9.9},{"s":"CASH","p":10,"g":null}]'::jsonb),
  (12, 'b0700000-0000-4000-8000-000000000012'::uuid, 'pablo_madrid', 'indices', '[{"s":"VT","p":70,"g":21.4},{"s":"VWO","p":10,"g":3.2},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (13, 'b0700000-0000-4000-8000-000000000013'::uuid, 'nuria_bcn', 'dividendos', '[{"s":"PG","p":20,"g":22.1},{"s":"KO","p":15,"g":18},{"s":"JNJ","p":15,"g":2.5},{"s":"PEP","p":15,"g":5},{"s":"WMT","p":15,"g":40.2},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (14, 'b0700000-0000-4000-8000-000000000014'::uuid, 'seba_mx', 'principiante', '[{"s":"VOO","p":60,"g":9},{"s":"MELI","p":20,"g":14.5},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (15, 'b0700000-0000-4000-8000-000000000015'::uuid, 'ines_pasito', 'principiante', '[{"s":"VOO","p":50,"g":7.7},{"s":"KO","p":20,"g":10.1},{"s":"CASH","p":30,"g":null}]'::jsonb),
  (16, 'b0700000-0000-4000-8000-000000000016'::uuid, 'fer_cuidadosa', 'principiante', '[{"s":"VOO","p":70,"g":-2.1},{"s":"CASH","p":30,"g":null}]'::jsonb),
  (17, 'b0700000-0000-4000-8000-000000000017'::uuid, 'nico_largo', 'indices', '[{"s":"SPY","p":50,"g":88},{"s":"QQQ","p":20,"g":120},{"s":"GGAL","p":10,"g":35},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (18, 'b0700000-0000-4000-8000-000000000018'::uuid, 'dani_dividendos', 'dividendos', '[{"s":"ITUB","p":25,"g":20},{"s":"PBR","p":10,"g":-6},{"s":"VALE","p":10,"g":-11},{"s":"SCHD","p":35,"g":8.8},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (19, 'b0700000-0000-4000-8000-000000000019'::uuid, 'mateo_curioso', 'aprender', '[{"s":"MELI","p":40,"g":6},{"s":"VOO","p":40,"g":5.5},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (20, 'b0700000-0000-4000-8000-000000000020'::uuid, 'ana_profe', 'aprender', '[{"s":"VOO","p":50,"g":26},{"s":"VT","p":30,"g":19},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (21, 'b0700000-0000-4000-8000-000000000021'::uuid, 'lucho_cripto', 'cripto', '[{"s":"VOO","p":60,"g":18},{"s":"BTC-USD","p":8,"g":40},{"s":"CASH","p":32,"g":null}]'::jsonb),
  (22, 'b0700000-0000-4000-8000-000000000022'::uuid, 'sofi_ahorra', 'ahorro', '[{"s":"VOO","p":40,"g":6},{"s":"CASH","p":60,"g":null}]'::jsonb),
  (23, 'b0700000-0000-4000-8000-000000000023'::uuid, 'jose_constante', 'indices', '[{"s":"VT","p":80,"g":112},{"s":"CASH","p":20,"g":null}]'::jsonb),
  (24, 'b0700000-0000-4000-8000-000000000024'::uuid, 'karen_finanzas', 'ahorro', '[{"s":"VOO","p":30,"g":2},{"s":"CASH","p":70,"g":null}]'::jsonb),
  (25, 'b0700000-0000-4000-8000-000000000025'::uuid, 'gabi_tech', 'tech', '[{"s":"ASML","p":20,"g":12},{"s":"TSM","p":20,"g":48},{"s":"MSFT","p":30,"g":33},{"s":"CASH","p":30,"g":null}]'::jsonb),
  (26, 'b0700000-0000-4000-8000-000000000026'::uuid, 'vale_chile', 'indices', '[{"s":"VT","p":50,"g":14},{"s":"VEA","p":20,"g":9},{"s":"CASH","p":30,"g":null}]'::jsonb),
  (27, 'b0700000-0000-4000-8000-000000000027'::uuid, 'tomas_miedo', 'principiante', '[{"s":"CASH","p":100,"g":null}]'::jsonb),
  (28, 'b0700000-0000-4000-8000-000000000028'::uuid, 'paola_viajes', 'ahorro', '[{"s":"VOO","p":50,"g":15},{"s":"CASH","p":50,"g":null}]'::jsonb),
  (29, 'b0700000-0000-4000-8000-000000000029'::uuid, 'ricardo_60', 'dividendos', '[{"s":"JNJ","p":20,"g":6},{"s":"PG","p":20,"g":11},{"s":"KO","p":20,"g":9},{"s":"GLD","p":10,"g":30},{"s":"CASH","p":30,"g":null}]'::jsonb),
  (30, 'b0700000-0000-4000-8000-000000000030'::uuid, 'clara_aprende', 'aprender', '[{"s":"VT","p":70,"g":10.5},{"s":"CASH","p":30,"g":null}]'::jsonb)
on conflict (n) do update set user_id = excluded.user_id, usuario = excluded.usuario, estilo = excluded.estilo, cartera = excluded.cartera;

-- =====================================================================
-- 4) Marca de bot en el perfil: mostrar.bot = true SOLO si la cuenta está en private.bots.
--    Lo pone la base (nadie puede marcarse ni desmarcarse desde la app). La app muestra "Perfil de prueba".
-- =====================================================================
create or replace function private.bots_marca() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.mostrar) = 'object' then
    if exists (select 1 from private.bots b where b.user_id = new.user_id) then
      new.mostrar := new.mostrar || '{"bot":true}'::jsonb;
    else
      new.mostrar := new.mostrar - 'bot';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.bots_marca() from public, anon, authenticated;
drop trigger if exists bots_marca on public.social_perfiles;
create trigger bots_marca before insert or update on public.social_perfiles
  for each row execute function private.bots_marca();

-- =====================================================================
-- 5) Perfiles públicos, carteras en % y montos (los mismos de app/gente.js)
-- =====================================================================
insert into public.social_perfiles (user_id, usuario, nombre, bio, publico, mostrar)
select b.user_id,
       -- si alguien real ya usa ese @usuario, el bot toma otro (para no chocar con la regla "único")
       case when exists (select 1 from public.social_perfiles x where x.usuario = s.usuario and x.user_id <> b.user_id)
            then left(s.usuario, 16) || '_bot' else s.usuario end,
       s.nombre, s.bio, s.publico,
       jsonb_build_object('reparto', true, 'ganancia', true, 'foto', 'bot:' || s.n)
from (values
  (1, 'valen_invierte', 'Valentina Ríos', 'Medellín 🇨🇴 · Ingeniera. Invierto cada mes lo mismo y aprendo en el camino.', true),
  (2, 'andres_dca', 'Andrés Mejía', 'Bogotá 🇨🇴 · Lo aburrido funciona: S&P 500 y paciencia.', false),
  (3, 'caro_cripto', 'Carolina Paz', 'Santiago 🇨🇱 · Cripto con cabeza fría. Nunca más de lo que puedo perder.', true),
  (4, 'juanes_ahorra', 'Juan Esteban', 'Cali 🇨🇴 · Empezando con poquito. Estudio contaduría.', false),
  (5, 'mafe_tech', 'María Fernanda', 'Guadalajara 🇲🇽 · Tecnología a largo plazo. Leo informes antes de decidir.', true),
  (6, 'don_hernan', 'Hernán Salgado', 'Rosario 🇦🇷 · Jubilado. Empresas que pagan dividendos y un cuaderno donde anoto todo.', true),
  (7, 'lupita_aprende', 'Guadalupe Torres', 'CDMX 🇲🇽 · Recién empiezo y me da miedo equivocarme. Aquí para aprender.', true),
  (8, 'rodrigo_etf', 'Rodrigo Vial', 'Valparaíso 🇨🇱 · ETFs globales, rebalanceo una vez al año y nada más.', true),
  (9, 'cami_notas', 'Camila Herrera', 'Lima 🇵🇪 · Comparto lo que aprendo: resúmenes de libros y conceptos en simple.', true),
  (10, 'thiago_btc', 'Thiago Almeida', 'São Paulo 🇧🇷 · Cripto, pero solo una parte. Aprendí a no mirar el precio en días locos.', true),
  (11, 'marisol_div', 'Marisol Quispe', 'Arequipa 🇵🇪 · Dividendos y paciencia. Mamá de dos.', true),
  (12, 'pablo_madrid', 'Pablo Ortega', 'Madrid 🇪🇸 · Fondos indexados desde 2021. Lo difícil no es elegir, es no tocarlo.', true),
  (13, 'nuria_bcn', 'Núria Puig', 'Barcelona 🇪🇸 · Empresas aburridas para dormir tranquila 😴', true),
  (14, 'seba_mx', 'Sebastián Ruiz', 'Monterrey 🇲🇽 · Estudiante. Poquito cada mes, lo importante es el hábito.', true),
  (15, 'ines_pasito', 'Inés Cárdenas', 'Manizales 🇨🇴 · Mi nieta me enseñó a usar la app. Voy paso a paso.', true),
  (16, 'fer_cuidadosa', 'Fernanda Lagos', 'Concepción 🇨🇱 · Tres meses invirtiendo. Cada caída me pone nerviosa, estoy aprendiendo a manejarlo.', true),
  (17, 'nico_largo', 'Nicolás Ferreyra', 'Córdoba 🇦🇷 · Diez años invirtiendo. Largo plazo y dólares.', true),
  (18, 'dani_dividendos', 'Daniela Souza', 'Belo Horizonte 🇧🇷 · Dividendos de empresas brasileñas y de afuera.', true),
  (19, 'mateo_curioso', 'Mateo Rincón', 'Barranquilla 🇨🇴 · 20 años. Antes de comprar algo, quiero entender cómo gana dinero.', true),
  (20, 'ana_profe', 'Ana Beltrán', 'Puebla 🇲🇽 · Profesora. Enseño finanzas básicas a mis estudiantes (y a mí misma).', true),
  (21, 'lucho_cripto', 'Luis Chávez', 'Trujillo 🇵🇪 · Aprendí a la mala con cripto. Hoy es menos del 10 % de lo que tengo.', true),
  (22, 'sofi_ahorra', 'Sofía Domínguez', 'Mendoza 🇦🇷 · Ahorro en dólares todos los meses aunque sea poquito.', true),
  (23, 'jose_constante', 'José Manuel Prieto', 'Sevilla 🇪🇸 · 15 años aportando lo mismo cada mes. No soy experto en nada, solo constante.', true),
  (24, 'karen_finanzas', 'Karen Ospina', 'Pereira 🇨🇴 · Mamá, contadora. Primero el fondo de emergencia, después lo demás.', true),
  (25, 'gabi_tech', 'Gabriel Moraes', 'Curitiba 🇧🇷 · Me gusta entender la tecnología detrás de las empresas.', true),
  (26, 'vale_chile', 'Valeria Muñoz', 'Santiago 🇨🇱 · ETFs y mucha lectura. Intento revisar la cartera solo los domingos.', true),
  (27, 'tomas_miedo', 'Tomás Aguirre', 'La Plata 🇦🇷 · Tengo ahorros guardados y no me animo. Leyendo mucho.', true),
  (28, 'paola_viajes', 'Paola Medina', 'Cusco 🇵🇪 · Una cuenta para viajar y otra que no toco ✈️', true),
  (29, 'ricardo_60', 'Ricardo Benítez', 'Querétaro 🇲🇽 · A mis 61, prefiero que lo que tengo no se mueva tanto.', true),
  (30, 'clara_aprende', 'Clara Jiménez', 'Valencia 🇪🇸 · Explico los conceptos que me costaron, por si a alguien le sirven.', true)
) as s(n, usuario, nombre, bio, publico)
join private.bots b on b.n = s.n
on conflict (user_id) do update set nombre = excluded.nombre, bio = excluded.bio, publico = excluded.publico, mostrar = excluded.mostrar;
create temp table _bots_cart (n int, pesos jsonb, ganancia numeric, racha smallint, montos jsonb, total numeric) on commit drop;
insert into _bots_cart values
  (1, '[{"s":"VOO","p":45,"g":38.2},{"s":"NVDA","p":25,"g":310.4},{"s":"BTC-USD","p":15,"g":121.5},{"s":"CASH","p":15,"g":null}]'::jsonb, 133.0, 14, '[{"s":"VOO","v":2790.0},{"s":"NVDA","v":1550.0},{"s":"BTC-USD","v":930.0},{"s":"CASH","v":930.0}]'::jsonb, 6200),
  (2, '[{"s":"VOO","p":70,"g":22.1},{"s":"QQQ","p":20,"g":30.8},{"s":"CASH","p":10,"g":null}]'::jsonb, 24.0, 24, '[{"s":"VOO","v":1680.0},{"s":"QQQ","v":480.0},{"s":"CASH","v":240.0}]'::jsonb, 2400),
  (3, '[{"s":"BTC-USD","p":40,"g":85.3},{"s":"ETH-USD","p":30,"g":-12.4},{"s":"SOL-USD","p":15,"g":44},{"s":"CASH","p":15,"g":null}]'::jsonb, 43.5, 3, '[{"s":"BTC-USD","v":1240.0},{"s":"ETH-USD","v":930.0},{"s":"SOL-USD","v":465.0},{"s":"CASH","v":465.0}]'::jsonb, 3100),
  (4, '[{"s":"VOO","p":100,"g":4.2}]'::jsonb, 4.2, 1, '[{"s":"VOO","v":180.0}]'::jsonb, 180),
  (5, '[{"s":"NVDA","p":30,"g":95},{"s":"MSFT","p":25,"g":41.7},{"s":"AAPL","p":20,"g":18.3},{"s":"GOOGL","p":15,"g":27.9},{"s":"AMZN","p":10,"g":-3.1}]'::jsonb, 46.5, 8, '[{"s":"NVDA","v":2670.0},{"s":"MSFT","v":2225.0},{"s":"AAPL","v":1780.0},{"s":"GOOGL","v":1335.0},{"s":"AMZN","v":890.0}]'::jsonb, 8900),
  (6, '[{"s":"KO","p":25,"g":31},{"s":"JNJ","p":20,"g":8.4},{"s":"PG","p":20,"g":19.6},{"s":"SCHD","p":25,"g":12.2},{"s":"CASH","p":10,"g":null}]'::jsonb, 18.2, 36, '[{"s":"KO","v":3850.0},{"s":"JNJ","v":3080.0},{"s":"PG","v":3080.0},{"s":"SCHD","v":3850.0},{"s":"CASH","v":1540.0}]'::jsonb, 15400),
  (7, '[{"s":"VOO","p":80,"g":1.2},{"s":"CASH","p":20,"g":null}]'::jsonb, 1.2, 1, '[{"s":"VOO","v":76.0},{"s":"CASH","v":19.0}]'::jsonb, 95),
  (8, '[{"s":"VT","p":40,"g":24.5},{"s":"VEA","p":20,"g":15.1},{"s":"VWO","p":20,"g":6.8},{"s":"CASH","p":20,"g":null}]'::jsonb, 17.7, 19, '[{"s":"VT","v":4480.0},{"s":"VEA","v":2240.0},{"s":"VWO","v":2240.0},{"s":"CASH","v":2240.0}]'::jsonb, 11200),
  (9, '[{"s":"VT","p":60,"g":12.3},{"s":"IVV","p":30,"g":18},{"s":"CASH","p":10,"g":null}]'::jsonb, 14.2, 9, '[{"s":"VT","v":1260.0},{"s":"IVV","v":630.0},{"s":"CASH","v":210.0}]'::jsonb, 2100),
  (10, '[{"s":"BTC-USD","p":35,"g":64},{"s":"ETH-USD","p":15,"g":-8},{"s":"IVV","p":40,"g":17.2},{"s":"CASH","p":10,"g":null}]'::jsonb, 31.2, 6, '[{"s":"BTC-USD","v":1505.0},{"s":"ETH-USD","v":645.0},{"s":"IVV","v":1720.0},{"s":"CASH","v":430.0}]'::jsonb, 4300),
  (11, '[{"s":"KO","p":20,"g":14},{"s":"PEP","p":20,"g":6.5},{"s":"JNJ","p":20,"g":4.1},{"s":"SCHD","p":30,"g":9.9},{"s":"CASH","p":10,"g":null}]'::jsonb, 8.8, 15, '[{"s":"KO","v":1120.0},{"s":"PEP","v":1120.0},{"s":"JNJ","v":1120.0},{"s":"SCHD","v":1680.0},{"s":"CASH","v":560.0}]'::jsonb, 5600),
  (12, '[{"s":"VT","p":70,"g":21.4},{"s":"VWO","p":10,"g":3.2},{"s":"CASH","p":20,"g":null}]'::jsonb, 19.1, 48, '[{"s":"VT","v":6860.0},{"s":"VWO","v":980.0},{"s":"CASH","v":1960.0}]'::jsonb, 9800),
  (13, '[{"s":"PG","p":20,"g":22.1},{"s":"KO","p":15,"g":18},{"s":"JNJ","p":15,"g":2.5},{"s":"PEP","p":15,"g":5},{"s":"WMT","p":15,"g":40.2},{"s":"CASH","p":20,"g":null}]'::jsonb, 17.8, 52, '[{"s":"PG","v":4200.0},{"s":"KO","v":3150.0},{"s":"JNJ","v":3150.0},{"s":"PEP","v":3150.0},{"s":"WMT","v":3150.0},{"s":"CASH","v":4200.0}]'::jsonb, 21000),
  (14, '[{"s":"VOO","p":60,"g":9},{"s":"MELI","p":20,"g":14.5},{"s":"CASH","p":20,"g":null}]'::jsonb, 10.4, 5, '[{"s":"VOO","v":186.0},{"s":"MELI","v":62.0},{"s":"CASH","v":62.0}]'::jsonb, 310),
  (15, '[{"s":"VOO","p":50,"g":7.7},{"s":"KO","p":20,"g":10.1},{"s":"CASH","p":30,"g":null}]'::jsonb, 8.4, 2, '[{"s":"VOO","v":1300.0},{"s":"KO","v":520.0},{"s":"CASH","v":780.0}]'::jsonb, 2600),
  (16, '[{"s":"VOO","p":70,"g":-2.1},{"s":"CASH","p":30,"g":null}]'::jsonb, -2.1, 3, '[{"s":"VOO","v":490.0},{"s":"CASH","v":210.0}]'::jsonb, 700),
  (17, '[{"s":"SPY","p":50,"g":88},{"s":"QQQ","p":20,"g":120},{"s":"GGAL","p":10,"g":35},{"s":"CASH","p":20,"g":null}]'::jsonb, 89.4, 30, '[{"s":"SPY","v":6900.0},{"s":"QQQ","v":2760.0},{"s":"GGAL","v":1380.0},{"s":"CASH","v":2760.0}]'::jsonb, 13800),
  (18, '[{"s":"ITUB","p":25,"g":20},{"s":"PBR","p":10,"g":-6},{"s":"VALE","p":10,"g":-11},{"s":"SCHD","p":35,"g":8.8},{"s":"CASH","p":20,"g":null}]'::jsonb, 8.0, 12, '[{"s":"ITUB","v":1600.0},{"s":"PBR","v":640.0},{"s":"VALE","v":640.0},{"s":"SCHD","v":2240.0},{"s":"CASH","v":1280.0}]'::jsonb, 6400),
  (19, '[{"s":"MELI","p":40,"g":6},{"s":"VOO","p":40,"g":5.5},{"s":"CASH","p":20,"g":null}]'::jsonb, 5.8, 4, '[{"s":"MELI","v":168.0},{"s":"VOO","v":168.0},{"s":"CASH","v":84.0}]'::jsonb, 420),
  (20, '[{"s":"VOO","p":50,"g":26},{"s":"VT","p":30,"g":19},{"s":"CASH","p":20,"g":null}]'::jsonb, 23.4, 27, '[{"s":"VOO","v":3650.0},{"s":"VT","v":2190.0},{"s":"CASH","v":1460.0}]'::jsonb, 7300),
  (21, '[{"s":"VOO","p":60,"g":18},{"s":"BTC-USD","p":8,"g":40},{"s":"CASH","p":32,"g":null}]'::jsonb, 20.6, 11, '[{"s":"VOO","v":2340.0},{"s":"BTC-USD","v":312.0},{"s":"CASH","v":1248.0}]'::jsonb, 3900),
  (22, '[{"s":"VOO","p":40,"g":6},{"s":"CASH","p":60,"g":null}]'::jsonb, 6.0, 7, '[{"s":"VOO","v":352.0},{"s":"CASH","v":528.0}]'::jsonb, 880),
  (23, '[{"s":"VT","p":80,"g":112},{"s":"CASH","p":20,"g":null}]'::jsonb, 112.0, 60, '[{"s":"VT","v":38400.0},{"s":"CASH","v":9600.0}]'::jsonb, 48000),
  (24, '[{"s":"VOO","p":30,"g":2},{"s":"CASH","p":70,"g":null}]'::jsonb, 2.0, 2, '[{"s":"VOO","v":750.0},{"s":"CASH","v":1750.0}]'::jsonb, 2500),
  (25, '[{"s":"ASML","p":20,"g":12},{"s":"TSM","p":20,"g":48},{"s":"MSFT","p":30,"g":33},{"s":"CASH","p":30,"g":null}]'::jsonb, 31.3, 6, '[{"s":"ASML","v":1040.0},{"s":"TSM","v":1040.0},{"s":"MSFT","v":1560.0},{"s":"CASH","v":1560.0}]'::jsonb, 5200),
  (26, '[{"s":"VT","p":50,"g":14},{"s":"VEA","p":20,"g":9},{"s":"CASH","p":30,"g":null}]'::jsonb, 12.6, 10, '[{"s":"VT","v":950.0},{"s":"VEA","v":380.0},{"s":"CASH","v":570.0}]'::jsonb, 1900),
  (27, '[{"s":"CASH","p":100,"g":null}]'::jsonb, null, 0, '[{"s":"CASH","v":0.0}]'::jsonb, 0),
  (28, '[{"s":"VOO","p":50,"g":15},{"s":"CASH","p":50,"g":null}]'::jsonb, 15.0, 8, '[{"s":"VOO","v":1650.0},{"s":"CASH","v":1650.0}]'::jsonb, 3300),
  (29, '[{"s":"JNJ","p":20,"g":6},{"s":"PG","p":20,"g":11},{"s":"KO","p":20,"g":9},{"s":"GLD","p":10,"g":30},{"s":"CASH","p":30,"g":null}]'::jsonb, 11.7, 40, '[{"s":"JNJ","v":6100.0},{"s":"PG","v":6100.0},{"s":"KO","v":6100.0},{"s":"GLD","v":3050.0},{"s":"CASH","v":9150.0}]'::jsonb, 30500),
  (30, '[{"s":"VT","p":70,"g":10.5},{"s":"CASH","p":30,"g":null}]'::jsonb, 10.5, 6, '[{"s":"VT","v":980.0},{"s":"CASH","v":420.0}]'::jsonb, 1400);
insert into public.social_cartera (user_id, pesos, ganancia, racha)
select b.user_id, c.pesos, c.ganancia, c.racha from _bots_cart c join private.bots b on b.n = c.n
on conflict (user_id) do update set pesos = excluded.pesos, ganancia = excluded.ganancia, racha = excluded.racha;
insert into public.social_montos (user_id, montos, total)
select b.user_id, c.montos, c.total from _bots_cart c join private.bots b on b.n = c.n
on conflict (user_id) do update set montos = excluded.montos, total = excluded.total;

-- =====================================================================
-- 6) Amistades entre bots (en las dos direcciones; algunas como "cercano")
-- =====================================================================
insert into public.social_amigos (de, a, nivel)
select x.user_id, y.user_id, f.nivel
from (values
  (1, 2, 'amigo'),
  (1, 4, 'amigo'),
  (1, 6, 'amigo'),
  (1, 8, 'amigo'),
  (1, 12, 'amigo'),
  (1, 15, 'amigo'),
  (1, 24, 'amigo'),
  (1, 29, 'cercano'),
  (2, 8, 'amigo'),
  (2, 23, 'amigo'),
  (2, 24, 'cercano'),
  (2, 26, 'amigo'),
  (3, 5, 'amigo'),
  (3, 9, 'cercano'),
  (3, 26, 'amigo'),
  (3, 27, 'amigo'),
  (3, 29, 'cercano'),
  (3, 30, 'amigo'),
  (4, 10, 'amigo'),
  (4, 12, 'amigo'),
  (4, 15, 'amigo'),
  (4, 16, 'amigo'),
  (4, 18, 'amigo'),
  (4, 27, 'amigo'),
  (5, 7, 'amigo'),
  (5, 15, 'amigo'),
  (5, 16, 'amigo'),
  (5, 19, 'amigo'),
  (5, 21, 'amigo'),
  (5, 23, 'amigo'),
  (6, 12, 'amigo'),
  (6, 13, 'amigo'),
  (6, 16, 'amigo'),
  (6, 21, 'amigo'),
  (6, 22, 'amigo'),
  (6, 26, 'amigo'),
  (6, 27, 'amigo'),
  (6, 28, 'amigo'),
  (7, 8, 'amigo'),
  (7, 12, 'amigo'),
  (7, 14, 'amigo'),
  (7, 18, 'amigo'),
  (7, 25, 'amigo'),
  (7, 29, 'amigo'),
  (8, 12, 'amigo'),
  (8, 14, 'amigo'),
  (8, 16, 'amigo'),
  (8, 20, 'amigo'),
  (8, 23, 'amigo'),
  (8, 26, 'amigo'),
  (9, 11, 'amigo'),
  (9, 13, 'amigo'),
  (9, 16, 'amigo'),
  (9, 17, 'amigo'),
  (9, 19, 'amigo'),
  (9, 26, 'amigo'),
  (10, 14, 'amigo'),
  (10, 15, 'amigo'),
  (10, 16, 'amigo'),
  (10, 21, 'amigo'),
  (10, 29, 'amigo'),
  (11, 12, 'amigo'),
  (11, 13, 'amigo'),
  (11, 16, 'amigo'),
  (11, 21, 'amigo'),
  (11, 29, 'amigo'),
  (12, 13, 'cercano'),
  (12, 17, 'amigo'),
  (12, 20, 'amigo'),
  (12, 21, 'cercano'),
  (12, 29, 'amigo'),
  (12, 30, 'amigo'),
  (13, 16, 'amigo'),
  (13, 23, 'amigo'),
  (13, 27, 'amigo'),
  (13, 28, 'amigo'),
  (13, 29, 'cercano'),
  (14, 15, 'amigo'),
  (14, 17, 'amigo'),
  (15, 19, 'amigo'),
  (15, 28, 'amigo'),
  (15, 30, 'amigo'),
  (16, 17, 'amigo'),
  (16, 18, 'amigo'),
  (16, 25, 'amigo'),
  (16, 26, 'amigo'),
  (16, 28, 'amigo'),
  (17, 19, 'amigo'),
  (17, 24, 'amigo'),
  (17, 27, 'cercano'),
  (18, 20, 'amigo'),
  (18, 22, 'amigo'),
  (18, 28, 'amigo'),
  (18, 30, 'amigo'),
  (19, 22, 'amigo'),
  (20, 21, 'amigo'),
  (20, 22, 'amigo'),
  (20, 24, 'amigo'),
  (20, 26, 'amigo'),
  (20, 29, 'amigo'),
  (20, 30, 'amigo'),
  (21, 24, 'amigo'),
  (22, 24, 'amigo'),
  (22, 25, 'amigo'),
  (23, 24, 'amigo'),
  (23, 25, 'amigo'),
  (23, 28, 'amigo'),
  (24, 27, 'amigo'),
  (24, 29, 'amigo'),
  (25, 29, 'amigo'),
  (25, 30, 'amigo'),
  (27, 29, 'amigo'),
  (27, 30, 'amigo')
) as f(nx, ny, nivel)
join private.bots x on x.n = f.nx join private.bots y on y.n = f.ny
union all
select y.user_id, x.user_id, 'amigo'
from (values
  (1, 2, 'amigo'),
  (1, 4, 'amigo'),
  (1, 6, 'amigo'),
  (1, 8, 'amigo'),
  (1, 12, 'amigo'),
  (1, 15, 'amigo'),
  (1, 24, 'amigo'),
  (1, 29, 'cercano'),
  (2, 8, 'amigo'),
  (2, 23, 'amigo'),
  (2, 24, 'cercano'),
  (2, 26, 'amigo'),
  (3, 5, 'amigo'),
  (3, 9, 'cercano'),
  (3, 26, 'amigo'),
  (3, 27, 'amigo'),
  (3, 29, 'cercano'),
  (3, 30, 'amigo'),
  (4, 10, 'amigo'),
  (4, 12, 'amigo'),
  (4, 15, 'amigo'),
  (4, 16, 'amigo'),
  (4, 18, 'amigo'),
  (4, 27, 'amigo'),
  (5, 7, 'amigo'),
  (5, 15, 'amigo'),
  (5, 16, 'amigo'),
  (5, 19, 'amigo'),
  (5, 21, 'amigo'),
  (5, 23, 'amigo'),
  (6, 12, 'amigo'),
  (6, 13, 'amigo'),
  (6, 16, 'amigo'),
  (6, 21, 'amigo'),
  (6, 22, 'amigo'),
  (6, 26, 'amigo'),
  (6, 27, 'amigo'),
  (6, 28, 'amigo'),
  (7, 8, 'amigo'),
  (7, 12, 'amigo'),
  (7, 14, 'amigo'),
  (7, 18, 'amigo'),
  (7, 25, 'amigo'),
  (7, 29, 'amigo'),
  (8, 12, 'amigo'),
  (8, 14, 'amigo'),
  (8, 16, 'amigo'),
  (8, 20, 'amigo'),
  (8, 23, 'amigo'),
  (8, 26, 'amigo'),
  (9, 11, 'amigo'),
  (9, 13, 'amigo'),
  (9, 16, 'amigo'),
  (9, 17, 'amigo'),
  (9, 19, 'amigo'),
  (9, 26, 'amigo'),
  (10, 14, 'amigo'),
  (10, 15, 'amigo'),
  (10, 16, 'amigo'),
  (10, 21, 'amigo'),
  (10, 29, 'amigo'),
  (11, 12, 'amigo'),
  (11, 13, 'amigo'),
  (11, 16, 'amigo'),
  (11, 21, 'amigo'),
  (11, 29, 'amigo'),
  (12, 13, 'cercano'),
  (12, 17, 'amigo'),
  (12, 20, 'amigo'),
  (12, 21, 'cercano'),
  (12, 29, 'amigo'),
  (12, 30, 'amigo'),
  (13, 16, 'amigo'),
  (13, 23, 'amigo'),
  (13, 27, 'amigo'),
  (13, 28, 'amigo'),
  (13, 29, 'cercano'),
  (14, 15, 'amigo'),
  (14, 17, 'amigo'),
  (15, 19, 'amigo'),
  (15, 28, 'amigo'),
  (15, 30, 'amigo'),
  (16, 17, 'amigo'),
  (16, 18, 'amigo'),
  (16, 25, 'amigo'),
  (16, 26, 'amigo'),
  (16, 28, 'amigo'),
  (17, 19, 'amigo'),
  (17, 24, 'amigo'),
  (17, 27, 'cercano'),
  (18, 20, 'amigo'),
  (18, 22, 'amigo'),
  (18, 28, 'amigo'),
  (18, 30, 'amigo'),
  (19, 22, 'amigo'),
  (20, 21, 'amigo'),
  (20, 22, 'amigo'),
  (20, 24, 'amigo'),
  (20, 26, 'amigo'),
  (20, 29, 'amigo'),
  (20, 30, 'amigo'),
  (21, 24, 'amigo'),
  (22, 24, 'amigo'),
  (22, 25, 'amigo'),
  (23, 24, 'amigo'),
  (23, 25, 'amigo'),
  (23, 28, 'amigo'),
  (24, 27, 'amigo'),
  (24, 29, 'amigo'),
  (25, 29, 'amigo'),
  (25, 30, 'amigo'),
  (27, 29, 'amigo'),
  (27, 30, 'amigo')
) as f(nx, ny, nivel)
join private.bots x on x.n = f.nx join private.bots y on y.n = f.ny
on conflict (de, a) do nothing;

-- =====================================================================
-- 7) Listas de textos para cuando se muevan solos (se reemplazan en cada corrida)
-- =====================================================================
delete from private.bots_textos;
insert into private.bots_textos (tipo, clave, texto, simbolo) values
  ('post', 'general', 'Hoy no hice nada con mi cartera y me siento orgulloso. Antes revisaba el precio cada hora 😅', null),
  ('post', 'general', 'Pregunta para la comunidad: ¿cada cuánto revisan su reparto? Yo estoy probando una vez al mes.', null),
  ('post', 'general', 'Algo que me sirvió: escribir en una línea por qué tengo cada inversión. Cuando el precio se mueve, leo esa línea antes de hacer cualquier cosa.', null),
  ('post', 'general', 'Recordatorio para mí: lo que pasó antes no dice nada seguro del futuro.', null),
  ('post', 'general', 'Mes cerrado ✅ Aporte hecho, gastos anotados y cero decisiones por impulso.', null),
  ('post', 'general', 'Me di cuenta de que mis peores decisiones las tomé leyendo titulares a medianoche. Regla nueva: nada de decidir de noche 🌙', null),
  ('post', 'general', 'Las comisiones parecen poquito, pero en muchos años pesan. Hoy revisé cuánto pago al año por mantener lo que tengo.', null),
  ('post', 'general', 'No sé qué va a pasar con el mercado este mes. Y está bien no saberlo.', null),
  ('post', 'general', 'Cosa que nadie me dijo al empezar: los días aburridos son la mayoría, y eso es bueno.', null),
  ('post', 'general', 'Compartir mi reparto en % aquí me ayudó a ordenarme. Ver la dona me dice si algo se me fue de las manos 🍩', null),
  ('post', 'general', 'Hoy tuve la tentación de mover todo por una noticia. Respiré, cerré la app y fui por un café ☕', null),
  ('post', 'general', '¿Alguien más anota cada compra con la fecha y el motivo? Me está sirviendo mucho releerlo.', null),
  ('post', 'general', 'Diversificar no es tener muchas cosas, es que no dependan todas de lo mismo. Me costó entenderlo.', null),
  ('post', 'general', 'Un año con esta rutina: aporte el mismo día, revisión el domingo y nada más. Menos estrés que antes.', null),
  ('post', 'general', 'Me preguntaron cuánto gano. Prefiero hablar de lo que aprendí: cada persona tiene metas y plazos distintos.', null),
  ('post', 'general', 'Mi regla: si no puedo explicar en dos frases qué hace una empresa, no la tengo.', null),
  ('post', 'general', 'Semana movida en las noticias. Mi plan no cambió porque no lo armé pensando en una semana.', null),
  ('post', 'general', 'Lo que más me ayudó con los nervios fue tener claro para qué es cada plata: emergencias, metas cortas y largo plazo.', null),
  ('post', 'general', 'Hoy aprendí la diferencia entre precio y valor. Que algo esté barato no significa que sea bueno.', null),
  ('post', 'general', '¿Qué es lo que más les costó entender cuando empezaron? A mí, la volatilidad.', null),
  ('post', 'general', 'Este mes me tocó un gasto inesperado y lo pagué con el fondo de emergencia, sin vender nada. Para eso existe 🙌', null),
  ('post', 'general', 'Nadie en esta comunidad sabe qué va a pasar mañana, y me gusta que nadie lo finja 😄', null),
  ('post', 'indices', 'Aporte del mes hecho. Mismo día, mismo monto, sin mirar el precio 😇', '*'),
  ('post', 'indices', 'Un fondo indexado no es emocionante, y justamente por eso me funciona.', 'VOO'),
  ('post', 'indices', 'Revisé mi reparto y quedó casi igual que hace un año. Para mí eso es buena noticia 🧘', '*'),
  ('post', 'indices', 'Lo que más me costó de invertir en índices no fue elegir, fue no tocarlo cuando bajó.', null),
  ('post', 'indices', 'Mi cartera es aburrida: un índice grande y un poco de efectivo. Duermo tranquilo.', 'VOO'),
  ('post', 'indices', 'Hoy cumplo dos años con aporte automático. Ni me acuerdo de que existe, y esa es la idea.', null),
  ('post', 'indices', 'Rebalanceo una vez al año, en la misma fecha. Así no decido según cómo me siento ese día.', 'VT'),
  ('post', 'indices', 'Me preguntaron por qué no elijo empresas sueltas. Porque no tengo tiempo de seguirlas bien, y lo sé.', null),
  ('post', 'indices', 'El mercado bajó esta semana y mi aporte del mes compró un poquito más de lo mismo. Así lo veo yo.', '*'),
  ('post', 'cripto', 'Cripto es una parte chica de lo que tengo. Si mañana vale la mitad, me duele pero no me cambia la vida.', 'BTC-USD'),
  ('post', 'cripto', 'Bitcoin se movió fuerte hoy. Yo no hice nada: lo decidí antes, no en el momento.', 'BTC-USD'),
  ('post', 'cripto', 'Cosa que aprendí: en cripto hay mucho ruido. Si alguien te promete algo, desconfía.', null),
  ('post', 'cripto', 'Silencié todos los canales que hablaban de "la próxima moneda". Mi cabeza lo agradece.', null),
  ('post', 'cripto', 'Ethereum lleva meses en rojo para mí. Lo tengo en una parte que puedo aguantar, así que espero.', 'ETH-USD'),
  ('post', 'cripto', 'Antes miraba el precio de bitcoin 30 veces al día. Ahora una vez a la semana y vivo mejor.', 'BTC-USD'),
  ('post', 'cripto', 'Si no entiendes cómo guardar una cripto de forma segura, primero aprende eso. Me lo enseñó un susto.', null),
  ('post', 'dividendos', 'Llegaron los dividendos del trimestre. Poquito, pero los reinvierto y lo anoto en mi cuaderno 📒', '*'),
  ('post', 'dividendos', 'Ojo con elegir empresas solo por el dividendo alto: a veces es alto porque algo anda mal.', null),
  ('post', 'dividendos', 'Los dividendos no están asegurados. Una empresa puede recortarlos cuando le va mal. Lo aprendí a la mala.', null),
  ('post', 'dividendos', 'Mi estrategia es aburrida: empresas que existen hace décadas y paciencia. No es para todos, a mí me da calma.', '*'),
  ('post', 'dividendos', 'Hoy revisé cuánto de lo que cobro en dividendos se va en impuestos. Conviene saberlo antes de hacer cuentas.', null),
  ('post', 'dividendos', 'Reinvertir los dividendos sin pensarlo mucho es de las cosas que mejor me han servido para no sobrepensar.', null),
  ('post', 'dividendos', 'Mi papá cobraba los dividendos y los gastaba. Yo los reinvierto. Ninguno está mal, son metas distintas.', null),
  ('post', 'tech', 'Leí el último informe de la empresa antes de opinar. Entendí la mitad, pero es mejor que leer solo titulares.', '*'),
  ('post', 'tech', 'Que una empresa de tecnología me guste como usuario no significa que sea buena inversión. Lo separo.', null),
  ('post', 'tech', 'Tengo mucho en tecnología y lo sé. Este año la idea es no agregar más ahí y repartir el aporte en otras cosas.', null),
  ('post', 'tech', 'Las empresas de chips me parecen fascinantes. Estoy leyendo cómo funciona la cadena: quién diseña, quién fabrica y quién hace las máquinas.', 'TSM'),
  ('post', 'tech', 'Una acción me subió mucho y ahora pesa demasiado en mi cartera. No es un tema de suerte, es de reparto.', '*'),
  ('post', 'tech', 'Bajó 5 % hoy y vi mensajes de pánico. La empresa es la misma que ayer.', '*'),
  ('post', 'principiante', 'Hice mi segunda compra. Ya no me temblaron tanto las manos 😅', '*'),
  ('post', 'principiante', 'Todavía no entiendo bien qué es un ETF. ¿Alguien me lo explica como si tuviera 10 años?', null),
  ('post', 'principiante', 'Mi primer mes con números en rojo. Me dijeron que es normal y estoy intentando creerlo 🫠', null),
  ('post', 'principiante', 'Estoy leyendo antes de invertir más. Prefiero ir lento que arrepentirme.', null),
  ('post', 'principiante', 'Me di cuenta de que no sé cuánto gasto al mes. Antes de invertir más, voy a anotar mis gastos un mes entero.', null),
  ('post', 'principiante', 'Pregunta de principiante: ¿ustedes invierten todo de una vez o de a poquito? Yo voy de a poquito.', null),
  ('post', 'principiante', 'Hoy entendí que no tengo que saberlo todo para empezar, pero sí entender lo que compro.', null),
  ('post', 'principiante', 'Le enseñé a mi mamá a anotar sus compras en la app. Ahora compara su dona con la mía 😂', null),
  ('post', 'aprender', 'Concepto del día en simple: interés compuesto = ganar sobre lo que ya ganaste. Necesita tiempo, no magia.', null),
  ('post', 'aprender', 'Concepto del día: volatilidad. Es qué tanto se mueve el precio. Mucha volatilidad no es buena ni mala, es intensa.', null),
  ('post', 'aprender', 'Concepto del día: comisión de administración. Es lo que te cobran cada año por tener un fondo. Mírala siempre.', null),
  ('post', 'aprender', 'Libro que estoy leyendo: «Un paso por delante de Wall Street». Fácil de leer. ¿Qué están leyendo ustedes? 📚', null),
  ('post', 'aprender', 'Resumen de la semana 📚
1) Diversificar es no depender de una sola cosa.
2) El plazo importa más que el día.
3) Si no lo entiendo, no lo compro.', null),
  ('post', 'aprender', 'Diferencia que me costó: una acción es un pedacito de una empresa; un ETF es una canasta con muchas.', null),
  ('post', 'aprender', 'Hoy expliqué qué es la inflación con el precio del pan. Funcionó mejor que cualquier gráfico 🍞', null),
  ('post', 'aprender', 'Concepto del día: horizonte. Es cuánto tiempo puedes dejar la plata sin tocarla. Cambia todo lo demás.', null),
  ('post', 'ahorro', 'Otro mes ahorrando en dólares ✅ Poquito, pero todos los meses.', null),
  ('post', 'ahorro', 'Primero el fondo de emergencia, después lo demás. Lo repito porque a mí me salvó este año.', null),
  ('post', 'ahorro', 'Truco que me sirve: el día que me pagan, lo primero que hago es separar el ahorro. Lo que queda es para gastar.', null),
  ('post', 'ahorro', 'Separé tres bolsillos: emergencias, viaje y largo plazo. Así no se mezclan las ganas con las metas ✈️', null),
  ('post', 'ahorro', 'Lo que voy a usar en menos de dos años no lo invierto. Lo dejo en algo que no se mueva.', null),
  ('post', 'ahorro', 'Este mes ahorré menos de lo que quería. No pasa nada, lo importante es no cortar el hábito.', null),
  ('post', 'ahorro', 'Diciembre es el jefe final del ahorro 🎄 ¿Cómo le hacen ustedes?', null),
  ('historia', 'compre', 'Aporte del mes, puntual ✅', null),
  ('historia', 'compre', 'Compré un poquito más, como cada mes.', null),
  ('historia', 'compre', 'Compra pequeña, plan de siempre.', null),
  ('historia', 'compre', 'Sumé un poco. Sin apuro.', null),
  ('historia', 'compre', 'Aporte hecho y app cerrada 😇', null),
  ('historia', 'compre', 'Otro mes más en la racha 🔥', null),
  ('historia', 'aguanto', 'Ni compro ni vendo: aguanto 🧘', null),
  ('historia', 'aguanto', 'Día movido. Respiro y sigo.', null),
  ('historia', 'aguanto', 'No toco nada hoy.', null),
  ('historia', 'aguanto', 'El plan sigue igual.', null),
  ('historia', 'aguanto', 'Mirando poco, pensando largo.', null),
  ('historia', 'aguanto', 'Si no cambió la razón, no cambio yo.', null),
  ('historia', 'bien', 'Va bien, pero sé que no siempre será así.', null),
  ('historia', 'bien', 'Contenta con el camino, no con el número del día.', null),
  ('historia', 'bien', 'Buen mes. Mismo plan.', null),
  ('historia', 'bien', 'Me alegra, pero no me confío.', null),
  ('historia', 'bien', 'Esto fue paciencia, no magia.', null),
  ('historia', 'mal', 'Hoy dolió un poco 😬 Sigo con el plan.', null),
  ('historia', 'mal', 'Bajó todo. Cierro la app y salgo a caminar.', null),
  ('historia', 'mal', 'Rojo hoy. Respira.', null),
  ('historia', 'mal', 'Compré en el pico. Aprendizaje anotado.', null),
  ('historia', 'mal', 'Día feo. Mañana es otro.', null),
  ('historia', 'vendi', 'Vendí una parte para volver a mi reparto.', null),
  ('historia', 'vendi', 'Vendí porque necesitaba la plata para una meta. Estaba planeado.', null),
  ('historia', 'vendi', 'Ajusté el reparto, nada más.', null),
  ('historia', 'vendi', 'Saqué una parte que ya pesaba demasiado.', null),
  ('comentario', 'apoyo', 'Te entiendo, a mí también me pasó 🫂', null),
  ('comentario', 'apoyo', 'Es normal sentir eso. A mí me ayudó mirar menos seguido.', null),
  ('comentario', 'apoyo', 'Ánimo. Recordar para qué inviertes ayuda mucho.', null),
  ('comentario', 'apoyo', 'Somos varios con esos nervios 😅', null),
  ('comentario', 'apoyo', 'Gracias por contarlo, nos pasa a muchos.', null),
  ('comentario', 'apoyo', 'Tómalo con calma. Un día no define nada.', null),
  ('comentario', 'apoyo', '¿Tienes fondo de emergencia? A mí me tranquilizó mucho.', null),
  ('comentario', 'logro', '¡Felicitaciones! 🎉', null),
  ('comentario', 'logro', '¡Bien ahí! Paso a paso 💪', null),
  ('comentario', 'logro', 'Qué buena noticia, felicitaciones 👏', null),
  ('comentario', 'logro', '¡Eso es constancia! 🙌', null),
  ('comentario', 'logro', 'Me alegra mucho leer esto.', null),
  ('comentario', 'logro', '¡Vamos! El primer paso es el más difícil.', null),
  ('comentario', 'pregunta', 'Buena pregunta. Yo lo hago una vez al mes, cuando aporto.', null),
  ('comentario', 'pregunta', 'Yo también me lo pregunto 🤔', null),
  ('comentario', 'pregunta', 'Depende de cada persona, pero a mí me sirvió ir de a poquito.', null),
  ('comentario', 'pregunta', 'Me sumo a la pregunta, quiero leer las respuestas.', null),
  ('comentario', 'pregunta', 'Yo lo resolví anotando todo y revisando solo los domingos.', null),
  ('comentario', 'pregunta', 'Cada quien tiene plazos distintos, por eso no hay una sola respuesta.', null),
  ('comentario', 'aprender', 'Guardado 🔖', null),
  ('comentario', 'aprender', 'Qué bien explicado, gracias.', null),
  ('comentario', 'aprender', 'Esto me hubiera gustado leerlo antes.', null),
  ('comentario', 'aprender', 'Lo voy a copiar en mis notas 📝', null),
  ('comentario', 'aprender', 'Gracias por compartir, me sirvió 💡', null),
  ('comentario', 'aprender', 'Justo lo que necesitaba entender.', null),
  ('comentario', 'general', 'Totalmente de acuerdo.', null),
  ('comentario', 'general', 'Me identifico mucho con esto.', null),
  ('comentario', 'general', 'Gracias por compartirlo 🙌', null),
  ('comentario', 'general', 'Muy cierto.', null),
  ('comentario', 'general', 'Así lo veo yo también.', null),
  ('comentario', 'general', 'Buen recordatorio 👏', null),
  ('comentario', 'general', 'Jaja me pasa igual 😂', null),
  ('comentario', 'general', 'Qué bueno leer esto hoy.', null),
  ('respuesta_comentario', 'general', '¡Gracias por comentar! 🙌', null),
  ('respuesta_comentario', 'general', 'Tal cual. Gracias por leerlo.', null),
  ('respuesta_comentario', 'general', 'Me alegra que te sirva 😊', null),
  ('respuesta_comentario', 'general', 'Jaja sí, nos pasa a todos 😅', null),
  ('respuesta_comentario', 'general', 'Gracias, ¡ánimo con lo tuyo!', null),
  ('respuesta_comentario', 'general', 'Buena observación 👀', null),
  ('respuesta_comentario', 'general', 'Totalmente. Gracias por sumar.', null),
  ('chat', 'saludo', '¡Hola! ¿Cómo vas? 😊', null),
  ('chat', 'saludo', '¡Hola! Qué bueno verte por acá 👋', null),
  ('chat', 'saludo', 'Holaa, ¿todo bien? ¿Cómo te va con tu cartera?', null),
  ('chat', 'saludo', '¡Buenas! ¿Qué tal tu semana?', null),
  ('chat', 'gracias', '¡De nada! Para eso estamos 🙌', null),
  ('chat', 'gracias', 'A ti 😊', null),
  ('chat', 'gracias', 'Con gusto. Cualquier cosa me escribes.', null),
  ('chat', 'gracias', '¡Nada que agradecer!', null),
  ('chat', 'empezar', 'Yo empecé con muy poquito, lo que no me dolía perder, para aprender cómo se siente.', null),
  ('chat', 'empezar', 'Lo que me sirvió al empezar: primero un fondo de emergencia, después invertir de a poquito.', null),
  ('chat', 'empezar', 'No hay apuro. Ponte una fecha para decidir y mientras tanto lee y anota.', null),
  ('chat', 'empezar', 'Empieza por entender lo que compras. Lo demás se aprende en el camino.', null),
  ('chat', 'miedo', 'Te entiendo, a mí también me dan nervios. Me ayuda mirar menos la app 🫂', null),
  ('chat', 'miedo', 'Es normal. Yo me pregunto: ¿cambió la razón por la que lo compré? Si no, no toco nada.', null),
  ('chat', 'miedo', 'Respira. Un día en rojo no define nada a largo plazo.', null),
  ('chat', 'miedo', 'A mí me tranquiliza recordar para qué es esa plata y cuándo la voy a necesitar.', null),
  ('chat', 'cripto', 'Yo con cripto tengo una regla: solo una parte chica, que pueda perder sin que me cambie la vida.', null),
  ('chat', 'cripto', 'Cripto se mueve mucho. Yo decidí no mirarla todos los días.', null),
  ('chat', 'cripto', 'Ojo con quien prometa cosas en cripto. Yo aprendí a desconfiar.', null),
  ('chat', 'dividendos', 'Los dividendos me gustan, pero no están asegurados: las empresas los pueden recortar.', null),
  ('chat', 'dividendos', 'Yo los reinvierto y los anoto en un cuaderno. Es mi ritual 📒', null),
  ('chat', 'dividendos', 'Los dividendos son lindos, pero miro primero que la empresa esté sana.', null),
  ('chat', 'indices', 'Los fondos indexados son aburridos, y eso me encanta 😄', null),
  ('chat', 'indices', 'Yo aporto todos los meses el mismo día. Así no pienso en el precio.', null),
  ('chat', 'indices', 'Un índice es una canasta con muchas empresas. Para mí fue la forma más simple de empezar.', null),
  ('chat', 'recomendar', 'No te sé decir qué comprar 🙈 Cada caso es distinto. Te cuento lo que hago yo, pero la decisión es tuya.', null),
  ('chat', 'recomendar', 'Uy, eso no lo puedo recomendar. Te diría que leas sobre lo que te interesa y no inviertas lo que vas a necesitar pronto.', null),
  ('chat', 'recomendar', 'No doy recomendaciones de compra, pero te cuento: a mí me sirvió entender bien cada cosa antes de comprarla.', null),
  ('chat', 'ganancia', 'Prefiero no hablar de montos 😅 Lo que sí te digo: lo que más me ha servido es la constancia.', null),
  ('chat', 'ganancia', 'Los números cambian todos los días. Me fijo más en si sigo mi plan.', null),
  ('chat', 'ganancia', 'En mi perfil está el reparto en %. Los montos me los guardo 😉', null),
  ('chat', 'despedida', '¡Chao! Que te vaya bien 👋', null),
  ('chat', 'despedida', '¡Nos vemos! Cuídate 😊', null),
  ('chat', 'despedida', '¡Hablamos! 🙌', null),
  ('chat', 'bot', 'Jaja te cuento la verdad: soy un perfil de prueba de SEED 🤖 Respondo solo con frases guardadas, para que veas cómo funciona el chat.', null),
  ('chat', 'bot', 'Sí, soy un perfil de prueba 🤖 La app me usa para que la comunidad no se vea vacía mientras la pruebas.', null),
  ('chat', 'img', '¡Qué buena imagen! 👀', null),
  ('chat', 'img', 'Uy, se ve muy ordenado 👏', null),
  ('chat', 'img', 'Gracias por compartirla 🙌', null),
  ('chat', 'post', 'Lo leí, ¡qué bueno! Gracias por mandármelo 🙌', null),
  ('chat', 'post', 'Muy buena publicación, la guardé 🔖', null),
  ('chat', 'post', 'Jaja justo pensaba en eso 😂', null),
  ('chat', 'news', 'Gracias por la noticia, la leo con calma 📰', null),
  ('chat', 'news', 'Interesante. Yo trato de no decidir nada por una sola noticia 🤔', null),
  ('chat', 'news', 'Gracias. La leo y te cuento qué pienso.', null),
  ('chat', 'asset', 'La conozco poco. ¿Qué te llamó la atención de esa empresa? 🤔', null),
  ('chat', 'asset', 'Interesante. Yo antes de nada leo qué hace la empresa y cómo gana dinero.', null),
  ('chat', 'asset', 'Gracias por mandarla, la miro con calma 👀', null),
  ('chat', 'pregunta', 'Buena pregunta 🤔 No sé de todo, pero te cuento lo que me ha servido: ir despacio y anotar todo.', null),
  ('chat', 'pregunta', 'Uy, no sé bien. ¿Tú qué piensas?', null),
  ('chat', 'pregunta', 'Me lo pregunto también. Si encuentras una buena respuesta, ¡me cuentas!', null),
  ('chat', 'general', '¡Gracias! Lo miro con calma 👀', null),
  ('chat', 'general', 'Uy, interesante 🤔', null),
  ('chat', 'general', 'Jajaja sí 😂', null),
  ('chat', 'general', 'Qué buen dato, gracias 🙌', null),
  ('chat', 'general', 'Totalmente de acuerdo', null),
  ('chat', 'general', '¿Y tú cómo lo ves?', null),
  ('chat', 'general', 'Me sirvió, gracias 🫂', null),
  ('chat', 'general', 'Anotado 📝', null),
  ('chat', 'saludo_chat', '¡Hola! Gracias por agregarme 😊 ¿Hace cuánto empezaste a invertir?', null),
  ('chat', 'saludo_chat', '¡Hola! Qué bueno tenerte por acá 👋 Cualquier cosa me escribes.', null),
  ('chat', 'saludo_chat', 'Holaa 🙌 ¿Cómo vas con tu cartera?', null),
  ('chat', 'saludo_chat', '¡Hola! Bienvenido/a a la comunidad 🌱 Aquí nadie promete nada, solo compartimos lo que aprendemos.', null);

-- =====================================================================
-- 8) Funciones que mueven a los bots (las llama pg_cron cada 10 minutos).
--    Corren como "postgres" (sin RLS), así que aquí se respetan a mano las mismas reglas de la app:
--    un bot solo toca lo que podría ver (perfil público o amistad) y nunca si hay bloqueo.
--    Los triggers de siempre sí corren: fechas del servidor, filtro de textos y límite por minuto.
-- =====================================================================
create or replace function private.bots_es_bot(x uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from private.bots b where b.user_id = x)
$$;

-- ¿Este bot puede ver lo que publica "dueno"? (público o amigo, y sin bloqueo en ningún sentido)
create or replace function private.bots_puede_ver(bot uuid, dueno uuid) returns boolean
language sql stable set search_path = '' as $$
  select bot = dueno or (
    (exists (select 1 from public.social_perfiles p where p.user_id = dueno and p.publico)
     or exists (select 1 from public.social_amigos f where f.de = dueno and f.a = bot))
    and not private.social_hay_bloqueo(bot, dueno))
$$;

-- Minúsculas y sin tildes, para buscar palabras clave.
create or replace function private.bots_norm(x text) returns text
language sql immutable set search_path = '' as $$
  select lower(translate(coalesce(x, ''), 'ÁÉÍÓÚÜÑÀÈÌÒÙÂÊÎÔÛÇÃÕáéíóúüñàèìòùâêîôûçãõ', 'AEIOUUNAEIOUAEIOUCAOaeiouunaeiouaeioucao'))
$$;

-- Una frase al azar de la lista (si no hay de esa clave, una "general").
create or replace function private.bots_texto(p_tipo text, p_clave text) returns text
language sql volatile set search_path = '' as $$
  select coalesce(
    (select t.texto from private.bots_textos t where t.tipo = p_tipo and t.clave = p_clave order by random() limit 1),
    (select t.texto from private.bots_textos t where t.tipo = p_tipo and t.clave = 'general' order by random() limit 1))
$$;

-- ¿De qué trata una publicación? (para comentar o reaccionar con algo que tenga sentido)
create or replace function private.bots_clave_post(x text) returns text
language sql immutable set search_path = '' as $$
  select case
    when n ~ '(miedo|nervi|asust|rojo|\mperdi|panico|tiembl|preocup|\mme cuesta)' then 'apoyo'
    when n ~ '(\mprimera?\M|cumpl|\mmeta\M|logr|✅)' then 'logro'
    when n ~ '\?' then 'pregunta'
    when n ~ '(aprend|resumen|concepto|libro|\mlei\M|leyendo|expli)' then 'aprender'
    else 'general' end
  from (select private.bots_norm(x) as n) s
$$;

-- ¿Qué le escribió la persona al bot? (palabras clave → tipo de respuesta)
create or replace function private.bots_clave_chat(x text, adj jsonb) returns text
language sql immutable set search_path = '' as $$
  select case
    when n = '' and adj is not null then
      case adj->>'t' when 'img' then 'img' when 'post' then 'post' when 'news' then 'news' when 'asset' then 'asset' else 'general' end
    when n ~ '(\mbot\M|robot|\meres real|\mia\M|inteligencia artificial|automatic|\mfalso\M|\mfalsa\M)' then 'bot'
    when n ~ '(recomiend|recomienda|que (me )?compr|deberia comprar|en que invert|que accion|dame un consejo|\mtips?\M|que hago con)' then 'recomendar'
    when n ~ '(cuanto (ganas|has ganado|ganaste|tienes|invertiste|inviertes)|rentab|cuanta plata|cuanto dinero)' then 'ganancia'
    when n ~ '(miedo|nervi|asust|panico|\mcay|\mbaj|rojo|\mperdi|preocup)' then 'miedo'
    when n ~ '(empez|empiez|comenz|comienz|principiante|\mnuev[oa]\M|\mrecien)' then 'empezar'
    when n ~ '(bitcoin|\mbtc\M|cripto|ethereum|\meth\M|solana)' then 'cripto'
    when n ~ 'dividend' then 'dividendos'
    when n ~ '(\metf|indice|indexad|\mvoo\M|\mspy\M|s&p|sp500|\mvt\M)' then 'indices'
    when n ~ '(gracias|\mgrax\M|thank|te pasaste|genial)' then 'gracias'
    when n ~ '(\mchao\M|\mchau\M|adios|nos vemos|\mbye\M|hasta luego|buenas noches)' then 'despedida'
    when n ~ '(\mhola\M|\mholaa|buenas|\mhey\M|que tal|como estas|como vas|saludos|\mola\M)' then 'saludo'
    when n ~ '\?' then 'pregunta'
    when adj is not null then
      case adj->>'t' when 'img' then 'img' when 'post' then 'post' when 'news' then 'news' when 'asset' then 'asset' else 'general' end
    else 'general' end
  from (select private.bots_norm(x) as n) s
$$;

create or replace function private.bots_respuesta(p_texto text, p_adj jsonb) returns text
language sql volatile set search_path = '' as $$
  select coalesce(private.bots_texto('chat', private.bots_clave_chat(p_texto, p_adj)), '🙂')
$$;

-- Publicar algo de la lista (de su estilo o general), sin repetir lo suyo ni lo que otro publicó hace poco.
create or replace function private.bots_publicar() returns text
language plpgsql set search_path = '' as $$
declare b private.bots; t record; s text;
begin
  select x.* into b from private.bots x
  where not exists (select 1 from public.social_posts p where p.user_id = x.user_id and p.tipo = 'post' and p.creado > now() - interval '8 hours')
  order by random() limit 1;
  if not found then return 'publicar: nadie libre'; end if;
  select x.texto, x.simbolo into t from private.bots_textos x
  where x.tipo = 'post' and x.clave in (b.estilo, 'general')
    and not exists (select 1 from public.social_posts p where p.tipo = 'post' and p.texto = x.texto
                    and (p.user_id = b.user_id or p.creado > now() - interval '4 days'))
  order by random() * (case when x.clave = b.estilo then 0.4 else 1 end) limit 1;
  if not found then return 'publicar: sin textos nuevos para @' || b.usuario; end if;
  s := t.simbolo;
  if s = '*' then
    select e->>'s' into s from jsonb_array_elements(b.cartera) e where e->>'s' <> 'CASH' order by random() limit 1;
  end if;
  insert into public.social_posts (user_id, texto, simbolo) values (b.user_id, t.texto, s);
  return 'publicó @' || b.usuario;
end $$;

-- Subir una historia (movimiento) de algo que tiene en su cartera.
create or replace function private.bots_historia() returns text
language plpgsql set search_path = '' as $$
declare b private.bots; e jsonb; k text; mov jsonb; r float8 := random();
begin
  select x.* into b from private.bots x
  where exists (select 1 from jsonb_array_elements(x.cartera) c where c->>'s' <> 'CASH')
    and not exists (select 1 from public.social_posts p where p.user_id = x.user_id and p.tipo = 'historia' and p.creado > now() - interval '10 hours')
  order by random() limit 1;
  if not found then return 'historia: nadie libre'; end if;
  select c into e from jsonb_array_elements(b.cartera) c where c->>'s' <> 'CASH' order by random() limit 1;
  k := case when r < 0.35 then 'compre' when r < 0.65 then 'aguanto' when r < 0.82 then 'bien' when r < 0.95 then 'mal' else 'vendi' end;
  if k = 'bien' and jsonb_typeof(e->'g') = 'number' and (e->>'g')::numeric < 0 then k := 'aguanto'; end if;
  mov := jsonb_build_object('s', e->>'s', 'k', k);
  if jsonb_typeof(e->'g') = 'number' and random() < 0.7 then
    mov := mov || jsonb_build_object('g', round((e->>'g')::numeric + (random()::numeric - 0.5) * 3, 1));
  end if;
  insert into public.social_posts (user_id, texto, simbolo, tipo, mov)
  values (b.user_id, coalesce(private.bots_texto('historia', k), '🧘'), e->>'s', 'historia', mov);
  return 'historia de @' || b.usuario || ' (' || k || ')';
end $$;

-- Comentar una publicación reciente (a veces prefiere las de personas reales).
create or replace function private.bots_comentar() returns text
language plpgsql set search_path = '' as $$
declare p record; b private.bots; real_primero boolean := random() < 0.4;
begin
  select q.id, q.user_id, q.texto into p
  from public.social_posts q
  where q.tipo = 'post' and q.creado > now() - interval '3 days'
    and (select count(*) from public.social_comentarios c where c.post_id = q.id)
        < (case when private.bots_es_bot(q.user_id) then 7 else 5 end)
    and exists (select 1 from private.bots x where x.user_id <> q.user_id and private.bots_puede_ver(x.user_id, q.user_id)
                and not exists (select 1 from public.social_comentarios c where c.post_id = q.id and c.user_id = x.user_id))
  order by (case when real_primero and not private.bots_es_bot(q.user_id) then 0 else 1 end),
           random() * (1 + extract(epoch from now() - q.creado)::float8 / 43200)
  limit 1;
  if not found then return 'comentar: nada reciente'; end if;
  select x.* into b from private.bots x
  where x.user_id <> p.user_id and private.bots_puede_ver(x.user_id, p.user_id)
    and not exists (select 1 from public.social_comentarios c where c.post_id = p.id and c.user_id = x.user_id)
  order by random() limit 1;
  if not found then return 'comentar: nadie'; end if;
  insert into public.social_comentarios (post_id, user_id, texto)
  values (p.id, b.user_id, private.bots_texto('comentario', private.bots_clave_post(p.texto)));
  return 'comentó @' || b.usuario;
end $$;

-- Reaccionar a una publicación o historia reciente.
create or replace function private.bots_reaccionar() returns text
language plpgsql set search_path = '' as $$
declare p record; b private.bots; e text; real_primero boolean := random() < 0.35;
begin
  select q.id, q.user_id, q.texto into p
  from public.social_posts q
  where ((q.tipo = 'post' and q.creado > now() - interval '3 days') or (q.tipo = 'historia' and q.creado > now() - interval '24 hours'))
    and exists (select 1 from private.bots x where x.user_id <> q.user_id and private.bots_puede_ver(x.user_id, q.user_id)
                and not exists (select 1 from public.social_likes l where l.post_id = q.id and l.user_id = x.user_id))
  order by (case when real_primero and not private.bots_es_bot(q.user_id) then 0 else 1 end),
           random() * (1 + extract(epoch from now() - q.creado)::float8 / 43200)
  limit 1;
  if not found then return 'reaccionar: nada'; end if;
  select x.* into b from private.bots x
  where x.user_id <> p.user_id and private.bots_puede_ver(x.user_id, p.user_id)
    and not exists (select 1 from public.social_likes l where l.post_id = p.id and l.user_id = x.user_id)
  order by random() limit 1;
  if not found then return 'reaccionar: nadie'; end if;
  e := case private.bots_clave_post(p.texto)
         when 'apoyo'    then (array['abrazo','abrazo','abrazo','util','❤️'])[1 + floor(random() * 5)::int]
         when 'aprender' then (array['cerebro','cerebro','util','util','🙌'])[1 + floor(random() * 5)::int]
         when 'logro'    then (array['aplauso','fuego','🙌','util','❤️'])[1 + floor(random() * 5)::int]
         else (array['util','util','util','fuego','aplauso','cerebro','❤️','🙌','😂'])[1 + floor(random() * 9)::int] end;
  insert into public.social_likes (post_id, user_id, emoji) values (p.id, b.user_id, e) on conflict (post_id, user_id) do nothing;
  return 'reaccionó @' || b.usuario || ' ' || e;
end $$;

-- Ver historias (suma al "Visto por").
create or replace function private.bots_ver() returns text
language plpgsql set search_path = '' as $$
declare b private.bots; n int;
begin
  select x.* into b from private.bots x order by random() limit 1;
  if not found then return 'ver: sin bots'; end if;
  insert into public.social_vistas (post_id, user_id)
  select q.id, b.user_id from public.social_posts q
  where q.tipo = 'historia' and q.creado > now() - interval '24 hours' and q.user_id <> b.user_id
    and private.bots_puede_ver(b.user_id, q.user_id)
    and not exists (select 1 from public.social_vistas v where v.post_id = q.id and v.user_id = b.user_id)
  order by random() limit 8
  on conflict (post_id, user_id) do nothing;
  get diagnostics n = row_count;
  return '@' || b.usuario || ' vio ' || n || ' historias';
end $$;

-- Una acción al azar, con pesos: reaccionar es lo más común y publicar lo menos.
create or replace function private.bots_accion() returns text
language plpgsql set search_path = '' as $$
declare r float8 := random();
begin
  if r < 0.12 then return private.bots_publicar();
  elsif r < 0.27 then return private.bots_historia();
  elsif r < 0.52 then return private.bots_comentar();
  elsif r < 0.88 then return private.bots_reaccionar();
  else return private.bots_ver();
  end if;
end $$;

-- La vuelta de cada 10 minutos. Cada parte va protegida: si una falla, las demás siguen.
create or replace function private.bots_tick() returns text
language plpgsql set search_path = '' as $$
declare x record; hechos text[] := '{}'; n int; i int;
begin
  if not exists (select 1 from private.bots) then return 'sin bots'; end if;

  -- a) Aceptar las solicitudes que personas reales mandaron a bots.
  n := 0;
  for x in select s.de, s.a from public.social_solicitudes s
           where private.bots_es_bot(s.a) and not private.bots_es_bot(s.de)
           order by s.creado limit 50 loop
    begin
      delete from public.social_solicitudes where (de = x.de and a = x.a) or (de = x.a and a = x.de);
      if not private.social_hay_bloqueo(x.de, x.a) then
        insert into public.social_amigos (de, a) values (x.a, x.de), (x.de, x.a) on conflict (de, a) do nothing;
        n := n + 1;
      end if;
    exception when others then hechos := array_append(hechos, 'error aceptando: ' || sqlerrm);
    end;
  end loop;
  if n > 0 then hechos := array_append(hechos, 'aceptó ' || n || ' solicitudes'); end if;

  -- b) Responder los mensajes de personas reales (una respuesta por conversación, solo si siguen siendo amigos).
  n := 0;
  for x in select distinct on (m.de, m.a) m.de, m.a, m.texto, m.adjunto
           from public.social_mensajes m
           where m.leido is null and private.bots_es_bot(m.a) and not private.bots_es_bot(m.de)
           order by m.de, m.a, m.creado desc limit 40 loop
    begin
      update public.social_mensajes set leido = now() where de = x.de and a = x.a and leido is null;
      if exists (select 1 from public.social_amigos f where f.de = x.a and f.a = x.de)
         and not private.social_hay_bloqueo(x.de, x.a) then
        insert into public.social_mensajes (de, a, texto) values (x.a, x.de, private.bots_respuesta(x.texto, x.adjunto));
        n := n + 1;
      end if;
    exception when others then hechos := array_append(hechos, 'error respondiendo: ' || sqlerrm);
    end;
  end loop;
  if n > 0 then hechos := array_append(hechos, 'respondió ' || n || ' chats'); end if;

  -- c) Bienvenida: a cada persona real con perfil de Comunidad, 5 bots le mandan solicitud de amistad (una sola vez).
  for x in select p.user_id from public.social_perfiles p
           where not private.bots_es_bot(p.user_id)
             and not exists (select 1 from private.bots_saludados s where s.user_id = p.user_id)
           limit 20 loop
    begin
      insert into public.social_solicitudes (de, a)
      select b.user_id, x.user_id from private.bots b
      where not private.social_hay_bloqueo(b.user_id, x.user_id)
        and not exists (select 1 from public.social_amigos f where f.de = b.user_id and f.a = x.user_id)
        and not exists (select 1 from public.social_solicitudes s
                        where (s.de = b.user_id and s.a = x.user_id) or (s.de = x.user_id and s.a = b.user_id))
      order by random() limit 5
      on conflict (de, a) do nothing;
      insert into private.bots_saludados (user_id) values (x.user_id) on conflict (user_id) do nothing;
      hechos := array_append(hechos, 'bienvenida a una persona nueva');
    exception when others then hechos := array_append(hechos, 'error en bienvenida: ' || sqlerrm);
    end;
  end loop;

  -- d) Primer mensaje de un bot a un amigo real con el que nunca ha hablado (máx. 2 por vuelta).
  for x in select f.de as bot, f.a as persona from public.social_amigos f
           where private.bots_es_bot(f.de) and not private.bots_es_bot(f.a)
             and not exists (select 1 from public.social_mensajes m where (m.de = f.de and m.a = f.a) or (m.de = f.a and m.a = f.de))
             and not private.social_hay_bloqueo(f.de, f.a)
           order by random() limit 2 loop
    begin
      insert into public.social_mensajes (de, a, texto) values (x.bot, x.persona, private.bots_texto('chat', 'saludo_chat'));
      hechos := array_append(hechos, 'saludo por chat');
    exception when others then hechos := array_append(hechos, 'error saludando: ' || sqlerrm);
    end;
  end loop;

  -- e) El bot contesta (con @mención) cuando una persona real comenta en su publicación o historia (máx. 3 por vuelta).
  for x in select z.post_id, z.bot, z.usuario from (
             select distinct on (c.post_id) c.post_id, q.user_id as bot, pf.usuario, c.creado
             from public.social_comentarios c
             join public.social_posts q on q.id = c.post_id
             join public.social_perfiles pf on pf.user_id = c.user_id
             where c.creado > now() - interval '1 day'
               and private.bots_es_bot(q.user_id) and not private.bots_es_bot(c.user_id)
               and not exists (select 1 from public.social_comentarios r
                               where r.post_id = c.post_id and r.user_id = q.user_id and r.creado > c.creado)
               and not private.social_hay_bloqueo(c.user_id, q.user_id)
             order by c.post_id, c.creado desc) z
           order by z.creado limit 3 loop
    begin
      insert into public.social_comentarios (post_id, user_id, texto)
      values (x.post_id, x.bot, left('@' || x.usuario || ' ' || private.bots_texto('respuesta_comentario', 'general'), 300));
      hechos := array_append(hechos, 'contestó un comentario');
    exception when others then hechos := array_append(hechos, 'error contestando: ' || sqlerrm);
    end;
  end loop;

  -- f) De 1 a 3 acciones al azar (publicar, historia, comentar, reaccionar, ver historias).
  for i in 1 .. (1 + floor(random() * 3)::int) loop
    begin
      hechos := array_append(hechos, private.bots_accion());
    exception when others then hechos := array_append(hechos, 'error: ' || sqlerrm);
    end;
  end loop;

  -- g) Limpieza: historias de bots de hace más de 7 días.
  delete from public.social_posts p where p.tipo = 'historia' and p.creado < now() - interval '7 days' and private.bots_es_bot(p.user_id);

  -- h) Grupos: solo si ya se corrió supabase/grupos-bots.sql (si no existe la función, se salta sin error).
  if to_regprocedure('private.bots_grupos_tick()') is not null then
    declare r text; begin
      execute 'select private.bots_grupos_tick()' into r;
      if coalesce(r, '') <> '' then hechos := array_append(hechos, r); end if;
    exception when others then hechos := array_append(hechos, 'error en grupos: ' || sqlerrm);
    end;
  end if;

  return array_to_string(hechos, ' · ');
end $$;

revoke all on function private.bots_es_bot(uuid), private.bots_puede_ver(uuid, uuid), private.bots_norm(text),
  private.bots_texto(text, text), private.bots_clave_post(text), private.bots_clave_chat(text, jsonb),
  private.bots_respuesta(text, jsonb), private.bots_publicar(), private.bots_historia(), private.bots_comentar(),
  private.bots_reaccionar(), private.bots_ver(), private.bots_accion(), private.bots_tick() from public, anon, authenticated;

-- =====================================================================
-- 9) Contenido de los últimos 10 días
-- =====================================================================
-- Las fechas normalmente las pone el servidor (trigger "sellar") y hay un límite por minuto (trigger "limite").
-- Solo durante esta carga se apagan esos dos triggers en estas 4 tablas, para poder poner fechas pasadas.
-- Se vuelven a encender al final de esta misma sección (y si algo falla, la transacción deshace todo, también esto).
-- El filtro de textos ("filtro") sigue encendido: todo lo que se carga pasa por él.
alter table public.social_posts       disable trigger sellar, disable trigger limite;
alter table public.social_comentarios disable trigger sellar, disable trigger limite;
alter table public.social_likes       disable trigger sellar;
alter table public.social_vistas      disable trigger sellar;
create temp table _bots_posts (i int primary key, n int, texto text, simbolo text, mov jsonb, mins int) on commit drop;
insert into _bots_posts values
  (0, 1, 'Compré Nvidia en 2023 sin saber mucho. Hoy va +310 %, pero aprendí que fue más suerte que análisis: ya es el 25 % de mi cartera y eso me preocupa.', 'NVDA', '{"s":"NVDA","k":"bien","g":310.4}'::jsonb, 300),
  (1, 2, 'Llevo 2 años metiendo lo mismo cada mes en el S&P 500. Lo que más me sirvió fue no mirar el precio todos los días.', 'VOO', null::jsonb, 1200),
  (2, 3, 'El día que Ethereum bajó 12 % no vendí. Me recordé por qué lo compré y que solo es el 30 % de lo que tengo.', 'ETH-USD', '{"s":"ETH-USD","k":"aguanto","g":-12.4}'::jsonb, 1800),
  (3, 5, 'Leí el último informe de Microsoft: la nube creció de nuevo. Lo anoté en mis notas antes de decidir nada.', 'MSFT', null::jsonb, 3000),
  (4, 1, 'Consejo que me dieron y me sirvió: primero un fondo de emergencia, después invertir.', null, null::jsonb, 4800),
  (5, 7, 'Hoy hice mi primera compra: 20 dólares en VOO. Me temblaban las manos 😅 Sé que puede bajar, por eso empecé con lo que no necesito este mes.', 'VOO', '{"s":"VOO","k":"compre"}'::jsonb, 180),
  (6, 6, 'Cobré los dividendos del trimestre de Coca-Cola y Johnson & Johnson. Poquito, pero llega solo. Los reinvierto y anoto todo en mi cuaderno, como hace 30 años.', 'KO', null::jsonb, 540),
  (7, 9, 'Resumen de lo que aprendí este mes 📚
1) Un ETF es una canasta con muchas empresas.
2) Las comisiones pequeñas pesan mucho en 20 años.
3) Si no entiendo algo, no lo compro.', null, null::jsonb, 840),
  (8, 10, 'Bitcoin se movió 8 % en un día y yo… nada. Aprendí a no abrir la app en esos días. Lo que tengo en cripto es una parte chica de todo.', 'BTC-USD', '{"s":"BTC-USD","k":"aguanto","g":64}'::jsonb, 1560),
  (9, 12, 'En España también se puede ir poco a poco con fondos indexados. Llevo 4 años aportando cada mes y lo que más me ha costado no es elegir, es no tocarlo.', 'VT', null::jsonb, 2160),
  (10, 13, 'Me preguntaron por qué tengo empresas aburridas. Porque duermo bien 😴 Ojo: los dividendos no son seguros, las empresas también los recortan.', 'PG', null::jsonb, 2640),
  (11, 16, '¿A alguien más le da miedo ver números en rojo? Tengo 3 meses invirtiendo y cada caída me deja pensando todo el día.', null, null::jsonb, 360),
  (12, 20, 'Para mis estudiantes (y para quien le sirva), 3 preguntas antes de invertir:
¿Tengo deudas caras?
¿Tengo ahorro para emergencias?
¿Entiendo lo que voy a comprar?', null, null::jsonb, 3600),
  (13, 21, 'Hace dos años metí casi todo en una cripto que según un video "iba a explotar". Perdí el 70 %. Hoy cripto es menos del 10 % de lo que tengo y no sigo a nadie que prometa nada.', null, null::jsonb, 4200),
  (14, 22, 'Mi meta de este año: ahorrar en dólares todos los meses aunque sea poquito. Llevo 11 de 12 ✅ Falta diciembre, el mes más difícil 🎄', null, null::jsonb, 720),
  (15, 8, 'Revisé mi reparto: 60 % mundo desarrollado, 20 % emergentes, 20 % efectivo. Lo hago una vez al año, no más.', 'VEA', null::jsonb, 5400),
  (16, 14, 'Estudiante y con 500 pesos mexicanos al mes. No es mucho, pero para mí lo importante es el hábito.', null, null::jsonb, 1080),
  (17, 11, 'Mi papá decía: "no pongas todos los huevos en la misma canasta". Recién ahora entiendo que hablaba de diversificar 🥚🧺', null, null::jsonb, 6000),
  (18, 25, 'Leí el informe de ASML y entendí la mitad 😂 Lo que me quedó claro: hacen las máquinas con las que se fabrican los chips.', 'ASML', null::jsonb, 2880),
  (19, 24, 'Primer paso cumplido: fondo de emergencia de 3 meses ✅ Tardé un año y medio. Ahora sí empiezo a invertir, despacio.', null, null::jsonb, 1320),
  (20, 17, 'Diez años invirtiendo y lo que más me sirvió fue no vender en los pánicos. Lo digo con todos los nervios que pasé, no es fácil.', 'SPY', null::jsonb, 7800),
  (21, 18, 'Dividendos de Itaú este mes. Petrobras la tengo pero es poquito: depende mucho del petróleo y del gobierno.', 'ITUB', null::jsonb, 4500),
  (22, 23, 'Llevo 15 años aportando lo mismo cada mes. No soy experto en nada. Solo constante.', 'VT', null::jsonb, 9600),
  (23, 26, 'Pregunta honesta: ¿ustedes revisan su cartera todos los días? Yo estoy intentando hacerlo solo los domingos.', null, null::jsonb, 240),
  (24, 27, 'Tengo ahorros guardados y no me animo a invertirlos. Leo y leo y me paralizo. ¿Cómo empezaron ustedes?', null, null::jsonb, 120),
  (25, 28, 'Separé dos cuentas: una para viajar y otra que no toco. Así no me tienta sacar lo invertido para un pasaje ✈️', null, null::jsonb, 3300),
  (26, 29, 'A mis 61, mi prioridad es que lo que tengo no se mueva tanto. Lo hablé con un asesor antes de cambiar nada.', 'JNJ', null::jsonb, 10800),
  (27, 30, 'Conceptos que me costaron, en simple:
• Interés compuesto: ganas sobre lo que ya ganaste.
• Volatilidad: qué tanto se mueve el precio.
• Comisión: lo que te cobran por comprar o por mantener.', null, null::jsonb, 1680),
  (28, 15, 'Mi nieta me enseñó a usar esta app. Llevo 2 meses anotando todo. Me gusta ver el reparto en la dona 🍩', null, null::jsonb, 2400),
  (29, 19, 'Compré mi primera acción de Mercado Libre. La uso todos los días y quise entender cómo gana dinero la empresa antes de comprar.', 'MELI', '{"s":"MELI","k":"compre"}'::jsonb, 480),
  (30, 4, 'Abrí mi cuenta en el bróker. Mañana anoto mi primera compra 🙈', null, null::jsonb, 60),
  (31, 3, 'Cripto: si no lo puedes perder, no lo metas. Lo repito para mí misma 😅', 'BTC-USD', null::jsonb, 6600),
  (32, 5, 'Nvidia bajó 5 % hoy y vi veinte mensajes de pánico. Para mí nada cambió en la empresa desde ayer.', 'NVDA', null::jsonb, 900),
  (33, 9, 'Libro que me cambió la forma de ver el dinero: «El hombre más rico de Babilonia». Corto y fácil. ¿Recomendaciones?', null, null::jsonb, 7200),
  (34, 20, 'Hoy en clase usamos el simulador de la app con 10 años de aportes. Las caras de sorpresa con el interés compuesto 😄 (es lo que pasó antes, no una promesa).', null, null::jsonb, 1560),
  (35, 12, 'Recordatorio para mí: lo que pasó antes no dice nada seguro del futuro. Por eso reparto en muchas empresas.', null, null::jsonb, 12180),
  (36, 6, 'Hoy cumplo 3 años sin vender nada por miedo. Mi esposa dice que soy terco. Yo digo que soy constante 😄', null, null::jsonb, 12900),
  (37, 28, 'Alguien me preguntó si invierto lo de los viajes. No: lo que voy a usar en menos de 2 años no lo invierto.', null, null::jsonb, 13800),
  (100, 1, 'Leí el último informe de la empresa antes de opinar. Entendí la mitad, pero es mejor que leer solo titulares.', 'VOO', null::jsonb, 10619),
  (101, 2, 'Me preguntaron por qué no elijo empresas sueltas. Porque no tengo tiempo de seguirlas bien, y lo sé.', null, null::jsonb, 6032),
  (102, 3, 'Ethereum lleva meses en rojo para mí. Lo tengo en una parte que puedo aguantar, así que espero.', 'ETH-USD', null::jsonb, 6217),
  (103, 4, 'Me di cuenta de que no sé cuánto gasto al mes. Antes de invertir más, voy a anotar mis gastos un mes entero.', null, null::jsonb, 12626),
  (104, 5, 'Tengo mucho en tecnología y lo sé. Este año la idea es no agregar más ahí y repartir el aporte en otras cosas.', null, null::jsonb, 9021),
  (105, 6, 'Reinvertir los dividendos sin pensarlo mucho es de las cosas que mejor me han servido para no sobrepensar.', null, null::jsonb, 2912),
  (106, 7, 'Hice mi segunda compra. Ya no me temblaron tanto las manos 😅', 'VOO', null::jsonb, 6348),
  (107, 8, 'Un fondo indexado no es emocionante, y justamente por eso me funciona.', 'VOO', null::jsonb, 9530),
  (108, 9, 'Concepto del día: horizonte. Es cuánto tiempo puedes dejar la plata sin tocarla. Cambia todo lo demás.', null, null::jsonb, 4631),
  (109, 10, 'Silencié todos los canales que hablaban de "la próxima moneda". Mi cabeza lo agradece.', null, null::jsonb, 10384),
  (110, 11, 'Hoy revisé cuánto de lo que cobro en dividendos se va en impuestos. Conviene saberlo antes de hacer cuentas.', null, null::jsonb, 766),
  (111, 12, 'Rebalanceo una vez al año, en la misma fecha. Así no decido según cómo me siento ese día.', 'VT', null::jsonb, 7488),
  (112, 13, 'Ojo con elegir empresas solo por el dividendo alto: a veces es alto porque algo anda mal.', null, null::jsonb, 13315),
  (113, 14, 'Estoy leyendo antes de invertir más. Prefiero ir lento que arrepentirme.', null, null::jsonb, 7392),
  (114, 15, 'Hoy entendí que no tengo que saberlo todo para empezar, pero sí entender lo que compro.', null, null::jsonb, 10596),
  (115, 16, 'Mi primer mes con números en rojo. Me dijeron que es normal y estoy intentando creerlo 🫠', null, null::jsonb, 9112),
  (116, 17, 'El mercado bajó esta semana y mi aporte del mes compró un poquito más de lo mismo. Así lo veo yo.', 'QQQ', null::jsonb, 11236),
  (117, 18, 'Mi estrategia es aburrida: empresas que existen hace décadas y paciencia. No es para todos, a mí me da calma.', 'PBR', null::jsonb, 6292),
  (118, 19, 'Hoy expliqué qué es la inflación con el precio del pan. Funcionó mejor que cualquier gráfico 🍞', null, null::jsonb, 12455),
  (119, 20, 'Resumen de la semana 📚
1) Diversificar es no depender de una sola cosa.
2) El plazo importa más que el día.
3) Si no lo entiendo, no lo compro.', null, null::jsonb, 11797),
  (120, 21, 'Cosa que aprendí: en cripto hay mucho ruido. Si alguien te promete algo, desconfía.', null, null::jsonb, 3685),
  (121, 22, 'Primero el fondo de emergencia, después lo demás. Lo repito porque a mí me salvó este año.', null, null::jsonb, 8515),
  (122, 23, 'Revisé mi reparto y quedó casi igual que hace un año. Para mí eso es buena noticia 🧘', 'VT', null::jsonb, 10220),
  (123, 24, 'Lo que voy a usar en menos de dos años no lo invierto. Lo dejo en algo que no se mueva.', null, null::jsonb, 1616),
  (124, 25, 'Que una empresa de tecnología me guste como usuario no significa que sea buena inversión. Lo separo.', null, null::jsonb, 3985),
  (125, 26, 'Hoy cumplo dos años con aporte automático. Ni me acuerdo de que existe, y esa es la idea.', null, null::jsonb, 2350),
  (126, 27, 'Todavía no entiendo bien qué es un ETF. ¿Alguien me lo explica como si tuviera 10 años?', null, null::jsonb, 7543),
  (127, 28, 'Otro mes ahorrando en dólares ✅ Poquito, pero todos los meses.', null, null::jsonb, 9657),
  (128, 29, 'Mi papá cobraba los dividendos y los gastaba. Yo los reinvierto. Ninguno está mal, son metas distintas.', null, null::jsonb, 6186),
  (129, 30, 'Diferencia que me costó: una acción es un pedacito de una empresa; un ETF es una canasta con muchas.', null, null::jsonb, 2172);
insert into public.social_posts (user_id, texto, simbolo, tipo, mov, creado)
select b.user_id, s.texto, s.simbolo, 'post', s.mov, now() - make_interval(mins => s.mins)
from _bots_posts s join private.bots b on b.n = s.n
where not exists (select 1 from public.social_posts p where p.user_id = b.user_id and p.tipo = 'post' and p.texto = s.texto)
order by s.mins desc;
-- número de publicación de la lista → id real en la base
create temp table _bots_pid on commit drop as
select s.i, (select p.id from public.social_posts p where p.user_id = b.user_id and p.tipo = 'post' and p.texto = s.texto order by p.id limit 1) as id
from _bots_posts s join private.bots b on b.n = s.n;
create temp table _bots_com (pi int, n int, texto text, mins int) on commit drop;
insert into _bots_com values
  (0, 2, 'Me pasó igual con Apple. Repartir me dejó dormir tranquilo.', 240),
  (0, 3, '¿Y vas a vender una parte o solo dejar de comprar?', 180),
  (0, 5, 'Lo de reconocer la suerte es muy honesto 👏', 90),
  (1, 5, 'Lo de no mirar el precio a diario es clave.', 960),
  (1, 23, 'Así llevo 15 años. Aburrido y tranquilo.', 720),
  (2, 1, 'Bien ahí. Eso es lo más difícil.', 1440),
  (2, 10, 'Me identifico 100 %. Esos días no abro nada.', 1260),
  (3, 25, '¿Dónde lees los informes? ¿En la página de la empresa?', 2700),
  (3, 5, '@gabi_tech sí, en la sección de inversionistas. Al principio no entendía nada 😂', 2640),
  (5, 9, '¡Felicitaciones por dar el paso! Lo de empezar con lo que no necesitas es muy sabio 🌱', 156),
  (5, 20, 'Así se empieza. Anota por qué lo compraste, te va a servir el día que baje.', 132),
  (5, 16, 'Yo también tiemblo cada vez 😅 Te entiendo.', 108),
  (5, 15, '¡Bienvenida! Yo empecé hace dos meses a mis 68.', 84),
  (6, 11, '¡Qué lindo lo del cuaderno! Yo uso una hoja de cálculo pero es lo mismo.', 480),
  (6, 29, 'Igual que yo. Reinvertir sin pensarlo mucho.', 360),
  (7, 30, 'El punto 3 debería estar en todas partes.', 720),
  (7, 7, 'Gracias, Cami. El punto 2 no lo sabía 🙏', 660),
  (7, 26, 'Guardado 🔖', 540),
  (8, 21, 'Ojalá lo hubiera aprendido antes 😅', 1440),
  (8, 3, 'Eso: una parte chica y no mirar.', 1320),
  (9, 8, 'Lo de no tocarlo es lo más difícil, totalmente.', 1980),
  (9, 23, 'Paciencia, Pablo. Los primeros años son los más raros.', 1560),
  (10, 6, 'Bien dicho lo de los recortes. Me pasó con una empresa en 2020.', 2340),
  (11, 20, 'Es normal, Fer. A mí me ayudó mirar menos y recordar para qué estoy invirtiendo.', 330),
  (11, 7, 'Somos dos 🫂', 312),
  (11, 17, 'Diez años y todavía me pasa. Con el tiempo pesa menos.', 270),
  (11, 24, '¿Tienes fondo de emergencia? A mí me tranquilizó mucho.', 228),
  (12, 9, 'Las voy a usar con mi hermana, gracias profe.', 3240),
  (12, 14, 'La primera me dolió 😬 Estoy pagando la tarjeta primero.', 3060),
  (13, 10, 'Gracias por contarlo. Sirve más que mil videos.', 3960),
  (13, 3, 'Te admiro por compartirlo.', 3720),
  (14, 28, '¡Vamos que falta poco! 💪', 600),
  (14, 12, 'Diciembre es el jefe final 😂', 540),
  (16, 19, 'Igual yo. El hábito primero 🙌', 900),
  (16, 2, 'Así empecé. Lo pequeño suma.', 720),
  (17, 13, 'Tu papá sabía 😄', 5520),
  (18, 5, 'Jaja la mitad ya es mucho. Yo entendí un tercio la primera vez.', 2640),
  (19, 20, '¡Eso es lo más importante! Felicitaciones, Karen.', 1260),
  (19, 15, 'Qué bonito ejemplo para tus hijos.', 1140),
  (19, 16, 'Yo estoy en eso, me falta un mes 💪', 1020),
  (20, 1, 'Gracias por la honestidad sobre los nervios.', 7200),
  (22, 12, 'Ídolo, José Manuel 🙌', 8880),
  (22, 8, 'La constancia no sale en las noticias, pero es lo que más pesa.', 8400),
  (23, 2, 'Una vez al mes, cuando hago el aporte. Nada más.', 204),
  (23, 8, 'Una vez al año 😅', 180),
  (23, 16, 'Todos los días… estoy intentando dejarlo.', 132),
  (24, 9, 'Yo empecé con muy poquito, lo que no me dolía perder, solo para aprender cómo se siente.', 102),
  (24, 22, 'Te entiendo. A mí me ayudó primero tener ahorro para emergencias.', 84),
  (24, 20, 'No hay apuro. Leer está bien; ponte una fecha para decidir y que no sea eterno 😉', 60),
  (25, 22, '¡Idea robada! 😂', 2940),
  (27, 7, 'Lo de volatilidad nunca lo había entendido así. Gracias Clara.', 1500),
  (27, 4, 'Lo voy a copiar en mis notas.', 1380),
  (28, 24, '¡Qué lindo, Inés! Saludos a su nieta.', 2160),
  (28, 6, 'Bienvenida al club de los que anotamos todo 📒', 2040),
  (29, 5, 'Me gusta que primero quisiste entender la empresa.', 360),
  (29, 14, 'También la tengo, poquito.', 300),
  (32, 1, 'Exacto. Ayer era la misma empresa.', 780),
  (32, 16, 'Esto me ayudó hoy, gracias.', 660),
  (33, 30, '«Padre rico, padre pobre» es fácil también, aunque no estoy de acuerdo con todo.', 6600),
  (33, 11, 'El de Babilonia se lo regalé a mi hijo.', 5400),
  (34, 9, '¡Qué buena clase! Me hubiera encantado tenerla en el colegio.', 1380),
  (36, 29, 'Terco y constante, como yo 😄', 11700),
  (100, 4, 'Lo voy a copiar en mis notas 📝', 10340),
  (100, 11, 'Justo lo que necesitaba entender.', 10431),
  (101, 28, 'Gracias por compartirlo 🙌', 5845),
  (102, 9, 'Te entiendo, a mí también me pasó 🫂', 5924),
  (102, 12, 'Somos varios con esos nervios 😅', 5980),
  (103, 24, 'Buen recordatorio 👏', 12580),
  (103, 14, 'Totalmente de acuerdo.', 12414),
  (103, 23, 'Qué bueno leer esto hoy.', 12065),
  (104, 16, 'Me identifico mucho con esto.', 8961),
  (105, 30, 'Así lo veo yo también.', 2816),
  (105, 26, 'Buen recordatorio 👏', 2851),
  (106, 21, 'Totalmente de acuerdo.', 6112),
  (106, 19, 'Buen recordatorio 👏', 5968),
  (107, 26, 'Muy cierto.', 9363),
  (107, 11, 'Me identifico mucho con esto.', 9499),
  (107, 2, 'Jaja me pasa igual 😂', 9014),
  (108, 13, 'Justo lo que necesitaba entender.', 4288),
  (108, 5, 'Esto me hubiera gustado leerlo antes.', 4358),
  (108, 4, 'Guardado 🔖', 3889),
  (109, 13, 'Muy cierto.', 10071),
  (110, 7, 'Qué bueno leer esto hoy.', 719),
  (111, 30, 'Totalmente de acuerdo.', 7308),
  (112, 25, 'Así lo veo yo también.', 12977),
  (112, 21, 'Totalmente de acuerdo.', 12710),
  (113, 16, 'Justo lo que necesitaba entender.', 7142),
  (113, 24, 'Esto me hubiera gustado leerlo antes.', 6718),
  (114, 19, 'Muy cierto.', 10574),
  (114, 20, 'Qué bueno leer esto hoy.', 10058),
  (115, 25, 'Te entiendo, a mí también me pasó 🫂', 9046),
  (115, 1, 'Gracias por contarlo, nos pasa a muchos.', 8724),
  (116, 11, 'Me identifico mucho con esto.', 11051),
  (116, 18, 'Así lo veo yo también.', 10661),
  (117, 8, 'Totalmente de acuerdo.', 6121),
  (117, 2, 'Muy cierto.', 6033),
  (117, 13, 'Qué bueno leer esto hoy.', 5759),
  (118, 11, 'Gracias por compartir, me sirvió 💡', 12246),
  (118, 12, 'Qué bien explicado, gracias.', 12195),
  (118, 7, 'Esto me hubiera gustado leerlo antes.', 12231),
  (119, 21, 'Guardado 🔖', 11543),
  (119, 27, 'Justo lo que necesitaba entender.', 11619),
  (120, 6, 'Gracias por compartir, me sirvió 💡', 3489),
  (120, 18, 'Qué bien explicado, gracias.', 3020),
  (121, 30, 'Muy cierto.', 8300),
  (121, 9, 'Gracias por compartirlo 🙌', 8249),
  (122, 29, 'Gracias por compartirlo 🙌', 10015),
  (122, 18, 'Qué bueno leer esto hoy.', 9861),
  (122, 9, 'Jaja me pasa igual 😂', 10129),
  (123, 26, 'Totalmente de acuerdo.', 1450),
  (124, 3, 'Jaja me pasa igual 😂', 3961),
  (124, 20, 'Gracias por compartirlo 🙌', 3584),
  (124, 12, 'Totalmente de acuerdo.', 3541),
  (125, 29, '¡Vamos! El primer paso es el más difícil.', 2112),
  (125, 13, 'Me alegra mucho leer esto.', 2086),
  (126, 11, 'Yo lo resolví anotando todo y revisando solo los domingos.', 7273),
  (126, 18, 'Depende de cada persona, pero a mí me sirvió ir de a poquito.', 7138),
  (126, 25, 'Me sumo a la pregunta, quiero leer las respuestas.', 6764),
  (127, 3, '¡Bien ahí! Paso a paso 💪', 9327),
  (127, 18, 'Qué buena noticia, felicitaciones 👏', 9559),
  (128, 15, '¡Felicitaciones! 🎉', 6016),
  (129, 27, 'Buen recordatorio 👏', 1890);
insert into public.social_comentarios (post_id, user_id, texto, creado)
select x.id, b.user_id, c.texto, now() - make_interval(mins => c.mins)
from _bots_com c join _bots_pid x on x.i = c.pi join private.bots b on b.n = c.n
where x.id is not null
  and not exists (select 1 from public.social_comentarios k where k.post_id = x.id and k.user_id = b.user_id and k.texto = c.texto)
order by c.mins desc;
create temp table _bots_likes (pi int, n int, emoji text, mins int) on commit drop;
insert into _bots_likes values
  (0, 4, 'abrazo', 23),
  (0, 20, 'util', 251),
  (0, 7, 'cerebro', 219),
  (0, 30, 'cerebro', 141),
  (0, 26, 'cerebro', 210),
  (0, 15, 'cerebro', 72),
  (0, 28, 'cerebro', 144),
  (0, 18, 'util', 214),
  (1, 13, 'util', 638),
  (1, 8, 'fuego', 1018),
  (2, 25, 'util', 1436),
  (2, 30, 'util', 1367),
  (2, 8, 'util', 1288),
  (2, 5, 'aplauso', 1722),
  (2, 12, 'ups', 1598),
  (2, 11, '😂', 1219),
  (2, 4, '🙌', 1491),
  (2, 28, 'util', 1610),
  (2, 10, 'util', 1496),
  (3, 16, 'fuego', 2656),
  (3, 21, 'util', 2661),
  (3, 15, 'cerebro', 2871),
  (3, 24, 'util', 2698),
  (3, 25, 'util', 2964),
  (3, 12, '😂', 2585),
  (3, 19, 'abrazo', 2531),
  (3, 1, 'util', 2908),
  (3, 23, 'util', 2863),
  (4, 27, 'abrazo', 4331),
  (4, 26, 'util', 4365),
  (4, 6, '🙌', 4701),
  (4, 19, 'cerebro', 4415),
  (4, 12, 'util', 4559),
  (4, 10, 'aplauso', 4770),
  (4, 9, 'util', 4358),
  (4, 28, 'util', 4713),
  (4, 3, 'abrazo', 4542),
  (4, 29, 'abrazo', 4678),
  (5, 20, 'util', 52),
  (5, 1, 'util', 104),
  (5, 2, 'util', 9),
  (5, 21, 'util', 174),
  (6, 13, 'cerebro', 290),
  (6, 17, 'util', 173),
  (6, 16, 'abrazo', 490),
  (6, 1, '😂', 191),
  (6, 2, 'util', 524),
  (6, 14, 'abrazo', 219),
  (6, 23, '❤️', 491),
  (6, 22, 'abrazo', 475),
  (6, 20, 'util', 171),
  (6, 9, 'abrazo', 45),
  (7, 2, '🙌', 469),
  (7, 12, 'cerebro', 765),
  (7, 10, 'cerebro', 390),
  (8, 26, 'cerebro', 1508),
  (8, 8, 'ups', 1059),
  (8, 1, 'ups', 1388),
  (8, 27, 'aplauso', 1174),
  (8, 22, 'cerebro', 1528),
  (8, 24, 'cerebro', 1464),
  (8, 12, 'cerebro', 1234),
  (8, 25, 'cerebro', 1222),
  (8, 18, '❤️', 1246),
  (8, 6, 'aplauso', 1436),
  (9, 29, 'ups', 1943),
  (9, 2, 'util', 1939),
  (9, 5, 'util', 1899),
  (10, 30, 'abrazo', 2546),
  (10, 23, 'cerebro', 2106),
  (10, 5, 'cerebro', 2490),
  (10, 6, 'fuego', 2579),
  (10, 19, 'cerebro', 2526),
  (10, 28, '❤️', 2468),
  (10, 25, 'cerebro', 2499),
  (10, 15, 'util', 2364),
  (10, 14, 'cerebro', 2144),
  (10, 26, 'fuego', 2461),
  (10, 29, 'cerebro', 2462),
  (10, 10, 'util', 2157),
  (10, 9, 'fuego', 2123),
  (10, 17, 'cerebro', 2360),
  (11, 22, 'abrazo', 81),
  (11, 10, 'abrazo', 255),
  (11, 14, 'util', 117),
  (12, 8, 'cerebro', 3205),
  (12, 4, '❤️', 3565),
  (12, 21, 'cerebro', 3218),
  (12, 23, 'cerebro', 3346),
  (13, 20, 'util', 3817),
  (13, 27, 'abrazo', 3650),
  (13, 30, 'util', 3840),
  (13, 7, 'util', 3941),
  (13, 22, 'abrazo', 3682),
  (13, 1, 'abrazo', 3983),
  (14, 27, '❤️', 656),
  (14, 2, 'fuego', 367),
  (14, 29, 'cerebro', 169),
  (15, 17, '❤️', 5010),
  (15, 15, 'util', 4887),
  (15, 24, 'util', 4980),
  (15, 29, 'util', 4947),
  (15, 1, '😂', 4872),
  (15, 27, 'ups', 4821),
  (15, 30, 'ups', 5123),
  (15, 2, 'fuego', 4914),
  (16, 2, 'util', 739),
  (16, 8, '❤️', 841),
  (16, 6, '😂', 888),
  (16, 16, 'util', 947),
  (16, 23, '🙌', 907),
  (16, 29, '❤️', 990),
  (16, 30, 'util', 616),
  (16, 15, 'abrazo', 681),
  (16, 10, 'util', 585),
  (17, 9, 'aplauso', 5905),
  (17, 6, '❤️', 5630),
  (17, 1, 'util', 5914),
  (17, 28, 'abrazo', 5793),
  (17, 2, 'cerebro', 5898),
  (17, 20, 'fuego', 5488),
  (17, 18, '🙌', 5446),
  (17, 30, 'util', 5851),
  (17, 4, '😂', 5922),
  (18, 8, 'fuego', 2629),
  (18, 15, 'cerebro', 2339),
  (18, 3, 'util', 2744),
  (18, 20, '😂', 2379),
  (18, 19, 'util', 2460),
  (18, 4, 'util', 2803),
  (18, 21, '😂', 2307),
  (18, 6, 'cerebro', 2858),
  (19, 26, 'abrazo', 1237),
  (19, 9, '😂', 1122),
  (19, 7, '🙌', 1116),
  (19, 1, 'util', 1016),
  (19, 6, '❤️', 993),
  (19, 17, 'util', 1032),
  (19, 14, '🙌', 736),
  (19, 25, 'fuego', 763),
  (19, 16, 'cerebro', 1107),
  (20, 2, '🙌', 7303),
  (20, 12, 'util', 7313),
  (20, 25, 'util', 7511),
  (20, 29, 'cerebro', 7240),
  (20, 6, 'util', 7310),
  (20, 9, 'util', 7527),
  (20, 24, 'fuego', 7409),
  (20, 14, 'aplauso', 7674),
  (20, 11, 'util', 7611),
  (21, 9, 'util', 4181),
  (21, 1, 'ups', 4119),
  (21, 27, 'util', 4484),
  (21, 10, 'util', 3934),
  (21, 21, 'fuego', 4239),
  (21, 8, 'util', 4449),
  (21, 25, 'ups', 3906),
  (21, 13, 'cerebro', 4179),
  (21, 3, '😂', 4307),
  (22, 9, 'abrazo', 9227),
  (22, 15, '🙌', 9587),
  (22, 14, 'abrazo', 9532),
  (22, 6, 'aplauso', 9002),
  (22, 16, 'ups', 9392),
  (23, 8, 'cerebro', 142),
  (23, 22, 'cerebro', 94),
  (23, 28, 'util', 147),
  (23, 11, 'cerebro', 196),
  (23, 18, '😂', 181),
  (23, 13, 'cerebro', 225),
  (23, 5, 'util', 29),
  (23, 27, 'cerebro', 28),
  (23, 9, '😂', 157),
  (23, 4, 'cerebro', 219),
  (24, 11, 'abrazo', 7),
  (24, 7, 'util', 66),
  (24, 21, 'aplauso', 30),
  (24, 25, 'util', 83),
  (25, 19, '🙌', 3253),
  (25, 14, 'util', 3126),
  (25, 17, '🙌', 3269),
  (25, 26, 'util', 2807),
  (26, 7, 'cerebro', 10762),
  (26, 2, 'util', 10739),
  (27, 23, 'util', 1646),
  (27, 4, 'util', 1486),
  (27, 13, 'cerebro', 1427),
  (27, 11, 'util', 1531),
  (28, 4, 'cerebro', 1825),
  (28, 13, '🙌', 2108),
  (28, 6, 'util', 2178),
  (28, 5, 'aplauso', 2202),
  (28, 14, 'util', 2243),
  (28, 28, 'util', 2036),
  (28, 21, 'util', 2232),
  (28, 12, 'util', 1909),
  (28, 22, 'util', 2180),
  (28, 11, 'ups', 2252),
  (28, 23, '❤️', 1998),
  (28, 7, 'fuego', 2077),
  (28, 10, '😂', 2073),
  (28, 27, '❤️', 1917),
  (29, 2, 'util', 204),
  (29, 13, 'abrazo', 287),
  (29, 24, 'util', 54),
  (29, 16, 'ups', 372),
  (29, 1, 'util', 99),
  (29, 30, '❤️', 87),
  (29, 21, 'util', 141),
  (29, 12, 'util', 269),
  (30, 2, 'aplauso', 31),
  (30, 16, 'util', 45),
  (30, 21, 'aplauso', 6),
  (30, 9, 'fuego', 53),
  (30, 12, 'util', 43),
  (30, 18, 'aplauso', 44),
  (30, 8, '😂', 36),
  (30, 25, 'fuego', 22),
  (30, 1, '🙌', 13),
  (31, 27, 'util', 6532),
  (31, 24, 'abrazo', 6009),
  (31, 7, 'abrazo', 6283),
  (31, 29, 'ups', 6216),
  (31, 6, 'ups', 6284),
  (31, 22, 'util', 6034),
  (31, 19, 'aplauso', 6185),
  (31, 12, '🙌', 6119),
  (31, 18, 'fuego', 6215),
  (32, 23, '🙌', 397),
  (32, 25, 'fuego', 691),
  (32, 30, '😂', 740),
  (32, 28, 'util', 365),
  (32, 26, '😂', 859),
  (32, 1, 'abrazo', 461),
  (32, 27, 'util', 711),
  (32, 2, 'util', 452),
  (32, 7, 'util', 675),
  (32, 11, 'util', 510),
  (32, 19, 'aplauso', 653),
  (32, 17, 'aplauso', 863),
  (32, 3, '😂', 476),
  (32, 24, 'util', 713),
  (32, 9, 'aplauso', 691),
  (33, 1, '😂', 6622),
  (33, 29, 'abrazo', 6752),
  (33, 8, 'fuego', 6869),
  (33, 24, 'aplauso', 7058),
  (33, 13, '❤️', 6611),
  (33, 17, 'aplauso', 6979),
  (33, 22, '😂', 7169),
  (33, 15, 'util', 7073),
  (34, 4, 'cerebro', 1026),
  (34, 22, 'ups', 1477),
  (34, 14, '❤️', 1351),
  (34, 1, 'fuego', 1157),
  (34, 30, 'util', 1181),
  (34, 7, 'util', 967),
  (35, 5, '🙌', 11839),
  (35, 23, 'aplauso', 11895),
  (35, 6, 'util', 11809),
  (35, 18, '🙌', 11609),
  (35, 28, '❤️', 11880),
  (35, 27, 'fuego', 12102),
  (35, 3, 'aplauso', 11644),
  (36, 4, 'abrazo', 12522),
  (36, 9, 'util', 12570),
  (36, 3, 'abrazo', 12884),
  (37, 30, 'fuego', 13352),
  (37, 17, 'abrazo', 13318),
  (37, 14, 'abrazo', 13454),
  (37, 5, 'abrazo', 13326),
  (100, 8, 'aplauso', 10332),
  (100, 27, 'util', 10032),
  (100, 13, 'util', 10418),
  (101, 27, 'util', 5871),
  (101, 8, 'cerebro', 5440),
  (101, 28, 'cerebro', 5679),
  (101, 10, '❤️', 5627),
  (101, 3, 'util', 5446),
  (101, 5, 'util', 5516),
  (101, 1, '😂', 5646),
  (101, 7, 'util', 5888),
  (101, 17, 'util', 5796),
  (101, 13, '❤️', 5563),
  (101, 15, 'abrazo', 5516),
  (102, 8, 'abrazo', 5677),
  (102, 13, 'util', 5834),
  (102, 5, 'abrazo', 6068),
  (102, 10, 'abrazo', 5655),
  (102, 19, 'util', 5984),
  (102, 20, '😂', 6179),
  (102, 28, 'util', 5653),
  (102, 16, 'util', 6088),
  (102, 17, 'cerebro', 5790),
  (102, 11, '🙌', 5818),
  (103, 23, 'aplauso', 12538),
  (103, 5, 'util', 12286),
  (103, 28, 'util', 12274),
  (104, 11, 'cerebro', 8942),
  (104, 2, 'cerebro', 8519),
  (104, 28, 'util', 8555),
  (104, 29, 'util', 8822),
  (104, 22, '🙌', 8992),
  (104, 1, '❤️', 8839),
  (104, 16, 'abrazo', 8551),
  (104, 8, '🙌', 8710),
  (104, 10, '🙌', 8991),
  (104, 20, 'util', 8604),
  (104, 9, 'util', 8693),
  (105, 22, 'cerebro', 2743),
  (105, 20, 'util', 2903),
  (105, 26, '🙌', 2498),
  (105, 1, 'cerebro', 2681),
  (105, 23, 'util', 2756),
  (105, 5, '😂', 2551),
  (105, 25, '🙌', 2556),
  (105, 7, '❤️', 2703),
  (105, 10, 'aplauso', 2444),
  (105, 27, 'util', 2380),
  (105, 19, 'util', 2634),
  (105, 8, 'aplauso', 2753),
  (106, 10, '❤️', 6173),
  (106, 25, 'aplauso', 6271),
  (106, 30, '❤️', 6055),
  (106, 26, 'util', 6010),
  (106, 12, 'aplauso', 5818),
  (106, 20, 'cerebro', 5811),
  (106, 4, '😂', 5771),
  (107, 5, '😂', 9192),
  (107, 2, '😂', 9051),
  (107, 13, 'cerebro', 9238),
  (107, 28, '🙌', 9395),
  (107, 19, 'aplauso', 9400),
  (108, 13, 'abrazo', 4263),
  (108, 26, '❤️', 4386),
  (108, 24, '🙌', 4281),
  (108, 16, 'util', 4491),
  (108, 7, 'abrazo', 4290),
  (108, 21, 'cerebro', 4593),
  (109, 3, 'cerebro', 10054),
  (109, 4, 'util', 10293),
  (109, 15, '❤️', 10006),
  (109, 26, 'cerebro', 10025),
  (109, 21, 'util', 10169),
  (109, 1, 'util', 10166),
  (109, 27, 'util', 9837),
  (109, 22, 'util', 10174),
  (109, 16, 'util', 10106),
  (109, 23, '❤️', 10298),
  (109, 18, 'abrazo', 10079),
  (109, 17, 'cerebro', 10162),
  (110, 15, '🙌', 562),
  (110, 12, 'util', 313),
  (110, 19, 'util', 487),
  (110, 3, 'util', 574),
  (110, 24, '😂', 449),
  (110, 8, 'util', 532),
  (110, 16, 'abrazo', 588),
  (110, 6, 'fuego', 678),
  (110, 22, 'util', 338),
  (110, 28, 'util', 742),
  (111, 27, 'cerebro', 7043),
  (111, 14, 'util', 7068),
  (111, 13, '🙌', 7193),
  (111, 17, 'util', 7359),
  (111, 16, 'util', 7393),
  (111, 6, 'util', 7176),
  (112, 3, 'util', 12983),
  (112, 29, '🙌', 13081),
  (112, 26, 'abrazo', 13108),
  (112, 6, '❤️', 12872),
  (112, 1, '❤️', 12717),
  (112, 10, 'abrazo', 13046),
  (112, 24, '😂', 12839),
  (112, 11, '❤️', 13090),
  (112, 22, '😂', 12806),
  (112, 5, 'fuego', 12971),
  (112, 16, '🙌', 13002),
  (112, 30, 'util', 12756),
  (113, 13, 'aplauso', 6987),
  (113, 5, 'util', 7375),
  (113, 10, '❤️', 7097),
  (113, 18, 'aplauso', 7140),
  (113, 7, 'fuego', 7017),
  (113, 12, 'util', 6965),
  (113, 17, '❤️', 6931),
  (113, 6, '❤️', 7156),
  (114, 29, 'aplauso', 10522),
  (114, 14, 'util', 10039),
  (114, 25, 'aplauso', 10302),
  (114, 3, 'aplauso', 10478),
  (114, 1, 'util', 10174),
  (114, 27, 'util', 10407),
  (114, 9, 'abrazo', 10284),
  (114, 30, 'util', 10066),
  (114, 8, 'fuego', 10372),
  (115, 20, 'util', 9082),
  (115, 28, 'aplauso', 8827),
  (115, 8, '😂', 9052),
  (115, 11, 'fuego', 8732),
  (115, 17, 'util', 8996),
  (115, 29, 'aplauso', 8707),
  (115, 6, 'cerebro', 8889),
  (115, 30, 'util', 8796),
  (115, 5, 'fuego', 8559),
  (115, 26, 'util', 8784),
  (115, 24, '❤️', 8579),
  (115, 13, '😂', 8816),
  (116, 21, 'util', 11220),
  (116, 26, 'util', 10922),
  (116, 16, '🙌', 11160),
  (116, 1, 'util', 11062),
  (116, 23, 'cerebro', 10843),
  (116, 3, 'abrazo', 10884),
  (116, 13, 'abrazo', 11146),
  (116, 27, 'util', 10881),
  (116, 7, 'util', 10967),
  (117, 3, 'fuego', 6099),
  (117, 6, 'util', 5855),
  (117, 26, 'util', 5709),
  (117, 1, 'util', 5753),
  (117, 25, 'util', 5952),
  (117, 11, 'cerebro', 5895),
  (117, 5, 'cerebro', 5887),
  (117, 12, 'abrazo', 5877),
  (117, 15, 'util', 5776),
  (117, 22, '❤️', 5911),
  (117, 17, 'aplauso', 6164),
  (118, 25, 'util', 11966),
  (118, 26, 'aplauso', 12196),
  (118, 5, '🙌', 12390),
  (118, 10, 'util', 11972),
  (118, 30, 'cerebro', 12023),
  (119, 23, 'util', 11448),
  (119, 12, 'abrazo', 11645),
  (119, 9, 'aplauso', 11631),
  (119, 17, 'cerebro', 11435),
  (119, 21, 'cerebro', 11498),
  (119, 7, 'util', 11615),
  (119, 30, 'abrazo', 11213),
  (119, 11, '😂', 11529),
  (119, 6, 'util', 11783),
  (119, 15, 'cerebro', 11440),
  (119, 16, 'abrazo', 11605),
  (120, 6, 'aplauso', 3456),
  (120, 1, '🙌', 3585),
  (120, 18, 'util', 3129),
  (120, 24, '😂', 3291),
  (120, 16, 'abrazo', 3276),
  (120, 7, 'abrazo', 3133),
  (120, 29, 'aplauso', 3245),
  (120, 25, 'aplauso', 3373),
  (120, 5, 'aplauso', 3247),
  (120, 15, '😂', 3471),
  (121, 15, 'util', 8007),
  (121, 1, '❤️', 8255),
  (121, 23, '🙌', 8296),
  (121, 3, 'fuego', 8016),
  (121, 14, 'abrazo', 8299),
  (121, 9, 'aplauso', 7959),
  (121, 28, 'aplauso', 8277),
  (121, 26, 'util', 8254),
  (122, 27, 'cerebro', 9647),
  (122, 20, 'abrazo', 10030),
  (122, 4, 'cerebro', 9680),
  (123, 11, 'fuego', 1575),
  (123, 30, 'cerebro', 1244),
  (123, 14, 'util', 1093),
  (123, 16, 'util', 1074),
  (123, 8, 'util', 1224),
  (123, 4, 'fuego', 1106),
  (123, 25, 'fuego', 1459),
  (123, 26, 'util', 1587),
  (123, 1, 'util', 1555),
  (124, 20, 'aplauso', 3926),
  (124, 21, 'util', 3470),
  (124, 26, 'fuego', 3760),
  (124, 4, 'cerebro', 3858),
  (124, 9, 'abrazo', 3799),
  (124, 18, 'aplauso', 3422),
  (124, 29, 'fuego', 3394),
  (124, 24, '❤️', 3463),
  (124, 22, 'aplauso', 3473),
  (124, 23, 'fuego', 3423),
  (124, 3, 'util', 3573),
  (125, 21, 'abrazo', 2131),
  (125, 17, 'abrazo', 1907),
  (125, 1, '❤️', 1848),
  (125, 19, 'fuego', 1886),
  (125, 10, 'util', 2130),
  (125, 30, '❤️', 1922),
  (125, 14, '😂', 1827),
  (125, 5, 'util', 1949),
  (125, 23, 'cerebro', 1957),
  (125, 8, '❤️', 2031),
  (126, 14, 'util', 7121),
  (126, 8, '😂', 6974),
  (126, 30, '😂', 7175),
  (126, 15, 'util', 6944),
  (127, 3, 'util', 9087),
  (127, 15, 'cerebro', 9425),
  (127, 12, 'abrazo', 9319),
  (127, 7, '❤️', 9437),
  (127, 23, 'aplauso', 9577),
  (127, 14, 'abrazo', 9392),
  (127, 2, '🙌', 9146),
  (127, 11, 'abrazo', 9534),
  (128, 23, 'util', 5983),
  (128, 20, 'util', 5746),
  (128, 13, '❤️', 5691),
  (128, 22, 'util', 5955),
  (128, 7, '❤️', 6011),
  (129, 12, '🙌', 1863),
  (129, 23, 'abrazo', 1737),
  (129, 6, 'util', 1841),
  (129, 25, 'fuego', 2042);
insert into public.social_likes (post_id, user_id, emoji, creado)
select x.id, b.user_id, l.emoji, now() - make_interval(mins => l.mins)
from _bots_likes l join _bots_pid x on x.i = l.pi join private.bots b on b.n = l.n
where x.id is not null
on conflict (post_id, user_id) do nothing;
-- Historias (duran 24 h; después las sube el cron solo)
create temp table _bots_hist (n int, texto text, mov jsonb, mins int) on commit drop;
insert into _bots_hist values
  (1, 'Nvidia me tiene feliz, pero ya pesa mucho. Pensando en repartir.', '{"s":"NVDA","k":"bien","g":310.4}'::jsonb, 120),
  (1, 'Mi aporte de cada mes, puntual.', '{"s":"VOO","k":"compre","g":38.2}'::jsonb, 60),
  (3, 'Compré Ethereum justo en el pico. Qué error, pero aguanto.', '{"s":"ETH-USD","k":"mal","g":-12.4}'::jsonb, 240),
  (5, 'Microsoft sigue firme.', '{"s":"MSFT","k":"compre","g":41.7}'::jsonb, 420),
  (2, 'Ni miro el precio.', '{"s":"VOO","k":"aguanto","g":22.1}'::jsonb, 600),
  (7, '¡Mi primera compra! 🥹', '{"s":"VOO","k":"compre"}'::jsonb, 150),
  (10, 'Día movido. Respiro y sigo.', '{"s":"BTC-USD","k":"aguanto","g":64}'::jsonb, 300),
  (6, 'Reinvertí los dividendos.', '{"s":"KO","k":"compre","g":31}'::jsonb, 450),
  (16, 'Bajó todo hoy. Cierro la app y salgo a caminar.', '{"s":"VOO","k":"mal","g":-2.1}'::jsonb, 660),
  (24, 'Primer aporte después del fondo de emergencia ✅', '{"s":"VOO","k":"compre"}'::jsonb, 180),
  (20, 'Ni compro ni vendo: aguanto.', '{"s":"VOO","k":"aguanto","g":26}'::jsonb, 540),
  (26, 'Aporte del mes, domingo como siempre.', '{"s":"VEA","k":"compre","g":9}'::jsonb, 780),
  (9, 'Me fue bien este año, pero sé que no siempre será así.', '{"s":"VT","k":"bien","g":12.3}'::jsonb, 960),
  (12, 'Aporte automático hecho. Ni lo pienso.', '{"s":"VT","k":"compre","g":21.4}'::jsonb, 360),
  (19, 'Primera acción de una empresa que uso.', '{"s":"MELI","k":"compre","g":6}'::jsonb, 480);
insert into public.social_posts (user_id, texto, simbolo, tipo, mov, creado)
select b.user_id, h.texto, h.mov->>'s', 'historia', h.mov, now() - make_interval(mins => h.mins)
from _bots_hist h join private.bots b on b.n = h.n
where not exists (select 1 from public.social_posts p where p.user_id = b.user_id and p.tipo = 'historia'
                  and p.texto = h.texto and p.creado > now() - interval '24 hours')
order by h.mins desc;
-- Algunos bots ya vieron esas historias ("Visto por")
insert into public.social_vistas (post_id, user_id, creado)
select p.id, b.user_id, least(now() - interval '1 minute', p.creado + make_interval(mins => 5 + floor(random() * 120)::int))
from public.social_posts p join private.bots dueno on dueno.user_id = p.user_id
cross join private.bots b
where p.tipo = 'historia' and p.creado > now() - interval '24 hours' and b.user_id <> p.user_id and random() < 0.4
on conflict (post_id, user_id) do nothing;
-- Y reaccionaron a algunas
insert into public.social_likes (post_id, user_id, emoji, creado)
select p.id, b.user_id, (array['fuego','aplauso','abrazo','util','🙌'])[1 + floor(random() * 5)::int],
       least(now() - interval '1 minute', p.creado + make_interval(mins => 5 + floor(random() * 120)::int))
from public.social_posts p join private.bots dueno on dueno.user_id = p.user_id
cross join private.bots b
where p.tipo = 'historia' and p.creado > now() - interval '24 hours' and b.user_id <> p.user_id and random() < 0.12
on conflict (post_id, user_id) do nothing;

alter table public.social_posts       enable trigger sellar, enable trigger limite;
alter table public.social_comentarios enable trigger sellar, enable trigger limite;
alter table public.social_likes       enable trigger sellar;
alter table public.social_vistas      enable trigger sellar;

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
