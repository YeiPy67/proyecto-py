"""Genera las guías públicas de Seed: app/aprende/index.html y app/aprende/<tema>/index.html (español).

Uso (desde la raíz del repo):  python3 tools/aprende/generar.py
- Los tokens y la base salen de tools/conoce/conoce.css (mismo mundo visual); lo propio de las guías vive en tools/aprende/aprende.css.
- Las definiciones se copian tal cual del diccionario de la app (app/glosario.js y LEARN en app/i18n2.js) para no contradecirse.
- Las capturas salen de tools/aprende/capturas.py + tools/aprende/imagenes.sh; Tu semana y el informe se reutilizan de app/conoce/img/.
- Los datos del S&P 500 son de la tabla anual de Damodaran (NYU Stern, 1928-2025, con dividendos, en dólares); los cálculos están en DATOS abajo.
- Al cambiar una guía, sube FECHA y vuelve a correr; el sitemap se reescribe solo con las páginas de aprende/.
"""
import json, pathlib, html, re

RAIZ = pathlib.Path(__file__).resolve().parents[2]
APP = RAIZ / "app"
SITE = "https://yeipy67.github.io/proyecto-py/"
FECHA = "2026-12-10"
FECHA_TXT = "10 de diciembre de 2026"

conoce = (RAIZ / "tools/conoce/conoce.css").read_text(encoding="utf-8")
BASE = conoce[conoce.index("/* ---------- tokens"):conoce.index("/* ---------- page")].strip()
CSS = BASE + "\n" + (pathlib.Path(__file__).with_name("aprende.css")).read_text(encoding="utf-8").strip()

# ---------- diccionario de la app ----------
_g = (APP / "glosario.js").read_text(encoding="utf-8")
_l = (APP / "i18n2.js").read_text(encoding="utf-8")
GLOS = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(
    r'\{id:"(\w+)",re:"(?:[^"\\]|\\.)*",t:\["([^"]*)".*?d:\[\s*"((?:[^"\\]|\\.)*)"', _g, re.S)}
_learn = _l[_l.index("window.LEARN=["):]
for m in re.finditer(r'\{t:\["([^"]*)".*?\],d:\["((?:[^"\\]|\\.)*)"', _learn[:_learn.index("\n];")], re.S):
    GLOS[m.group(1)] = (m.group(1), m.group(2))


def G(k):
    t, d = GLOS[k]
    return t, d.replace('\\"', '"')


def dfn(*ks):
    out = []
    for k in ks:
        t, d = G(k)
        out.append(f'<aside class="dfn" aria-label="En el diccionario de Seed: {html.escape(t)}"><p class="dfn__de">En el diccionario de Seed</p>'
                   f'<p class="dfn__t">{html.escape(t)}</p><p>{html.escape(d)}</p></aside>')
    return "".join(out)


def cuenta(titulo, filas, fin, nota=""):
    rs = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in filas)
    rs += f'<div class="fin"><dt>{fin[0]}</dt><dd>{fin[1]}</dd></div>'
    n = f"<p>{nota}</p>" if nota else ""
    return f'<section class="cuenta" aria-label="{html.escape(re.sub("<[^>]+>", "", titulo))}"><h3>{titulo}</h3><dl>{rs}</dl>{n}</section>'


def tabla(cap, cab, filas, num=()):
    th = "".join(f'<th scope="col"{" class=n" if i in num else ""}>{c}</th>' for i, c in enumerate(cab))
    tb = ""
    for f in filas:
        tb += "<tr>" + f'<th scope="row">{f[0]}</th>' + "".join(f'<td{" class=n" if i + 1 in num else ""}>{c}</td>' for i, c in enumerate(f[1:])) + "</tr>"
    return f'<table class="tabla"><caption>{cap}</caption><thead><tr>{th}</tr></thead><tbody>{tb}</tbody></table>'


def cifras(items):
    return '<ul class="cifras">' + "".join(f"<li><b>{a}</b><span>{b}</span></li>" for a, b in items) + "</ul>"


# imágenes: nombre -> (carpeta relativa a app/, base, ancho chico, ancho grande, alto grande)
IMG = {
    "inversiones": ("aprende/img/", "inversiones", 360, 720, 1203),
    "reparto": ("aprende/img/", "reparto", 360, 720, 632),
    "ahorro": ("aprende/img/", "ahorro", 360, 720, 430),
    "plazo": ("aprende/img/", "plazo", 360, 720, 648),
    "crisis": ("aprende/img/", "crisis", 360, 720, 706),
    "semana": ("conoce/img/", "semana-es", 358, 716, 454),
    "informe": ("conoce/img/", "informe-es", 360, 720, 534),
}


def fig(k, alt, cap, up):
    d, b, w1, w2, h2 = IMG[k]
    base = up + d + b
    s = lambda e: f"{base}-{w1}.{e} {w1}w, {base}-{w2}.{e} {w2}w"
    sz = "(max-width: 40rem) calc(100vw - 36px), 360px"
    return (f'<figure class="app"><div class="crop"><picture><source type="image/avif" srcset="{s("avif")}" sizes="{sz}">'
            f'<source type="image/webp" srcset="{s("webp")}" sizes="{sz}">'
            f'<img src="{base}-{w2}.webp" width="{w2}" height="{h2}" alt="{html.escape(alt)}" loading="lazy" decoding="async"></picture></div>'
            f"<figcaption>{cap}</figcaption></figure>")


def a(slug, txt):
    return f'<a href="../{slug}/">{txt}</a>'


# ---------- fuentes ----------
DAMO = ("Aswath Damodaran, NYU Stern: «Historical Returns on Stocks, Bonds and Bills», tabla anual del S&amp;P 500 con dividendos, 1928-2025 (actualizada en enero de 2026). Promedios y conteos: cálculo de Seed con esa tabla.",
        "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html")
SPDJI = ("S&amp;P Dow Jones Indices: ficha del índice S&amp;P 500.", "https://www.spglobal.com/spdji/en/indices/equity/sp-500/")
FOGA = ("Fogafín: «ABC del proceso de pago del seguro de depósitos» (diciembre de 2025).",
        "https://www.fogafin.gov.co/sites/default/files/2025-12/ABC%20del%20proceso%20de%20pago%20del%20seguro%20de%20dep%C3%B3sitos.pdf")
SECLEV = ("Investor.gov (SEC de EE. UU.): «Leveraged and Inverse ETFs».", "https://www.investor.gov/publications-research-studies/info-sheets/Leveraged-Inverse-ETFs")
NIKKEI = ("Bloomberg: «Nikkei Overtakes 1989 High to Hit Record» (22 de febrero de 2024).",
          "https://www.bloomberg.com/news/articles/2024-02-22/nikkei-225-heads-to-close-above-record-high-reached-in-1989")

# ---------- las guías ----------
GUIAS = [
dict(
  slug="que-es-un-etf",
  corto="Qué es un ETF",
  resumen="Una canasta de muchas empresas que compras como si fuera una sola acción.",
  title="Qué es un ETF y cómo funciona, con un ejemplo en pesos | Seed",
  desc="Un ETF es una canasta de muchas empresas que compras como si fuera una sola acción. Te lo explicamos con números simples, lo que cuesta y qué riesgos tiene.",
  h1="Qué es un ETF",
  lead="Una canasta de muchas empresas que se compra y se vende como si fuera una sola acción.",
  dfn=["ETF o fondo indexado"],
  secs=[
    ("canasta", "La canasta, con números", f"""
<p>Pones 100.000 pesos en un ETF que copia el {a("que-es-el-sp-500", "S&amp;P 500")}. Ese dinero no va a una sola empresa: queda repartido entre unas 500, cada una según su tamaño. Si una de ellas cae 30 % en un día y pesa el 1 % del fondo, por ella tu ETF baja cerca de 0,3 %.</p>
{cuenta("La misma caída, de dos formas", [("100.000 pesos en una sola empresa que cae 30 %", "70.000"), ("100.000 pesos en un ETF donde esa empresa pesa 1 %", "99.700")], ("Diferencia", "29.700 pesos"), "Suponiendo que el resto de empresas del ETF no se mueve ese día. En la vida real se mueven todas a la vez, unas para arriba y otras para abajo.")}
"""),
    ("accion", "En qué se parece a una acción y en qué no", """
<ul>
<li>Se compra y se vende en la bolsa, en horario de bolsa, y su precio cambia durante el día, igual que una acción.</li>
<li>Con una sola compra tienes un pedacito de cada empresa que hay adentro.</li>
<li>Si las empresas de adentro pagan dividendos, el ETF los recibe y te los pasa o los vuelve a invertir, según el tipo de fondo.</li>
</ul>
"""),
    ("costo", "Lo que cobra un ETF", f"""
<p>Cada ETF cobra un porcentaje al año por administrarlo. Se llama costo anual (en inglés, <span lang="en">expense ratio</span>) y se descuenta solo, del valor del fondo: nunca ves un cobro aparte.</p>
{cuenta("Un millón de pesos durante un año", [("Con un costo anual de 0,05 %", "500 pesos"), ("Con un costo anual de 0,75 %", "7.500 pesos")], ("Diferencia en un año", "7.000 pesos"), "Ejemplo con costos inventados para comparar. El costo real de cada ETF está en la ficha del fondo.")}
<p>A eso se suma lo que cobra tu bróker y lo que pierdes al cambiar pesos a dólares, porque la mayoría de ETF que se compran desde apps están en dólares.</p>
{dfn("Comisiones y tipo de cambio")}
"""),
    ("tipos", "Los tipos que vas a ver", f"""
<dl class="tipos">
<dt><strong>De índice.</strong></dt><dd>Copian una lista completa, como el S&amp;P 500 o el Nasdaq. Son los que más se nombran en las apps.</dd>
<dt><strong>De un sector o un tema.</strong></dt><dd>Solo tecnología, solo energía, solo bancos. Tienen muchas empresas, pero todas del mismo tipo, así que suelen moverse juntas. Lo explicamos en {a("que-es-diversificar", "qué es diversificar")}.</dd>
<dt><strong>De bonos.</strong></dt><dd>En vez de acciones, tienen préstamos a gobiernos o empresas.</dd>
<dt><strong>Apalancados o inversos.</strong></dt><dd>Buscan multiplicar o invertir el movimiento de un solo día. La SEC de EE. UU. advierte que, si los tienes más de un día, el resultado puede ser muy distinto al del índice que siguen.</dd>
</dl>
"""),
    ("baja", "Un ETF también puede bajar", f"""
<p>Tener 500 empresas reduce el golpe de que a una sola le vaya mal. Cuando cae todo el mercado, el ETF cae con él: en 2008 el S&amp;P 500 terminó el año en −36,6 %, contando dividendos. Lo vemos con más calma en {a("que-pasa-si-cae-la-bolsa", "qué pasa con tus acciones si cae la bolsa")}.</p>
"""),
    ("doble", "Cuando ya tienes lo mismo dos veces", f"""
<p>Si tienes un ETF del S&amp;P 500 y además acciones sueltas de Apple o Nvidia, parte de esas empresas ya estaba dentro del ETF. Digamos que Nvidia pesa 7 % en tu ETF y tienes 1.000.000 de pesos en él: 70.000 de esos pesos ya están en Nvidia, aparte de lo que compraste suelto.</p>
<p>El informe de Seed Premium te dice qué ETF de tu cartera ya contienen acciones que también tienes sueltas, y cuánto suman. Todo lo demás de esta guía lo puedes ver gratis en Seed.</p>
"""),
  ],
  faq=[
    ("¿Un ETF es lo mismo que un fondo de inversión colectiva (FIC)?", "Los dos juntan dinero de mucha gente y lo invierten en muchas cosas a la vez. El ETF se compra y se vende en la bolsa, con un precio que cambia durante el día. Un FIC se compra directamente con la entidad que lo administra y su valor se calcula una vez al día."),
    ("¿Puedo comprar menos de un ETF completo?", "Depende de tu app. Muchas te dejan comprar fracciones, por ejemplo 0,1 de un ETF, y así empiezas con poco dinero. Revisa en tu bróker el mínimo y lo que cobra por cada compra."),
    ("¿Qué es mejor, un ETF o acciones sueltas?", "Seed no te dice qué comprar. Lo que sí puedes hacer es ver, con datos del pasado, cómo se habría movido cada opción: en Simular comparas una inversión contra otra y ves cuánto se mueve cada una en un día cualquiera."),
  ],
  fuentes=[SECLEV, DAMO],
  rel=["que-es-el-sp-500", "que-es-diversificar", "riesgo-de-una-accion"],
  cta=("Mira qué hay dentro de lo que ya tienes", "Anota tus ETF y tus acciones. Seed te muestra cómo está repartido tu dinero y qué le pasó hoy.", "Abrir Seed gratis", "#portfolio"),
),
dict(
  slug="que-es-el-sp-500",
  corto="Qué es el S&P 500",
  resumen="La lista de 500 empresas que la gente llama «el mercado», con su historia desde 1928.",
  title="Qué es el S&P 500 y cuánto ha subido y bajado desde 1928 | Seed",
  desc="El S&P 500 reúne unas 500 de las empresas más grandes de EE. UU. Mira en simple cómo funciona, sus mejores y peores años con datos reales y cómo compararte con él.",
  h1="Qué es el S&amp;P 500",
  lead="La lista de empresas que casi todo el mundo usa para decir si «el mercado» subió o bajó.",
  dfn=["sp500"],
  secs=[
    ("arma", "Cómo se arma", f"""
<p>Lo mantiene una empresa llamada S&amp;P Dow Jones Indices. Reúne unas 500 empresas grandes de Estados Unidos que, según su ficha, cubren cerca del 80 % del valor de las acciones disponibles en ese país.</p>
<p>Cada empresa pesa según lo que vale en la bolsa. Una que vale diez veces más que otra mueve el índice diez veces más. Por eso unas pocas gigantes de tecnología pesan tanto.</p>
{dfn("bigtech")}
{cuenta("Una empresa grande en un día", [("Digamos que Apple pesa en el índice", "7 %"), ("Y ese día Apple sube", "2 %")], ("Por Apple sola, el índice sube", "0,14 %"), "7 % × 2 % = 0,14 %. Si todas las demás se quedan quietas, eso es lo que verías en el índice.")}
"""),
    ("historia", "Su historia en cuatro números", f"""
<p>Estos datos van de 1928 a 2025, en dólares y contando los dividendos reinvertidos.</p>
{cifras([("10,0 %", "al año en promedio compuesto, de 1928 a 2025."), ("26 de 98", "años terminaron en negativo."), ("−36,6 %", "en 2008, el peor año desde 1931. En 2009 hizo +25,9 %."), ("0 de 79", "periodos de 20 años seguidos terminaron con pérdida.")])}
<p>Dicho de otra forma: 1 dólar puesto a finales de 1927 habría llegado a unos 11.600 dólares a finales de 2025, sin descontar inflación ni impuestos. En ese camino hubo años de −43,8 % (1931) y −18,0 % (2022). Es lo que pasó y no dice lo que va a pasar.</p>
"""),
    ("colombia", "Lo que cambia si inviertes desde Colombia", f"""
<p>El S&amp;P 500 no se compra directamente: compras un fondo que lo copia.</p>
{dfn("indice")}
<p>Ese fondo está en dólares. Tu resultado en pesos depende del índice y también de cuánto se movió el dólar desde que compraste. Lo explicamos con números en {a("como-saber-si-estas-ganando-o-perdiendo", "cómo saber si vas ganando o perdiendo")}.</p>
"""),
    ("compararte", "Para qué te sirve compararte con él", f"""
<p>Si tu dinero bajó 5 % en una semana, el número solo no te dice mucho. Si el S&amp;P 500 bajó 6 %, a lo tuyo le fue un poco mejor que al mercado. Si el S&amp;P 500 subió, lo que pasó fue algo propio de tus inversiones.</p>
{fig("semana", "Tu semana en Seed: tu dinero invertido bajó 7,4 %; el S&P 500 hizo −1,9 %; a lo tuyo le fue peor que al mercado", "Tu semana, en Seed, con la cartera de ejemplo: tu dinero bajó 7,4 % y el S&amp;P 500, 1,9 %.", "../../")}
"""),
  ],
  faq=[
    ("¿Puedo comprar el S&P 500 directamente?", "No. El S&P 500 es una lista con un número que resume cómo le va. Lo que se compra son fondos que lo copian, como VOO, SPY o IVV, a través de un bróker."),
    ("¿Qué diferencia hay entre el S&P 500 y el Nasdaq?", G("nasdaq")[1]),
    ("¿El S&P 500 siempre sube?", "No. De 1928 a 2025 terminó 26 de 98 años en negativo, y en 2008 cayó 36,6 % contando dividendos. En los periodos largos le ha ido mejor que en los cortos, pero eso es el pasado y no una promesa."),
  ],
  fuentes=[SPDJI, DAMO],
  rel=["que-es-un-etf", "que-pasa-si-cae-la-bolsa", "como-saber-si-estas-ganando-o-perdiendo"],
  cta=("Compara tu semana con la del mercado", "Seed pone lo tuyo al lado del S&amp;P 500 cada semana y te dice qué lo movió.", "Abrir Seed gratis", "#semana"),
),
dict(
  slug="como-saber-si-estas-ganando-o-perdiendo",
  corto="¿Vas ganando o perdiendo?",
  resumen="Precio promedio, ganancia en papel y el dólar: la cuenta completa, con ejemplos.",
  title="¿Vas ganando o perdiendo? Cómo leer tu inversión en Hapi o trii | Seed",
  desc="Precio promedio, ganancia en papel y el efecto del dólar: aprende a calcular si vas ganando o perdiendo en tu app de inversión, con un ejemplo en pesos y en dólares.",
  h1="¿Vas ganando o perdiendo?",
  lead="Tres números te lo dicen: lo que pagaste en promedio, lo que vale hoy y a cuánto está el dólar.",
  dfn=["rent"],
  secs=[
    ("basica", "La cuenta básica", f"""
<p>Da igual si usas Hapi, trii, eToro u otra app: la cuenta es la misma. Compara lo que pagaste con lo que vale hoy.</p>
{cuenta("Media acción", [("Compraste 0,5 acciones a 120 dólares cada una", "pagaste 60 US$"), ("Hoy la acción está a 140 dólares", "vale 70 US$")], ("Vas ganando", "10 US$ (+16,7 %)"), "10 ÷ 60 = 16,7 %. Sin contar comisiones.")}
"""),
    ("promedio", "Si compraste varias veces: el precio promedio", f"""
{dfn("Precio promedio")}
{cuenta("Dos compras a precios distintos", [("Enero: 100 dólares a 50 por unidad", "2 unidades"), ("Marzo: 100 dólares a 40 por unidad", "2,5 unidades"), ("Total: 200 dólares por 4,5 unidades", "promedio 44,44 US$"), ("Hoy está a 45 dólares: 4,5 × 45", "202,50 US$")], ("Vas ganando", "2,50 US$ (+1,25 %)"), "Ganas aunque el precio de hoy esté por debajo de tu primera compra: lo que cuenta es el promedio.")}
"""),
    ("deposito", "Lo que depositas no es ganancia", f"""
<p>Si metes más dinero, el total de tu app sube sin que hayas ganado nada. Para saber cómo te fue, resta lo que pusiste de tu bolsillo.</p>
{cuenta("Un mes con depósito", [("Tenías", "500.000"), ("Depositaste", "200.000"), ("Tu app muestra hoy", "690.000")], ("En realidad perdiste", "10.000 pesos"), "El número de la app creció 190.000, pero 200.000 los pusiste tú.")}
"""),
    ("dolar", "En dólares y en pesos da distinto", f"""
<p>Casi todo lo que compras desde una app está en dólares. Si el dólar se mueve, tu resultado en pesos cambia aunque la acción no se mueva.</p>
{cuenta("La misma inversión, dos monedas", [("Compraste 100 dólares con el dólar a 4.200", "420.000 pesos"), ("Hoy vale 110 dólares", "+10 % en dólares"), ("Y el dólar está a 3.800: 110 × 3.800", "418.000 pesos")], ("En pesos", "−2.000 (−0,5 %)"))}
{fig("inversiones", "Lista de inversiones en Seed: cada una con su ganancia en dólares y en pesos; Alphabet gana 48,7 % en dólares y 39,4 % en pesos", "En Seed, cada inversión muestra cuánto vas ganando en dólares y en pesos. En la cartera de ejemplo, Alphabet va +48,7 % en dólares y +39,4 % en pesos porque el dólar bajó desde la compra.", "../../")}
"""),
    ("papel", "Ganar en papel y ganar de verdad", f"""
{dfn("papel")}
<p>Los dividendos que ya te pagaron sí son tuyos, aunque no hayas vendido. Cuentan como parte de lo que ganaste.</p>
"""),
  ],
  faq=[
    ("¿Por qué mi cálculo no coincide con lo que muestra mi app?", "Las diferencias más comunes son las comisiones de compra y de retiro, el tipo de cambio que usó tu bróker, la hora del precio (la bolsa cierra y el precio queda quieto hasta el día siguiente) y los dividendos."),
    ("¿La ganancia ya es mía?", "Mientras no vendas, es una ganancia en papel: puede cambiar mañana. Solo se vuelve dinero tuyo cuando vendes, y ahí también pueden aplicar impuestos."),
    ("¿El dinero que deposité y no he invertido cuenta como ganancia?", "No. Ese dinero lo pusiste tú. Si tu app suma el saldo sin invertir al total, réstalo para saber cuánto ganaste o perdiste."),
  ],
  fuentes=[],
  rel=["que-es-el-sp-500", "que-pasa-si-cae-la-bolsa", "cdt-o-acciones"],
  cta=("Ve cuánto vas ganando, en dólares y en pesos", "Anota lo que tienes y tu precio de compra. Seed hace la cuenta con todas tus apps juntas.", "Anotar lo que tengo", "#portfolio"),
),
dict(
  slug="cdt-o-acciones",
  corto="CDT o acciones",
  resumen="Qué te asegura cada uno, qué puede salir mal y cómo se ven con un millón de pesos.",
  title="CDT o acciones: diferencias, riesgos y un ejemplo con números | Seed",
  desc="Un CDT te paga una tasa conocida desde el primer día; una acción puede subir o bajar. Compara cómo funciona cada uno, qué cubre Fogafín y qué pasa con la inflación.",
  h1="CDT o acciones",
  lead="Uno te dice desde el primer día cuánto vas a recibir. El otro no.",
  dfn=["accion"],
  secs=[
    ("cada-uno", "Cómo funciona cada uno", f"""
<p>Un CDT (certificado de depósito a término) es dinero que le prestas a un banco u otra entidad por un plazo fijo, por ejemplo un año. Al final te lo devuelve con la tasa que pactaron al abrirlo.</p>
{tabla("CDT y acciones, lado a lado", ["Qué miras", "CDT", "Acciones"], [
  ("Cuánto vas a recibir", "Lo sabes desde el día uno", "Depende del precio y de los dividendos"),
  ("Puede valer menos", "No en pesos, si la entidad cumple", "Sí, y por años"),
  ("Sacarlo antes", "En general no antes del vencimiento", "Cuando la bolsa abre, al precio de ese momento"),
  ("Seguro", "Fogafín, hasta 50 millones por persona y entidad", "No hay seguro contra caídas de precio"),
  ("Moneda", "Pesos", "Muchas veces dólares"),
])}
"""),
    ("numeros", "Un millón de pesos durante un año", f"""
{tabla("Cómo terminó un millón según el año", ["Dónde estaba", "Así terminó", "Cambio"], [
  ("CDT a una tasa de 10 % al año", "1.100.000", "+10 %"),
  ("Fondo del S&amp;P 500 en 2023", "1.260.600", "+26,1 %"),
  ("Fondo del S&amp;P 500 en 2022", "819.600", "−18,0 %"),
], num=(1, 2))}
<p class="aviso">El CDT es un ejemplo con una tasa inventada y antes de la retención en la fuente. Los del S&amp;P 500 son sus resultados reales de esos años, en dólares y con dividendos, sin contar el cambio del dólar.</p>
"""),
    ("inflacion", "La inflación también juega", f"""
{dfn("infl")}
<p>Si un CDT te paga 10 % en un año y los precios suben 5 %, lo que puedes comprar con tu dinero creció cerca de 5 %, no 10 %. Por eso conviene mirar la tasa al lado de la inflación del mismo periodo.</p>
"""),
    ("tiempo", "Lo que más pesa: cuándo vas a necesitar el dinero", f"""
<p>La diferencia de fondo es el tiempo. Un CDT te asegura el resultado en pesos al vencimiento. Las acciones pueden estar abajo justo el mes en que necesitas el dinero, como en 2022. En periodos largos, el S&amp;P 500 ha tenido más años buenos que malos, como cuenta la guía {a("que-es-el-sp-500", "qué es el S&amp;P 500")}.</p>
<p>Mucha gente tiene las dos cosas a la vez. En Seed, un CDT se anota en Ahorro, junto a tus inversiones, con su tasa y lo que te daría en el año.</p>
{fig("ahorro", "Ahorro y efectivo en Seed: un CDT en Lulo al 13,0 % que da unos 31.200 pesos al año, por 240.000 pesos", "Un CDT anotado en Seed, en la cartera de ejemplo.", "../../")}
{fig("plazo", "Simular en Seed: en 10 años tendrías 45,5 millones solo guardado, 53,5 con 3 %, 66,8 con 7 % y 79,0 con 10 %", "En Simular comparas lo que tendrías solo guardado con distintas tasas que tú eliges. Son supuestos, no promesas.", "../../")}
"""),
  ],
  faq=[
    ("¿Qué cubre el seguro de Fogafín?", "Si la entidad inscrita en Fogafín entra en liquidación, te devuelve hasta 50 millones de pesos por persona y por entidad, sumando tus cuentas y CDT en esa entidad. Lo que pase de ese tope se reclama ante el liquidador."),
    ("¿Un CDT puede perder dinero?", "En pesos no, si la entidad cumple: recibes lo pactado. Sí puede perder frente a la inflación si la tasa queda por debajo de lo que suben los precios."),
    ("¿Las acciones tienen algún seguro?", "No contra las caídas de precio. Si una empresa quiebra, su acción puede llegar a cero. Por eso se habla tanto de diversificar."),
  ],
  fuentes=[FOGA, DAMO],
  rel=["que-pasa-si-cae-la-bolsa", "que-es-diversificar", "que-es-el-sp-500"],
  cta=("Tus CDT y tus acciones, en un solo lugar", "Anota tus ahorros y tus inversiones. Seed te muestra todo tu dinero junto y en tu moneda.", "Abrir Seed gratis", "#portfolio"),
),
dict(
  slug="que-pasa-si-cae-la-bolsa",
  corto="Si cae la bolsa",
  resumen="Lo que se pierde, lo que no y cuánto tardaron en volver las crisis reales.",
  title="Qué pasa con tus acciones si cae la bolsa y cuánto tarda en volver | Seed",
  desc="Si la bolsa cae, tus acciones siguen siendo tuyas pero valen menos. Entiende la pérdida en papel, cuánto hay que subir para recuperarse y cuánto tardaron las crisis reales.",
  h1="Qué pasa con tus acciones si cae la bolsa",
  lead="Sigues teniendo las mismas acciones. Lo que cambia es lo que alguien pagaría por ellas hoy.",
  dfn=["Corrección y mercado bajista"],
  secs=[
    ("mismas", "Las mismas acciones, otro precio", f"""
{cuenta("Una caída de 20 %", [("Tienes 10 unidades de un fondo a 50 dólares", "500 US$"), ("La bolsa cae 20 %: 10 unidades a 40 dólares", "400 US$"), ("Unidades que tienes después de la caída", "10")], ("Pérdida en papel", "−100 US$"), "La pérdida se vuelve real si vendes a ese precio. Si no vendes, el valor sigue cambiando con el precio.")}
{dfn("papel")}
"""),
    ("subida", "Para volver, hace falta subir más de lo que se cayó", f"""
<p>Una caída se calcula sobre el precio de antes y la subida sobre el precio de después, que es más bajo. Por eso no es simétrico.</p>
{tabla("Cuánto hay que subir para volver", ["Si cae", "Para volver debe subir"], [("10 %", "11,1 %"), ("20 %", "25 %"), ("33 %", "50 %"), ("50 %", "100 %")], num=(1,))}
"""),
    ("crisis", "Lo que pasó en crisis reales", f"""
<p>El S&amp;P 500, contando dividendos, tuvo años muy malos seguidos de años buenos, y también caídas que tardaron mucho en recuperarse.</p>
{tabla("Algunos años del S&amp;P 500", ["Año", "Resultado"], [("1931", "−43,8 %"), ("2008", "−36,6 %"), ("2009", "+25,9 %"), ("2022", "−18,0 %"), ("2023", "+26,1 %")], num=(1,))}
<p>No todo vuelve rápido. El índice japonés Nikkei tardó 34 años, de 1989 a 2024, en superar su máximo. Y una empresa sola puede quebrar y no volver nunca; por eso importa {a("que-es-diversificar", "diversificar")}.</p>
{fig("crisis", "Simular en Seed, crisis reales: en la peor, la crisis financiera de 2008, la cartera de ejemplo habría bajado 41 % y tardó 6 años en volver", "Simular › Crisis reales, con la cartera de ejemplo: en 2008 habría bajado 41 % y tardó 6 años en volver a lo que valía.", "../../")}
"""),
    ("cuenta-tuya", "Lo que conviene mirar de lo tuyo", f"""
<ul>
<li>Cuánto bajó lo tuyo y cuánto bajó el mercado. Si cayó todo, es el ánimo general; si cayó solo lo tuyo, es algo de tus empresas.</li>
<li>Cuánto pesa en tu cartera lo que más cayó. Lo explicamos en {a("riesgo-de-una-accion", "qué es el riesgo de una acción")}.</li>
<li>Cuándo vas a necesitar ese dinero. Una caída duele distinto si lo necesitas el mes entrante o en diez años.</li>
</ul>
"""),
  ],
  faq=[
    ("¿Pierdo mis acciones si la bolsa cae?", "No. Siguen siendo tuyas y en la misma cantidad. Lo que baja es su precio. Solo pierdes las acciones si la empresa quiebra o si las vendes."),
    ("¿Cuánto tarda la bolsa en recuperarse?", "No hay un plazo fijo. Tras 2022, el S&P 500 recuperó en 2023 lo que había perdido. Tras 2008 tardó varios años, y el Nikkei japonés tardó 34 años en volver a su máximo de 1989."),
    ("¿Tengo que vender cuando cae?", "Es tu decisión. Seed nunca dice comprar, vender ni mantener. Te muestra cuánto bajó lo tuyo, contra qué y cómo le habría ido a tu mezcla en crisis anteriores, para que decidas con datos."),
  ],
  fuentes=[DAMO, NIKKEI],
  rel=["que-es-diversificar", "riesgo-de-una-accion", "que-es-el-sp-500"],
  cta=("Pasa tu dinero de hoy por las crisis de verdad", "Seed toma lo que tienes y lo pasa por 2008, 2020 y 2022 con los precios reales de cada inversión.", "Probar Simular", "#what?crisis"),
),
dict(
  slug="que-es-diversificar",
  corto="Qué es diversificar",
  resumen="Repartir el dinero para que una sola caída no se lleve todo, con números.",
  title="Qué es diversificar tus inversiones, con ejemplos en pesos | Seed",
  desc="Diversificar es repartir tu dinero para que una sola caída no se lleve todo. Mira con números qué cambia, cuándo cinco acciones son casi una y cómo revisar tu reparto.",
  h1="Qué es diversificar",
  lead="Repartir tu dinero para que una sola caída no se lleve todo.",
  dfn=["Diversificar"],
  secs=[
    ("numeros", "Con números", f"""
{cuenta("Un millón y una empresa que cae a la mitad", [("Todo en esa empresa", "500.000"), ("En 10 partes iguales, y solo esa cae", "950.000")], ("Diferencia", "450.000 pesos"), "Suponiendo que las otras nueve no se mueven. Si además una de ellas sube 20 %, terminarías en 970.000.")}
"""),
    ("juntas", "Cinco acciones pueden ser casi una", f"""
<p>Lo que importa es si se mueven juntas. Si tienes Nvidia, AMD, Broadcom y TSMC, tienes cuatro empresas que dependen de lo mismo: los chips. Cuando a ese sector le va mal, suelen caer a la vez.</p>
<p>Pasa lo mismo con los fondos. Si tienes un ETF del S&amp;P 500 y además Apple suelta, parte de tu Apple ya estaba en el ETF. Lo contamos en {a("que-es-un-etf", "qué es un ETF")}.</p>
"""),
    ("formas", "Formas de repartir", """
<ul>
<li><strong>Por empresa:</strong> muchas en vez de una.</li>
<li><strong>Por sector:</strong> tecnología, bancos, energía, consumo.</li>
<li><strong>Por tipo:</strong> acciones, bonos, ahorro como un CDT.</li>
<li><strong>Por país y por moneda:</strong> lo que tienes en dólares y lo que tienes en pesos se mueven distinto.</li>
</ul>
"""),
    ("limite", "Lo que diversificar no evita", f"""
<p>Si cae todo el mercado, una cartera repartida también cae. En 2008, un fondo con las 500 empresas del S&amp;P 500 terminó el año en −36,6 %. Diversificar reduce el daño de que le vaya mal a una sola cosa; las caídas generales siguen ahí, como explicamos en {a("que-pasa-si-cae-la-bolsa", "qué pasa si cae la bolsa")}.</p>
{fig("reparto", "Cómo está repartida la cartera de ejemplo en Seed: ahorro 21 %, Nvidia 20 %, VOO 19 %, Bitcoin 15 %, Anthropic 14 % y Alphabet 11 %", "Cartera › Cómo está repartida, en Seed. En la cartera de ejemplo, Nvidia es el 20 % del dinero.", "../../")}
"""),
  ],
  faq=[
    ("¿Cuántas acciones necesito para estar diversificado?", "No hay un número mágico. Importa menos cuántas tengas y más qué tan distintas son. Un ETF de índice ya trae cientos de empresas en una sola compra."),
    ("¿Un ETF ya está diversificado?", "Dentro de lo que copia, sí. Un ETF del S&P 500 reparte entre unas 500 empresas. Uno de un solo sector reparte menos, porque todas sus empresas dependen de lo mismo."),
    ("¿Tener varias apps de inversión es diversificar?", "No por sí solo. Si en tres apps tienes las mismas empresas, sigues dependiendo de las mismas empresas. Lo que cuenta es qué tienes, no dónde."),
  ],
  fuentes=[DAMO],
  rel=["riesgo-de-una-accion", "que-es-un-etf", "que-pasa-si-cae-la-bolsa"],
  cta=("Mira cómo está repartido tu dinero", "Seed junta lo que tienes en todas tus apps y te muestra cuánto pesa cada cosa.", "Abrir Seed gratis", "#portfolio"),
),
dict(
  slug="riesgo-de-una-accion",
  corto="El riesgo de una acción",
  resumen="Cuánto se mueve, cuánto ha caído y por qué el peso no es lo mismo que el riesgo.",
  title="Qué es el riesgo de una acción y cómo se mide en simple | Seed",
  desc="El riesgo es cuánto puede bajar algo y qué tanto se mueve. Aprende a leer la volatilidad, la peor caída y por qué el 20 % de tu dinero puede ser la mitad de tu riesgo.",
  h1="Qué es el riesgo de una acción",
  lead="Cuánto puede bajar, qué tanto se mueve y cuánto pesa en lo que tienes.",
  dfn=["riesgo"],
  secs=[
    ("formas", "Tres formas de mirarlo", f"""
<h3>Cuánto se mueve: la volatilidad</h3>
{dfn("vol")}
{cuenta("Un millón de pesos en un día normal", [("En algo que se mueve 1 % al día", "±10.000"), ("En algo que se mueve 4 % al día", "±40.000")], ("Lo que ves cambiar en tu app", "4 veces más"))}
<h3>Cuánto ha caído desde su punto más alto</h3>
<p>Mira la peor caída que tuvo en el pasado. Si algo cayó 60 % alguna vez, pudo volver a pasar; y para recuperarse de 60 % hay que subir 150 %. La tabla completa está en {a("que-pasa-si-cae-la-bolsa", "qué pasa si cae la bolsa")}.</p>
<h3>Si le va mal a ella sola o a todo el mercado</h3>
<p>Una acción puede bajar por algo de la empresa (un mal resultado, una demanda) o porque cae todo. Lo primero se reduce al {a("que-es-diversificar", "diversificar")}; lo segundo, no.</p>
"""),
    ("peso", "El peso no es lo mismo que el riesgo", f"""
<p>Una inversión que se mueve mucho, y en la misma dirección que el resto de lo que tienes, aporta más riesgo del que pesa en dinero.</p>
{fig("informe", "Informe Premium de Seed, peso frente a riesgo: Nvidia es el 20,2 % del dinero y el 52,3 % del riesgo; Bitcoin, el 14,5 % y el 24,0 %", "En la cartera de ejemplo, Nvidia es el 20 % del dinero y explica el 52 % del riesgo. Es parte del informe de Seed Premium.", "../../")}
"""),
    ("ganancia", "Más riesgo no garantiza más ganancia", f"""
<p>La idea de que a más riesgo, más ganancia, se cumple en promedio y a largo plazo, y no siempre. Algo muy volátil puede pasar años abajo. Por eso sirve mirar cuánto se habría movido tu mezcla en momentos malos que ya pasaron, como 2008 o 2022.</p>
"""),
  ],
  faq=[
    ("¿Qué acción tiene menos riesgo?", "Ninguna está libre de riesgo. Las empresas grandes y estables suelen moverse menos que las pequeñas o nuevas, y un fondo de índice suele moverse menos que una sola acción. En Simular › Una inversión ves cuánto se mueve cada una en un día cualquiera."),
    ("¿La volatilidad es mala?", "Es la medida de cuánto sube y baja algo. Para alguien que necesita el dinero pronto pesa mucho; para alguien que piensa en años, pesa menos, aunque igual se siente."),
    ("¿Cómo sé cuánto riesgo tengo yo?", "Mira cuánto pesa cada inversión, cuánto se mueve y si se mueven juntas. Seed te muestra el reparto gratis; el informe Premium calcula cuánto riesgo aporta cada una con tus números."),
  ],
  fuentes=[],
  rel=["que-es-diversificar", "que-pasa-si-cae-la-bolsa", "que-es-un-etf"],
  cta=("Mira cuánto pesa cada cosa en tu dinero", "Anota lo que tienes y Seed te muestra el reparto y cómo le habría ido en crisis reales.", "Abrir Seed gratis", "#portfolio"),
),
]

POR_SLUG = {g["slug"]: g for g in GUIAS}
NBSP = lambda s: re.sub(r"(\d) %", "\\1\u00a0%", s).replace(" US$", "\u00a0US$")
esc = html.escape
ORG = {"@type": "Organization", "@id": SITE + "#org", "name": "Seed", "url": SITE, "logo": SITE + "icon-512.png"}


def cabeza(title, desc, url, up, ld):
    fu = up + "fuentes/"
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Seed">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="es_CO">
<meta property="og:title" content="{esc(title.replace(' | Seed', ''))}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{SITE}conoce/og-es.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}favicon.ico" sizes="32x32">
<link rel="icon" href="{up}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{up}apple-touch-icon.png">
<link rel="preload" href="{fu}BricolageGrotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
{CSS}
@font-face {{ font-family: "Bricolage Grotesque"; src: url("{fu}BricolageGrotesque-latin.woff2") format("woff2"); font-weight: 200 800; font-display: swap; }}
</style>
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<header class="nav">
  <div class="container">
    <a class="brand" href="{up}conoce/" aria-label="Seed, qué es"><img src="{up}icon.svg" width="36" height="36" alt="">Seed</a>
    <nav class="nav__links" aria-label="Principal">
      <a class="nav__link" href="{up}aprende/">Guías</a>
      <a class="btn btn--small" href="{up}?lang=es">Abrir Seed</a>
    </nav>
  </div>
</header>
"""


def pie(up):
    return f"""<footer class="foot">
  <div class="container">
    <div class="foot__row">
      <a class="brand" href="#main" aria-label="Seed, volver arriba"><img src="{up}icon.svg" width="36" height="36" alt="">Seed</a>
      <nav class="foot__links" aria-label="Pie de página">
        <a href="{up}?lang=es">Abrir Seed</a>
        <a href="{up}aprende/">Guías</a>
        <a href="{up}conoce/">Qué es Seed</a>
        <a href="{up}legal.html">Términos y privacidad</a>
      </nav>
      <small>Seed no es un bróker y no da consejos de inversión. Estas guías explican conceptos con ejemplos; no te dicen qué comprar, vender ni mantener.</small>
    </div>
  </div>
</footer>
</body>
</html>
"""


def cierre(h, p, btn, href):
    return f"""<section class="band-red" aria-labelledby="t-cierre">
  <div class="container cierre">
    <div><h2 id="t-cierre">{h}</h2><p>{p}</p></div>
    <a class="btn" href="{href}">{btn}</a>
  </div>
</section>
"""


def filas(slugs, up):
    return '<ul class="guias">' + "".join(
        f'<li><a href="{up}aprende/{s}/"><b>{esc(POR_SLUG[s]["corto"])}</b><span>{POR_SLUG[s]["resumen"]}</span></a></li>' for s in slugs) + "</ul>"


def guia(g):
    up = "../../"
    url = SITE + f"aprende/{g['slug']}/"
    plain = lambda s: html.unescape(re.sub("<[^>]+>", "", s))
    ld = {"@context": "https://schema.org", "@graph": [
        ORG,
        {"@type": "Article", "@id": url + "#guia", "headline": plain(g["h1"]), "description": g["desc"], "inLanguage": "es",
         "mainEntityOfPage": url, "url": url, "datePublished": FECHA, "dateModified": FECHA, "image": SITE + "conoce/og-es.png",
         "author": {"@id": SITE + "#org"}, "publisher": {"@id": SITE + "#org"}, "isAccessibleForFree": True},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Seed", "item": SITE + "conoce/"},
            {"@type": "ListItem", "position": 2, "name": "Guías", "item": SITE + "aprende/"},
            {"@type": "ListItem", "position": 3, "name": plain(g["h1"]), "item": url}]},
        {"@type": "FAQPage", "@id": url + "#preguntas", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in g["faq"]]},
    ]}
    toc = "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t, _ in g["secs"]) + '<li><a href="#preguntas">Preguntas frecuentes</a></li>'
    cuerpo = "".join(f'<h2 id="{i}">{t}</h2>{b.strip()}' for i, t, b in g["secs"])
    faq = '<div class="faq">' + "".join(f"<div><h3>{esc(q)}</h3><p>{esc(r)}</p></div>" for q, r in g["faq"]) + "</div>"
    fu = ""
    if g["fuentes"]:
        fu = '<h2 id="fuentes">Fuentes</h2><ol class="fuentes">' + "".join(f'<li>{t} <a href="{u}" rel="noopener">{u.split("/")[2]}</a></li>' for t, u in g["fuentes"]) + "</ol>"
    h, p, btn, hs = g["cta"]
    body = f"""<main id="main">
<nav class="crumbs container" aria-label="Ruta"><ol><li><a href="{up}conoce/">Seed</a></li><li><a href="{up}aprende/">Guías</a></li><li aria-current="page">{g["corto"]}</li></ol></nav>
<header class="head container">
  <h1>{g["h1"]}</h1>
  <p class="lead">{g["lead"]}</p>
  <p class="fecha">Actualizada el <time datetime="{FECHA}">{FECHA_TXT}</time>.</p>
</header>
<div class="doc container">
<article>
{dfn(*g["dfn"])}
{cuerpo}
<h2 id="preguntas">Preguntas frecuentes</h2>
{faq}
{fu}
<p class="aviso">Esta guía explica conceptos con ejemplos y datos del pasado. No es consejo de inversión ni te dice qué comprar, vender o mantener.</p>
</article>
<aside class="toc" aria-labelledby="t-toc"><h2 id="t-toc">En esta guía</h2><ol>{toc}</ol></aside>
</div>
<section class="mas container" aria-labelledby="t-mas"><h2 id="t-mas">Sigue leyendo</h2>{filas(g["rel"], up)}</section>
{cierre(h, p, btn, up + "?lang=es" + hs)}
</main>
"""
    return NBSP(cabeza(g["title"], g["desc"], url, up, ld) + body + pie(up))


def indice():
    up = "../"
    url = SITE + "aprende/"
    title = "Guías para entender tus inversiones, en simple y con números | Seed"
    desc = "Guías cortas y gratis: qué es un ETF, el S&P 500, CDT o acciones, qué pasa si cae la bolsa, diversificar, el riesgo y cómo saber si vas ganando o perdiendo."
    ld = {"@context": "https://schema.org", "@graph": [
        ORG,
        {"@type": "CollectionPage", "@id": url, "url": url, "name": title.replace(" | Seed", ""), "description": desc, "inLanguage": "es",
         "publisher": {"@id": SITE + "#org"},
         "mainEntity": {"@type": "ItemList", "itemListElement": [
             {"@type": "ListItem", "position": i + 1, "url": SITE + f"aprende/{g['slug']}/", "name": html.unescape(re.sub("<[^>]+>", "", g["h1"]))} for i, g in enumerate(GUIAS)]}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Seed", "item": SITE + "conoce/"},
            {"@type": "ListItem", "position": 2, "name": "Guías", "item": url}]},
    ]}
    body = f"""<main id="main">
<nav class="crumbs container" aria-label="Ruta"><ol><li><a href="{up}conoce/">Seed</a></li><li aria-current="page">Guías</li></ol></nav>
<header class="head container">
  <h1>Entiende lo que pasa con tu dinero</h1>
  <p class="lead">Siete guías cortas, con números en pesos, sobre lo que más se pregunta al invertir desde una app.</p>
</header>
<section class="indice container" aria-label="Guías">{filas([g["slug"] for g in GUIAS], up)}</section>
{cierre("Lee las guías con tu propio dinero", "Anota lo que tienes en Hapi, trii, eToro u otra app y Seed te explica qué le pasó hoy.", "Abrir Seed gratis", up + "?lang=es")}
</main>
"""
    return NBSP(cabeza(title, desc, url, up, ld) + body + pie(up))


def sitemap():
    sm = APP / "sitemap.xml"
    s = sm.read_text(encoding="utf-8")
    s = re.sub(r"\s*<url><loc>[^<]*/aprende/[^<]*</loc>.*?</url>", "", s, flags=re.S)
    nuevas = [f'  <url><loc>{SITE}aprende/</loc><lastmod>{FECHA}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>']
    nuevas += [f'  <url><loc>{SITE}aprende/{g["slug"]}/</loc><lastmod>{FECHA}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>' for g in GUIAS]
    s = s.replace("</urlset>", "\n".join(nuevas) + "\n</urlset>")
    s = re.sub(r"\n\s*\n", "\n", s)
    sm.write_text(s, encoding="utf-8")


for g in GUIAS:
    d = APP / "aprende" / g["slug"] / "index.html"
    d.parent.mkdir(parents=True, exist_ok=True)
    d.write_text(guia(g), encoding="utf-8")
    print(d.relative_to(RAIZ), len(d.read_bytes()), "bytes")
d = APP / "aprende" / "index.html"
d.write_text(indice(), encoding="utf-8")
print(d.relative_to(RAIZ), len(d.read_bytes()), "bytes")
sitemap()
