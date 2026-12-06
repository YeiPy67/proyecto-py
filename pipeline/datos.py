#!/usr/bin/env python3
"""Proyecto Py: baja precios (5 años, con dividendos) y noticias, y los deja en app/data/.

De dónde sale cada cosa se elige en pipeline/config.json; los proveedores están en
pipeline/proveedores.py. Uso: datos.py [--solo-precios | --solo-noticias]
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
                    r"\bgiveaway\b|\bsorteo\b|\bwholesale\b|\bal por mayor\b|\bbuy now\b|\bcompra ya\b", re.I)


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
    return [n for n in lista if not es_basura(n["t"]) and (not patron or re.search(patron, n["t"], re.I))][:15]


def precios():
    """Cada activo sale del proveedor elegido en config.json para su tipo; si falla, del respaldo."""
    try:
        previo = json.loads((SALIDA / "mercado.json").read_text(encoding="utf-8")).get("precios", {})
    except (OSError, ValueError):
        previo = {}
    pausas = CONFIG.get("pausas", {})
    out = {"generado": datetime.now(timezone.utc).isoformat(timespec="minutes"), "fuente": CONFIG["precios"],
           "precios": {}, "fx": {}, "fuentes": {}}
    usados = set()
    for s in SIMBOLOS:
        try:
            d, quien = precio(s, CONFIG, pausas)
            if d["nombre"] in (s, None) or quien != "yahoo":
                d["nombre"] = (previo.get(s) or {}).get("nombre") or d["nombre"]
            out["precios"][s] = d
            out["fuentes"][s] = quien
            usados.add(quien)
        except Exception as e:
            print("precio", s, e, flush=True)
    for cod, s in MONEDAS.items():
        try:
            d, quien = precio(s, CONFIG, pausas)
            out["fx"][cod] = {"precio": d["precio"], "cambio": d["cambio"], "serie": d["serie"]}
            usados.add(quien)
        except Exception as e:
            print("fx", cod, e, flush=True)
    out["menciones"] = sorted(MENCION[x] for x in usados)
    (SALIDA / "mercado.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(len(out["precios"]), "símbolos,", len(out["fx"]), "monedas; fuentes:", ", ".join(out["menciones"]), flush=True)
    return out["generado"]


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
