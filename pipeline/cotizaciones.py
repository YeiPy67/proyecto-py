"""Seed: precio de hoy de muchos símbolos a la vez (cientos en 1-2 minutos), gratis y sin clave.

Usa el mismo proveedor que proveedores.precios_yahoo, pero en lotes de 20 (consulta "spark").
Por cada símbolo devuelve, como lo muestran los brókers:
  precio   último precio de la sesión normal (en horario: el de ahora; fuera de horario: el cierre oficial)
  prev     cierre oficial de la sesión anterior (contra él se cuenta el cambio del día)
  cambio   % del día = precio / prev - 1
  t        hora (epoch, s) del precio; d: fecha de esa sesión en la hora de su bolsa
  ext      {p, t, k}: precio antes de abrir (k="pre") o después del cierre (k="post"); solo EE. UU.
  nombre, tipo, max52, min52, tz
"""
import json
import time
import urllib.parse
from datetime import datetime, timezone

from proveedores import pedir

URL = "https://query1.finance.yahoo.com/v7/finance/spark?symbols=%s&range=%s&interval=%s&includePrePost=%s"
LOTE = 20


def _r(x):
    return None if x is None else round(x, 4 if abs(x) < 10 else 2)


def _fecha(t, off):
    return datetime.fromtimestamp(t + (off or 0), timezone.utc).strftime("%Y-%m-%d")


def _cierres(resp):
    q = ((resp.get("indicators") or {}).get("quote") or [{}])[0].get("close") or []
    return [(t, c) for t, c in zip(resp.get("timestamp") or [], q) if c]


def _lote(syms, rango, intervalo, prepost):
    q = ",".join(urllib.parse.quote(s, safe="") for s in syms)
    d = json.loads(pedir(URL % (q, rango, intervalo, "true" if prepost else "false"), intentos=2, espera=4))
    out = {}
    for r in (d.get("spark") or {}).get("result") or []:
        resp = (r.get("response") or [None])[0]
        if resp and resp.get("meta", {}).get("regularMarketPrice") is not None:
            out[r["symbol"]] = resp
    return out


def _ext(m, resp):
    """Último precio fuera de la sesión normal (antes de abrir o después del cierre), solo bolsas de Nueva York."""
    if m.get("exchangeTimezoneName") != "America/New_York" or m.get("instrumentType") not in ("EQUITY", "ETF"):
        return None
    pts = _cierres(resp)
    if not pts:
        return None
    t, c = pts[-1]
    reg = m.get("regularMarketTime") or 0
    px = m["regularMarketPrice"]
    if t <= reg + 120 or not px or abs(c / px - 1) > 0.3:
        return None
    from zoneinfo import ZoneInfo
    ny = datetime.fromtimestamp(t, ZoneInfo("America/New_York"))
    mins = ny.hour * 60 + ny.minute
    if 570 <= mins < 960:  # ese punto es de la sesión normal: no es "fuera de horario"
        return None
    return {"p": _r(c), "t": t, "k": "pre" if mins < 570 else "post"}


def cotizar(simbolos, pausa=0.4, log=print):
    out = {}
    simbolos = list(dict.fromkeys(simbolos))
    for i in range(0, len(simbolos), LOTE):
        grupo = simbolos[i:i + LOTE]
        try:
            intradia = _lote(grupo, "1d", "5m", True)
        except Exception as e:
            log("cotizaciones (intradía)", grupo[0], "…", e)
            intradia = {}
        time.sleep(pausa)
        try:
            diario = _lote(grupo, "5d", "1d", False)
        except Exception as e:
            log("cotizaciones (diario)", grupo[0], "…", e)
            diario = {}
        time.sleep(pausa)
        for s in grupo:
            resp = intradia.get(s) or diario.get(s)
            if not resp:
                continue
            m = resp["meta"]
            px, off = m["regularMarketPrice"], m.get("gmtoffset") or 0
            reg = m.get("regularMarketTime") or int(time.time())
            hoy = _fecha(reg, off)
            prev = None
            if s in diario:  # cierre oficial del último día ANTERIOR a la sesión del precio
                antes = [c for t, c in _cierres(diario[s]) if _fecha(t, off) < hoy]
                if antes:
                    prev = antes[-1]
            if prev is None:
                prev = m.get("previousClose") or m.get("chartPreviousClose")
            d = {"nombre": m.get("longName") or m.get("shortName") or s, "tipo": m.get("instrumentType"),
                 "precio": _r(px), "prev": _r(prev), "cambio": round((px / prev - 1) * 100, 2) if prev else 0.0,
                 "t": reg, "d": hoy, "tz": m.get("exchangeTimezoneName"),
                 "max52": _r(m.get("fiftyTwoWeekHigh")), "min52": _r(m.get("fiftyTwoWeekLow"))}
            e = _ext(m, intradia[s]) if s in intradia else None
            if e:
                d["ext"] = e
            out[s] = d
    return out
