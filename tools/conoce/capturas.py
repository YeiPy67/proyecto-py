"""Capturas de la app actual para la landing conoce/.
Uso: sirve app/ en http://localhost:8247/ (python3 -m http.server 8247) y corre: capturas.py es|en
Salen en $CAPTURAS (por defecto /tmp/conoce-capturas); luego tools/conoce/imagenes.sh y tools/conoce/generar.py."""
import sys, pathlib, os
from playwright.sync_api import sync_playwright
L = sys.argv[1]
out = pathlib.Path(os.environ.get("CAPTURAS", "/tmp/conoce-capturas")) / L
out.mkdir(parents=True, exist_ok=True)
B = "http://localhost:8247/"
q = "?shot=1" + ("&lang=en" if L == "en" else "&lang=es")
loc = "en-US" if L == "en" else "es-CO"
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale=loc)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + q + "#home"); pg.wait_for_timeout(3000)
    pg.screenshot(path=str(out / "inicio.png"))
    print("inicio:", pg.evaluate("document.querySelector('.hero-money')?.innerText.replace(/\\n/g,' | ').slice(0,200)"))
    pg.evaluate("h=>location.hash=h", "#news"); pg.wait_for_timeout(2000)
    pg.screenshot(path=str(out / "noticias.png"))
    pg.evaluate("h=>location.hash=h", "#what?crisis"); pg.wait_for_timeout(2500)
    pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / "crisis.png"))
    print("crisis:", pg.evaluate("document.querySelector('#esWhat')?.innerText.replace(/\\n/g,' | ').slice(0,300)"))
    pg.evaluate("h=>location.hash=h", "#semana"); pg.wait_for_timeout(2500)
    s = pg.locator(".sem-hero").first
    s.screenshot(path=str(out / "semana.png"))
    print("semana:", s.inner_text().replace("\n", " | ")[:300])
    pg.evaluate("h=>location.hash=h", "#informe"); pg.wait_for_timeout(2500)
    s = pg.locator("#inf-claves .inf-hz").first
    s.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    s.screenshot(path=str(out / "informe.png"))
    print("informe:", s.inner_text().replace("\n", " | ")[:400])
    ctx2 = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2, locale=loc)
    pg2 = ctx2.new_page()
    pg2.on("pageerror", lambda e: errs.append(str(e)))
    pg2.goto(B + q + "#home"); pg2.wait_for_timeout(3000)
    pg2.screenshot(path=str(out / "computador.png"))
    pg2.locator(".hero-money").first.screenshot(path=str(out / "computador-dinero.png"))
    print("errores:", errs)
    b.close()
