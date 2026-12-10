"""Imagen para compartir (Open Graph, 1200x630) de app/conoce/: og-es.png y og-en.png.
Dibuja con las fuentes de la marca (app/fuentes) y la captura de inicio de la landing, y luego reduce con magick.
Uso (desde la raíz del repo, con la carpeta app/ servida en :8247):  python tools/conoce/og.py"""
import pathlib, subprocess
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
DEST = RAIZ / "app" / "conoce"
TXT = {"es": ("Lo que tu bróker no te explica", "Hoy, sobre todo por Bitcoin", "Gratis · no es un bróker · no da consejos", "«", "»"),
       "en": ("What your broker doesn’t explain", "Today, mostly because of Bitcoin", "Free · not a broker · no advice", "“", "”")}

HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:B;src:url(/fuentes/BricolageGrotesque-latin.woff2) format("woff2");font-weight:200 800}}
@font-face{{font-family:I;src:url(/fuentes/InstrumentSerif-Italic-latin.woff2) format("woff2");font-style:italic}}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:630px;overflow:hidden;background:#fff;color:#111;font-family:B;position:relative;border:10px solid #111}}
.brand{{position:absolute;left:62px;top:52px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:40px;letter-spacing:-.01em}}
.brand img{{width:52px;height:52px}}
h1{{position:absolute;left:62px;top:150px;width:640px;font-weight:800;font-size:80px;line-height:1.02;text-transform:uppercase;letter-spacing:-.012em;font-variation-settings:"opsz" 96,"wdth" 75}}
p{{position:absolute;left:62px;bottom:52px;font-size:28px;color:#333}}
.tel{{position:absolute;right:70px;top:48px;width:330px;height:640px;border:4px solid #111;box-shadow:12px 12px 0 #111;transform:rotate(2deg);overflow:hidden;background:#fff}}
.tel img{{width:100%;display:block}}
.stamp{{position:absolute;right:300px;top:330px;width:300px;padding:20px 26px;background:#d42a1e;color:#fff;border:4px solid #111;box-shadow:10px 10px 0 #111;transform:rotate(-2deg);font-family:I;font-style:italic;font-size:44px;line-height:1.1}}
</style></head><body>
<div class="brand"><img src="/icon.svg" alt="">Seed</div>
<h1>{h}</h1>
<div class="tel"><img src="/conoce/img/inicio-{L}-780.webp" alt=""></div>
<div class="stamp">{a}{s}{b}</div>
<p>{f}</p>
</body></html>"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for L, (h, s, f, a, c) in TXT.items():
        tmp = DEST / f"_og-{L}.html"
        tmp.write_text(HTML.format(h=h, s=s, f=f, a=a, b=c, L=L), encoding="utf-8")
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        pg.goto(f"http://localhost:8247/conoce/_og-{L}.html"); pg.wait_for_timeout(800)
        png = DEST / f"og-{L}.png"
        pg.screenshot(path=str(png))
        tmp.unlink()
        subprocess.run(["magick", str(png), "-strip", "-colors", "128", "-define", "png:compression-level=9", str(png)], check=True)
        print(png.relative_to(RAIZ), png.stat().st_size, "bytes")
    b.close()
