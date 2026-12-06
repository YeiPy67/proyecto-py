#!/usr/bin/env python3
"""Proyecto Py: agrega a cada noticia un resumen corto ("x"): la descripción que el propio medio publica
para su artículo (etiquetas og:description / description, la que se ve al compartir un enlace).
No copia el artículo: solo esas 1-2 frases, con el enlace al original. Guarda lo ya leído en
pipeline/.extractos.json para no volver a pedirlo. Se corre antes de traducir.py."""
import html
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RUTA = RAIZ / "app/data/noticias.json"
CACHE = RAIZ / "pipeline/.extractos.json"
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
PAT = [re.compile(r'<meta[^>]+(?:property|name)=["\'](?:og:description|twitter:description|description)["\'][^>]*>', re.I)]
CONT = re.compile(r'content=["\']([^"\']{20,1200})["\']', re.I)


def limpiar(t, titulo):
    t = re.sub(r"\s+", " ", html.unescape(html.unescape(t))).strip()
    t = re.sub(r"^(?:[A-Z][\w .,-]{2,40}\s*[-–—:|]\s*)?(?:\(\w+\)\s*[-–—]\s*)?", lambda m: "" if len(m.group(0)) < 45 else m.group(0), t)
    if len(t) < 40 or t.lower()[:60] == titulo.lower()[:60] or re.search(r"cookie|subscribe|suscr|javascript|sign up|log in|404|access denied", t, re.I):
        return ""
    if len(t) > 300:
        cortes = [m.end() for m in re.finditer(r"[.!?](?=\s)", t[:300])]
        t = t[:cortes[-1]] if cortes and cortes[-1] > 120 else t[:297].rsplit(" ", 1)[0] + "…"
    return t


def leer(url, titulo):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en,es;q=0.8"})
        with urllib.request.urlopen(req, timeout=8) as r:
            if "html" not in (r.headers.get("Content-Type") or ""):
                return ""
            cuerpo = r.read(400_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
        for p in PAT:
            for etiqueta in p.findall(cuerpo):
                m = CONT.search(etiqueta)
                if m:
                    x = limpiar(m.group(1), titulo)
                    if x:
                        return x
    except Exception:  # noqa: BLE001
        pass
    return ""


def main():
    datos = json.loads(RUTA.read_text(encoding="utf-8"))
    todas = [n for v in datos.get("temas", {}).values() for n in v]
    try:
        cache = json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        cache = {}
    faltan = [n for n in todas if n["u"] not in cache]
    with ThreadPoolExecutor(12) as ex:
        for n, x in zip(faltan, ex.map(lambda n: leer(n["u"], n["t"]), faltan)):
            cache[n["u"]] = x
    con = 0
    for n in todas:
        x = cache.get(n["u"]) or ""
        if x:
            n["x"] = x
            con += 1
        else:
            n.pop("x", None)
    RUTA.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    vivos = {n["u"] for n in todas}
    CACHE.write_text(json.dumps({k: v for k, v in cache.items() if k in vivos}, ensure_ascii=False), encoding="utf-8")
    print(f"resúmenes: {con} de {len(todas)} noticias ({len(faltan)} leídas ahora)", flush=True)


if __name__ == "__main__":
    main()
