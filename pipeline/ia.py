#!/usr/bin/env python3
"""Seed: resumen y análisis de cada noticia hecho con IA (Claude), UNA sola vez por noticia.

Qué hace
  1. Lee app/data/noticias.json y busca las noticias que todavía no tienen análisis.
  2. Lee el texto del artículo si es accesible (respeta robots.txt y los muros de pago; si no se puede,
     usa el título y la descripción del medio). El texto NO se guarda: solo se le pasa a la IA.
  3. Pide en UNA llamada por noticia un JSON con: resumen corto, por qué importa, qué vigilar, el efecto
     posible en cada empresa de la app (corto y largo plazo, tono y confianza) y el DESGLOSE completo
     (qué pasó, contexto, datos clave, quiénes ganan y quiénes pierden de cualquier parte, efectos de segundo
     orden, qué vigilar con fechas, qué no se sabe y nivel de certeza), todo en es/en/pt/fr/de.
     El prompt está en pipeline/prompts/noticia.md y el esquema en esquema() (más abajo).
  4. Guarda el resultado en pipeline/.ia.json (caché: nunca se repite una noticia) y publica
     app/data/ia.json con las noticias vivas. La app combina eso con lo que tiene cada usuario,
     en el teléfono y sin llamadas extra.

Cómo se usa
  python3 pipeline/ia.py              -> modo normal (Message Batches, 50 % más barato). Si no existe
                                         el secreto ANTHROPIC_API_KEY, se salta sin error.
  python3 pipeline/ia.py --directo    -> sin Batches (respuesta inmediata, precio completo). Para probar.
  python3 pipeline/ia.py --simular    -> sin clave y sin gastar: escribe app/data/ia-ejemplo.json con los
                                         análisis de ejemplo (pipeline/ia_ejemplos.json). Se ven en la app
                                         abriendo la página con ?iaejemplo
  python3 pipeline/ia.py --semanal    -> GANCHO (apagado) del texto IA de "Tu semana" por usuario Premium. No hace nada
                                         mientras "semanal_activo" sea false (ver docs/costos-ia.md).
  python3 pipeline/ia.py --semanal --medir -> mide el prompt semanal con un pedido de ejemplo, sin llamar a nada.
  python3 pipeline/ia.py --medir      -> arma los prompts reales sin llamar a nada y cuenta caracteres y
                                         tokens aproximados (para docs/costos-ia.md).

Configuración: clave "ia" de pipeline/config.json (ver DEFECTO abajo). Topes diarios de llamadas y de
dólares: si se alcanzan, las noticias que faltan quedan para el día siguiente.
Nada aquí da consejos de inversión: el prompt lo prohíbe y la app lo dice.
"""
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.request
import urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

RAIZ = Path(__file__).resolve().parent.parent
NOTICIAS = RAIZ / "app/data/noticias.json"
MERCADO = RAIZ / "app/data/mercado.json"
COTIZACIONES = RAIZ / "app/data/cotizaciones.json"
UNIVERSO = RAIZ / "app/data/universo.json"
SALIDA = RAIZ / "app/data/ia.json"
SALIDA_EJEMPLO = RAIZ / "app/data/ia-ejemplo.json"
PROMPTS = RAIZ / "pipeline/prompts"
CACHE = RAIZ / "pipeline/.ia.json"
EJEMPLOS = RAIZ / "pipeline/ia_ejemplos.json"
LANGS = ["es", "en", "pt", "fr", "de"]
UA = "Mozilla/5.0 (compatible; Seed-noticias/1.0; +https://yeipy67.github.io/proyecto-py/)"

DEFECTO = {
    "modelo": "claude-haiku-5-5",            # todas las noticias
    "modelo_importantes": "claude-sonnet-5-5",  # opcional, para las más importantes
    "importantes_por_dia": 0,                # 0 = apagado (todo con Haiku). Ej.: 10 -> hasta 10 al día con Sonnet
    "importante_si_mueve": 4.0,              # % del día de la empresa para considerar "importante"
    "esfuerzo": "low",                       # low / medium / high: cuánto "piensa" (y cuánto cuesta)
    "max_tokens": 16000,                     # los 3 niveles en 5 idiomas ocupan ~10.000 tokens de salida
    "tope_llamadas_dia": 300,                # máximo de noticias analizadas por día (UTC)
    "tope_usd_dia": 1.00,                    # máximo de dólares por día (estimado al enviar, real al recibir)
    "max_por_ejecucion": 120,
    "usar_batch": True,                      # Message Batches: 50 % de descuento, tarda minutos
    "esperar_minutos": 12,                   # cuánto esperar el lote en esta ejecución; si no, se recoge en la siguiente
    "max_chars_articulo": 6000,              # tope de texto del artículo que se le pasa (no se guarda)
    "dias_cache": 60,
    "reintentos": 2,
    # "Tu semana" con IA (un texto por usuario Premium y semana). APAGADO: no gasta nada hasta ponerlo en true,
    # crear las tablas de docs/costos-ia.md y tener la clave. Siempre con Haiku + Batch.
    "semanal_activo": False,
    "semanal_modelo": "claude-haiku-5-5",
    "semanal_max_tokens": 1500,
    "semanal_tope_usuarios": 500,
}

# Precios oficiales (USD por millón de tokens, prompts <= 100k), de platform.claude.com/docs/en/about-claude/pricing
# (consultado 2026-12-07). cache_w = escritura de caché 5 min, cache_r = lectura de caché.
PRECIOS = {
    "claude-haiku-5-5": {"in": 0.10, "out": 0.50, "cache_w": 0.125, "cache_r": 0.01},
    "claude-sonnet-5-5": {"in": 2.00, "out": 10.00, "cache_w": 2.50, "cache_r": 0.10},
}
DESCUENTO_BATCH = 0.5
# Tokens de salida por noticia (3 niveles + lecturas a favor/en contra, 5 idiomas), medidos sobre los ejemplos
# escritos a mano de pipeline/ia_ejemplos.json con probar.py --medir. Cota alta: se ajusta con el uso real.
SALIDA_TOKENS = 11000


def cfg():
    try:
        c = json.loads((RAIZ / "pipeline/config.json").read_text(encoding="utf-8")).get("ia") or {}
    except (OSError, ValueError):
        c = {}
    out = {**DEFECTO, **{k: v for k, v in c.items() if not k.startswith("_")}}
    for k, env in (("tope_llamadas_dia", "IA_TOPE_LLAMADAS"), ("tope_usd_dia", "IA_TOPE_USD")):
        if os.environ.get(env):
            out[k] = type(DEFECTO[k])(os.environ[env])
    return out


def leer_json(p, defecto):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return defecto


def hoy():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def cid(url):
    """custom_id del lote: solo letras, números, - y _ (máx. 64)."""
    return "n" + hashlib.sha1(url.encode()).hexdigest()[:24]


# ---------------------------------------------------------------- prompt
def simbolos():
    """Empresas que la app conoce. mercado.json ya no trae "precios" (ahora están en cotizaciones.json y universo.json):
    se juntan todas las fuentes para que el análisis por empresa no quede vacío."""
    d = leer_json(MERCADO, {})
    out = {s: (p.get("nombre") or s) for s, p in (d.get("precios") or {}).items()}
    for f in leer_json(UNIVERSO, {}).get("l") or []:
        if isinstance(f, list) and f and f[0] not in out:
            out[f[0]] = f[1] if len(f) > 1 and f[1] else f[0]
    for s in (leer_json(COTIZACIONES, {}).get("q") or {}):
        out.setdefault(s, s)
    for s in d.get("populares") or []:
        out.setdefault(s, s)
    return out


def leer_prompt(nombre):
    """Prompt de pipeline/prompts/<nombre>.md sin el comentario <!-- ... --> del principio."""
    txt = (PROMPTS / f"{nombre}.md").read_text(encoding="utf-8")
    return re.sub(r"^\s*<!--.*?-->\s*", "", txt, count=1, flags=re.S).strip()


def _expandir(x, defs):
    """Reemplaza {"$ref": "#/$defs/x"} por la definición (el esquema se manda sin referencias)."""
    if isinstance(x, dict):
        if "$ref" in x:
            return _expandir(defs[x["$ref"].rsplit("/", 1)[-1]], defs)
        return {k: _expandir(v, defs) for k, v in x.items() if k != "$defs"}
    if isinstance(x, list):
        return [_expandir(v, defs) for v in x]
    return x


def esquema(tickers):
    """Esquema "noticia" de pipeline/prompts/esquemas.json (fuente única), sin $ref y con los símbolos de la app."""
    e = json.loads((PROMPTS / "esquemas.json").read_text(encoding="utf-8"))["noticia"]
    out = _expandir(e, e.get("$defs") or {})
    out["properties"]["empresas"]["items"]["properties"]["simbolo"]["enum"] = list(tickers)
    return out


def sistema(syms):
    lista = "\n".join(f"{s} = {n}" for s, n in syms.items())
    return leer_prompt("noticia").replace("{{LISTA}}", lista)


def tema_txt(k, syms):
    if k == "MERCADO":
        return "Wall Street / mercado de acciones de EE. UU. en general"
    if k == "MUNDO":
        return "Economía mundial"
    return f"{k} ({syms.get(k, k)})"


def usuario(n, k, syms, articulo):
    partes = [f"Tema en la app: {tema_txt(k, syms)}",
              f"Medio: {n.get('f', '')}", f"Fecha: {n.get('d', '')}", f"Idioma original: {n.get('l', '')}",
              f"Título: {n.get('t', '')}"]
    if n.get("x"):
        partes.append(f"Descripción del medio: {n['x']}")
    if articulo:
        partes.append(f"<articulo>\n{articulo}\n</articulo>")
    else:
        partes.append("(No hay texto del artículo disponible: usa solo el título y la descripción.)")
    return "\n".join(partes)


# ---------------------------------------------------------------- lectura del artículo
_robots = {}
PAYWALL = re.compile(r'"isAccessibleForFree"\s*:\s*"?(?:false|False)|class="[^"]*(?:paywall|subscriber-only|premium-content|meteredContent)'
                     r'|<meta[^>]+content_tier["\'][^>]+content=["\'](?:locked|metered)', re.I)


def permitido(url):
    p = urlparse(url)
    base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            req = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=6) as r:
                rp.parse(r.read(200_000).decode("utf-8", "replace").splitlines())
        except Exception:  # noqa: BLE001  sin robots.txt legible: se permite, como hacen los navegadores
            rp.parse([])
        _robots[base] = rp
    return _robots[base].can_fetch("Seed-noticias", url)


def articulo(url, maxc):
    """Texto visible de los párrafos del artículo, o "" si no es accesible (robots, muro de pago, error)."""
    if not re.match(r"^https?://", url or "") or not permitido(url):
        return ""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en,es;q=0.8"})
        with urllib.request.urlopen(req, timeout=10) as r:
            if "html" not in (r.headers.get("Content-Type") or ""):
                return ""
            cuerpo = r.read(1_500_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    except Exception:  # noqa: BLE001
        return ""
    if PAYWALL.search(cuerpo):
        return ""
    cuerpo = re.sub(r"(?is)<(script|style|nav|header|footer|aside|form|figure)[^>]*>.*?</\1>", " ", cuerpo)
    m = re.search(r"(?is)<article[^>]*>(.*?)</article>", cuerpo)
    zona = m.group(1) if m else cuerpo
    pars = []
    for p in re.findall(r"(?is)<p[^>]*>(.*?)</p>", zona):
        t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", p))).strip()
        if len(t) >= 60 and not re.search(r"cookie|subscribe|suscr[ií]b|newsletter|sign up|all rights reserved", t, re.I):
            pars.append(t)
    txt = "\n".join(pars)
    if len(txt) > maxc:
        txt = txt[:maxc].rsplit(" ", 1)[0] + " […]"
    return txt


# ---------------------------------------------------------------- resultado -> formato compacto de la app
TONO = {"positivo": "p", "negativo": "n", "mixto": "m", "neutral": "0"}


def limpio5(o):
    o = o or {}
    es, en = (o.get("es") or "").strip(), (o.get("en") or "").strip()
    # si falta un idioma: español -> inglés y el resto -> inglés (o español si no hay inglés)
    return {l: (o.get(l) or (en or es if l != "es" else es or en)).strip() for l in LANGS}


EFECTO = {"sube": "u", "baja": "d", "mixto": "m", "neutral": "0"}
NIVEL = {"baja": 1, "media": 2, "alta": 3}
TIPO = {"empresa": "e", "fondo": "f", "sector": "s", "materia_prima": "r", "moneda": "x", "cripto": "c", "pais": "p"}
PLAZO = {"dias": "c", "meses": "m", "anios": "l"}


def simbolo_app(simbolo, tickers):
    """Lleva el símbolo que dio la IA al de la app (para que sea tocable). "" si no existe en la app."""
    s = (simbolo or "").strip().upper()
    if not s:
        return ""
    for c in (s, s.replace(".", "-"), s + "-USD", {"BTC": "BTC-USD", "ETH": "ETH-USD", "GOLD": "GLD", "XAU": "GLD"}.get(s, "")):
        if c and c in tickers:
            return c
    return ""


def lista5(xs, n):
    return [y for y in (limpio5(x) for x in (xs or [])[:n]) if y["es"]]


def compactar_afectados(lista, tickers):
    af = []
    for a in lista or []:
        n = limpio5(a.get("nombre") if isinstance(a.get("nombre"), dict) else {"es": a.get("nombre") or ""})
        if not n["es"] or len(af) >= 8:
            continue
        x = {"n": {l: v[:60] for l, v in n.items()}, "k": TIPO.get(a.get("tipo"), "e"), "x": EFECTO.get(a.get("efecto"), "0"),
             "i": NIVEL.get(a.get("intensidad"), 1), "h": PLAZO.get(a.get("plazo"), "c"), "y": limpio5(a.get("porque"))}
        s = simbolo_app(a.get("simbolo"), tickers)
        if s:
            x["s"] = s
        elif (a.get("simbolo") or "").strip():
            x["sx"] = a["simbolo"].strip()[:16]  # cotiza, pero no está en la app: se muestra sin enlace
        af.append(x)
    af.sort(key=lambda x: -x["i"])
    return af


def fecha_ok(f):
    return f if re.match(r"^\d{4}-\d{2}-\d{2}$", f or "") else ""


def compactar(salida, modelo, fuente, tickers):
    """Respuesta de la IA -> formato corto que lee app/ia.js (formato 2: tres niveles y dos lecturas).
      b  = básico   {r: resumen, f: a favor, c: en contra}
      nm = normal   {q: qué pasó, pq: por qué pasó, pi: por qué importa, f: [a favor], c: [en contra]}
      av = avanzado {mc: mecanismos, f: [...], c: [...], rg: [riesgos], vg: [{f: fecha, y: qué mirar}]}
      tm = términos [{t, d}] · e = empresas (cartera) · d = {af: afectados, ns, ct, cy}
      r y p repiten el resumen básico y "por qué importa" para quien lee el formato 1 (Tu informe, Tu semana)."""
    emp = []
    for e in salida.get("empresas") or []:
        s = e.get("simbolo")
        if s not in tickers or any(x["s"] == s for x in emp):
            continue
        emp.append({"s": s, "q": NIVEL.get(e.get("confianza"), 1),
                    "c": [TONO.get(e["corto"]["tono"], "0"), limpio5(e["corto"]["texto"])],
                    "l": [TONO.get(e["largo"]["tono"], "0"), limpio5(e["largo"]["texto"])]})
    b, nm, av = salida.get("basico") or {}, salida.get("normal") or {}, salida.get("avanzado") or {}
    basico = {"r": limpio5(b.get("resumen")), "f": limpio5(b.get("a_favor")), "c": limpio5(b.get("en_contra"))}
    normal = {"q": limpio5(nm.get("que_paso")), "pq": limpio5(nm.get("por_que_paso")), "pi": limpio5(nm.get("por_que_importa")),
              "f": lista5(nm.get("a_favor"), 3), "c": lista5(nm.get("en_contra"), 3)}
    avanz = {"mc": limpio5(av.get("mecanismos")), "f": lista5(av.get("a_favor"), 4), "c": lista5(av.get("en_contra"), 4),
             "rg": lista5(av.get("riesgos"), 3),
             "vg": [{"f": fecha_ok(v.get("fecha")), "y": limpio5(v.get("que"))} for v in (av.get("datos_a_mirar") or [])[:3]
                    if (v.get("que") or {}).get("es")]}
    tm = [{"t": {l: v[:60] for l, v in limpio5(x.get("termino")).items()}, "d": limpio5(x.get("definicion"))}
          for x in (salida.get("terminos") or [])[:4] if (x.get("termino") or {}).get("es")]
    d = {"af": compactar_afectados(salida.get("afectados"), tickers), "ns": limpio5(salida.get("no_sabemos")),
         "ct": NIVEL.get(salida.get("certeza"), 1), "cy": limpio5(salida.get("certeza_porque"))}
    return {"f": 2, "rel": 1 if salida.get("relevante", True) else 0,
            "b": basico, "nm": normal, "av": avanz, "tm": tm, "e": emp[:4], "d": d,
            "r": basico["r"], "p": normal["pi"],
            "m": "sonnet" if "sonnet" in modelo else "haiku", "a": fuente,
            "t": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}


def costo(usage, modelo, batch):
    p = PRECIOS.get(modelo, PRECIOS["claude-haiku-5-5"])
    g = lambda k: getattr(usage, k, None) or 0  # noqa: E731
    usd = (g("input_tokens") * p["in"] + g("cache_creation_input_tokens") * p["cache_w"]
           + g("cache_read_input_tokens") * p["cache_r"] + g("output_tokens") * p["out"]) / 1e6
    return usd * (DESCUENTO_BATCH if batch else 1), g("input_tokens") + g("cache_creation_input_tokens") + g("cache_read_input_tokens"), g("output_tokens")


# ---------------------------------------------------------------- noticias
def todas_las_noticias():
    d = leer_json(NOTICIAS, {"temas": {}})
    out = []
    for k, v in (d.get("temas") or {}).items():
        for n in v:
            if n.get("u"):
                out.append((k, n))
    return out


def movimiento(k):
    p = (leer_json(MERCADO, {}).get("precios") or {}).get("VOO" if k == "MERCADO" else k) or {}
    return abs(p.get("cambio") or 0)


def publicar(cache, vivos, destino=SALIDA, extra=None):
    n = {u: e for u, e in cache["hechos"].items() if u in vivos}
    datos = {"v": 1, "generado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "n": n}
    if extra:
        datos.update(extra)
    destino.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(n)


def podar(cache, dias):
    lim = (datetime.now(timezone.utc) - timedelta(days=dias)).strftime("%Y-%m-%d")
    cache["hechos"] = {u: e for u, e in cache["hechos"].items() if (e.get("t") or "9999") >= lim}
    cache["uso"] = {d: v for d, v in cache["uso"].items() if d >= lim}


def anotar_uso(cache, usd=0.0, llamadas=0, tin=0, tout=0, estimado=0.0):
    u = cache["uso"].setdefault(hoy(), {"llamadas": 0, "usd": 0.0, "usd_estimado": 0.0, "tok_in": 0, "tok_out": 0})
    u["llamadas"] += llamadas
    u["usd"] = round(u["usd"] + usd, 6)
    u["usd_estimado"] = round(max(0.0, u["usd_estimado"] + estimado), 6)
    u["tok_in"] += tin
    u["tok_out"] += tout


def gastado_hoy(cache):
    u = cache["uso"].get(hoy()) or {}
    # lo real ya recibido + lo estimado de lotes aún en curso
    return u.get("llamadas", 0), u.get("usd", 0.0) + u.get("usd_estimado", 0.0)


def estimar_usd(chars_in, modelo, batch, c):
    """Estimación conservadora antes de enviar: ~2.8 caracteres por token (tokenizador nuevo, texto multilingüe)."""
    p = PRECIOS.get(modelo, PRECIOS["claude-haiku-5-5"])
    # salida estimada con los 3 niveles y las dos lecturas en 5 idiomas + pensamiento (docs/informe-ia.md)
    tin, tout = chars_in / 2.8, SALIDA_TOKENS + (900 if c["esfuerzo"] != "low" else 400)
    return (tin * p["in"] + tout * p["out"]) / 1e6 * (DESCUENTO_BATCH if batch else 1)


def recibir(cache, msg, url, modelo, batch, tickers, fuente, est):
    """Procesa un mensaje terminado. Devuelve True si quedó guardado."""
    usd, tin, tout = costo(msg.usage, modelo, batch)
    anotar_uso(cache, usd=usd, tin=tin, tout=tout, estimado=-est)
    if msg.stop_reason != "end_turn":  # refusal, max_tokens...
        cache["fallos"][url] = cache["fallos"].get(url, 0) + 1
        print(f"  sin análisis ({msg.stop_reason}): {url[:80]}", flush=True)
        return False
    texto = next((b.text for b in msg.content if b.type == "text"), "")
    try:
        salida = json.loads(texto)
    except ValueError:
        cache["fallos"][url] = cache["fallos"].get(url, 0) + 1
        return False
    cache["hechos"][url] = compactar(salida, modelo, fuente, tickers)
    cache["fallos"].pop(url, None)
    return True


def main():
    args = set(sys.argv[1:])
    c = cfg()
    syms = simbolos()
    tickers = list(syms)
    if "--semanal" in args:  # gancho de "Tu semana" con IA (apagado; ver docs/costos-ia.md)
        return semanal(c, medir_solo="--medir" in args)
    if "--simular" in args:
        return simular(tickers)
    if "--medir" in args:
        return medir(c, syms)
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("IA: no existe el secreto ANTHROPIC_API_KEY; se salta este paso (la app muestra lo de siempre).")
        return

    import anthropic  # solo hace falta con clave
    from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
    from anthropic.types.messages.batch_create_params import Request

    cliente = anthropic.Anthropic()
    cache = leer_json(CACHE, {})
    for k in ("hechos", "fallos", "uso"):
        cache.setdefault(k, {})
    cache.setdefault("pendientes", [])
    podar(cache, c["dias_cache"])
    noticias = todas_las_noticias()
    vivos = {n["u"] for _, n in noticias}

    # 1) Recoger lotes enviados en ejecuciones anteriores
    def recoger(esperar_hasta=0.0):
        for lote in list(cache["pendientes"]):
            while True:
                b = cliente.messages.batches.retrieve(lote["id"])
                if b.processing_status == "ended" or time.time() > esperar_hasta:
                    break
                time.sleep(30)
            if b.processing_status != "ended":
                if (datetime.now(timezone.utc) - datetime.fromisoformat(lote["creado"])).total_seconds() > 26 * 3600:
                    cache["pendientes"].remove(lote)  # los lotes vencen a las 24 h
                continue
            ok = 0
            for r in cliente.messages.batches.results(lote["id"]):
                it = lote["items"].get(r.custom_id)
                if not it:
                    continue
                if r.result.type == "succeeded":
                    ok += recibir(cache, r.result.message, it["u"], it["m"], True, tickers, it["a"], it["e"])
                else:  # errored / canceled / expired: se reintenta en otra ejecución
                    anotar_uso(cache, estimado=-it["e"])
                    cache["fallos"][it["u"]] = cache["fallos"].get(it["u"], 0) + 1
            cache["pendientes"].remove(lote)
            print(f"IA: lote {lote['id']} recogido: {ok} de {len(lote['items'])} con análisis", flush=True)

    recoger()

    # 2) Elegir noticias nuevas (más recientes y de empresas que se mueven más, primero)
    en_lote = {it["u"] for l in cache["pendientes"] for it in l["items"].values()}
    nuevas = [(k, n) for k, n in noticias
              if n["u"] not in cache["hechos"] and n["u"] not in en_lote and cache["fallos"].get(n["u"], 0) <= c["reintentos"]]
    nuevas.sort(key=lambda kn: (kn[1].get("d", ""), movimiento(kn[0])), reverse=True)
    llamadas, usd = gastado_hoy(cache)
    cupo = min(c["max_por_ejecucion"], c["tope_llamadas_dia"] - llamadas)
    if cupo <= 0 or usd >= c["tope_usd_dia"]:
        print(f"IA: tope diario alcanzado ({llamadas} llamadas, ~{usd:.3f} USD); quedan {len(nuevas)} para mañana.")
        nuevas = []
    nuevas = nuevas[:max(cupo, 0)]
    importantes_hoy = cache["uso"].get(hoy(), {}).get("sonnet", 0)

    with ThreadPoolExecutor(8) as ex:
        textos = list(ex.map(lambda kn: articulo(kn[1]["u"], c["max_chars_articulo"]), nuevas))

    sis = sistema(syms)
    fmt = {"type": "json_schema", "schema": esquema(tickers)}
    pedidos = []
    for (k, n), art in zip(nuevas, textos):
        modelo = c["modelo"]
        if importantes_hoy < c["importantes_por_dia"] and (movimiento(k) >= c["importante_si_mueve"]):
            modelo = c["modelo_importantes"]
            importantes_hoy += 1
        msg_u = usuario(n, k, syms, art)
        est = estimar_usd(len(sis) + len(msg_u), modelo, c["usar_batch"], c)
        if usd + est > c["tope_usd_dia"]:
            print("IA: se llegó al tope de dólares del día; el resto queda para mañana.")
            break
        usd += est
        params = {
            "model": modelo, "max_tokens": c["max_tokens"],
            # Instrucciones fijas primero y marcadas para caché: se cobran a ~10 % en las siguientes llamadas.
            "system": [{"type": "text", "text": sis, "cache_control": {"type": "ephemeral"}}],
            "messages": [{"role": "user", "content": msg_u}],
            "output_config": {"effort": c["esfuerzo"], "format": fmt},
        }
        pedidos.append({"id": cid(n["u"]), "u": n["u"], "m": modelo, "a": "art" if art else "tit", "e": est, "params": params})
    cache["uso"].setdefault(hoy(), {"llamadas": 0, "usd": 0.0, "usd_estimado": 0.0, "tok_in": 0, "tok_out": 0})
    cache["uso"][hoy()]["sonnet"] = importantes_hoy

    # 3) Enviar
    if pedidos and c["usar_batch"] and "--directo" not in args:
        lote = cliente.messages.batches.create(requests=[
            Request(custom_id=p["id"], params=MessageCreateParamsNonStreaming(**p["params"])) for p in pedidos])
        cache["pendientes"].append({"id": lote.id, "creado": datetime.now(timezone.utc).isoformat(),
                                    "items": {p["id"]: {k: p[k] for k in ("u", "m", "a", "e")} for p in pedidos}})
        anotar_uso(cache, llamadas=len(pedidos), estimado=sum(p["e"] for p in pedidos))
        print(f"IA: lote {lote.id} enviado con {len(pedidos)} noticias", flush=True)
        CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")  # por si se corta la espera
        recoger(time.time() + 60 * c["esperar_minutos"])
    elif pedidos:
        for p in pedidos:
            anotar_uso(cache, llamadas=1, estimado=p["e"])
            try:
                msg = cliente.messages.create(**p["params"])
            except anthropic.RateLimitError:
                anotar_uso(cache, estimado=-p["e"])
                print("IA: límite de velocidad; el resto queda para la próxima ejecución.")
                break
            except anthropic.APIStatusError as e:
                anotar_uso(cache, estimado=-p["e"])
                cache["fallos"][p["u"]] = cache["fallos"].get(p["u"], 0) + 1
                print(f"IA: error {e.status_code} en {p['u'][:80]}")
                continue
            except anthropic.APIConnectionError:
                anotar_uso(cache, estimado=-p["e"])
                print("IA: sin conexión con la API; se reintenta en la próxima ejecución.")
                break
            recibir(cache, msg, p["u"], p["m"], False, tickers, p["a"], p["e"])

    CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
    total = publicar(cache, vivos)
    u = cache["uso"].get(hoy(), {})
    print(f"IA: {total} de {len(vivos)} noticias con análisis · hoy {u.get('llamadas', 0)} llamadas, "
          f"{u.get('usd', 0):.4f} USD reales (+{u.get('usd_estimado', 0):.4f} en curso)", flush=True)


# ---------------------------------------------------------------- "Tu semana" con IA (gancho, apagado)
# Pedido que sube la app de cada Premium que lo acepte (SOLO porcentajes, nunca montos ni nombres):
#   {"lang": "es", "sem": "2026-12-07", "w": -1.2, "sp": -0.8, "plan": "more", "racha": 4,
#    "top": [{"s": "NVDA", "w": -4.1, "q": 63}], "pesos": [{"s": "NVDA", "p": 40}],
#    "noticias": ["https://…"], "fechas": [{"f": "2026-12-10", "t": "Fed"}]}
# Las noticias se cruzan con el análisis ya hecho de cada una (pipeline/.ia.json), así no se paga dos veces.
PEDIDO_EJEMPLO = {"lang": "es", "sem": "2026-12-07", "w": -1.2, "sp": -0.8, "plan": "more", "racha": 4,
                  "top": [{"s": "NVDA", "w": -4.1, "q": 63}, {"s": "VOO", "w": -0.8, "q": 22}, {"s": "MELI", "w": 2.0, "q": -9}],
                  "pesos": [{"s": "NVDA", "p": 40}, {"s": "VOO", "p": 45}, {"s": "MELI", "p": 15}],
                  "noticias": [], "fechas": [{"f": "2026-12-10", "t": "Decisión de tasas de la Fed"}]}


def sistema_semana():
    return leer_prompt("semana")


def usuario_semana(pedido, cache):
    noticias = []
    for u in pedido.get("noticias", [])[:6]:
        h = (cache.get("hechos") or {}).get(u) or {}
        r = (h.get("r") or {}).get(pedido.get("lang", "es")) if isinstance(h.get("r"), dict) else None
        if r:
            noticias.append(r[:400])
    datos = {k: pedido.get(k) for k in ("lang", "w", "sp", "plan", "racha", "top", "pesos", "fechas")}
    return json.dumps({"semana": datos, "resumen_noticias": noticias}, ensure_ascii=False)


def semanal(c, medir_solo=False):
    """Gancho del texto IA semanal. Apagado por defecto: no lee pedidos ni llama a nada."""
    cache = leer_json(CACHE, {"hechos": {}})
    if medir_solo:
        sis, us = sistema_semana(), usuario_semana(PEDIDO_EJEMPLO, cache)
        print(json.dumps({"chars_sistema": len(sis), "chars_usuario": len(us),
                          "tokens_entrada_aprox": round((len(sis) + len(us)) / 3.7 * 1.3),
                          "tokens_salida_max": c["semanal_max_tokens"]}, ensure_ascii=False, indent=1))
        return
    if not c.get("semanal_activo"):
        print("IA semanal: apagada (semanal_activo = false). Nada que hacer.")
        return
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("IA semanal: falta ANTHROPIC_API_KEY; se salta.")
        return
    # Al activarlo (ver docs/costos-ia.md): leer pedidos con la RPC bot_semana_pedidos (máx. semanal_tope_usuarios),
    # mandar un lote (Message Batches) con sistema_semana() en caché y usuario_semana(pedido) por persona, y guardar
    # cada texto con bot_semana_guardar(p, user_id, semana, texto). Hasta entonces no se implementa el envío para que
    # sea imposible gastar por error.
    print("IA semanal: activada en la configuración, pero el envío todavía no está conectado (ver docs/costos-ia.md).")


# ---------------------------------------------------------------- simular y medir (sin clave, sin gasto)
def simular(tickers):
    """Pone los análisis de ejemplo en las noticias actuales (la misma URL si sigue; si no, la más nueva del tema)."""
    ej = leer_json(EJEMPLOS, [])
    noticias = todas_las_noticias()
    cache = {"hechos": {}}
    usados = set()
    for e in ej:
        mismas = [n for k, n in noticias if k == e["k"] and n["u"] not in usados]
        # si la noticia original ya no está: la del mismo tema que comparta las palabras clave del título
        cand = ([n for k, n in noticias if n["u"] == e["u"]]
                or [n for p in e.get("palabras", []) for n in mismas if p.lower() in (n.get("t") or "").lower()])  # sin coincidencia, no se pone: el ejemplo hablaría de otra noticia
        if not cand:
            continue
        n = cand[0]
        usados.add(n["u"])
        x = compactar(e["salida"], "claude-haiku-5-5", "tit", tickers)
        x["ej"] = 1  # la app muestra "Ejemplo"
        cache["hechos"][n["u"]] = x
        print(f"  ejemplo {e['k']:8} -> {n['t'][:90]}")
    total = publicar(cache, {n["u"] for _, n in noticias}, SALIDA_EJEMPLO, {"ejemplo": 1})
    print(f"IA (simulación): {total} análisis de ejemplo en {SALIDA_EJEMPLO.relative_to(RAIZ)} · ábrelos con ?iaejemplo")


def medir(c, syms):
    """Arma los prompts reales de las noticias actuales (leyendo artículos) y mide caracteres.
    Para medir sin red, con las 6 noticias de prueba: python3 pipeline/prompts/probar.py --medir"""
    noticias = todas_las_noticias()[: int(os.environ.get("IA_MEDIR_N", "30"))]
    with ThreadPoolExecutor(8) as ex:
        textos = list(ex.map(lambda kn: articulo(kn[1]["u"], c["max_chars_articulo"]), noticias))
    sis = sistema(syms)
    esq = json.dumps(esquema(list(syms)), ensure_ascii=False)
    us = [len(usuario(n, k, syms, a)) for (k, n), a in zip(noticias, textos)]
    con = sum(1 for a in textos if a)
    ej = leer_json(EJEMPLOS, [])
    outs = [len(json.dumps(e["salida"], ensure_ascii=False)) for e in ej]
    r = {"noticias": len(noticias), "con_articulo": con, "chars_sistema": len(sis), "chars_esquema": len(esq),
         "chars_usuario_prom": round(sum(us) / max(len(us), 1)), "chars_usuario_max": max(us or [0]),
         "chars_usuario_con_art_prom": round(sum(u for u, a in zip(us, textos) if a) / max(con, 1)),
         "chars_usuario_sin_art_prom": round(sum(u for u, a in zip(us, textos) if not a) / max(len(us) - con, 1)),
         "chars_salida_ejemplos_prom": round(sum(outs) / max(len(outs), 1)) if outs else 0}
    print(json.dumps(r, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
