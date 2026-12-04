#!/usr/bin/env python3
"""Proyecto Py: envía notificaciones push (Web Push) a quien las activó en la app.

- Alertas de precio: cuando el precio cruza el objetivo que la persona puso (una vez; luego se borra).
- Resumen diario: de lunes a viernes, después del cierre de Wall Street, una vez por día en su hora local.

Lee precios de app/data/mercado.json y las suscripciones de la tabla "push" de Supabase.
Secretos (variables de entorno en GitHub Actions; en este PC se leen de ~/.config/proyecto-py/):
  SUPABASE_DB_CLAVE  contraseña de la base      VAPID_PRIVADA  llave privada de notificaciones
Necesita: pip install pg8000 pywebpush
"""
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
APP_URL = "https://yeipy67.github.io/proyecto-py/"
REF = "gijkojbqenhwaqzsnhzo"
HOSTS = ["aws-1-us-east-1.pooler.supabase.com", "aws-0-us-east-1.pooler.supabase.com"]
CONF = Path.home() / ".config/proyecto-py"

TXT = {
    "alerta_t": {"es": "🔔 {s} llegó a tu precio", "en": "🔔 {s} hit your price", "pt": "🔔 {s} chegou ao seu preço",
                 "fr": "🔔 {s} a atteint votre prix", "de": "🔔 {s} hat deinen Kurs erreicht"},
    "alerta_b": {"es": "Ahora está en {p} (tu alerta: {o}). Toca para ver qué pasó.",
                 "en": "It's now at {p} (your alert: {o}). Tap to see what happened.",
                 "pt": "Agora está em {p} (seu alerta: {o}). Toque para ver o que aconteceu.",
                 "fr": "Il est maintenant à {p} (votre alerte : {o}). Touchez pour voir.",
                 "de": "Jetzt bei {p} (dein Alarm: {o}). Tippe, um mehr zu sehen."},
    "resumen_t": {"es": "Tus empresas hoy", "en": "Your companies today", "pt": "Suas empresas hoje",
                  "fr": "Vos entreprises aujourd'hui", "de": "Deine Unternehmen heute"},
}


def secreto(env, archivo):
    v = os.environ.get(env, "").strip()
    if v:
        return v
    f = CONF / archivo
    return f.read_text().strip() if f.exists() else ""


def num(x, lang, dec=2):
    s = f"{x:,.{dec}f}"
    if lang in ("es", "pt", "de", "fr"):
        s = s.replace(",", "\u0001").replace(".", ",").replace("\u0001", "." if lang != "fr" else " ")
    return s


def pct(x, lang):
    return ("+" if x > 0 else "−" if x < 0 else "") + num(abs(x), lang, 1) + " %"


def etiqueta(s):
    return s.replace("-USD", "").replace("^", "")


def main():
    clave, vapid = secreto("SUPABASE_DB_CLAVE", "clave-supabase.txt"), secreto("VAPID_PRIVADA", "vapid-privada.txt")
    if not clave or not vapid:
        print("avisos: faltan secretos; no se envía nada")
        return
    import pg8000.native
    from pywebpush import WebPushException, webpush

    precios = json.loads((RAIZ / "app/data/mercado.json").read_text(encoding="utf-8"))["precios"]
    con = None
    for h in HOSTS:
        try:
            con = pg8000.native.Connection(user="postgres." + REF, password=clave, host=h, port=5432,
                                           database="postgres", ssl_context=True, timeout=20)
            break
        except Exception as e:  # noqa: BLE001
            print("avisos: sin conexión por", h, type(e).__name__, flush=True)
    if con is None:
        return
    filas = con.run("select endpoint, p256dh, auth, coalesce(idioma,'en'), coalesce(zona,''), alertas, resumen, "
                    "seguidas, ultimo_envio from push")
    ahora = datetime.now(timezone.utc)
    ny = ahora.astimezone(ZoneInfo("America/New_York"))
    cerrado_hoy = ny.weekday() < 5 and (ny.hour, ny.minute) >= (16, 20)
    enviados = borrados = 0

    def mandar(fila, datos):
        nonlocal borrados
        try:
            webpush({"endpoint": fila[0], "keys": {"p256dh": fila[1], "auth": fila[2]}}, json.dumps(datos, ensure_ascii=False),
                    vapid_private_key=vapid, vapid_claims={"sub": APP_URL}, ttl=6 * 3600, timeout=15)
            return True
        except WebPushException as e:
            if e.response is not None and e.response.status_code in (404, 410):
                con.run("delete from push where endpoint = :e", e=fila[0])
                borrados += 1
            else:
                print("avisos: error", e.response.status_code if e.response is not None else e, flush=True)
        except Exception as e:  # noqa: BLE001
            print("avisos: error", type(e).__name__, flush=True)
        return False

    for fila in filas:
        endpoint, _, _, lang, zona, alertas, resumen, seguidas, ultimo = fila
        lang = lang if lang in ("es", "en", "pt", "fr", "de") else "en"
        alertas = alertas if isinstance(alertas, dict) else json.loads(alertas or "{}")
        # 1) alertas de precio
        quitar = []
        for s, a in alertas.items():
            p = precios.get(s)
            if not p or not isinstance(a, dict) or not a.get("precio"):
                continue
            obj, desde, ya = float(a["precio"]), a.get("desde"), p["precio"]
            subio = desde is not None and float(desde) < obj <= ya
            bajo = desde is not None and float(desde) > obj >= ya
            if subio or bajo:
                if mandar(fila, {"title": TXT["alerta_t"][lang].format(s=etiqueta(s)),
                                 "body": TXT["alerta_b"][lang].format(p=num(ya, lang), o=num(obj, lang)),
                                 "url": APP_URL + "#market?" + s, "tag": "alerta-" + s}):
                    enviados += 1
                    quitar.append(s)
        for s in quitar:
            con.run("update push set alertas = alertas - :s where endpoint = :e", s=s, e=endpoint)
        # 2) resumen diario
        if resumen and cerrado_hoy and seguidas:
            try:
                local = ahora.astimezone(ZoneInfo(zona)) if zona else ny
            except Exception:  # noqa: BLE001
                local = ny
            ultimo_local = ultimo.astimezone(local.tzinfo).date() if ultimo else None
            if ultimo_local != local.date() and 7 <= local.hour <= 23:
                mov = sorted([(s, precios[s]["cambio"]) for s in seguidas if s in precios], key=lambda x: -abs(x[1]))[:4]
                if mov and mandar(fila, {"title": TXT["resumen_t"][lang],
                                         "body": " · ".join(f"{etiqueta(s)} {pct(c, lang)}" for s, c in mov),
                                         "url": APP_URL, "tag": "resumen"}):
                    enviados += 1
                    con.run("update push set ultimo_envio = now() where endpoint = :e", e=endpoint)
    print(f"avisos: {len(filas)} suscripciones, {enviados} enviados, {borrados} vencidas borradas", flush=True)


if __name__ == "__main__":
    sys.exit(main())
