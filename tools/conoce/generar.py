"""Genera la página de presentación pública de Seed: app/conoce/index.html (es) y app/conoce/en/index.html (en).

Uso (desde la raíz del repo):  python3 tools/conoce/generar.py
Las capturas salen de la app actual con tools/conoce/capturas.py (es|en) y se optimizan con tools/conoce/imagenes.sh.
El CSS vive en tools/conoce/conoce.css y se incrusta en cada página (menos peticiones en la primera carga).
Si cambian los números de la cartera de ejemplo en las capturas, actualiza NUM abajo.
"""
import json, pathlib, html

RAIZ = pathlib.Path(__file__).resolve().parents[2]
APP = RAIZ / "app"
SITE = "https://yeipy67.github.io/proyecto-py/"
CSS = (pathlib.Path(__file__).with_name("conoce.css")).read_text(encoding="utf-8").strip()

T = {
"es": dict(
  dir="", up="../", other="en/", other_lang="en", other_name="English", other_short="EN",
  locale="es_CO", locale_alt="en_US", app="../?lang=es", cur="COP",
  title="Seed: qué le pasó hoy a tu dinero invertido y por qué · Gratis",
  desc="Copiloto financiero gratis: anotas lo que tienes en Hapi, trii, eToro u otro bróker y Seed te explica en simple qué le pasó hoy y por qué. No da consejos.",
  og_title="Seed: lo que tu bróker no te explica",
  og_desc="Anota tus inversiones y Seed te cuenta qué les pasó hoy y por qué. Gratis, en el celular y en el computador.",
  og_alt="Seed: lo que tu bróker no te explica. Pantalla de inicio de la app con la frase «Hoy, sobre todo por Bitcoin».",
  skip="Saltar al contenido", home_lbl="Seed, inicio", top_lbl="Seed, volver arriba", nav_lbl="Principal", foot_lbl="Pie de página",
  what="Qué hace", open="Abrir Seed", open_free="Abrir Seed gratis",
  h1="Lo que tu bróker no te explica",
  lead="Anota lo que tienes y Seed te explica qué le pasó hoy.",
  note="Puedes probarla sin cuenta: anotas lo que tienes, lees las noticias de lo tuyo y usas Simular.",
  stamp="Hoy, sobre todo por Bitcoin",
  hero_alt="Pantalla de inicio de Seed: tu dinero hoy, cuánto cambió y la frase «Hoy, sobre todo por Bitcoin»",
  hero_cap="La pantalla de inicio, con una cartera de ejemplo.",
  vs_h="Cuánto bajó, contra qué y por qué",
  vs_big="−7,4&nbsp;%", vs_big_sr="menos 7,4 por ciento",
  vs_before="Tu app de inversión te muestra cuánto bajó tu semana y hasta ahí llega.",
  vs_alt="Tu semana en Seed: tu dinero invertido bajó 7,4 %; el S&amp;P 500 hizo −1,9 %; a lo tuyo le fue peor que al mercado",
  vs_after="Seed lo compara con el S&amp;P 500 y te dice qué lo movió. Es la tarjeta Tu semana, con la misma cartera de ejemplo.",
  sw_h="Solo las noticias de lo que tienes", sw_lbl="Pantallas de Seed", tab1="Noticias", tab2="Simular",
  n_alt="Noticias en Seed: Anthropic, Nvidia y Alphabet, cada una con su variación del día y un titular resumido",
  n_h="Si no tienes Tesla, no lees de Tesla",
  n_p="Seed filtra las noticias por lo que tienes. Cada una trae un titular corto y cuánto se movió esa empresa hoy.",
  also="También sin cuenta.",
  s_alt="Simular en Seed, pestaña Crisis reales: en la peor, la crisis financiera de 2008, tu dinero habría bajado 43 % y se habría recuperado en 5 años",
  s_h="Tu dinero de hoy, en la crisis de 2008",
  s_p="Pasa tu cartera por crisis que sí ocurrieron, como 2008, 2020 y 2022, con los precios reales de cada inversión. Usa datos del pasado y no predice lo que viene.",
  p_h="Lo que la pantalla no muestra",
  p_stat="Nvidia es el 20&nbsp;% de esta cartera y explica el 52&nbsp;% de su riesgo.",
  p_p="El informe de Seed Premium, que es de pago, te muestra eso y qué ETF ya contienen acciones que también tienes sueltas. Todo lo demás en Seed es gratis.",
  p_alt="Informe Premium de Seed, peso frente a riesgo: Nvidia es el 20,2 % del dinero y el 52,3 % del riesgo; Bitcoin, el 14,5 % y el 24,0 %",
  nv_h="Tres cosas que Seed nunca hace",
  nv=[("Comprar o vender por ti", "Compras y vendes donde ya lo haces, como Hapi, trii, eToro o tu banco."),
      ("Mover tu dinero", "Solo anotas lo que tienes y tu dinero se queda donde está."),
      ("Decirte qué hacer", "Nunca dice comprar, vender ni mantener. Te explica y tú decides.")],
  cl_h="En el celular, en el computador y en cinco idiomas",
  cl=[("En el celular", "Se abre en el navegador y se instala como app."),
      ("En el computador", "La misma Seed, en pantalla grande."),
      ("En cinco idiomas", "Español, inglés, portugués, francés y alemán."),
      ("Con comunidad", "Publicaciones y chats de grupo sobre inversiones.")],
  c_alt="Seed en el computador: menú lateral, tu dinero hoy con su gráfico, las fechas de esta semana y cómo está repartido tu dinero",
  end_h="Seed te explica tu dinero y las decisiones siguen siendo tuyas",
  legal="Términos y privacidad", where="Dónde se usa",
  small="Seed no es un bróker y no da consejos de inversión. Las pantallas muestran una cartera de ejemplo.",
  app_desc="Copiloto financiero gratis: junta tus inversiones de cualquier bróker y te explica en palabras simples qué les pasó y por qué.",
),
"en": dict(
  dir="en/", up="../../", other="../", other_lang="es", other_name="Español", other_short="ES",
  locale="en_US", locale_alt="es_CO", app="../../?lang=en", cur="USD",
  title="Seed: what happened to your invested money today, and why · Free",
  desc="Free money copilot: log what you hold at any broker and Seed explains in plain words what happened to it today and why. It gives no advice.",
  og_title="Seed: what your broker doesn't explain",
  og_desc="Log your investments and Seed tells you what happened to them today and why. Free, on your phone and computer.",
  og_alt="Seed: what your broker doesn't explain. The app's home screen with the line “Today, mostly because of Bitcoin”.",
  skip="Skip to content", home_lbl="Seed, home", top_lbl="Seed, back to top", nav_lbl="Main", foot_lbl="Footer",
  what="What it does", open="Open Seed", open_free="Open Seed for free",
  h1="What your broker doesn’t explain",
  lead="Log what you own and Seed explains what happened to it today.",
  note="You can try it without an account: log what you hold, read the news about it and use Simulate.",
  stamp="Today, mostly because of Bitcoin",
  hero_alt="Seed home screen: your money today, how much it changed and the line “Today, mostly because of Bitcoin”",
  hero_cap="The home screen, with a sample portfolio.",
  vs_h="How much, compared with what, and why",
  vs_big="−7.4&nbsp;%", vs_big_sr="minus 7.4 percent",
  vs_before="Your investing app shows how much your week dropped, and stops there.",
  vs_alt="Your week in Seed: your invested money went down 7.4 %; the S&amp;P 500 did −1.9 %; yours did worse than the market",
  vs_after="Seed compares it with the S&amp;P 500 and tells you what moved it. This is the Your week card, with the same sample portfolio.",
  sw_h="Only the news about what you own", sw_lbl="Seed screens", tab1="News", tab2="Simulate",
  n_alt="News in Seed: Anthropic, Nvidia and Alphabet, each with its move today and a short headline",
  n_h="No Tesla in your portfolio, no Tesla in your feed",
  n_p="Seed filters the news by what you own. Each story comes with a short headline and how much that company moved today.",
  also="Works without an account too.",
  s_alt="Simulate in Seed, Real crises tab: in the worst one, the 2008 financial crisis, your money would have fallen 43 % and recovered in 5 years",
  s_h="Your money today, in the 2008 crisis",
  s_p="Run your portfolio through crises that really happened, like 2008, 2020 and 2022, with each investment’s real prices. It uses past data and doesn’t predict what comes next.",
  p_h="What the screen doesn’t show",
  p_stat="Nvidia is 20&nbsp;% of this portfolio and 52&nbsp;% of its risk.",
  p_p="The Seed Premium report, which is paid, shows you that and which ETFs already hold stocks you also own directly. Everything else in Seed is free.",
  p_alt="Seed Premium report, weight versus risk: Nvidia is 20.2 % of the money and 52.2 % of the risk; Bitcoin, 14.5 % and 24.0 %",
  nv_h="Three things Seed never does",
  nv=[("Buy or sell for you", "You buy and sell where you already do, at your broker or your bank."),
      ("Move your money", "You only log what you hold, and your money stays where it is."),
      ("Tell you what to do", "It never says buy, sell or hold. It explains and you decide.")],
  cl_h="On your phone, your computer and in five languages",
  cl=[("On your phone", "Opens in the browser and installs as an app."),
      ("On your computer", "The same Seed, on a big screen."),
      ("In five languages", "Spanish, English, Portuguese, French and German."),
      ("With a community", "Posts and group chats about investing.")],
  c_alt="Seed on a computer: side menu, your money today with its chart, this week’s dates and how your money is split",
  end_h="Seed explains your money and the decisions stay yours",
  legal="Terms and privacy", where="Where it works",
  small="Seed isn’t a broker and gives no investment advice. Screens show a sample portfolio.",
  app_desc="Free money copilot: brings together your investments from any broker and explains in plain words what happened to them and why.",
),
}

# ancho, alto de cada imagen grande (para width/height y aspect-ratio)
DIM = {"inicio": (780, 1688), "noticias": (780, 1688), "crisis": (780, 1688), "semana": None, "informe": (720, 534),
       "computador": (1600, 1000), "dinero": (1298, 656)}


def pic(img, name, L, w_small, w_big, h_big, alt, sizes, eager=False, media_alt=None):
    """<picture> con AVIF y WebP en dos anchos."""
    base = f"{img}{name}-{L}"
    srcs = lambda ext: f"{base}-{w_small}.{ext} {w_small}w, {base}-{w_big}.{ext} {w_big}w"
    load = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    extra = media_alt or ""
    return (f'<picture>{extra}<source type="image/avif" srcset="{srcs("avif")}" sizes="{sizes}">'
            f'<source type="image/webp" srcset="{srcs("webp")}" sizes="{sizes}">'
            f'<img src="{base}-{w_big}.webp" width="{w_big}" height="{h_big}" alt="{alt}" {load}></picture>')


def pagina(L):
    s = T[L]
    o = T["en" if L == "es" else "es"]
    img = "img/" if L == "es" else "../img/"
    fu = s["up"] + "fuentes/"
    url = SITE + "conoce/" + s["dir"]
    sem_h = 454 if L == "es" else 408
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebApplication", "@id": SITE + "#app", "name": "Seed", "url": SITE,
             "description": s["app_desc"], "applicationCategory": "FinanceApplication",
             "operatingSystem": "Web, Android, iOS", "browserRequirements": "Requires JavaScript",
             "inLanguage": ["es", "en", "pt", "fr", "de"], "isAccessibleForFree": True,
             "image": SITE + "icon-512.png", "screenshot": url.replace(s["dir"], "") + f"img/inicio-{L}-780.webp",
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": s["cur"]}},
            {"@type": "WebPage", "@id": url, "url": url, "name": s["title"], "description": s["desc"],
             "inLanguage": L, "about": {"@id": SITE + "#app"},
             "primaryImageOfPage": SITE + f"conoce/og-{L}.png"},
        ],
    }
    nv = "".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a, b in s["nv"])
    cl = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in s["cl"])
    esc = html.escape
    # las guías de aprende/ están solo en español
    guias = f'<a href="{s["up"]}aprende/">Guías</a>\n        ' if L == "es" else f'<a href="{s["up"]}aprende/" hreflang="es">Guides (in Spanish)</a>\n        '
    redir = ("if(/[?&]lang=en\\b/.test(location.search))location.replace('en/');" if L == "es"
             else "if(/[?&]lang=es\\b/.test(location.search))location.replace('../');")
    return f"""<!DOCTYPE html>
<html lang="{L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(s["title"])}</title>
<meta name="description" content="{esc(s["desc"])}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="es" href="{SITE}conoce/">
<link rel="alternate" hreflang="en" href="{SITE}conoce/en/">
<link rel="alternate" hreflang="x-default" href="{SITE}conoce/">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Seed">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="{s["locale"]}">
<meta property="og:locale:alternate" content="{s["locale_alt"]}">
<meta property="og:title" content="{esc(s["og_title"])}">
<meta property="og:description" content="{esc(s["og_desc"])}">
<meta property="og:image" content="{SITE}conoce/og-{L}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(s["og_alt"])}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(s["og_title"])}">
<meta name="twitter:description" content="{esc(s["og_desc"])}">
<meta name="twitter:image" content="{SITE}conoce/og-{L}.png">
<meta name="twitter:image:alt" content="{esc(s["og_alt"])}">
<link rel="icon" href="{s["up"]}favicon.ico" sizes="32x32">
<link rel="icon" href="{s["up"]}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{s["up"]}apple-touch-icon.png">
<link rel="preload" href="{fu}BricolageGrotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" type="image/avif" imagesrcset="{img}inicio-{L}-390.avif 390w, {img}inicio-{L}-780.avif 780w" imagesizes="(max-width: 60rem) min(86vw, 340px), 360px">
<script>{redir}document.documentElement.classList.add('js');</script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
{CSS}
@font-face {{ font-family: "Bricolage Grotesque"; src: url("{fu}BricolageGrotesque-latin.woff2") format("woff2"); font-weight: 200 800; font-display: swap; }}
@font-face {{ font-family: "Instrument Serif"; src: url("{fu}InstrumentSerif-Italic-latin.woff2") format("woff2"); font-style: italic; font-weight: 400; font-display: swap; }}
</style>
</head>
<body>
<a class="skip" href="#main">{s["skip"]}</a>

<header class="nav">
  <div class="container">
    <a class="brand" href="#main" aria-label="{s["home_lbl"]}"><img src="{s["up"]}icon.svg" width="36" height="36" alt="">Seed</a>
    <nav class="nav__links" aria-label="{s["nav_lbl"]}">
      <a class="nav__link" href="#pantallas">{s["what"]}</a>
      <a class="nav__link nav__lang" href="{s["other"]}" hreflang="{s["other_lang"]}" lang="{s["other_lang"]}"><span aria-hidden="true">{s["other_short"]}</span><span class="visually-hidden">{s["other_name"]}</span></a>
      <a class="btn btn--small" href="{s["app"]}">{s["open"]}</a>
    </nav>
  </div>
</header>

<main id="main">
  <section class="hero">
    <div class="container hero__grid">
      <div class="hero__text">
        <h1>{s["h1"]}</h1>
        <p class="lead" data-reveal style="--i:1">{s["lead"]}</p>
        <div class="counter" data-reveal style="--i:2">
          <a class="btn btn--primary" href="{s["app"]}">{s["open_free"]}</a>
          <p class="counter__note">{s["note"]}</p>
        </div>
      </div>
      <figure class="shot">
        <div class="shot__frame">
          {pic(img, "inicio", L, 390, 780, 1688, s["hero_alt"], "(max-width: 60rem) min(86vw, 340px), 360px", eager=True)}
        </div>
        <p class="stamp" aria-hidden="true"><q>{s["stamp"]}</q></p>
        <figcaption>{s["hero_cap"]}</figcaption>
      </figure>
    </div>
  </section>

  <section class="sec" aria-labelledby="t-antes">
    <div class="container">
      <h2 id="t-antes" class="sec__head">{s["vs_h"]}</h2>
      <div class="versus">
        <figure class="versus__before">
          <p class="versus__big num"><span aria-hidden="true">{s["vs_big"]}</span><span class="visually-hidden">{s["vs_big_sr"]}</span></p>
          <figcaption>{s["vs_before"]}</figcaption>
        </figure>
        <figure class="versus__after">
          <div class="crop crop--semana" style="aspect-ratio: 716 / {sem_h}">
            {pic(img, "semana", L, 358, 716, sem_h, s["vs_alt"], "(max-width: 60rem) calc(100vw - 48px), 740px")}
          </div>
          <figcaption>{s["vs_after"]}</figcaption>
        </figure>
      </div>
    </div>
  </section>

  <section class="sec" id="pantallas" aria-labelledby="t-pantallas">
    <div class="container" data-switch>
      <h2 id="t-pantallas" class="sec__head sec__head--tight">{s["sw_h"]}</h2>
      <div class="switch__tabs" role="tablist" aria-label="{s["sw_lbl"]}">
        <button type="button" role="tab" id="tab-noticias" aria-controls="panel-noticias" aria-selected="true">{s["tab1"]}</button>
        <button type="button" role="tab" id="tab-simular" aria-controls="panel-simular" aria-selected="false" tabindex="-1">{s["tab2"]}</button>
      </div>
      <div class="panel" role="tabpanel" id="panel-noticias" aria-labelledby="tab-noticias">
        <div class="crop crop--tel">
          {pic(img, "noticias", L, 390, 780, 1688, s["n_alt"], "(max-width: 60rem) min(100vw - 32px, 340px), 380px")}
        </div>
        <div class="panel__text">
          <h3>{s["n_h"]}</h3>
          <p>{s["n_p"]}</p>
          <p class="caption">{s["also"]}</p>
        </div>
      </div>
      <div class="panel" role="tabpanel" id="panel-simular" aria-labelledby="tab-simular">
        <div class="crop crop--tel">
          {pic(img, "crisis", L, 390, 780, 1688, s["s_alt"], "(max-width: 60rem) min(100vw - 32px, 340px), 380px")}
        </div>
        <div class="panel__text">
          <h3>{s["s_h"]}</h3>
          <p>{s["s_p"]}</p>
          <p class="caption">{s["also"]}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="sec band-ink" aria-labelledby="t-premium">
    <div class="container premium">
      <div class="premium__text">
        <h2 id="t-premium">{s["p_h"]}</h2>
        <p class="premium__statement">{s["p_stat"]}</p>
        <p>{s["p_p"]}</p>
      </div>
      <div class="crop crop--informe">
        {pic(img, "informe", L, 360, 720, 534, s["p_alt"], "(max-width: 60rem) min(100vw - 32px, 340px), 460px")}
      </div>
    </div>
  </section>

  <section class="sec sec--l" aria-labelledby="t-nunca">
    <div class="container never">
      <h2 id="t-nunca">{s["nv_h"]}</h2>
      <ul>{nv}</ul>
    </div>
  </section>

  <section class="sec" id="abrir" aria-labelledby="t-abrir">
    <div class="container close">
      <div class="close__text">
        <h2 id="t-abrir">{s["cl_h"]}</h2>
        <dl>{cl}</dl>
      </div>
      <div class="crop crop--pc">
        <picture>
          <source media="(max-width: 40rem)" type="image/avif" srcset="{img}dinero-{L}-650.avif 650w, {img}dinero-{L}-1298.avif 1298w" sizes="calc(100vw - 32px)" width="1298" height="656">
          <source media="(max-width: 40rem)" type="image/webp" srcset="{img}dinero-{L}-650.webp 650w, {img}dinero-{L}-1298.webp 1298w" sizes="calc(100vw - 32px)" width="1298" height="656">
          <source type="image/avif" srcset="{img}computador-{L}-960.avif 960w, {img}computador-{L}-1600.avif 1600w" sizes="(max-width: 60rem) calc(100vw - 48px), 860px">
          <source type="image/webp" srcset="{img}computador-{L}-960.webp 960w, {img}computador-{L}-1600.webp 1600w" sizes="(max-width: 60rem) calc(100vw - 48px), 860px">
          <img src="{img}computador-{L}-1600.webp" width="1600" height="1000" alt="{s["c_alt"]}" loading="lazy" decoding="async">
        </picture>
      </div>
    </div>
  </section>

  <section class="sec band-red" aria-labelledby="t-cierre">
    <div class="container cierre">
      <h2 id="t-cierre">{s["end_h"]}</h2>
      <a class="btn" href="{s["app"]}">{s["open_free"]}</a>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="container">
    <div class="foot__row">
      <a class="brand" href="#main" aria-label="{s["top_lbl"]}"><img src="{s["up"]}icon.svg" width="36" height="36" alt="">Seed</a>
      <nav class="foot__links" aria-label="{s["foot_lbl"]}">
        <a href="{s["app"]}">{s["open"]}</a>
        <a href="#pantallas">{s["what"]}</a>
        <a href="#abrir">{s["where"]}</a>
        {guias}<a href="{s["up"]}legal.html">{s["legal"]}</a>
        <a href="{s["other"]}" hreflang="{s["other_lang"]}" lang="{s["other_lang"]}">{s["other_name"]}</a>
      </nav>
      <small>{s["small"]}</small>
    </div>
  </div>
</footer>

<script>
document.querySelectorAll('[data-switch]').forEach((root) => {{
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const pick = (t, focus) => {{ tabs.forEach((x) => {{ const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; root.querySelector('#' + x.getAttribute('aria-controls')).hidden = !on; }}); if (focus) t.focus(); }};
  pick(tabs[0]);
  tabs.forEach((t, i) => {{ t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => {{ const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) {{ e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }} }}); }});
}});
if ('IntersectionObserver' in window) {{
  const io = new IntersectionObserver((es) => es.forEach((e) => {{ if (e.isIntersecting) {{ e.target.classList.add('is-in'); io.unobserve(e.target); }} }}), {{ rootMargin: '0px 0px -10% 0px' }});
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
}} else document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
</script>
</body>
</html>
"""


for L in ("es", "en"):
    dest = APP / "conoce" / T[L]["dir"] / "index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(pagina(L), encoding="utf-8")
    print(dest.relative_to(RAIZ), len(dest.read_bytes()), "bytes")
