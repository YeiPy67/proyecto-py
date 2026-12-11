"""Capturas de la app actual (cartera de ejemplo ?shot=1) para las guías de app/aprende/.
Uso: sirve app/ (python3 -m http.server 8291 dentro de app/) y corre: capturas.py [puerto]
Salen en $CAPTURAS (por defecto /tmp/aprende-capturas); luego tools/aprende/imagenes.sh y tools/aprende/generar.py.
Las de Tu semana y el informe (peso frente a riesgo) se reutilizan de app/conoce/img/."""
import sys, pathlib, os
from playwright.sync_api import sync_playwright

PUERTO = sys.argv[1] if len(sys.argv) > 1 else "8291"
out = pathlib.Path(os.environ.get("CAPTURAS", "/tmp/aprende-capturas"))
out.mkdir(parents=True, exist_ok=True)
B = f"http://localhost:{PUERTO}/?shot=1&lang=es"
# tarjeta más pequeña (.card) que contiene el texto
CARD = """t=>{let best=null;document.querySelectorAll('.card').forEach(c=>{if(c.offsetParent&&c.innerText.includes(t)&&(!best||best.contains(c)))best=c});
document.querySelectorAll('[data-cap]').forEach(x=>x.removeAttribute('data-cap'));if(best)best.setAttribute('data-cap','1');return !!best}"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="es-CO")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "#home"); pg.wait_for_timeout(3000)

    def foto(h, texto, nombre):
        if pg.evaluate("location.hash") != h:
            pg.evaluate("h=>location.hash=h", h); pg.wait_for_timeout(2500)
        assert pg.evaluate(CARD, texto), texto
        el = pg.locator("[data-cap]")
        el.scroll_into_view_if_needed(); pg.wait_for_timeout(400)
        # la barra de abajo y los botones flotantes taparían la tarjeta
        pg.evaluate("""()=>document.querySelectorAll('body *').forEach(x=>{const p=getComputedStyle(x).position;if((p==='fixed'||p==='sticky')&&!x.querySelector('[data-cap]'))x.style.visibility='hidden'})""")
        el.screenshot(path=str(out / f"{nombre}.png"))
        print(nombre, "|", el.inner_text().replace("\n", " | ")[:300])

    foto("#portfolio", "Agregar a mano", "inversiones")
    foto("#portfolio", "Cómo está repartida", "reparto")
    foto("#portfolio", "Ahorro y efectivo", "ahorro")
    foto("#sim", "Solo guardado", "plazo")
    foto("#sim", "En la peor", "crisis")
    print("errores:", errs)
    b.close()
