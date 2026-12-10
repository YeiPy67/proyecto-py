#!/usr/bin/env python3
"""Proyecto Py: copia el contenido a app/data/, suma las fechas de dividendos y genera un calendario .ics por idioma.

Fechas de dividendos: salen de las series que ya baja datos.py (Yahoo chart con events=div, campo "dv" de
app/data/series/<s>.json). Si la fecha ex-dividendo está publicada se usa tal cual; si no, se estima con la
frecuencia de los pagos anteriores y va marcada "est" (la app la muestra como "estimada"). Van en eventos.json de
forma compacta (sin textos: la app los arma en el idioma de cada persona) y SOLO se le muestran a quien tiene esa
empresa. No van al .ics general, que es el mismo para todos."""
import json
import re
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATA = RAIZ / "app" / "data"
LANGS = ["es", "en", "pt", "fr", "de"]
NOMBRE = {"es": "Seed · fechas", "en": "Seed · dates", "pt": "Seed · datas",
          "fr": "Seed · dates", "de": "Seed · Termine"}
APROX = {"es": "fecha aprox.", "en": "approx. date", "pt": "data aprox.", "fr": "date approx.", "de": "ca.-Datum"}


def esc(t):
    return t.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def doblar(linea):
    b, partes = linea.encode("utf-8"), []
    while len(b) > 75:
        corte = 75 if not partes else 74
        while corte > 0 and (b[corte] & 0xC0) == 0x80:
            corte -= 1
        partes.append(b[:corte].decode("utf-8"))
        b = b[corte:]
    partes.append(b.decode("utf-8"))
    return "\r\n ".join(partes)


def ics(eventos, lang):
    ahora = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//proyecto-py//" + lang, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
         "X-WR-CALNAME:" + esc(NOMBRE[lang]), "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"]
    for e in eventos:
        d = datetime.strptime(e["f"], "%Y-%m-%d")
        slug = re.sub(r"[^a-z0-9]+", "-", e["t"]["en"].lower())[:40]
        titulo = ("⭐ " if e.get("imp") else "") + e["t"][lang] + (f" ({APROX[lang]})" if e.get("aprox") else "")
        L += ["BEGIN:VEVENT", f"UID:{e['f']}-{slug}@proyecto-py", f"DTSTAMP:{ahora}"]
        if e.get("h"):
            h, m = map(int, e["h"].split(":"))
            from zoneinfo import ZoneInfo
            ny = datetime(d.year, d.month, d.day, h, m, tzinfo=ZoneInfo("America/New_York"))
            ini = d + timedelta(hours=h, minutes=m) - ny.utcoffset()  # hora de Nueva York (verano UTC-4, invierno UTC-5)
            L += [f"DTSTART:{ini:%Y%m%dT%H%M%SZ}", f"DTEND:{ini + timedelta(hours=1):%Y%m%dT%H%M%SZ}"]
        else:
            L += [f"DTSTART;VALUE=DATE:{d:%Y%m%d}", f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}"]
        L += ["SUMMARY:" + esc(titulo), "DESCRIPTION:" + esc(e["d"][lang]), "TRANSP:TRANSPARENT"]
        if e.get("imp"):
            L += ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(e["t"][lang]), "TRIGGER:-P1D", "END:VALARM"]
        L.append("END:VEVENT")
    L.append("END:VCALENDAR")
    return "\r\n".join(doblar(x) for x in L) + "\r\n"


# Frecuencia según los días entre pagos: (código, días típicos, tolerancia)
FRECUENCIAS = (("m", 30.4, 8), ("q", 91.3, 20), ("s", 182.6, 35), ("a", 365.25, 50))
DIV_ATRAS, DIV_ADELANTE = 10, 75  # días hacia atrás y hacia adelante que se muestran


def frecuencia(fechas):
    """(código, días entre pagos) si los últimos pagos son regulares; si no, None."""
    if len(fechas) < 3:
        return None
    gaps = sorted((b - a).days for a, b in zip(fechas[-7:], fechas[-6:]))
    med = gaps[len(gaps) // 2]
    for cod, dias, tol in FRECUENCIAS:
        if abs(med - dias) <= tol and sum(abs(g - dias) <= tol for g in gaps) >= max(2, len(gaps) * 2 // 3):
            return cod, dias
    return None


def dividendos(hoy=None):
    """Fechas ex-dividendo cercanas de todo lo que tiene serie: la real (si fue hace poco o ya está publicada) o,
    si no hay una próxima, la estimada con su frecuencia histórica."""
    hoy = hoy or datetime.now(timezone.utc).date()
    desde, hasta = hoy - timedelta(days=DIV_ATRAS), hoy + timedelta(days=DIV_ADELANTE)
    out = []
    for f in sorted((DATA / "series").glob("*.json")):
        if "_" in f.stem:  # índices y monedas ("^VIX", "EUR=X"): no pagan dividendos
            continue
        try:
            dv = json.loads(f.read_text(encoding="utf-8")).get("dv") or []
            fechas = [datetime.strptime(d, "%Y-%m-%d").date() for d, _ in dv]
        except (OSError, ValueError, TypeError):
            continue
        if not fechas:
            continue
        sym, ult, monto, fr = f.stem, fechas[-1], dv[-1][1], frecuencia(fechas)
        if desde <= ult <= hasta:
            out.append({"f": ult.isoformat(), "tipo": "co", "sym": sym, "div": {"m": monto, "fr": fr[0] if fr else ""}})
        if ult >= hoy or not fr:
            continue
        prox = ult + timedelta(days=round(fr[1]))
        while prox.weekday() >= 5:  # la fecha ex-dividendo cae en día hábil
            prox -= timedelta(days=1)
        # Si ya pasó la fecha esperada y no hubo pago, no se inventa otra (pudo cambiar o suspenderlo).
        if hoy <= prox <= hasta:  # monto típico (mediana de los últimos 4): así no se repite un pago extraordinario
            tip = sorted(m for _, m in dv[-4:])[len(dv[-4:]) // 2]
            out.append({"f": prox.isoformat(), "tipo": "co", "sym": sym, "div": {"m": tip, "fr": fr[0], "est": True}})
    return out


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    for f in ("analisis.json", "resumenes.json"):
        shutil.copy(RAIZ / "contenido" / f, DATA / f)
    eventos = json.loads((RAIZ / "contenido" / "eventos.json").read_text(encoding="utf-8"))
    divs = dividendos()
    todos = sorted(eventos + divs, key=lambda e: (e["f"], "div" in e))
    (DATA / "eventos.json").write_text("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":"))
                                                          for e in todos) + "\n]\n", encoding="utf-8")
    for lang in LANGS:
        (DATA / f"fechas-{lang}.ics").write_text(ics(eventos, lang), encoding="utf-8", newline="")
    print("contenido copiado,", len(divs), "fechas de dividendos y", len(LANGS), "calendarios")


if __name__ == "__main__":
    main()
