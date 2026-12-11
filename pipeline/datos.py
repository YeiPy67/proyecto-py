#!/usr/bin/env python3
"""Proyecto Py: baja precios (5 años, con dividendos) y noticias, y los deja en app/data/.

De dónde sale cada cosa se elige en pipeline/config.json; los proveedores están en
pipeline/proveedores.py. Uso: datos.py [--solo-precios | --solo-noticias] [--series=N (cuántas series rehacer en esta ronda)]
"""
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from proveedores import MENCION, NOTICIAS as PROV_NOTICIAS, limpiar, precio  # noqa: F401

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "app" / "data"
CONFIG = json.loads((Path(__file__).resolve().parent / "config.json").read_text(encoding="utf-8"))

SIMBOLOS = [
    "VOO", "QQQ", "VT", "SCHD", "GLD", "^VIX", "BZ=F",
    "ANT", "NVDA", "GOOGL", "GOOG", "META", "AAPL", "MSFT", "AMZN", "TSLA", "NFLX",
    "AMD", "AVGO", "TSM", "ASML", "PLTR",
    "JPM", "V", "KO", "MELI", "NU", "EC", "CIB",
    "BTC-USD", "ETH-USD", "SOL-USD",
    # Ampliación v10: lo más común en apps como Hapi, eToro o Robinhood
    "SPY", "IVV", "VTI", "VEA", "VWO", "IWM", "DIA", "ARKK", "IBIT",
    "ORCL", "CRM", "ADBE", "INTC", "UBER", "ABNB", "SHOP", "SPOT", "PYPL", "BABA", "COIN", "HOOD", "MSTR",
    "BRK-B", "MA", "BAC", "GS",
    "WMT", "COST", "MCD", "PEP", "PG", "JNJ", "LLY", "UNH", "DIS", "NKE", "SBUX", "BA", "XOM", "CVX",
    "PBR", "VALE", "ITUB", "GGAL", "YPF",
    "XRP-USD", "DOGE-USD", "ADA-USD", "BNB-USD",
]
# Monedas locales: cuántas unidades de esa moneda vale 1 USD.
MONEDAS = {"EUR": "EUR=X", "GBP": "GBP=X", "MXN": "MXN=X", "BRL": "BRL=X", "COP": "COP=X",
           "ARS": "ARS=X", "CLP": "CLP=X", "PEN": "PEN=X", "CAD": "CAD=X", "JPY": "JPY=X"}
# Qué se busca para cada tema de noticias.
CONSULTAS = {
    "ANT": '"Anthropic"', "NVDA": "Nvidia", "GOOGL": "(Alphabet OR Google)", "META": '"Meta Platforms"',
    "AAPL": "Apple iPhone", "MSFT": "Microsoft", "AMZN": "Amazon", "TSLA": "Tesla", "AMD": '"Advanced Micro Devices"',
    "TSM": "TSMC", "MELI": "MercadoLibre", "NU": "Nubank", "BTC-USD": "bitcoin",
    "MERCADO": '("Wall Street" OR "S&P 500")', "MUNDO": '("Federal Reserve" OR "central bank" OR inflation) economy',
}
# El título tiene que mencionar el tema; si no, llegan cosas que solo lo nombran de pasada.
FILTRO = {
    "ANT": r"anthropic|claude", "NVDA": r"nvidia|huang", "GOOGL": r"google|alphabet|youtube|gemini",
    "META": r"\bmeta\b|zuckerberg|facebook|instagram|whatsapp", "AAPL": r"apple|iphone", "MSFT": r"microsoft|azure",
    "AMZN": r"amazon|\baws\b", "TSLA": r"tesla|musk", "AMD": r"\bamd\b", "TSM": r"tsmc|taiwan semi",
    "MELI": r"mercado ?libre", "NU": r"nubank|nu holdings", "BTC-USD": r"bitcoin|\bbtc\b|crypto|биткоин",
    "MERCADO": r"wall street|s&p|nasdaq|\bdow\b|stocks?\b|shares|market|bolsa|börse|bourse",
    "MUNDO": r"\bfed\b|federal reserve|central bank|inflation|econom|tariff|interest rate|recession|gdp|jobs",
}


# Anuncios de venta, ofertas y spam que se cuelan como "noticias" (no son noticias).
BASURA = re.compile(r"\bfor sale\b|\ben venta\b|\(\d+\s*(pieces|pcs|piezas|unidades)\)|\bunlocked\b|\bdesbloquead|\bbrand new\b|"
                    r"\bfree shipping\b|\benv[ií]o gratis\b|\bcoupon\b|\bcup[oó]n\b|\bpromo code\b|\bdiscount code\b|"
                    r"\bbest deals?\b|\bdeal alert\b|\b\d{2,4}\s?gb\b.*\$\s?\d|\$\s?\d[\d,.]*\s?(cad|aud|usd)\b|"
                    r"\bgiveaway\b|\bsorteo\b|\bwholesale\b|\bal por mayor\b|\bbuy now\b|\bcompra ya\b|"
                    # Horóscopos, astrología y loterías: pseudociencia o azar, nunca son noticias de una empresa
                    # (p. ej. "Gemini" del horóscopo se confundía con Gemini de Google).
                    r"hor[oó]scop|astrolog|zodiac|zod[ií]aco|\btarot\b|numerolog|\blottery\b|\bloter[ií]a\b|\bpowerball\b|"
                    r"/astrology/|/horoscope", re.I)


def es_basura(titulo):
    return bool(BASURA.search(titulo or ""))


def limpiar_titulo(t, fuente):
    """Quita la firma del medio al final ("… | NewsRadio 740 KTRH", "…, ETTelecom")."""
    palabras = [w for w in re.split(r"[.\-]", (fuente or "").lower())
                if len(w) >= 3 and w not in ("www", "com", "net", "org", "news", "html", "co", "uk")]
    partes = re.split(r"\s[–—|-]\s|\s\|\s", t or "")
    while len(partes) > 1:
        ult = partes[-1].lower()
        if any(w in ult for w in palabras) or (len(ult.split()) <= 4 and not re.search(r"\d", ult)
                                              and all(x[:1].isupper() for x in partes[-1].split() if x[:1].isalpha())):
            partes.pop()
        else:
            break
    t = " – ".join(partes)
    m = re.search(r",\s*([^,]{2,30})$", t)
    if m and any(w in m.group(1).lower() for w in palabras):
        t = t[:m.start()]
    return t.strip()


def filtrar(clave, lista):
    patron = FILTRO.get(clave)
    for n in lista:
        n["t"] = limpiar_titulo(n.get("t", ""), n.get("f", ""))
    return [n for n in lista if not es_basura(n["t"]) and not es_basura(n.get("u", "")) and (not patron or re.search(patron, n["t"], re.I))][:15]


# Categorías de la app (cat.* en app/i18n.js y app/mercado.js) según el sector GICS de Wikipedia.
CATEGORIA = {"Information Technology": "tech", "Communication Services": "tech", "Financials": "fin",
             "Consumer Discretionary": "fin", "Consumer Staples": "fin", "Health Care": "salud", "Energy": "energia",
             "Industrials": "industria", "Materials": "materiales", "Real Estate": "inmob", "Utilities": "servicios"}
SUFIJO = re.compile(r",?\s+(Inc\.?|Incorporated|Corporation|Corp\.?|Company|Co\.|plc|PLC|Ltd\.?|Limited|N\.V\.|S\.A\.(B\. de C\.V\.)?|S\.A\.A\.|AG|SE|PBC|L\.P\.)$")


def archivo_serie(s):
    """Mismo nombre que usa app/mercado.js: lo que no es letra, número, punto o guion pasa a "_"."""
    return re.sub(r"[^A-Za-z0-9.-]", "_", s) + ".json"


def universo():
    try:
        lista = json.loads((Path(__file__).resolve().parent / "universo.json").read_text(encoding="utf-8"))["simbolos"]
    except (OSError, ValueError):
        lista = []
    vistos = {x["s"] for x in lista}
    return lista + [{"s": s, "t": "accion"} for s in SIMBOLOS if s not in vistos]


def categoria(x):
    if x.get("t") == "etf":
        return "funds"
    if x.get("t") == "cripto":
        return "crypto"
    if x.get("t") == "indice":
        return "funds"
    if {"latam", "mx", "co"} & set(x.get("i", [])):
        return "latam"
    if "Semiconductor" in x.get("sub", ""):
        return "ai"
    return CATEGORIA.get(x.get("sec", ""), "tech" if "ndx" in x.get("i", []) else "fin")


def series_ronda(simbolos, pausas, generado, tope):
    """Series largas (5 años) en app/data/series/, una por archivo, para que la app baje solo las que usa.
    Cada ronda rehace las que faltan y las de más de 20 horas (primero las populares), hasta `tope`.
    La app completa el último punto con cotizaciones.json, así que basta con una vez al día."""
    carpeta = SALIDA / "series"
    carpeta.mkdir(exist_ok=True)
    edad, hechas, nombres = {}, 0, {}
    for s in simbolos:
        try:
            edad[s] = json.loads((carpeta / archivo_serie(s)).read_text(encoding="utf-8")).get("g", "")
        except (OSError, ValueError):
            edad[s] = ""
    limite = datetime.fromtimestamp(time.time() - 20 * 3600, timezone.utc).isoformat(timespec="minutes")
    pop = set(SIMBOLOS)
    pendientes = sorted((s for s in simbolos if edad[s] < limite), key=lambda s: (edad[s] != "", s not in pop, edad[s]))
    fin = time.time() + CONFIG.get("series_max_minutos", 6) * 60
    usados = set()
    for s in pendientes[:tope]:
        if time.time() > fin:
            break
        try:
            d, quien = precio(s, CONFIG, pausas)
            fila = {"g": generado, "n": d["nombre"], "s": d["serie"], "d12": d.get("div12") or 0}
            if d.get("divs"):  # fechas ex-dividendo (pipeline/armar.py arma con ellas las fechas de dividendos)
                fila["dv"] = d["divs"]
            (carpeta / archivo_serie(s)).write_text(json.dumps(fila, separators=(",", ":")), encoding="utf-8")
            edad[s] = generado
            nombres[s] = d["nombre"]
            usados.add(quien)
            hechas += 1
        except Exception as e:
            print("serie", s, e, flush=True)
    print(hechas, "series rehechas;", sum(1 for v in edad.values() if v), "de", len(simbolos), "con serie", flush=True)
    return {s for s, v in edad.items() if v}, usados


def precios():
    """Tres archivos para que la app cargue liviano:
    - cotizaciones.json: precio, cierre anterior y fuera de horario de TODO el universo (cada 30 min);
    - universo.json: índice de búsqueda (símbolo, nombre, tipo/categoría);
    - series/<símbolo>.json: historia de 5 años de cada uno (se rehace por turnos, una vez al día);
    - mercado.json: monedas, fuentes y la lista de populares (lo que la app baja al abrir)."""
    import proveedores
    proveedores.EXT = False
    from cotizaciones import cotizar
    pausas = CONFIG.get("pausas", {})
    generado = datetime.now(timezone.utc).isoformat(timespec="minutes")
    uni = universo()
    simbolos = [x["s"] for x in uni]
    q = cotizar(simbolos, log=lambda *a: print(*a, flush=True))
    tope = next((int(a.split("=")[1]) for a in sys.argv if a.startswith("--series=")), CONFIG.get("series_por_ronda", 120))
    if tope > 200:  # primera carga en local: sin tope de tiempo
        CONFIG["series_max_minutos"] = 60
    con_serie, usados = series_ronda([s for s in simbolos if s in q or s in SIMBOLOS], pausas, generado, tope)
    # índice de búsqueda: [símbolo, nombre, categoría, tipo]
    idx = []
    for x in uni:
        s = x["s"]
        if s not in q and s not in con_serie:
            continue
        nombre = SUFIJO.sub("", x.get("n") or (q.get(s) or {}).get("nombre") or s).strip()
        idx.append([s, nombre, categoria(x), {"accion": "a", "etf": "e", "cripto": "c", "indice": "i"}.get(x.get("t"), "a")])
    (SALIDA / "universo.json").write_text(json.dumps({"g": generado, "l": idx}, ensure_ascii=False, separators=(",", ":")),
                                          encoding="utf-8")
    # cotizaciones: [precio, cierre anterior, hora (epoch s), fecha de la sesión, max52, min52, tiene serie, ext precio, ext hora, ext tipo]
    from cotizaciones import fila, ligados
    ligados(q, log=lambda *a: print(*a, flush=True))
    cot = {s: fila(d, s in con_serie) for s, d in q.items()}
    (SALIDA / "cotizaciones.json").write_text(json.dumps({"g": generado, "q": cot}, separators=(",", ":")), encoding="utf-8")
    out = {"generado": generado, "fuente": CONFIG["precios"], "populares": SIMBOLOS, "fx": {}, "fuentes": {},
           "menciones": []}
    usados.add("yahoo")
    for cod, s in MONEDAS.items():
        try:
            d, quien = precio(s, CONFIG, pausas)
            out["fx"][cod] = {"precio": d["precio"], "cambio": d["cambio"], "serie": d["serie"]}
            usados.add(quien)
        except Exception as e:
            print("fx", cod, e, flush=True)
    out["menciones"] = sorted(MENCION[x] for x in usados)
    (SALIDA / "mercado.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(len(cot), "cotizaciones,", len(idx), "en el buscador,", len(out["fx"]), "monedas; fuentes:",
          ", ".join(out["menciones"]), flush=True)
    return generado


def noticias(generado):
    """Pregunta despacio y con tope de tiempo; guarda después de cada tema; empieza por los más atrasados."""
    fuente = PROV_NOTICIAS[CONFIG["noticias"]]
    pausa = CONFIG.get("gdelt_pausa_segundos", 30) if CONFIG["noticias"] == "gdelt" else 1
    limite = time.time() + CONFIG.get("noticias_max_minutos", 15) * 60
    ruta = SALIDA / "noticias.json"
    try:
        previo = json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previo = {}
    out = {"generado": generado, "fuente": CONFIG["noticias"],
           "temas": {k: [n for n in v if not es_basura(n.get("t"))] for k, v in previo.get("temas", {}).items()},
           "act": dict(previo.get("act", {}))}
    orden = sorted(CONSULTAS, key=lambda k: (bool(out["temas"].get(k)), out["act"].get(k, "")))
    hechas = 0
    for clave in orden:
        if time.time() > limite:
            print("tope de tiempo: sigue en la próxima ronda", flush=True)
            break
        for intento in range(2):
            time.sleep(pausa * (intento + 1))
            try:
                nuevas = filtrar(clave, fuente(CONSULTAS[clave], clave))
                if nuevas or clave not in out["temas"]:
                    out["temas"][clave] = nuevas
                out["act"][clave] = generado
                hechas += 1
                break
            except Exception as e:
                print("noticias", clave, "intento", intento + 1, e, flush=True)
        ruta.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(hechas, "temas actualizados;", sum(len(v) for v in out["temas"].values()), "noticias en total", flush=True)


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    ahora = datetime.now(timezone.utc).isoformat(timespec="minutes")
    if "--solo-noticias" in sys.argv:
        return noticias(ahora)
    generado = precios()
    if "--solo-precios" not in sys.argv:
        noticias(generado)


if __name__ == "__main__":
    main()
