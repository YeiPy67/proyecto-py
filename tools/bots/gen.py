"""Genera supabase/bots.sql a partir de gente.json (extraído de app/gente.js) y textos.py."""
import json, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from textos import POSTS, HISTORIAS, COMENTARIOS, RESP_COMENTARIO, CHAT, ESTILO

AQUI = os.path.dirname(__file__)
G = json.load(open(os.path.join(AQUI, "gente.json"), encoding="utf-8"))
OUT = sys.argv[1]
R = random.Random(67)

def q(s):
    if s is None: return "null"
    return "'" + str(s).replace("'", "''") + "'"
def qj(o):
    if o is None: return "null::jsonb"
    return q(json.dumps(o, ensure_ascii=False, separators=(",", ":"))) + "::jsonb"
def uid(n): return f"b0700000-0000-4000-8000-{n:012d}"
def num(u): return int(u[1:])

people = G["people"]; C = G["C"]; TOT = G["TOT"]; RA = G["RA"]
def gain(u):
    ps = [x for x in C[u] if x[2] is not None]; sw = sum(x[1] for x in ps)
    return round(sum(x[1] * x[2] for x in ps) / sw, 1) if sw else None

def esc_h(h):  # comprime las horas para que todo quede en los últimos 10 días
    return h if h <= 200 else 200 + (h - 200) * 0.3
def mins(h): return max(2, round(h * 60))
def clean_mov(m):
    if not m: return None
    return {k: v for k, v in m.items() if v is not None}

# ---------- datos ----------
bots_rows = []
for p in people:
    n = num(p["user_id"])
    cart = [{"s": s, "p": pp, "g": g} for s, pp, g in C[p["user_id"]]]
    bots_rows.append((n, p, cart))

# publicaciones: las 38 de gente.js + 1 extra por bot sacada de la lista grande (de su estilo)
posts = []  # (i, n, texto, simbolo, mov, h)
for i, p in enumerate(G["posts"]):
    posts.append([i, num(p["user_id"]), p["texto"], p["simbolo"], clean_mov(p["mov"]), esc_h(p["h"])])
usados = set()
extra_i = 100
for n, p, cart in bots_rows:
    opts = [x for x in POSTS if x[0] == ESTILO[n] and x[1] not in usados] or [x for x in POSTS if x[0] == "general" and x[1] not in usados]
    cl, tx, sy = R.choice(opts); usados.add(tx)
    if sy == "*":
        ss = [c["s"] for c in cart if c["s"] != "CASH"]; sy = R.choice(ss) if ss else None
    posts.append([extra_i, n, tx, sy, None, round(R.uniform(10, 228), 2)]); extra_i += 1
post_h = {x[0]: x[5] for x in posts}
post_n = {x[0]: x[1] for x in posts}

def clave(tx):
    import unicodedata, re
    t = unicodedata.normalize("NFKD", tx.lower()); t = "".join(c for c in t if not unicodedata.combining(c))
    if re.search(r"(miedo|nervi|asust|rojo|perdi|panico|tiembl|preocup)", t): return "apoyo"
    if re.search(r"(primera|primer |cumpl|meta|logr|✅)", t): return "logro"
    if "?" in t: return "pregunta"
    if re.search(r"(aprend|resumen|concepto|libro|lei |leyendo|expli)", t): return "aprender"
    return "general"

comments = []  # (pi, n, texto, h)
for c in G["comments"]:
    pi = int(c["post_id"][1:]); dh = G["posts"][pi]["h"] - c["h"]
    comments.append((pi, num(c["user_id"]), c["texto"], max(0.05, post_h[pi] - dh)))
for x in posts:
    if x[0] < 100: continue
    k = clave(x[2]); quien = R.sample([b for b in range(1, 31) if b != x[1]], R.randint(1, 3))
    textos = R.sample(COMENTARIOS[k], len(quien))
    for j, (b, tx) in enumerate(zip(quien, textos)):
        comments.append((x[0], b, tx, max(0.05, x[5] - R.uniform(0.2, 6) * (j + 1))))

likes = []  # (pi, n, emoji, h)
for pid, u, e in G["likes"]:
    pi = int(pid[1:]); likes.append((pi, num(u), e, max(0.02, post_h[pi] - R.uniform(0.1, min(10, post_h[pi])))))
EMO = ["util", "util", "util", "util", "fuego", "aplauso", "cerebro", "abrazo", "❤️", "🙌", "😂"]
for x in posts:
    if x[0] < 100: continue
    for b in R.sample([b for b in range(1, 31) if b != x[1]], R.randint(3, 12)):
        likes.append((x[0], b, R.choice(EMO), max(0.02, x[5] - R.uniform(0.1, min(10, x[5])))))

stories = [(num(s["user_id"]), s["texto"], clean_mov(s["mov"]), s["h"]) for s in G["stories"]]

# amistades entre bots (mutuas), fijas
amig = set()
for a in range(1, 31):
    for b in R.sample([b for b in range(1, 31) if b != a], 4):
        amig.add(tuple(sorted((a, b))))
amig = sorted(amig)
cercanos = set(R.sample(amig, 8))

# ---------- comprobaciones de largo (mismas reglas que social.sql) ----------
import re
for p in people:
    assert re.fullmatch(r"[a-z0-9_]{3,20}", p["usuario"]) and len(p["nombre"]) <= 40 and len(p["bio"]) <= 160, p
for x in posts: assert 1 <= len(x[2]) <= 500
for c in comments: assert 1 <= len(c[2]) <= 300
for s in stories: assert len(s[1]) <= 120
for k, l in HISTORIAS.items():
    for t in l: assert len(t) <= 120, t
for l in COMENTARIOS.values():
    for t in l: assert len(t) <= 300
for t in RESP_COMENTARIO: assert len(t) <= 270
for l in CHAT.values():
    for t in l: assert len(t) <= 1000

# todos los textos que pasan por el filtro de la base (posts, comentarios, perfiles)
FILTRO = [x[2] for x in posts] + [c[2] for c in comments] + [s[1] for s in stories] + [t for _, t, _ in POSTS] \
    + [t for l in HISTORIAS.values() for t in l] + [t for l in COMENTARIOS.values() for t in l] \
    + ["@usuario_largo_x " + t for t in RESP_COMENTARIO] + [p["nombre"] + " " + p["bio"] for p in people]
json.dump({"filtro": FILTRO, "chat": [t for l in CHAT.values() for t in l]}, open(os.path.join(AQUI, "textos.json"), "w"), ensure_ascii=False)

# ---------- SQL ----------
L = []
w = L.append
ACC_FROM = "ÁÉÍÓÚÜÑÀÈÌÒÙÂÊÎÔÛÇÃÕáéíóúüñàèìòùâêîôûçãõ"
ACC_TO   = "AEIOUUNAEIOUAEIOUCAOaeiouunaeiouaeioucao"
assert len(ACC_FROM) == len(ACC_TO)

w(open(os.path.join(AQUI, "cabecera.sql"), encoding="utf-8").read().rstrip())

w("\n-- =====================================================================\n-- 2) Las 30 cuentas de prueba en auth.users\n-- =====================================================================")
w("""-- RIESGO: auth.users es de Supabase Auth. Se insertan solo columnas básicas (como hacen los "seeds" de Supabase);
-- las demás tienen valor por defecto. Las cuentas NO pueden iniciar sesión: sin contraseña (''), sin identidad
-- (auth.identities), correo .invalid (no existe) y además quedan bloqueadas (banned_until) si esa columna existe.
-- Si una versión futura de Supabase Auth cambia la tabla, este paso falla y NO se guarda nada (todo va en una transacción).""")
vals = ",\n  ".join(f"({q(uid(n))}::uuid, {q(f'bot{n:02d}@bots.seed.invalid')}, {q(p['nombre'])}, {n})" for n, p, _ in bots_rows)
w(f"""insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, email_confirmed_at)
select b.id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated', b.email,
       jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'bot', true),
       jsonb_build_object('full_name', b.nombre, 'avatar', 'bot:' || b.n),
       now() - interval '40 days', now(), now() - interval '40 days'
from (values
  {vals}
) as b(id, email, nombre, n)
on conflict (id) do nothing;""")
w("""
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
end $$;""")

w("\n-- =====================================================================\n-- 3) Registro de bots (estilo y cartera para que sus historias sean coherentes)\n-- =====================================================================")
vals = ",\n  ".join(f"({n}, {q(uid(n))}::uuid, {q(p['usuario'])}, {q(ESTILO[n])}, {qj(cart)})" for n, p, cart in bots_rows)
w(f"""insert into private.bots (n, user_id, usuario, estilo, cartera)
values
  {vals}
on conflict (n) do update set user_id = excluded.user_id, usuario = excluded.usuario, estilo = excluded.estilo, cartera = excluded.cartera;""")

w(open(os.path.join(AQUI, "marca.sql"), encoding="utf-8").read().rstrip())

w("\n-- =====================================================================\n-- 5) Perfiles públicos, carteras en % y montos (los mismos de app/gente.js)\n-- =====================================================================")
vals = ",\n  ".join(f"({n}, {q(p['usuario'])}, {q(p['nombre'])}, {q(p['bio'])}, {'true' if p['publico'] else 'false'})" for n, p, _ in bots_rows)
w(f"""insert into public.social_perfiles (user_id, usuario, nombre, bio, publico, mostrar)
select b.user_id,
       -- si alguien real ya usa ese @usuario, el bot toma otro (para no chocar con la regla "único")
       case when exists (select 1 from public.social_perfiles x where x.usuario = s.usuario and x.user_id <> b.user_id)
            then left(s.usuario, 16) || '_bot' else s.usuario end,
       s.nombre, s.bio, s.publico,
       jsonb_build_object('reparto', true, 'ganancia', true, 'foto', 'bot:' || s.n)
from (values
  {vals}
) as s(n, usuario, nombre, bio, publico)
join private.bots b on b.n = s.n
on conflict (user_id) do update set nombre = excluded.nombre, bio = excluded.bio, publico = excluded.publico, mostrar = excluded.mostrar;""")

vals = ",\n  ".join(
    f"({n}, {qj(cart)}, {gain(p['user_id']) if gain(p['user_id']) is not None else 'null'}, {RA[p['user_id']]}, "
    f"{qj([{'s': c['s'], 'v': round(TOT[p['user_id']] * c['p'] / 100, 2)} for c in cart])}, {TOT[p['user_id']]})"
    for n, p, cart in bots_rows)
w(f"""create temp table _bots_cart (n int, pesos jsonb, ganancia numeric, racha smallint, montos jsonb, total numeric) on commit drop;
insert into _bots_cart values
  {vals};
insert into public.social_cartera (user_id, pesos, ganancia, racha)
select b.user_id, c.pesos, c.ganancia, c.racha from _bots_cart c join private.bots b on b.n = c.n
on conflict (user_id) do update set pesos = excluded.pesos, ganancia = excluded.ganancia, racha = excluded.racha;
insert into public.social_montos (user_id, montos, total)
select b.user_id, c.montos, c.total from _bots_cart c join private.bots b on b.n = c.n
on conflict (user_id) do update set montos = excluded.montos, total = excluded.total;""")

w("\n-- =====================================================================\n-- 6) Amistades entre bots (en las dos direcciones; algunas como \"cercano\")\n-- =====================================================================")
vals = ",\n  ".join(f"({a}, {b}, {q('cercano' if (a, b) in cercanos else 'amigo')})" for a, b in amig)
w(f"""insert into public.social_amigos (de, a, nivel)
select x.user_id, y.user_id, f.nivel
from (values
  {vals}
) as f(nx, ny, nivel)
join private.bots x on x.n = f.nx join private.bots y on y.n = f.ny
union all
select y.user_id, x.user_id, 'amigo'
from (values
  {vals}
) as f(nx, ny, nivel)
join private.bots x on x.n = f.nx join private.bots y on y.n = f.ny
on conflict (de, a) do nothing;""")

w("\n-- =====================================================================\n-- 7) Listas de textos para cuando se muevan solos (se reemplazan en cada corrida)\n-- =====================================================================")
rows = []
for cl, tx, sy in POSTS: rows.append(("post", cl, tx, sy))
for k, l in HISTORIAS.items():
    for t in l: rows.append(("historia", k, t, None))
for k, l in COMENTARIOS.items():
    for t in l: rows.append(("comentario", k, t, None))
for t in RESP_COMENTARIO: rows.append(("respuesta_comentario", "general", t, None))
for k, l in CHAT.items():
    for t in l: rows.append(("chat", k, t, None))
vals = ",\n  ".join(f"({q(a)}, {q(b)}, {q(c)}, {q(d)})" for a, b, c, d in rows)
w(f"""delete from private.bots_textos;
insert into private.bots_textos (tipo, clave, texto, simbolo) values
  {vals};""")

fn = open(os.path.join(AQUI, "funciones.sql"), encoding="utf-8").read().replace("__ACC_FROM__", ACC_FROM).replace("__ACC_TO__", ACC_TO)
w(fn.rstrip())

w("\n-- =====================================================================\n-- 9) Contenido de los últimos 10 días\n-- =====================================================================")
w("""-- Las fechas normalmente las pone el servidor (trigger "sellar") y hay un límite por minuto (trigger "limite").
-- Solo durante esta carga se apagan esos dos triggers en estas 4 tablas, para poder poner fechas pasadas.
-- Se vuelven a encender al final de esta misma sección (y si algo falla, la transacción deshace todo, también esto).
-- El filtro de textos ("filtro") sigue encendido: todo lo que se carga pasa por él.
alter table public.social_posts       disable trigger sellar, disable trigger limite;
alter table public.social_comentarios disable trigger sellar, disable trigger limite;
alter table public.social_likes       disable trigger sellar;
alter table public.social_vistas      disable trigger sellar;""")
vals = ",\n  ".join(f"({i}, {n}, {q(tx)}, {q(sy)}, {qj(mv)}, {mins(h)})" for i, n, tx, sy, mv, h in posts)
w(f"""create temp table _bots_posts (i int primary key, n int, texto text, simbolo text, mov jsonb, mins int) on commit drop;
insert into _bots_posts values
  {vals};
insert into public.social_posts (user_id, texto, simbolo, tipo, mov, creado)
select b.user_id, s.texto, s.simbolo, 'post', s.mov, now() - make_interval(mins => s.mins)
from _bots_posts s join private.bots b on b.n = s.n
where not exists (select 1 from public.social_posts p where p.user_id = b.user_id and p.tipo = 'post' and p.texto = s.texto)
order by s.mins desc;
-- número de publicación de la lista → id real en la base
create temp table _bots_pid on commit drop as
select s.i, (select p.id from public.social_posts p where p.user_id = b.user_id and p.tipo = 'post' and p.texto = s.texto order by p.id limit 1) as id
from _bots_posts s join private.bots b on b.n = s.n;""")
vals = ",\n  ".join(f"({pi}, {n}, {q(tx)}, {mins(h)})" for pi, n, tx, h in comments)
w(f"""create temp table _bots_com (pi int, n int, texto text, mins int) on commit drop;
insert into _bots_com values
  {vals};
insert into public.social_comentarios (post_id, user_id, texto, creado)
select x.id, b.user_id, c.texto, now() - make_interval(mins => c.mins)
from _bots_com c join _bots_pid x on x.i = c.pi join private.bots b on b.n = c.n
where x.id is not null
  and not exists (select 1 from public.social_comentarios k where k.post_id = x.id and k.user_id = b.user_id and k.texto = c.texto)
order by c.mins desc;""")
vals = ",\n  ".join(f"({pi}, {n}, {q(e)}, {mins(h)})" for pi, n, e, h in likes)
w(f"""create temp table _bots_likes (pi int, n int, emoji text, mins int) on commit drop;
insert into _bots_likes values
  {vals};
insert into public.social_likes (post_id, user_id, emoji, creado)
select x.id, b.user_id, l.emoji, now() - make_interval(mins => l.mins)
from _bots_likes l join _bots_pid x on x.i = l.pi join private.bots b on b.n = l.n
where x.id is not null
on conflict (post_id, user_id) do nothing;""")
vals = ",\n  ".join(f"({n}, {q(tx)}, {qj(mv)}, {mins(h)})" for n, tx, mv, h in stories)
w(f"""-- Historias (duran 24 h; después las sube el cron solo)
create temp table _bots_hist (n int, texto text, mov jsonb, mins int) on commit drop;
insert into _bots_hist values
  {vals};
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
alter table public.social_vistas      enable trigger sellar;""")

w(open(os.path.join(AQUI, "final.sql"), encoding="utf-8").read().rstrip())
open(OUT, "w", encoding="utf-8").write("\n".join(L) + "\n")
print("posts", len(posts), "comentarios", len(comments), "likes", len(likes), "historias", len(stories), "amistades", len(amig), "textos", len(rows))
