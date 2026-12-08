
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
  select lower(translate(coalesce(x, ''), '__ACC_FROM__', '__ACC_TO__'))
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

  return array_to_string(hechos, ' · ');
end $$;

revoke all on function private.bots_es_bot(uuid), private.bots_puede_ver(uuid, uuid), private.bots_norm(text),
  private.bots_texto(text, text), private.bots_clave_post(text), private.bots_clave_chat(text, jsonb),
  private.bots_respuesta(text, jsonb), private.bots_publicar(), private.bots_historia(), private.bots_comentar(),
  private.bots_reaccionar(), private.bots_ver(), private.bots_accion(), private.bots_tick() from public, anon, authenticated;
