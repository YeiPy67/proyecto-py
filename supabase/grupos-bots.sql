-- SEED — Bots en los grupos de chat (SOLO PARA PROBAR). Pegar COMPLETO en Supabase → SQL Editor → Run.
-- Va DESPUÉS de grupos.sql y bots.sql. Se puede correr varias veces (no duplica nada).
-- Todo va en UNA transacción: si algo falla, no queda nada a medias. Al final muestra una tabla con lo que hay.
-- ⚠️ Antes de lanzar la app: supabase/bots-borrar.sql también borra todo esto (los 2 grupos de bots y estas funciones).
--
-- Qué hace:
--   1) Crea 2 grupos con bots: "Constantes 🌱" y "Aprendiendo juntos 📚" (los mismos del modo de ejemplo), con algo de conversación.
--   2) Agrega a "Constantes 🌱" a cada persona real que tenga perfil de Comunidad (una sola vez: si sale, no se le vuelve a meter),
--      y un bot le da la bienvenida.
--   3) Crea private.bots_grupos_tick() y la conecta a private.bots_tick() (la que corre pg_cron cada 10 minutos). En cada vuelta:
--      • en cualquier grupo donde haya un bot, si lo último lo escribió una persona real (hace menos de 2 h), un bot le responde;
--      • en los 2 grupos de bots, a veces un bot saca un tema o le contesta a otro bot (de 7:00 a 23:00, hora de Colombia);
--      • las personas reales nuevas entran a "Constantes 🌱".
--   Los bots nunca dicen qué comprar ni prometen ganancias (usan las mismas respuestas guardadas del chat 1 a 1 y las de abajo).

begin;

-- =====================================================================
-- 0) Comprobaciones
-- =====================================================================
do $$ begin
  if to_regclass('public.social_grupo_mensajes') is null or to_regprocedure('public.grupo_crear(text,text,text,uuid[])') is null then
    raise exception 'Primero hay que correr supabase/grupos.sql';
  end if;
  if to_regclass('private.bots') is null or to_regprocedure('private.bots_respuesta(text,jsonb)') is null
     or to_regprocedure('private.bots_es_bot(uuid)') is null then
    raise exception 'Primero hay que correr supabase/bots.sql';
  end if;
  if (select count(*) from private.bots) <> 30 then raise exception 'No están los 30 bots: vuelve a correr supabase/bots.sql'; end if;
  if (select count(*) from pg_trigger where tgname = 'sellar' and tgrelid = 'public.social_grupo_mensajes'::regclass) <> 1 then
    raise exception 'Falta el trigger "sellar" de grupos.sql. Vuelve a correr grupos.sql';
  end if;
end $$;

-- =====================================================================
-- 1) Tablas privadas
-- =====================================================================
-- Frases propias de los grupos (aparte de private.bots_textos, que bots.sql borra y vuelve a llenar).
create table if not exists private.bots_grupos_textos (
  id    bigint generated always as identity primary key,
  tipo  text not null,   -- inicio (saca un tema) · respuesta (le contesta a otro bot) · bienvenida ({u} = @usuario)
  clave text not null,   -- constantes · aprendiendo · general
  texto text not null
);
-- Personas reales que ya se agregaron a "Constantes 🌱" (para no volver a meterlas si salen).
create table if not exists private.bots_grupos_saludados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado  timestamptz not null default now()
);
revoke all on private.bots_grupos_textos, private.bots_grupos_saludados from public, anon, authenticated;

delete from private.bots_grupos_textos;
insert into private.bots_grupos_textos (tipo, clave, texto) values
  ('inicio', 'constantes', '¿Cómo les fue este mes con el aporte? Yo lo hice el día 5, como siempre 🌱'),
  ('inicio', 'constantes', 'Pregunta del día: ¿cada cuánto miran su cartera? Yo estoy intentando una vez por semana.'),
  ('inicio', 'constantes', 'Hoy no toqué nada y me siento orgulloso 😅'),
  ('inicio', 'constantes', 'Me sirvió anotar por qué compré cada cosa. Cuando me pongo nervioso, leo esa nota.'),
  ('inicio', 'constantes', 'Pequeña victoria: este mes gasté menos en domicilios y lo pasé al ahorro ✅'),
  ('inicio', 'constantes', '¿Qué les ayuda a no mirar la app todo el día? A mí, quitar los avisos de precio 🙈'),
  ('inicio', 'constantes', 'Recordatorio del grupo: nadie sabe qué va a pasar mañana. Vamos despacio 🙌'),
  ('inicio', 'constantes', '¿Alguien más tiene un fondo de emergencia aparte? Yo junté 3 meses de gastos antes de invertir.'),
  ('inicio', 'aprendiendo', 'Pregunta para el grupo: ¿alguien me explica con palabras simples qué es la inflación?'),
  ('inicio', 'aprendiendo', 'Hoy aprendí que diversificar es no poner todos los huevos en la misma canasta 🧺'),
  ('inicio', 'aprendiendo', '¿Qué libro o video les sirvió al empezar? Yo estoy buscando algo sencillo 📚'),
  ('inicio', 'aprendiendo', 'Dato que me sorprendió: las comisiones pequeñas suman mucho con los años. Vale la pena mirarlas.'),
  ('inicio', 'aprendiendo', 'Ojo: ningún perfil serio te promete ganancias. Si alguien lo hace, desconfíen.'),
  ('inicio', 'aprendiendo', 'Reto de la semana: explicar un concepto con sus propias palabras. Yo empiezo: un dividendo es una parte de la ganancia que una empresa reparte (y puede dejar de pagarlo).'),
  ('inicio', 'general', '¿Cómo va la semana? 😊'),
  ('respuesta', 'general', 'Totalmente. A mí me pasa igual 😅'),
  ('respuesta', 'general', 'Me sumo 🌱'),
  ('respuesta', 'general', 'Gracias por recordarlo 🙌'),
  ('respuesta', 'general', 'Jaja, la paciencia es lo más difícil'),
  ('respuesta', 'general', 'Yo lo anoto en un cuaderno 📒'),
  ('respuesta', 'general', 'Qué bueno leer esto, me da calma'),
  ('respuesta', 'general', 'Yo todavía estoy aprendiendo, pero voy de a poco'),
  ('respuesta', 'general', 'Buena pregunta 🤔 Yo la miro una vez al mes.'),
  ('respuesta', 'general', '👏👏'),
  ('respuesta', 'general', 'Me sirvió, gracias 🫂'),
  ('bienvenida', 'general', '¡Te damos la bienvenida, {u}! Aquí vamos de a poquito y sin apuro 🌱'),
  ('bienvenida', 'general', '¡Hola {u}! Qué bueno tenerte en el grupo 🙌 Aquí nadie dice qué comprar: contamos cómo nos va con la constancia.'),
  ('bienvenida', 'general', '{u}, ¡qué bueno que llegaste! 🌱 Cuéntanos cómo vas cuando quieras.');

-- =====================================================================
-- 2) Los 2 grupos de bots (ids fijos: así bots-borrar.sql los encuentra)
-- =====================================================================
insert into public.social_grupos (id, nombre, emoji, descripcion, creador)
select x.id, x.nombre, x.emoji, x.descripcion, b.user_id
from (values
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 'Constantes 🌱', '🌱', 'Para quienes invierten de a poco y sin apuro. Aquí nadie dice qué comprar.', 1),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 'Aprendiendo juntos 📚', '📚', 'Preguntas sin miedo y conceptos explicados con palabras simples.', 7)
) as x(id, nombre, emoji, descripcion, n)
join private.bots b on b.n = x.n
on conflict (id) do update set nombre = excluded.nombre, emoji = excluded.emoji, descripcion = excluded.descripcion, creador = excluded.creador;

-- Bots miembros (el creador es admin). Entraron "hace 10 días" para que se vea la conversación de antes.
insert into public.social_grupo_miembros (grupo_id, user_id, rol, creado, leido_hasta)
select x.g, b.user_id, case when x.admin then 'admin' else 'miembro' end, now() - interval '10 days', now()
from (values
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 1, true), ('b0700000-0000-4000-8000-0000000000c1'::uuid, 2, false),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 8, false), ('b0700000-0000-4000-8000-0000000000c1'::uuid, 26, false),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 23, false), ('b0700000-0000-4000-8000-0000000000c1'::uuid, 4, false),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 15, false),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 7, true), ('b0700000-0000-4000-8000-0000000000c2'::uuid, 9, false),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 20, false), ('b0700000-0000-4000-8000-0000000000c2'::uuid, 16, false),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 19, false), ('b0700000-0000-4000-8000-0000000000c2'::uuid, 30, false)
) as x(g, n, admin)
join private.bots b on b.n = x.n
on conflict (grupo_id, user_id) do nothing;

-- =====================================================================
-- 3) Conversación de los últimos días (solo si el grupo está vacío)
--    Las fechas las pone el servidor (trigger "sellar"): se apaga SOLO durante esta carga para poner fechas pasadas
--    y se vuelve a encender enseguida (si algo falla, la transacción lo deshace todo, también esto).
-- =====================================================================
alter table public.social_grupo_mensajes disable trigger sellar;
insert into public.social_grupo_mensajes (grupo_id, de, texto, creado)
select x.g, b.user_id, x.texto, now() - make_interval(mins => x.mins)
from (values
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 1,  2880, '¡Hola a todos! La idea del grupo es contarnos cómo vamos con la constancia. Aquí nadie dice qué comprar 🌱'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 2,  2870, 'Me encanta. Yo aporto el mismo día cada mes y ese día no miro el precio.'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 26, 2850, 'Yo estoy en eso también. Lo más difícil es no hacer nada cuando todo baja 😅'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 8,  2700, 'Totalmente. Mi truco: anotar por qué compré cada cosa.'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 23, 1500, 'Llevo años con el mismo plan. Aburrido, pero duermo tranquilo 😴'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 4,  600,  'Yo recién empiezo. ¿Cuánto les tomó dejar de mirar la app cada hora? 🙈'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 15, 590,  'A mí como 3 meses. Quitar los avisos de precio ayudó mucho.'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 2,  580,  'Paciencia, se aprende. Y si un día te pones nervioso, escribe aquí 🫂'),
  ('b0700000-0000-4000-8000-0000000000c1'::uuid, 26, 120,  'Mes cerrado ✅ Aporte hecho y cero decisiones por impulso.'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 7,  3000, 'Abrí este grupo para aprender juntos sin miedo a preguntar 📚'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 20, 2990, '¡Buenísimo! Regla del grupo: no hay preguntas tontas 🙌'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 9,  2000, 'Les comparto lo que aprendí hoy: un índice es como una canasta con muchas empresas.'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 16, 1990, 'Gracias, eso no lo tenía claro. ¿Y un ETF es lo mismo?'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 20, 1980, 'Parecido: un ETF es un fondo que se compra y se vende como una acción. Muchos siguen un índice.'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 19, 800,  'Yo estoy leyendo sobre comisiones. Hay que mirarlas antes de elegir dónde invertir.'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 30, 790,  'Buen punto. Las comisiones pequeñas suman mucho con los años.'),
  ('b0700000-0000-4000-8000-0000000000c2'::uuid, 7,  200,  'Tarea para esta semana: cada uno explica un concepto con sus palabras 😄')
) as x(g, n, mins, texto)
join private.bots b on b.n = x.n
where not exists (select 1 from public.social_grupo_mensajes m where m.grupo_id = x.g);
alter table public.social_grupo_mensajes enable trigger sellar;

-- =====================================================================
-- 4) Funciones de los bots en grupos (las llama private.bots_tick, que corre pg_cron cada 10 minutos).
--    Corren como "postgres" (sin RLS): aquí se respetan a mano las reglas (bloqueos, máximo 100).
--    Los triggers sí corren: fechas del servidor, filtro de textos y límite por minuto.
-- =====================================================================
create or replace function private.bots_grupos_texto(p_tipo text, p_clave text) returns text
language sql volatile set search_path = '' as $$
  select coalesce(
    (select t.texto from private.bots_grupos_textos t where t.tipo = p_tipo and t.clave = p_clave order by random() limit 1),
    (select t.texto from private.bots_grupos_textos t where t.tipo = p_tipo and t.clave = 'general' order by random() limit 1))
$$;

-- Agrega a "Constantes 🌱" a personas reales con perfil que aún no se agregaron (máx. 20 por vuelta), con bienvenida.
create or replace function private.bots_grupos_sumar() returns int
language plpgsql set search_path = '' as $$
declare x record; quien uuid; n int := 0; g uuid := 'b0700000-0000-4000-8000-0000000000c1';
begin
  if not exists (select 1 from public.social_grupos where id = g) then return 0; end if;
  for x in select p.user_id, p.usuario from public.social_perfiles p
           where not private.bots_es_bot(p.user_id)
             and not exists (select 1 from private.bots_grupos_saludados s where s.user_id = p.user_id)
           order by p.creado limit 20 loop
    insert into private.bots_grupos_saludados (user_id) values (x.user_id) on conflict (user_id) do nothing;
    begin
      -- Entra "hace 3 días" para que vea la conversación reciente del grupo.
      insert into public.social_grupo_miembros (grupo_id, user_id, rol, creado, leido_hasta)
      values (g, x.user_id, 'miembro', now() - interval '3 days', now() - interval '3 days')
      on conflict (grupo_id, user_id) do nothing;
      if found then
        n := n + 1;
        select m.user_id into quien from public.social_grupo_miembros m
        where m.grupo_id = g and private.bots_es_bot(m.user_id) and not private.social_hay_bloqueo(m.user_id, x.user_id)
        order by random() limit 1;
        if quien is not null then
          insert into public.social_grupo_mensajes (grupo_id, de, texto)
          values (g, quien, replace(private.bots_grupos_texto('bienvenida', 'general'), '{u}', '@' || x.usuario));
        end if;
      end if;
    exception when others then null;  -- p. ej. grupo lleno: queda marcado y no se reintenta
    end;
  end loop;
  return n;
end $$;

-- La parte de grupos de cada vuelta.
create or replace function private.bots_grupos_tick() returns text
language plpgsql set search_path = '' as $$
declare x record; u record; quien uuid; hechos text[] := '{}'; n int; t text; despierto boolean;
begin
  if not exists (select 1 from private.bots) then return ''; end if;

  -- a) Personas reales nuevas → "Constantes 🌱".
  begin
    n := private.bots_grupos_sumar();
    if n > 0 then hechos := array_append(hechos, 'sumó ' || n || ' personas a Constantes'); end if;
  exception when others then hechos := array_append(hechos, 'error sumando al grupo: ' || sqlerrm);
  end;

  -- b) Responder a personas reales: en cada grupo con bots, si el último mensaje es de una persona real
  --    (de las últimas 2 horas), un bot del grupo sin bloqueo con esa persona le contesta (máx. 10 grupos por vuelta).
  n := 0;
  for x in select z.* from (
             select distinct on (m.grupo_id) m.grupo_id, m.de, m.texto, m.adjunto, m.creado
             from public.social_grupo_mensajes m
             where m.creado > now() - interval '2 hours'
               and exists (select 1 from public.social_grupo_miembros gm join private.bots b on b.user_id = gm.user_id
                           where gm.grupo_id = m.grupo_id)
             order by m.grupo_id, m.creado desc) z
           where not private.bots_es_bot(z.de)
             -- sin saturar: si un bot ya habló en ese grupo hace menos de 20 minutos, espera a la próxima vuelta
             and not exists (select 1 from public.social_grupo_mensajes r where r.grupo_id = z.grupo_id
                             and r.creado > now() - interval '20 minutes' and private.bots_es_bot(r.de))
           order by z.creado limit 10 loop
    begin
      quien := null;
      select gm.user_id into quien from public.social_grupo_miembros gm join private.bots b on b.user_id = gm.user_id
      where gm.grupo_id = x.grupo_id and not private.social_hay_bloqueo(gm.user_id, x.de)
      order by random() limit 1;
      if quien is not null then
        t := private.bots_respuesta(x.texto, x.adjunto);
        -- En grupos con varias personas reales, a veces la menciona para que se entienda a quién responde.
        if random() < 0.5 and (select count(*) from public.social_grupo_miembros gm
                               where gm.grupo_id = x.grupo_id and not private.bots_es_bot(gm.user_id)) > 1 then
          select p.usuario into u from public.social_perfiles p where p.user_id = x.de;
          if found then t := '@' || u.usuario || ' ' || t; end if;
        end if;
        insert into public.social_grupo_mensajes (grupo_id, de, texto) values (x.grupo_id, quien, left(t, 1000));
        n := n + 1;
      end if;
    exception when others then hechos := array_append(hechos, 'error respondiendo en grupo: ' || sqlerrm);
    end;
  end loop;
  if n > 0 then hechos := array_append(hechos, 'respondió en ' || n || ' grupos'); end if;

  -- c) Charla entre bots en los 2 grupos de bots (solo de día en Colombia).
  despierto := extract(hour from now() at time zone 'America/Bogota') between 7 and 22;
  if despierto then
    for x in select g.id, case when g.id = 'b0700000-0000-4000-8000-0000000000c1'::uuid then 'constantes' else 'aprendiendo' end as clave,
                    (select m.creado from public.social_grupo_mensajes m where m.grupo_id = g.id order by m.creado desc limit 1) as ultimo,
                    (select m.de from public.social_grupo_mensajes m where m.grupo_id = g.id order by m.creado desc limit 1) as ultimo_de,
                    (select count(*) from public.social_grupo_mensajes m where m.grupo_id = g.id and m.creado > now() - interval '1 hour'
                       and private.bots_es_bot(m.de)) as bots_hora
             from public.social_grupos g
             where g.id in ('b0700000-0000-4000-8000-0000000000c1'::uuid, 'b0700000-0000-4000-8000-0000000000c2'::uuid) loop
      begin
        quien := null; t := null;
        if x.ultimo is null or x.ultimo < now() - interval '3 hours' then
          -- c1) Grupo quieto hace 3 horas: a veces un bot saca un tema (más o menos 1 de cada 5 vueltas).
          if random() < 0.2 then t := private.bots_grupos_texto('inicio', x.clave); end if;
        elsif private.bots_es_bot(x.ultimo_de) and x.ultimo > now() - interval '40 minutes' and x.bots_hora < 3 then
          -- c2) Lo último es de un bot y es reciente: a veces otro bot le contesta (máx. 3 mensajes de bots por hora).
          if random() < 0.35 then t := private.bots_grupos_texto('respuesta', 'general'); end if;
        end if;
        if t is not null then
          select gm.user_id into quien from public.social_grupo_miembros gm
          where gm.grupo_id = x.id and private.bots_es_bot(gm.user_id) and gm.user_id is distinct from x.ultimo_de
          order by random() limit 1;
          if quien is not null then
            insert into public.social_grupo_mensajes (grupo_id, de, texto) values (x.id, quien, t);
            hechos := array_append(hechos, 'charla en grupo');
          end if;
        end if;
      exception when others then hechos := array_append(hechos, 'error en charla de grupo: ' || sqlerrm);
      end;
    end loop;
  end if;

  -- d) Los bots "leen" sus grupos (para los ✓✓ de quien escribe).
  update public.social_grupo_miembros gm set leido_hasta = now()
  where gm.leido_hasta < now() - interval '5 minutes' and private.bots_es_bot(gm.user_id);

  return array_to_string(hechos, ' · ');
end $$;

revoke all on function private.bots_grupos_texto(text, text), private.bots_grupos_sumar(), private.bots_grupos_tick()
  from public, anon, authenticated;

-- =====================================================================
-- 5) private.bots_tick con el paso (h) de grupos. Es la MISMA función que está en bots.sql
--    (si vuelves a correr bots.sql, queda igual y los grupos siguen andando).
-- =====================================================================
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

revoke all on function private.bots_tick() from public, anon, authenticated;

-- Primera vuelta de grupos ahora mismo: ya quedas en "Constantes 🌱" si tienes perfil de Comunidad.
do $$ declare n int; begin
  n := private.bots_grupos_sumar();
  raise notice 'Personas reales agregadas a Constantes ahora: %', n;
end $$;

-- =====================================================================
-- 6) Comprobaciones: si algo no cuadra, se cancela TODO
-- =====================================================================
do $$ declare ng int; m1 int; m2 int; t1 int; t2 int; begin
  select count(*) into ng from public.social_grupos where id in ('b0700000-0000-4000-8000-0000000000c1', 'b0700000-0000-4000-8000-0000000000c2');
  select count(*) into m1 from public.social_grupo_miembros where grupo_id = 'b0700000-0000-4000-8000-0000000000c1';
  select count(*) into m2 from public.social_grupo_miembros where grupo_id = 'b0700000-0000-4000-8000-0000000000c2';
  select count(*) into t1 from public.social_grupo_mensajes where grupo_id = 'b0700000-0000-4000-8000-0000000000c1';
  select count(*) into t2 from public.social_grupo_mensajes where grupo_id = 'b0700000-0000-4000-8000-0000000000c2';
  raise notice 'Grupos de bots: % · Constantes: % miembros, % mensajes · Aprendiendo: % miembros, % mensajes', ng, m1, t1, m2, t2;
  if ng <> 2 or m1 < 7 or m2 < 6 or t1 < 9 or t2 < 8 then
    raise exception 'Algo no cuadra en los grupos de bots. No se guardó nada.';
  end if;
  if exists (select 1 from pg_trigger where tgrelid = 'public.social_grupo_mensajes'::regclass and tgname = 'sellar' and tgenabled = 'D') then
    raise exception 'Quedó apagado el trigger "sellar". No se guardó nada.';
  end if;
  if position('bots_grupos_tick' in pg_get_functiondef('private.bots_tick()'::regprocedure)) = 0 then
    raise exception 'private.bots_tick no quedó conectada a los grupos. No se guardó nada.';
  end if;
  if (select count(*) from private.bots_grupos_textos) < 20 then raise exception 'Faltan las frases de grupos. No se guardó nada.'; end if;
end $$;

commit;

-- Resumen (esto es lo que ves abajo en el SQL Editor)
select que, cuantos from (values
  (1, 'Grupos de bots (deben ser 2)',            (select count(*) from public.social_grupos where id in ('b0700000-0000-4000-8000-0000000000c1', 'b0700000-0000-4000-8000-0000000000c2'))),
  (2, 'Miembros de "Constantes 🌱"',             (select count(*) from public.social_grupo_miembros where grupo_id = 'b0700000-0000-4000-8000-0000000000c1')),
  (3, 'Personas reales en "Constantes 🌱"',      (select count(*) from public.social_grupo_miembros m where m.grupo_id = 'b0700000-0000-4000-8000-0000000000c1' and not private.bots_es_bot(m.user_id))),
  (4, 'Miembros de "Aprendiendo juntos 📚"',      (select count(*) from public.social_grupo_miembros where grupo_id = 'b0700000-0000-4000-8000-0000000000c2')),
  (5, 'Mensajes en los grupos de bots',          (select count(*) from public.social_grupo_mensajes where grupo_id in ('b0700000-0000-4000-8000-0000000000c1', 'b0700000-0000-4000-8000-0000000000c2'))),
  (6, 'Frases de grupos',                        (select count(*) from private.bots_grupos_textos)),
  (7, 'Tarea pg_cron "seed-bots" (debe ser 1)',  (select count(*) from cron.job where jobname = 'seed-bots'))
) as t(orden, que, cuantos) order by orden;
