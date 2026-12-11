"""Seed: precio de hoy de muchos símbolos a la vez (cientos en 1-2 minutos), gratis y sin clave.

Usa el mismo proveedor que proveedores.precios_yahoo, pero en lotes de 20 (consulta "spark").
Por cada símbolo devuelve, como lo muestran los brókers:
  precio   último precio de la sesión normal (en horario: el de ahora; fuera de horario: el cierre oficial)
  prev     cierre oficial de la sesión anterior (contra él se cuenta el cambio del día)
  cambio   % del día = precio / prev - 1
  t        hora (epoch, s) del precio; d: fecha de esa sesión en la hora de su bolsa
  ext      {p, t, k}: precio antes de abrir (k="pre", 4:00–9:30 ET), después del cierre (k="post", 16:00–20:00 ET)
           o de la sesión nocturna (k="night", 20:00–4:00 ET, solo si la fuente trae ese precio); solo EE. UU.
  nombre, tipo, max52, min52, tz
  moneda   moneda original de la bolsa (MXN, COP, EUR, GBP…). La app trabaja todo en dólares: lo que cotiza en otra
           moneda (WALMEX.MX, ECOPETROL.CL, VWCE.DE…) se pasa a USD con el tipo de cambio de Yahoo (MXN=X…) del momento.
           Las libras en peniques (GBp, Londres) se dividen entre 100. Si no hay tipo de cambio, el símbolo se omite
           (mejor sin precio que con uno en la moneda equivocada).

Uso directo (modo rápido, 1-2 minutos, sin series): python3 pipeline/cotizaciones.py
  Rehace app/data/cotizaciones.json con los mismos símbolos y conserva la marca "tiene serie".
  Lo corre el workflow de precios cada 5 minutos en horario extendido.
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
    k = "pre" if 240 <= mins < 570 else "post" if 960 <= mins < 1200 else "night"
    return {"p": _r(c), "t": t, "k": k}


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
            # Yahoo a veces deja el "precio regular" congelado (NAFTRAC.MX traía el de junio de 2019: 45 MXN, cuando
            # cotiza en 71): si el diario tiene cierres más nuevos, manda el último cierre del diario.
            if s in diario:
                cd = [(t, c) for t, c in _cierres(diario[s]) if c]
                if cd and _fecha(cd[-1][0], off) > hoy and cd[-1][0] - reg > 5 * 86400:
                    log("precio regular viejo", s, hoy, "→ cierre diario", _fecha(cd[-1][0], off))
                    reg, px = cd[-1][0], cd[-1][1]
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
            d["moneda"] = m.get("currency") or "USD"
            out[s] = d
    return a_usd(out, log)


def a_usd(out, log=print):
    """Pasa a dólares lo que cotiza en otra moneda (ver arriba). Devuelve el mismo diccionario."""
    monedas = {d["moneda"] for d in out.values() if d.get("moneda") not in (None, "USD")}
    if not monedas:
        return out
    codigos = {c: ("GBP" if c in ("GBp", "GBX") else c.upper()) for c in monedas}
    tasas = {}
    try:
        fx = _lote(sorted({k + "=X" for k in codigos.values()}), "1d", "1d", False)
        tasas = {k[:-2]: r["meta"]["regularMarketPrice"] for k, r in fx.items()}
    except Exception as e:
        log("cotizaciones (monedas)", e)
    for s in list(out):
        d = out[s]
        c = d.get("moneda")
        if c in (None, "USD"):
            continue
        tasa = tasas.get(codigos[c])
        if not tasa:
            log("sin tipo de cambio para", c, "· se omite", s)
            del out[s]
            continue
        f = (0.01 if c in ("GBp", "GBX") else 1) / tasa
        for k in ("precio", "prev", "max52", "min52"):
            if d.get(k) is not None:
                d[k] = _r(d[k] * f)
        if d.get("ext"):
            d["ext"]["p"] = _r(d["ext"]["p"] * f)
    return out


# Activos que siguen lo mismo: si uno sube y el otro baja más de 1 % es un dato malo o sesiones distintas.
LIGADOS = [("GC=F", "GLD"), ("GC=F", "IAU"), ("GLD", "IAU"), ("GLD", "GLDM"), ("SI=F", "SLV"),
           ("BTC-USD", "IBIT"), ("BTC-USD", "FBTC"), ("VOO", "SPY"), ("VOO", "IVV"), ("QQQ", "QQQM"),
           ("NAFTRAC.MX", "EWW"), ("CIB", "PFCIBEST.CL")]


def ligados(q, log=print):
    """Avisa (log) cuando dos activos ligados se mueven en sentido contrario más de 1 %. Si las sesiones son de días
    distintos (el futuro del oro ya va en la sesión de hoy y GLD sigue en el cierre de ayer) lo dice: la app compara
    el oro físico con la sesión de GLD justamente por eso. Devuelve la lista de avisos."""
    avisos = []
    for a, b in LIGADOS:
        x, y = q.get(a), q.get(b)
        if not x or not y:
            continue
        ca, cb = x.get("cambio") or 0, y.get("cambio") or 0
        if ca * cb < 0 and abs(ca - cb) > 1 and max(abs(ca), abs(cb)) > 1:
            nota = "" if x.get("d") == y.get("d") else " (sesiones distintas: %s / %s)" % (x.get("d"), y.get("d"))
            avisos.append("AVISO ligados: %s %+.2f %% y %s %+.2f %%%s" % (a, ca, b, cb, nota))
    for m in avisos:
        log(m)
    return avisos


def fila(d, serie):
    """Fila compacta de cotizaciones.json (la lee app/mercado.js):
    [precio, cierre anterior, hora (epoch s), fecha de la sesión, max52, min52, tiene serie, ext precio, ext hora, ext tipo]"""
    f = [d["precio"], d["prev"], d["t"], d["d"], d["max52"], d["min52"], 1 if serie else 0]
    e = d.get("ext")
    if e:
        f += [e["p"], e["t"], e["k"]]
    return f


def main():
    import sys
    from pathlib import Path
    ruta = Path(__file__).resolve().parent.parent / "app/data/cotizaciones.json"
    try:
        previo = json.loads(ruta.read_text(encoding="utf-8")).get("q", {})
    except (OSError, ValueError):
        previo = {}
    simbolos = list(previo)
    if not simbolos:  # primera vez: el índice de búsqueda trae todo el universo
        uni = json.loads((ruta.parent / "universo.json").read_text(encoding="utf-8"))
        simbolos = [x[0] for x in uni.get("l", [])]
    inicio = time.time()
    generado = datetime.now(timezone.utc).isoformat(timespec="minutes")
    q = cotizar(simbolos, log=lambda *a: print(*a, flush=True))
    if len(q) < len(simbolos) * 0.8:  # Yahoo falló a medias: mejor dejar el archivo anterior
        print("solo", len(q), "de", len(simbolos), "símbolos: no se guarda", flush=True)
        sys.exit(1)
    ligados(q, log=lambda *a: print(*a, flush=True))
    cot = {s: fila(d, (previo.get(s) or [0] * 7)[6]) for s, d in q.items()}
    for s, f in previo.items():  # lo que falló esta vez se queda con el dato anterior (la app ve su hora)
        cot.setdefault(s, f)
    ruta.write_text(json.dumps({"g": generado, "q": cot}, separators=(",", ":")), encoding="utf-8")
    print(len(q), "de", len(simbolos), "cotizaciones en", round(time.time() - inicio), "s", flush=True)


if __name__ == "__main__":
    main()
