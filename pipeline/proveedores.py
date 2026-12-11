"""Proyecto Py: proveedores de datos intercambiables.

Cada proveedor es una función con la misma forma de entrada y salida. Para usar otro
(por ejemplo una API de noticias de pago), escribe su función aquí, regístrala en
PRECIOS o NOTICIAS y pon su nombre en pipeline/config.json.

Precios -> función(símbolo) devuelve:
  {"nombre", "precio", "cambio", "max52", "min52", "serie": [[fecha, cierre], ...], "div12": suma de dividendos 12 meses,
   "divs": [[fecha ex-dividendo, monto por acción], ...] los últimos 12 (opcional; sirve para las fechas de dividendos)}
Noticias -> función(consulta, clave) devuelve:
  [{"t": título, "u": enlace, "f": fuente, "l": idioma, "d": "AAAAMMDDTHHMM"}, ...]
"""
import json
import os
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

UA = "Mozilla/5.0 (X11; Linux x86_64) proyecto-py"
DIARIOS = 260  # último año: un punto por día; antes: uno por semana
EXT = True  # pedir también el precio fuera de horario (datos.py lo apaga: ese dato ya viene de cotizaciones.py)


def pedir(url, intentos=3, espera=6):
    for i in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return urllib.request.urlopen(req, timeout=30).read()
        except Exception:
            if i == intentos - 1:
                raise
            time.sleep(espera)


# ---------------- Precios ----------------

def _serie(fechas, cierres):
    p = [(datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d"), round(c, 4 if c < 10 else 2))
         for t, c in zip(fechas, cierres) if c is not None]
    return [list(x) for x in p[:-DIARIOS][::5] + p[-DIARIOS:]]


def precios_yahoo(s):
    """Gratis, pero no oficial: sirve para el prototipo, no para lanzar."""
    r = json.loads(pedir("https://query1.finance.yahoo.com/v8/finance/chart/" + urllib.parse.quote(s)
                         + "?range=5y&interval=1d&events=div"))["chart"]["result"][0]
    m = r["meta"]
    sr = _serie(r["timestamp"], r["indicators"]["quote"][0]["close"])
    hoy = datetime.fromtimestamp(m.get("regularMarketTime", r["timestamp"][-1]), timezone.utc).strftime("%Y-%m-%d")
    px = round(m["regularMarketPrice"], 4 if m["regularMarketPrice"] < 10 else 2)
    if sr and sr[-1][0] == hoy:
        sr[-1][1] = px
    elif sr and sr[-1][0] < hoy:
        sr.append([hoy, px])
    hace_un_ano = time.time() - 365 * 86400
    divs = (r.get("events") or {}).get("dividends") or {}
    div12 = round(sum(d["amount"] for d in divs.values() if d["date"] >= hace_un_ano), 4)
    out = {"nombre": m.get("longName") or m.get("shortName") or s, "precio": m["regularMarketPrice"],
           "cambio": round(m.get("regularMarketChangePercent") or 0, 2), "max52": m.get("fiftyTwoWeekHigh"),
           "min52": m.get("fiftyTwoWeekLow"), "serie": sr, "div12": div12,
           "divs": ultimos_divs((datetime.fromtimestamp(d["date"], timezone.utc).strftime("%Y-%m-%d"), d["amount"])
                                for d in divs.values() if d.get("amount"))}
    ext = fuera_de_horario(s, m) if EXT else None
    if ext:
        out["ext"] = ext
    moneda = m.get("currency") or "USD"
    # Los pares de monedas (COP=X: pesos por 1 USD) NO se pasan a dólares: el precio ya es el tipo de cambio.
    # (Pasarlos dejaba COP, ARS, CLP y PEN en 1 y los totales en pesos salían inflados; 11 dic 2026.)
    if moneda != "USD" and not s.endswith("=X"):
        a_dolares(out, moneda)
    return out


def a_dolares(out, moneda):
    """La app trabaja en dólares: lo que cotiza en otra moneda (WALMEX.MX en MXN, VWCE.DE en EUR, ECOPETROL.CL en COP,
    VUSA.L en GBP y SWDA.L en peniques GBp) se pasa a USD día por día con la historia del tipo de cambio de Yahoo
    (MXN=X = cuántos pesos vale 1 USD). Así la serie en dólares incluye el movimiento de la moneda, como la ve
    alguien que mide en dólares; la app luego la pasa a la moneda de cada persona."""
    cod = "GBP" if moneda in ("GBp", "GBX") else moneda.upper()
    div = 100 if moneda in ("GBp", "GBX") else 1
    r = json.loads(pedir("https://query1.finance.yahoo.com/v8/finance/chart/" + urllib.parse.quote(cod + "=X")
                         + "?range=5y&interval=1d"))["chart"]["result"][0]
    fx = sorted((datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d"), c)
                for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c)
    hoy = r["meta"]["regularMarketPrice"]
    if not fx or not hoy:
        raise RuntimeError("sin tipo de cambio " + cod)
    import bisect
    fechas = [d for d, _ in fx]

    def tasa(d):
        i = bisect.bisect_right(fechas, d) - 1
        return fx[max(i, 0)][1]

    def usd(v, t):
        v = v / div / t
        return round(v, 4 if v < 10 else 2)
    out["serie"] = [[d, usd(c, tasa(d))] for d, c in out["serie"]]
    for k in ("precio", "max52", "min52"):
        if out.get(k):
            out[k] = usd(out[k], hoy)
    out["div12"] = round(out.get("div12", 0) / div / hoy, 4)
    out["divs"] = [[d, round(v / div / tasa(d), 6)] for d, v in out.get("divs", [])]
    if out.get("ext"):
        out["ext"]["p"] = usd(out["ext"]["p"], hoy)
    out["moneda"] = moneda
    return out


def fuera_de_horario(s, m):
    """Precio después del cierre (post) o antes de abrir (pre), como lo muestran los brókers.
    Solo acciones y fondos de EE. UU.; cripto, monedas e índices no tienen ese horario."""
    if "-" in s or "=" in s or s.startswith("^") or m.get("exchangeTimezoneName") != "America/New_York":
        return None
    try:
        r = json.loads(pedir("https://query1.finance.yahoo.com/v8/finance/chart/" + urllib.parse.quote(s)
                             + "?range=5d&interval=5m&includePrePost=true"))["chart"]["result"][0]
        pts = [(t, c) for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c]
        if not pts:
            return None
        t, c = pts[-1]
        reg = m.get("regularMarketTime") or 0
        if t <= reg + 120 or abs(c / m["regularMarketPrice"] - 1) > 0.3:
            return None
        from zoneinfo import ZoneInfo
        ny = ZoneInfo("America/New_York")
        k = "pre" if datetime.fromtimestamp(t, ny).date() > datetime.fromtimestamp(reg, ny).date() else "post"
        return {"p": round(c, 4 if c < 10 else 2), "t": datetime.fromtimestamp(t, timezone.utc).isoformat(timespec="minutes"), "k": k}
    except Exception as e:
        print("fuera de horario", s, e, flush=True)
        return None


def _clave(env):
    k = os.environ.get(env, "").strip()
    if not k:
        raise LookupError("falta la variable " + env)
    return k


def ultimos_divs(divs, n=12):
    """Los últimos n dividendos como [["AAAA-MM-DD", monto], ...] (de más viejo a más nuevo), sin repetidos."""
    vistos = {}
    for d, m in divs:
        try:
            vistos[str(d)[:10]] = round(float(m), 6)
        except (TypeError, ValueError):
            continue
    return [[d, m] for d, m in sorted(vistos.items()) if m > 0][-n:]


def _armar(s, nombre, puntos, divs=()):
    """puntos: [(\"AAAA-MM-DD\", cierre)] en cualquier orden; divs: [(\"AAAA-MM-DD\", monto)]."""
    puntos = sorted((d[:10], float(c)) for d, c in puntos if c not in (None, ""))
    if len(puntos) < 2:
        raise RuntimeError("sin datos para " + s)
    puntos = puntos[-5 * 252:]
    p = [(d, round(c, 4 if c < 10 else 2)) for d, c in puntos]
    serie = [list(x) for x in p[:-DIARIOS][::5] + p[-DIARIOS:]]
    ult, ant = puntos[-1][1], puntos[-2][1]
    anio = [c for _, c in puntos[-252:]]
    desde = datetime.fromtimestamp(time.time() - 365 * 86400, timezone.utc).strftime("%Y-%m-%d")
    return {"nombre": nombre or s, "precio": ult, "cambio": round((ult / ant - 1) * 100, 2) if ant else 0,
            "max52": max(anio), "min52": min(anio), "serie": serie,
            "div12": round(sum(float(m) for d, m in divs if d[:10] >= desde), 4), "divs": ultimos_divs(divs)}


def _desde(anos=5):
    return datetime.fromtimestamp(time.time() - anos * 365.25 * 86400, timezone.utc).strftime("%Y-%m-%d")


def precios_twelvedata(s):
    """Twelve Data. Gratis: 800 consultas/día, solo uso personal. Pago (plan Business) para uso comercial."""
    k = _clave("TWELVEDATA_KEY")
    r = json.loads(pedir("https://api.twelvedata.com/time_series?interval=1day&outputsize=1300&symbol="
                         + urllib.parse.quote(s.replace("-USD", "/USD") if s.endswith("-USD") else s.replace("-", "."))
                         + "&apikey=" + k, intentos=2))
    if r.get("status") == "error":
        raise RuntimeError(r.get("message", "error"))
    return _armar(s, None, [(v["datetime"], v["close"]) for v in r.get("values", [])])


def precios_eodhd(s):
    """EODHD. Cierre diario de casi todas las bolsas; plan comercial aparte. Clave en EODHD_KEY."""
    k = _clave("EODHD_KEY")
    cod = (s.replace("-USD", "-USD.CC") if s.endswith("-USD") else s.replace(".", "-") + ".US")
    base = "https://eodhd.com/api/%s/" + urllib.parse.quote(cod) + "?fmt=json&api_token=" + k + "&from=" + _desde()
    eod = json.loads(pedir(base % "eod", intentos=2))
    try:
        divs = [(d["date"], d["value"]) for d in json.loads(pedir(base % "div", intentos=1))]
    except Exception:
        divs = []
    return _armar(s, None, [(d["date"], d.get("adjusted_close") or d["close"]) for d in eod], divs)


def precios_marketstack(s):
    """Marketstack. El plan más barato (unos 10 USD/mes) ya dice "uso comercial". Clave en MARKETSTACK_KEY."""
    k = _clave("MARKETSTACK_KEY")
    url = ("https://api.marketstack.com/v2/eod?limit=1000&access_key=" + k + "&symbols="
           + urllib.parse.quote(s.replace("-", ".")) + "&date_from=" + _desde())
    puntos, divs, off = [], [], 0
    while True:
        r = json.loads(pedir(url + "&offset=%d" % off, intentos=2))
        if "error" in r:
            raise RuntimeError(r["error"].get("message", "error"))
        for d in r.get("data", []):
            puntos.append((d["date"], d.get("adj_close") or d["close"]))
            if d.get("dividend"):
                divs.append((d["date"], d["dividend"]))
        pag = r.get("pagination", {})
        off += pag.get("count", 0)
        if not pag.get("count") or off >= pag.get("total", 0):
            break
    return _armar(s, None, puntos, divs)


CRIPTO_ID = {"BTC": "bitcoin", "ETH": "ethereum", "SOL": "solana", "XRP": "ripple", "DOGE": "dogecoin",
             "ADA": "cardano", "BNB": "binancecoin"}


def precios_coingecko(s):
    """CoinGecko. Gratis (Demo) con mención obligatoria, 1 año de historia; uso comercial desde el plan Basic.
    Clave opcional en COINGECKO_KEY (sin ella usa el acceso libre, más lento)."""
    cid = CRIPTO_ID.get(s.replace("-USD", ""))
    if not cid:
        raise LookupError("cripto sin id: " + s)
    k = os.environ.get("COINGECKO_KEY", "").strip()
    url = ("https://api.coingecko.com/api/v3/coins/" + cid + "/market_chart?vs_currency=usd&days=365&interval=daily"
           + ("&x_cg_demo_api_key=" + k if k else ""))
    r = json.loads(pedir(url, intentos=2, espera=20))
    dias = {}
    for t, c in r.get("prices", []):
        dias[datetime.fromtimestamp(t / 1000, timezone.utc).strftime("%Y-%m-%d")] = c
    return _armar(s, cid.capitalize(), list(dias.items()))


def precios_frankfurter(s):
    """Tipos de cambio de referencia del Banco Central Europeo, vía Frankfurter. Gratis y abiertos (citar al BCE).
    Solo monedas que publica el BCE: EUR, GBP, MXN, BRL, CAD, JPY... (no COP, ARS, CLP, PEN)."""
    m = re.fullmatch(r"([A-Z]{3})=X", s)
    if not m:
        raise LookupError("no es moneda: " + s)
    cod = m.group(1)
    url = "https://api.frankfurter.app/" + _desde() + "..?from=USD&to=" + cod
    r = json.loads(pedir(url, intentos=2))
    puntos = [(d, v[cod]) for d, v in r.get("rates", {}).items() if cod in v]
    if not puntos:
        raise LookupError("el BCE no publica " + cod)
    return _armar(s, "USD/" + cod, puntos)


PRECIOS = {"yahoo": precios_yahoo, "twelvedata": precios_twelvedata, "eodhd": precios_eodhd,
           "marketstack": precios_marketstack, "coingecko": precios_coingecko, "frankfurter": precios_frankfurter}

# Mención que la app muestra para cada fuente (algunas la exigen).
MENCION = {"yahoo": "Yahoo Finance", "twelvedata": "Twelve Data", "eodhd": "EODHD", "marketstack": "Marketstack",
           "coingecko": "CoinGecko", "frankfurter": "Banco Central Europeo (Frankfurter)"}


def tipo(s):
    if s.endswith("-USD"):
        return "cripto"
    if s.endswith("=X"):
        return "monedas"
    if s.startswith("^") or s.endswith("=F"):
        return "indices"
    return "acciones"


def precio(s, config, pausas=None):
    """Prueba en orden: el proveedor elegido para ese tipo de activo y luego los de respaldo.
    Devuelve (datos, nombre_del_proveedor)."""
    elegido = config.get("precios_por_tipo", {}).get(tipo(s)) or config.get("precios", "yahoo")
    orden = [elegido] + [x for x in config.get("respaldo", ["yahoo"]) if x != elegido]
    errores = []
    for nombre in orden:
        try:
            datos = PRECIOS[nombre](s)
            if pausas is not None:
                time.sleep(pausas.get(nombre, 0.7))
            return datos, nombre
        except Exception as e:
            errores.append("%s: %s" % (nombre, e))
    raise RuntimeError("; ".join(errores))


# ---------------- Noticias ----------------

def limpiar(t):
    """GDELT separa la puntuación con espacios ("S & P 500 , cae"): se arregla."""
    t = re.sub(r"\s+([,.;:!?%)])", r"\1", t)
    t = re.sub(r"([(])\s+", r"\1", t)
    t = re.sub(r"\b([A-Z]) & ([A-Z])\b", r"\1&\2", t)
    t = re.sub(r"\s+-\s+", " - ", t)
    t = re.sub(r"(\d), (\d{3})\b", r"\1,\2", t)
    # guion de palabra compuesta separado ("class - action" -> "class-action")
    t = re.sub(r"(?<=(\w)) - (?=(\w))", lambda m: "-" if m.group(1).islower() or m.group(2).islower() else m.group(0), t)
    t = re.sub(r"(\w) ' (\w)", r"\1'\2", t)
    return re.sub(r"\s{2,}", " ", t).strip()


def noticias_gdelt(q, clave=None):
    """Gratis y de uso libre. Limita a una consulta cada 5 s (mejor ir más despacio)."""
    url = ("https://api.gdeltproject.org/api/v2/doc/doc?query=" + urllib.parse.quote(q)
           + "&mode=artlist&maxrecords=75&format=json&timespan=3d&sort=datedesc")
    texto = pedir(url, intentos=1).decode("utf-8", "replace")
    if not texto.lstrip().startswith("{"):
        raise RuntimeError(texto[:80])
    vistos, out = set(), []
    for a in json.loads(texto).get("articles", []):
        t = limpiar(a.get("title") or "")
        k = t.lower()[:60]
        if len(t) < 25 or k in vistos or not a.get("url", "").startswith("http"):
            continue
        vistos.add(k)
        out.append({"t": t, "u": a["url"], "f": a.get("domain", ""), "l": a.get("language", ""),
                    "d": a.get("seendate", "")[:13]})
    return out


def noticias_api_futura(q, clave=None):
    """Lugar para una API de noticias de pago. La clave se lee de la variable de entorno
    que diga config.json ("noticias_api_clave_env"). Hoy no está conectada."""
    if not os.environ.get("NOTICIAS_API_KEY"):
        raise RuntimeError("No hay NOTICIAS_API_KEY: este proveedor aún no está activo")
    raise NotImplementedError("Conectar aquí la API elegida")


NOTICIAS = {"gdelt": noticias_gdelt, "api_futura": noticias_api_futura}
