#!/usr/bin/env python3
"""Proyecto Py: envía notificaciones push (Web Push) a quien las activó en la app.

- Alertas de precio: cuando el precio cruza el objetivo que la persona puso (una vez; luego se borra).
- Resumen diario: de lunes a viernes, después del cierre de Wall Street, una vez por día en su hora local.
- Resumen semanal ("Tu semana", Premium): por ahora SOLO al dueño (las suscripciones de su cuenta, que se reconocen
  por la huella SHA-256 de su correo, la misma de app/dev.js). Una vez por semana: el lunes desde las 8:00 de su
  hora (o en la primera ejecución después, si ese día no corrió). Necesita supabase/cuenta.sql. A nadie más le
  cambia la frecuencia. Para mandarlo ya mismo: avisos.py --semanal-ahora
- Racha con un amigo (supabase/ideas.sql): desde el día 15, si a alguno de los dos le falta su compra del mes, un
  aviso a cada uno (entre las 10:00 y las 21:00 de su hora), uno por mes como máximo y solo a quien no lo apagó en
  Ajustes. Sin montos. Para probarlo sin esperar al 15: avisos.py --racha-ahora

Lee precios de app/data/cotizaciones.json y las suscripciones de la tabla "push" de Supabase.
Habla con Supabase por la API (funciones bot_* de supabase/bot.sql), igual que la app.
Secretos (variables de entorno en GitHub Actions; en este PC se leen de ~/.config/proyecto-py/):
  PY_BOT_CLAVE  llave del bot      VAPID_PRIVADA  llave privada de notificaciones
Necesita: pip install pywebpush   ·   Prueba: avisos.py --prueba (manda un aviso a todos)
"""
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
APP_URL = "https://yeipy67.github.io/proyecto-py/"
import re
import urllib.request

CONFIG_JS = (Path(__file__).resolve().parent.parent / "app/config.js").read_text(encoding="utf-8")
SB_URL = re.search(r'supabaseUrl:\s*"([^"]+)"', CONFIG_JS).group(1)
SB_KEY = re.search(r'supabaseKey:\s*"([^"]+)"', CONFIG_JS).group(1)


def rpc(nombre, **args):
    req = urllib.request.Request(SB_URL + "/rest/v1/rpc/" + nombre, data=json.dumps(args).encode(),
                                 headers={"apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY,
                                          "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        cuerpo = r.read()
    return json.loads(cuerpo) if cuerpo.strip() else None
CONF = Path.home() / ".config/proyecto-py"

TXT = {
    "alerta_t": {"es": "🔔 {s} llegó a tu precio", "en": "🔔 {s} hit your price", "pt": "🔔 {s} chegou ao seu preço",
                 "fr": "🔔 {s} a atteint votre prix", "de": "🔔 {s} hat deinen Kurs erreicht"},
    "alerta_b": {"es": "Ahora está en {p} (tu alerta: {o}). Toca para ver qué pasó.",
                 "en": "It's now at {p} (your alert: {o}). Tap to see what happened.",
                 "pt": "Agora está em {p} (seu alerta: {o}). Toque para ver o que aconteceu.",
                 "fr": "Il est maintenant à {p} (votre alerte : {o}). Touchez pour voir.",
                 "de": "Jetzt bei {p} (dein Alarm: {o}). Tippe, um mehr zu sehen."},
    "semana_t": {"es": "Tu semana en Seed", "en": "Your week on Seed", "pt": "Sua semana no Seed",
                 "fr": "Votre semaine sur Seed", "de": "Deine Woche bei Seed"},
    "semana_b": {"es": "Lo que sigues: {x} en promedio en 7 días (S&P 500: {m}). {top}Toca para ver por qué y lo que viene.",
                 "en": "What you follow: {x} on average in 7 days (S&P 500: {m}). {top}Tap to see why and what's coming.",
                 "pt": "O que você segue: {x} em média em 7 dias (S&P 500: {m}). {top}Toque para ver por quê e o que vem.",
                 "fr": "Vos suivis : {x} en moyenne sur 7 jours (S&P 500 : {m}). {top}Touchez pour voir pourquoi et la suite.",
                 "de": "Deine Werte: im Schnitt {x} in 7 Tagen (S&P 500: {m}). {top}Tippe für das Warum und das Kommende."},
    "semana_top": {"es": "Lo que más se movió: {s}. ", "en": "Biggest mover: {s}. ", "pt": "O que mais se moveu: {s}. ",
                   "fr": "Plus forte variation : {s}. ", "de": "Stärkste Bewegung: {s}. "},
    "racha_t": {"es": "Tu racha con {n}", "en": "Your streak with {n}", "pt": "Sua sequência com {n}",
                "fr": "Votre série avec {n}", "de": "Deine Serie mit {n}"},
    "racha_yo": {"es": "Quedan {d} días del mes. Anota tu compra, aunque sea pequeña, y siguen juntos.",
                 "en": "{d} days left this month. Log your buy, even a small one, and keep going together.",
                 "pt": "Faltam {d} dias no mês. Anote sua compra, mesmo pequena, e sigam juntos.",
                 "fr": "Il reste {d} jours ce mois-ci. Notez votre achat, même petit, et continuez ensemble.",
                 "de": "Noch {d} Tage diesen Monat. Trag deinen Kauf ein, auch einen kleinen, und macht zusammen weiter."},
    "racha_el": {"es": "A {n} le falta anotar la compra de este mes. ¿Le mandas un saludo?",
                 "en": "{n} hasn't logged this month's buy yet. Send a hello?",
                 "pt": "{n} ainda não anotou a compra deste mês. Manda um oi?",
                 "fr": "{n} n'a pas encore noté l'achat de ce mois. Un petit coucou ?",
                 "de": "{n} hat den Kauf für diesen Monat noch nicht eingetragen. Hallo sagen?"},
    "racha_n": {"es": "Llevan {k} meses seguidos. ", "en": "You're on {k} months in a row. ", "pt": "Já são {k} meses seguidos. ",
                "fr": "Déjà {k} mois d'affilée. ", "de": "Schon {k} Monate am Stück. "},
    "resumen_t": {"es": "Tus empresas hoy", "en": "Your companies today", "pt": "Suas empresas hoje",
                  "fr": "Vos entreprises aujourd'hui", "de": "Deine Unternehmen heute"},
}


def leer_precios():
    """Precio y cambio del día de todo el universo (app/data/cotizaciones.json), igual que en la app:
    precio de la sesión normal y cambio contra el cierre oficial anterior."""
    try:
        q = json.loads((RAIZ / "app/data/cotizaciones.json").read_text(encoding="utf-8"))["q"]
        return {s: {"precio": f[0], "cambio": round((f[0] / f[1] - 1) * 100, 2) if f[1] else 0.0} for s, f in q.items()}
    except (OSError, ValueError, KeyError):
        return json.loads((RAIZ / "app/data/mercado.json").read_text(encoding="utf-8")).get("precios", {})


# Huella SHA-256 del correo del dueño (la misma constante pública de app/dev.js). El correo no está en ningún archivo.
HUELLA_DUENO = "ad3804dd6c960904856f30446a1b69213e4ff79e0816ba00b9d6563bcb3ebcfc"


def cambio_semana(s):
    """Cambio en % de los últimos 7 días (por fecha, sirve para acciones y cripto) con app/data/series/<s>.json."""
    try:
        sr = json.loads((RAIZ / "app/data/series" / f"{s}.json").read_text(encoding="utf-8"))["s"]
    except (OSError, ValueError, KeyError):
        return None
    if len(sr) < 2:
        return None
    fin = datetime.fromisoformat(sr[-1][0])
    i = len(sr) - 1
    while i > 0 and (fin - datetime.fromisoformat(sr[i][0])).days < 7:
        i -= 1
    if (fin - datetime.fromisoformat(sr[i][0])).days < 7 or not sr[i][1]:
        return None
    return (sr[-1][1] / sr[i][1] - 1) * 100


def texto_semana(seguidas, lang):
    """Título y texto del resumen semanal (solo porcentajes; el detalle con montos está en la app)."""
    movs = [(s, cambio_semana(s)) for s in seguidas[:40]]
    movs = [(s, c) for s, c in movs if c is not None]
    m = cambio_semana("VOO")
    if not movs or m is None:
        return None
    prom = sum(c for _, c in movs) / len(movs)
    s, c = max(movs, key=lambda x: abs(x[1]))
    top = TXT["semana_top"][lang].format(s=f"{etiqueta(s)} {pct(c, lang)}") if len(movs) > 1 else ""
    return TXT["semana_t"][lang], TXT["semana_b"][lang].format(x=pct(prom, lang), m=pct(m, lang), top=top)


def toca_semanal(ultimo, local):
    """Una vez por semana: desde el lunes 8:00 (hora local), si esta semana todavía no se mandó."""
    lunes = (local - timedelta(days=local.weekday())).date()
    if local.weekday() == 0 and local.hour < 8:
        return False
    return ultimo is None or ultimo.astimezone(local.tzinfo).date() < lunes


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


def mes(fecha, atras=0):
    """'AAAA-MM' del mes de `fecha` menos `atras` meses (como ym() de app/ideas.js)."""
    a, m = fecha.year, fecha.month - atras
    while m < 1:
        a, m = a - 1, m + 12
    return f"{a}-{m:02d}"


def racha_juntos(mios, suyos, hoy):
    """Meses seguidos en que los dos anotaron una compra (igual que joint() de app/ideas.js)."""
    k = 0 if mes(hoy) in mios and mes(hoy) in suyos else 1
    n = 0
    while n < 600 and mes(hoy, k) in mios and mes(hoy, k) in suyos:
        n, k = n + 1, k + 1
    return n


def texto_racha(fila, local, lang):
    """Título, texto y enlace del recordatorio, o None si los dos ya anotaron su compra del mes."""
    mios, suyos, ahora_mes = set(fila.get("mis_meses") or []), set(fila.get("sus_meses") or []), mes(local)
    if ahora_mes in mios and ahora_mes in suyos:
        return None
    nombre = (fila.get("amigo") or "").strip()[:30] or "?"
    k = racha_juntos(mios, suyos, local)
    previo = TXT["racha_n"][lang].format(k=k) if k >= 2 else ""
    if ahora_mes not in mios:
        fin = (local.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
        cuerpo, url = TXT["racha_yo"][lang].format(d=(fin.date() - local.date()).days), APP_URL + "#portfolio"
    else:
        u = fila.get("amigo_usuario") or ""
        cuerpo, url = TXT["racha_el"][lang].format(n=nombre), APP_URL + ("#chat?" + u if u else "#social")
    return TXT["racha_t"][lang].format(n=nombre), previo + cuerpo, url


def main():
    clave, vapid = secreto("PY_BOT_CLAVE", "bot-clave.txt"), secreto("VAPID_PRIVADA", "vapid-privada.txt")
    if not clave or not vapid:
        print("avisos: faltan secretos; no se envía nada")
        return
    from pywebpush import WebPushException, webpush

    precios = leer_precios()
    try:
        crudas = rpc("bot_push_lista", p=clave) or []
        filas = [(f["endpoint"], f["p256dh"], f["auth"], f.get("idioma") or "en", f.get("zona") or "", f.get("alertas") or {},
                  f.get("resumen"), f.get("seguidas") or [],
                  datetime.fromisoformat(f["ultimo_envio"]) if f.get("ultimo_envio") else None) for f in crudas]
    except Exception as e:  # noqa: BLE001
        print("avisos: no se pudo leer la lista:", type(e).__name__, flush=True)
        return
    ahora = datetime.now(timezone.utc)
    ny = ahora.astimezone(ZoneInfo("America/New_York"))
    cerrado_hoy = ny.weekday() < 5 and (ny.hour, ny.minute) >= (16, 20)
    enviados = borrados = 0

    def mandar(fila, datos):
        nonlocal borrados
        try:
            webpush({"endpoint": fila[0], "keys": {"p256dh": fila[1], "auth": fila[2]}}, json.dumps(datos, ensure_ascii=False),
                    vapid_private_key=vapid, vapid_claims={"sub": "https://yeipy67.github.io"}, ttl=6 * 3600, timeout=15)
            return True
        except WebPushException as e:
            if e.response is not None and e.response.status_code in (404, 410):
                rpc("bot_push_borrar", p=clave, p_endpoint=fila[0])
                borrados += 1
            else:
                print("avisos: error", e.response.status_code if e.response is not None else e, flush=True)
        except Exception as e:  # noqa: BLE001
            print("avisos: error", type(e).__name__, flush=True)
        return False

    # Suscripciones del dueño (para el resumen semanal). Si falta supabase/cuenta.sql, se avisa y se sigue.
    try:
        duenos = set(rpc("bot_push_dueno", p=clave, p_huella=HUELLA_DUENO) or [])
    except Exception as e:  # noqa: BLE001
        duenos = set()
        print("avisos: sin resumen semanal (¿falta correr supabase/cuenta.sql?):", type(e).__name__, flush=True)
    ult_sem = {f["endpoint"]: datetime.fromisoformat(f["ultimo_semanal"]) if f.get("ultimo_semanal") else None
               for f in crudas if f["endpoint"] in duenos}

    if "--prueba" in sys.argv:  # manda una notificación de prueba a todas las suscripciones
        for fila in filas:
            lang = fila[3] if fila[3] in TXT["resumen_t"] else "en"
            if mandar(fila, {"title": "Seed", "body": {"es": "¡Las notificaciones funcionan! 🎉", "en": "Notifications work! 🎉",
                             "pt": "As notificações funcionam! 🎉", "fr": "Les notifications fonctionnent ! 🎉",
                             "de": "Benachrichtigungen funktionieren! 🎉"}[lang], "url": APP_URL, "tag": "prueba"}):
                enviados += 1
        return print(f"prueba: {enviados} de {len(filas)} enviadas")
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
        mandado_resumen = False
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
                    mandado_resumen = True
        # 3) resumen semanal (solo el dueño)
        if endpoint in duenos:
            try:
                local = ahora.astimezone(ZoneInfo(zona)) if zona else ny
            except Exception:  # noqa: BLE001
                local = ny
            if "--semanal-ahora" in sys.argv or toca_semanal(ult_sem.get(endpoint), local):
                tx = texto_semana(seguidas or ["VOO"], lang)
                if tx and mandar(fila, {"title": tx[0], "body": tx[1], "url": APP_URL + "#semana", "tag": "semana"}):
                    enviados += 1
                    rpc("bot_push_semanal_hecho", p=clave, p_endpoint=endpoint)
        if quitar or mandado_resumen:
            rpc("bot_push_hecho", p=clave, p_endpoint=endpoint, p_quitar=quitar, p_resumen=mandado_resumen)

    # 4) Racha con un amigo: un aviso por persona y por mes, a todas sus suscripciones. Si falta supabase/ideas.sql, se sigue.
    try:
        rachas = rpc("bot_racha_lista", p=clave) or []
    except Exception as e:  # noqa: BLE001
        rachas = []
        print("avisos: sin recordatorio de racha (¿falta correr supabase/ideas.sql?):", type(e).__name__, flush=True)
    por_persona = {}
    for f in rachas:
        por_persona.setdefault(f["user_id"], []).append(f)
    for uid, subs in por_persona.items():
        try:
            local = ahora.astimezone(ZoneInfo(subs[0].get("zona") or "America/New_York"))
        except Exception:  # noqa: BLE001
            local = ny
        este_mes = mes(local)
        if any(f.get("ultimo_racha") == este_mes for f in subs):
            continue
        if "--racha-ahora" not in sys.argv and (local.day < 15 or not 10 <= local.hour <= 21):
            continue
        # Si tiene racha con más de un amigo, primero la que le toca a él (le falta su compra); si no, la primera.
        textos = {}
        for f in subs:
            lang = f.get("idioma") if f.get("idioma") in ("es", "en", "pt", "fr", "de") else "en"
            tx = texto_racha(f, local, lang)
            if tx and (f["endpoint"] not in textos or este_mes not in (f.get("mis_meses") or [])):
                textos[f["endpoint"]] = (f, tx)
        alguno = False
        for f, (titulo, cuerpo, url) in textos.values():
            if mandar((f["endpoint"], f["p256dh"], f["auth"]), {"title": titulo, "body": cuerpo, "url": url, "tag": "racha"}):
                enviados += 1
                alguno = True
        if alguno:
            rpc("bot_racha_hecho", p=clave, p_user=uid, p_mes=este_mes)
    print(f"avisos: {len(filas)} suscripciones, {enviados} enviados, {borrados} vencidas borradas", flush=True)


if __name__ == "__main__":
    sys.exit(main())
