#!/usr/bin/env python3
"""Seed: historia larga de CADA inversión del universo, para "Crisis reales" y la máquina del tiempo.

Por cada símbolo deja app/data/largo/<archivo>.json con:
  "m": [["AAAA-MM", valor], ...]  cierre de cada mes (retorno total: dividendos reinvertidos), en USD
  "c": {"com"|"08"|"cov"|"22": {"t": [días desde el anterior], "v": [valor diario]}}  cierres DIARIOS en cada crisis
       (con datos mensuales el Covid sale −20 % en vez de −34 %: el fondo duró días)
  "f": primera fecha con datos reales del activo (o de su sustituto antes de que Yahoo lo tenga)
  "p": sustituto usado para los años en que el activo existía pero Yahoo no lo tiene (ej. NAFTRAC antes de 2008: EWW)
  "g": fecha en que se armó
Todo en dólares como el resto de la app: lo que cotiza en otra moneda se pasa a USD con el cambio de ese día
(Yahoo desde 2003-2004; antes, la serie diaria de la Reserva Federal en FRED).
VOO usa SPY (mismo índice, existe desde 1993). Oro y plata físicos: futuro / 31,1034768 (gramo); antes de 2000-08,
el oro mensual de datahub (precio de Londres) para el pedazo de 2000 que falta.
Uso: largo.py [símbolos...]   (sin símbolos: todo el universo; ~15 min)
"""
import csv
import io
import json
import sys
import time
import urllib.parse
from datetime import datetime, timezone, timedelta
from pathlib import Path

from proveedores import pedir

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "app" / "data" / "largo"
UNIVERSO = RAIZ / "app" / "data" / "universo.json"
OZ = 31.1034768
# Ventanas de cada crisis: [desde, hasta] para buscar el pico y el fondo. La app usa las mismas (estres.js).
CRISIS = {"com": ("2000-01-01", "2002-12-31"), "08": ("2007-06-01", "2009-06-30"),
          "cov": ("2020-01-01", "2020-06-30"), "22": ("2021-10-01", "2022-12-31")}
SALTAR = {"^VIX", "BZ=F", "USDT-USD", "USDC-USD"}
# Activo -> sustituto para los años en que ya existía pero Yahoo no tiene datos (fecha real de inicio).
SUSTITUTO = {
    "VOO": ("SPY", "1993-01-29"),             # mismo índice; VOO nació en 2010
    "NAFTRAC.MX": ("EWW", "2002-04-01"),      # NAFTRAC (IPC) desde 2002; Yahoo solo desde 2008. EWW = MSCI México en USD
    "PFCIBEST.CL": ("CIB", "1995-07-01"),     # Bancolombia preferencial (antes PFBCOLOM); el ADR CIB son 4 de ellas
    "CIBEST.CL": ("CIB", "1995-07-01"),
    "ECOPETROL.CL": ("EC", "2007-11-27"),
    "IWDA.AS": ("URTH+", "2005-09-25"),       # MSCI World: antes de que Yahoo lo tenga, 68 % SPY + 32 % EFA
    "IWDA.L": ("URTH+", "2005-09-25"),
    "EUNL.DE": ("URTH+", "2009-09-25"),
}
MEZCLA = {"URTH+": [("SPY", .68), ("EFA", .32)]}
REUSO = {"SPY", "EFA", "EWW", "CIB", "EC"}
# Cambio: código Yahoo y serie FRED (y si FRED da USD por unidad en vez de unidades por USD)
FX = {"EUR": ("EUR=X", "DEXUSEU", True), "GBP": ("GBP=X", "DEXUSUK", True), "MXN": ("MXN=X", "DEXMXUS", False),
      "COP": ("COP=X", None, False), "CHF": ("CHF=X", "DEXSZUS", False), "BRL": ("BRL=X", "DEXBZUS", False),
      "CAD": ("CAD=X", "DEXCAUS", False), "JPY": ("JPY=X", "DEXJPUS", False)}
_cache = {}


def dia(t):
    return datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d")


def yahoo_diario(s):
    """{fecha: cierre ajustado por dividendos} desde que Yahoo tiene datos, y la moneda."""
    if s in _cache:
        return _cache[s]
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/" + urllib.parse.quote(s)
           + "?period1=0&period2=9999999999&interval=1d&events=div%2Csplit")
    r = json.loads(pedir(url))["chart"]["result"][0]
    ind = r["indicators"]
    adj = (ind.get("adjclose") or [{}])[0].get("adjclose") or ind["quote"][0]["close"]
    out = {}
    for t, v in zip(r.get("timestamp") or [], adj):
        if v and v > 0:
            out[dia(t)] = v
    res = (out, r["meta"].get("currency") or "USD")
    if s.endswith("=X") or s.endswith("=F") or s in REUSO:  # solo se guarda lo que se vuelve a usar (cambio, sustitutos)
        _cache[s] = res
    time.sleep(0.35)
    return res


def fred(serie):
    # FRED no contesta (se queda colgado) con el User-Agent de navegador de proveedores.pedir: va sin él y con más paciencia
    import urllib.request
    texto = None
    for i in range(3):
        try:
            texto = urllib.request.urlopen("https://fred.stlouisfed.org/graph/fredgraph.csv?id=" + serie, timeout=90).read().decode()
            break
        except Exception:
            if i == 2:
                raise
            time.sleep(5)
    filas = csv.reader(io.StringIO(texto))
    next(filas)
    return {f: float(v) for f, v in filas if v not in ("", ".")}


def cambio(cod):
    """{fecha: unidades de la moneda por 1 USD}: Yahoo y, antes, FRED."""
    k = "fx:" + cod
    if k in _cache:
        return _cache[k]
    ys, fs, inv = FX[cod]
    out = dict(yahoo_diario(ys)[0])
    if fs:
        try:
            m0 = min(out)
            for f, v in fred(fs).items():
                if f < m0:
                    out[f] = 1 / v if inv else v
        except Exception as e:
            print("fred", fs, e, flush=True)
    _cache[k] = out
    return out


def a_usd(serie, moneda):
    if moneda == "USD":
        return serie
    cod = "GBP" if moneda in ("GBp", "GBX") else moneda.upper()
    div = 100 if moneda in ("GBp", "GBX") else 1
    fx = cambio(cod)
    fechas = sorted(fx)
    out, j, ult = {}, 0, None
    for f in sorted(serie):
        while j < len(fechas) and fechas[j] <= f:
            ult = fx[fechas[j]]
            j += 1
        if ult is None or (j and (datetime.fromisoformat(f) - datetime.fromisoformat(fechas[j - 1])).days > 10):
            continue  # sin cambio de ese día (o muy viejo): mejor no inventar
        out[f] = serie[f] / div / ult
    return out


def mezcla(nombre):
    """Índice diario hecho de varios fondos con pesos fijos (rebalanceo diario)."""
    partes = [(yahoo_diario(s)[0], w) for s, w in MEZCLA[nombre]]
    fechas = sorted(set.intersection(*[set(p) for p, _ in partes]))
    out, v = {}, 100.0
    for i, f in enumerate(fechas):
        if i:
            v *= sum(w * p[f] / p[fechas[i - 1]] for p, w in partes)
        out[f] = v
    return out


def empalmar(viejo, nuevo, desde):
    """Antes del primer dato de `nuevo` usa `viejo` (escalado para que coincidan), pero no antes de `desde`."""
    if not nuevo:
        return {}
    m = min(nuevo)
    comun = [f for f in sorted(viejo) if f >= m][:1]
    if not comun:
        return nuevo
    k = nuevo[min(f for f in nuevo if f >= comun[0])] / viejo[comun[0]]
    res = {f: v * k for f, v in viejo.items() if desde <= f < m}
    res.update(nuevo)
    return res


def oro_mensual():
    """Oro en Londres, USD por onza, mensual (datahub). Solo para rellenar 2000 antes de que exista GC=F."""
    filas = csv.DictReader(io.StringIO(pedir("https://datahub.io/core/gold-prices/_r/-/data/monthly.csv").decode()))
    return {f["Date"][:7]: float(f["Price"]) for f in filas}


def metal(fut):
    s, _ = yahoo_diario(fut)
    s = {f: v / OZ for f, v in s.items()}
    if fut == "GC=F":
        try:
            om = oro_mensual()
            m0 = min(s)
            # interpola el mes a diario (lunes a viernes) entre cierres mensuales, solo antes del primer dato del futuro
            d = datetime(1999, 1, 1)
            meses = sorted(om)
            while d.strftime("%Y-%m-%d") < m0:
                if d.weekday() < 5:
                    a = d.strftime("%Y-%m")
                    i = meses.index(a) if a in meses else None
                    if i is not None and i + 1 < len(meses):
                        frac = (d.day - 1) / 30
                        s[d.strftime("%Y-%m-%d")] = (om[meses[i]] * (1 - frac) + om[meses[i + 1]] * frac) / OZ
                d += timedelta(days=1)
        except Exception as e:
            print("oro mensual", e, flush=True)
    return s


def serie_usd(s):
    """Serie diaria en USD (retorno total), con su sustituto si hace falta. Devuelve (serie, inicio real, sustituto)."""
    if s in ("XAU-G", "XAG-G"):
        sr = metal("GC=F" if s == "XAU-G" else "SI=F")
        return sr, min(sr), None
    if s in SUSTITUTO:
        sus, desde = SUSTITUTO[s]
        base = {} if s == "VOO" else a_usd(*yahoo_diario(s))
        viejo = mezcla(sus) if sus in MEZCLA else a_usd(*yahoo_diario(sus))
        if s == "VOO":
            return viejo, "1871-01-01", None  # el S&P 500 existe desde siempre en la app (historia.py usa Shiller)
        if base and min(base) <= desde:
            return base, min(base), None
        return empalmar(viejo, base, desde), max(desde, min(viejo)), sus
    sr = a_usd(*yahoo_diario(s))
    return sr, (min(sr) if sr else None), None


def r5(x):
    return float(f"{x:.5g}")


def armar(s):
    sr, f, sus = serie_usd(s)
    if len(sr) < 30:
        return None
    fechas = sorted(sr)
    meses = {}
    for d in fechas:
        meses[d[:7]] = sr[d]  # el último día con dato de cada mes
    out = {"g": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "f": f, "m": [[m, r5(v)] for m, v in sorted(meses.items())], "c": {}}
    if sus:
        out["p"] = sus
    for k, (a, b) in CRISIS.items():
        tramo = [d for d in fechas if a <= d <= b]
        if len(tramo) < 5:
            continue
        t, ant = [], datetime.fromisoformat(a)
        for d in tramo:
            x = datetime.fromisoformat(d)
            t.append((x - ant).days)
            ant = x
        out["c"][k] = {"t": t, "v": [r5(sr[d]) for d in tramo]}
    return out


def archivo(s):
    return SALIDA / ("".join(c if c.isalnum() or c in ".-" else "_" for c in s) + ".json")


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    pedidos = sys.argv[1:]
    if not [s for s in pedidos if not s.startswith("--")]:
        pedidos = ["XAU-G", "XAG-G"] + [u[0] for u in json.loads(UNIVERSO.read_text())["l"]]
    hoy = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    # "--seguir": salta lo que ya se armó hoy (para retomar una corrida cortada)
    seguir = "--seguir" in pedidos
    pedidos = [s for s in pedidos if s != "--seguir" and s not in SALTAR]
    if seguir:
        pedidos = [s for s in pedidos if not (archivo(s).exists() and json.loads(archivo(s).read_text()).get("g") == hoy)]
    # el cambio y los sustitutos primero (una vez), después el resto en 4 hilos
    for fx in ("MXN", "EUR", "GBP", "COP"):
        try:
            cambio(fx)
        except Exception as e:
            print("cambio", fx, e, flush=True)

    def uno(s):
        try:
            o = armar(s)
            if not o:  # archivo vacío: la app sabe que no hay historia (y no recibe un 404)
                archivo(s).write_text(json.dumps({"g": hoy, "f": None, "m": [], "c": {}}), encoding="utf-8")
                return "largo %s sin datos" % s
            archivo(s).write_text(json.dumps(o, separators=(",", ":")), encoding="utf-8")
            return "%s %s %s %d %s" % (s, o["f"], o.get("p", ""), len(o["m"]), " ".join(o["c"]))
        except Exception as e:
            return "largo %s error %s" % (s, e)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as ex:
        for linea in ex.map(uno, pedidos):
            print(linea, flush=True)
    print("listos", len(pedidos), flush=True)


if __name__ == "__main__":
    main()
