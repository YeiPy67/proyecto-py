#!/usr/bin/env python3
"""Proyecto Py: traduce los titulares de app/data/noticias.json a los 5 idiomas de la app.

Cada noticia queda con "tr": {"es": "...", "pt": "...", ...} (sin su idioma original).
Lo ya traducido se reutiliza: solo se traducen titulares nuevos.

Motor (pipeline/config.json -> "traductor"):
  "opus"   -> modelos libres Opus-MT (Helsinki-NLP, Apache-2.0 / CC-BY 4.0): gratis, corren en el bot,
              uso comercial permitido citando la fuente. Buena calidad, no perfecta.
  "deepl"  -> DeepL API (clave en DEEPL_KEY; el plan Free da 500 000 caracteres al mes). Mejor calidad.
  "ninguno"-> no traduce.
Necesita: pip install ctranslate2 sentencepiece (solo para opus).
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RUTA = RAIZ / "app" / "data" / "noticias.json"
CONFIG = json.loads((Path(__file__).resolve().parent / "config.json").read_text(encoding="utf-8"))
MODELOS = Path(os.environ.get("MODELOS_DIR", Path.home() / ".cache/proyecto-py/opus"))
LANGS = ["es", "en", "pt", "fr", "de"]
GDELT = {"Spanish": "es", "English": "en", "Portuguese": "pt", "French": "fr", "German": "de"}
# Nombres que el traductor no debe tocar (se protegen y luego se devuelven tal cual).
NOMBRES = ["Anthropic", "OpenAI", "Nvidia", "Alphabet", "Google", "YouTube", "Gemini", "Meta Platforms", "Meta",
           "Facebook", "Instagram", "WhatsApp", "Apple", "iPhone", "Amazon", "AWS", "Microsoft", "Azure", "Tesla",
           "Netflix", "Broadcom", "Palantir", "Oracle", "Salesforce", "Adobe", "Intel", "Uber", "Airbnb", "Shopify",
           "Spotify", "PayPal", "Alibaba", "Coinbase", "Robinhood", "MicroStrategy", "Strategy", "Berkshire Hathaway",
           "Mastercard", "Visa", "JPMorgan", "Goldman Sachs", "Bank of America", "Walmart", "Costco", "McDonald's",
           "PepsiCo", "Coca-Cola", "Procter & Gamble", "Johnson & Johnson", "Eli Lilly", "UnitedHealth", "Disney",
           "Nike", "Starbucks", "Boeing", "Exxon", "Chevron", "Petrobras", "Vale", "Itaú", "Galicia", "YPF",
           "MercadoLibre", "Mercado Libre", "Nubank", "Ecopetrol", "Bancolombia", "TSMC", "ASML", "AMD",
           "Wall Street", "Nasdaq", "S&P 500", "Dow Jones", "Bitcoin", "Ethereum", "Solana", "XRP", "Dogecoin",
           "Cardano", "Fed", "SEC", "FBI", "IPO", "ETF", "Vanguard", "BlackRock", "iShares", "Jensen Huang", "Huang",
           "Elon Musk", "Musk", "Zuckerberg", "Jeff Bezos", "Bezos", "Tim Cook", "Sam Altman", "Dario Amodei",
           "Warren Buffett", "Claude", "ChatGPT", "Copilot", "Blackwell"]
_PAT = [(re.compile(r"(?<![\w-])" + re.escape(n) + r"(?![\w-])"), n) for n in sorted(NOMBRES, key=len, reverse=True)]


def proteger(t):
    """Cambia cada nombre por una marca en MAYÚSCULAS (el modelo las copia) y recuerda cómo volver."""
    vuelta = {}
    for p, n in _PAT:
        if p.search(t):
            marca = re.sub(r"[^A-Za-z0-9]", "", n).upper() or n
            if marca == n:  # ya está en mayúsculas (AMD, SEC...)
                continue
            t = p.sub(marca, t)
            vuelta[marca] = n
    return t, vuelta


def devolver(t, vuelta):
    import difflib
    for marca, n in vuelta.items():
        t = re.sub(r"\b" + re.escape(marca) + r"\b", n, t)
        if n in t:
            continue
        # A veces el traductor cambia una letra de la marca ("ANTROPIC"): se busca la más parecida.
        for w in set(re.findall(r"\b[A-ZÁÉÍÓÚÑÄÖÜ]{3,}\b", t)):
            if difflib.SequenceMatcher(None, w, marca).ratio() >= 0.75:
                t = re.sub(r"\b" + re.escape(w) + r"\b", n, t)
    return t


def _plano(w):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn")


def arreglar_nombres(original, traducido):
    """Si el original nombra una empresa (Anthropic) y la traducción la deformó (Antrópico, antrópicas),
    se devuelve el nombre tal cual."""
    import difflib
    for _, n in _PAT:
        if len(n) < 5 or " " in n or n.lower() not in original.lower() or n in traducido:
            continue
        for w in set(re.findall(r"\b[\wÀ-ÿ]{5,}\b", traducido)):
            if difflib.SequenceMatcher(None, _plano(w), n.lower()).ratio() >= 0.75:
                traducido = re.sub(r"\b" + re.escape(w) + r"\b", n, traducido)
    return traducido


CONFUSOS = [("Huang", "Huawei")]  # el traductor a veces cambia un nombre por otro parecido


def numeros(orig, t, idioma):
    """Arregla lo que el traductor rompe: nombres cambiados, "114. 75", "US $ 20", miles en inglés."""
    for bueno, malo in CONFUSOS:
        if bueno in orig and malo not in orig:
            t = t.replace(malo, bueno)
    t = re.sub(r"(\d)\. (\d{1,2})\b", r"\1.\2", t)
    t = re.sub(r"US ?\$ ?(?=\d)", "US$", t)
    t = re.sub(r"\$ (?=\d)", "$", t)
    if idioma in ("es", "pt", "de"):  # 42,000 -> 42.000 ; 2.54 -> 2,54
        t = re.sub(r"(?<![\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,.])", lambda m: m.group(1).replace(",", "."), t)
        t = re.sub(r"(?<![\d.,])(\d+)\.(\d{1,2})(?![\d.,])", r"\1,\2", t)
    return t


def guiones(t):
    """GDELT separa los guiones de palabras compuestas ("class - action"): se vuelven a unir
    cuando al menos un lado está en minúscula (si no, suele ser un guion de verdad entre frases)."""
    return re.sub(r"(?<=(\w)) - (?=(\w))", lambda m: "-" if m.group(1).islower() or m.group(2).islower() else m.group(0), t)


def caso_frase(t, comunes):
    """Los titulares en inglés suelen ir Con Cada Palabra En Mayúscula y eso confunde al traductor:
    se pasan a minúscula las palabras comunes (las que aparecen en minúscula en otros titulares)."""
    w = t.split(" ")
    if sum(1 for x in w if x[:1].isupper()) <= len(w) * 0.5:
        return t
    out = []
    for i, x in enumerate(w):
        core = re.sub(r"[^A-Za-z]", "", x)
        previa = out[-1] if out else ""
        if (i > 0 and core[:1].isupper() and not core.isupper() and core.lower() in comunes
                and not previa.endswith((":", "?", "!", "-", "|"))):
            x = x.replace(core, core.lower(), 1)
        out.append(x)
    return " ".join(out)


TRADUCIBLES = {"Fed", "SEC", "FBI", "IPO", "ETF", "Wall Street", "Huang"}


def valida(orig, trad, de, a):
    """¿La traducción se puede mostrar? Se descartan las que salen rotas (mejor el original que algo que se lee mal):
    - un nombre protegido del original desaparece ("YouTube" -> "JUGEND");
    - quedan sin traducir muchas palabras del original ("YouTube Visualizando Overshadowing Europe Broadcasters");
    - el largo no tiene nada que ver con el original, o repite palabras ("la la la").
    Devuelve el motivo del descarte o "" si está bien."""
    if not trad or not trad.strip():
        return "vacía"
    if de == a:
        return "mismo idioma"
    for pat, n in _PAT:
        # siglas que cada idioma escribe a su modo (Fed -> Reserva Federal, IPO -> OPI) no cuentan
        if n not in TRADUCIBLES and pat.search(orig) and n.lower() not in trad.lower():
            return "perdió el nombre " + n
    r = len(trad) / max(1, len(orig))
    if r < 0.45 or r > 2.3:
        return "largo raro"
    if re.search(r"\b(\w{2,})(?:\s+\1\b){2,}", trad, re.I):
        return "repite"
    nombres = {w.lower() for n in NOMBRES for w in n.split()}
    todas = re.findall(r"[A-Za-zÀ-ÿ]{4,}", orig)
    titulo = sum(1 for w in todas if w[:1].isupper()) > len(todas) * 0.5  # "Con Cada Palabra En Mayúscula"
    # nombres propios (mayúscula en medio de la frase) se escriben igual en todos lados: no cuentan
    pal = [w for w in todas if w.lower() not in nombres and (titulo or w[:1].islower())]
    if len(pal) >= 3:
        quedan = {w.lower() for w in re.findall(r"[A-Za-zÀ-ÿ]{4,}", trad)}
        iguales = [w for w in pal if w.lower() in quedan]
        # hay palabras que se escriben igual en los dos idiomas (crisis, global, Delhi...): se pide más de 60 %
        if len(iguales) / len(pal) > 0.6:
            return "sin traducir"
    return ""


# ---------------- Motores ----------------

class Opus:
    """Modelos Opus-MT de la Universidad de Helsinki (Apache-2.0 / CC-BY 4.0), convertidos a CTranslate2.
    Corren en la CPU del bot, gratis y sin enviar nada a nadie."""
    REPO = {"en_es": ("ooeoeo/opus-mt-tc-big-en-es-ct2-float16", ""),
            "en_pt": ("ooeoeo/opus-mt-tc-big-en-pt-ct2-float16", ">>por<<"),
            "en_fr": ("ooeoeo/opus-mt-tc-big-en-fr-ct2-float16", ""),
            "en_de": ("ooeoeo/opus-mt-en-de-ct2-float16", ""),
            "es_en": ("ooeoeo/opus-mt-es-en-ct2-float16", ""),
            "fr_en": ("ooeoeo/opus-mt-tc-big-fr-en-ct2-float16", ""),
            "de_en": ("ooeoeo/opus-mt-de-en-ct2-float16", "")}
    ARCHIVOS = ["model.bin", "config.json", "shared_vocabulary.json", "source.spm", "target.spm"]

    def __init__(self):
        import ctranslate2  # noqa: F401
        import sentencepiece  # noqa: F401
        self.cache = {}

    def _modelo(self, par):
        if par in self.cache:
            return self.cache[par]
        if par not in self.REPO:
            raise LookupError("sin modelo " + par)
        import ctranslate2
        import sentencepiece as spm
        repo, marca = self.REPO[par]
        d = MODELOS / par
        d.mkdir(parents=True, exist_ok=True)
        for f in self.ARCHIVOS:
            if not (d / f).exists():
                print("descargando", repo, f, flush=True)
                url = "https://huggingface.co/%s/resolve/main/%s" % (repo, f)
                tmp = d / (f + ".part")
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "proyecto-py"}), timeout=600) as r, open(tmp, "wb") as o:
                    while True:
                        b = r.read(1 << 20)
                        if not b:
                            break
                        o.write(b)
                tmp.rename(d / f)
        m = (ctranslate2.Translator(str(d), device="cpu", compute_type="int8", inter_threads=2),
             spm.SentencePieceProcessor(model_file=str(d / "source.spm")),
             spm.SentencePieceProcessor(model_file=str(d / "target.spm")), marca)
        self.cache[par] = m
        return m

    def puede(self, de, a):
        """Solo pares con modelo directo: pasar por el inglés (de -> en -> es) traducía dos veces y se leía peor.
        Sin modelo directo la app muestra el original."""
        return de + "_" + a in self.REPO

    def traducir(self, textos, de, a):
        if not textos:
            return []
        tr, src, dst, marca = self._modelo(de + "_" + a)
        toks = [([marca] if marca else []) + src.encode(t, out_type=str) + ["</s>"] for t in textos]
        r = tr.translate_batch(toks, beam_size=4, max_batch_size=16,
                               max_decoding_length=256, repetition_penalty=1.1, no_repeat_ngram_size=4)
        return [dst.decode(x.hypotheses[0]).replace("⁇", "–").strip() for x in r]


class DeepL:
    DEST = {"es": "ES", "en": "EN-US", "pt": "PT-BR", "fr": "FR", "de": "DE"}

    def __init__(self):
        self.k = os.environ.get("DEEPL_KEY", "").strip()
        if not self.k:
            raise LookupError("falta DEEPL_KEY")
        self.url = "https://api-free.deepl.com/v2/translate" if self.k.endswith(":fx") else "https://api.deepl.com/v2/translate"

    def puede(self, de, a):
        return de != a and a in self.DEST

    def traducir(self, textos, de, a):
        out = []
        for i in range(0, len(textos), 40):
            cuerpo = urllib.parse.urlencode([("text", t) for t in textos[i:i + 40]]
                                            + [("source_lang", de.upper()), ("target_lang", self.DEST[a])]).encode()
            req = urllib.request.Request(self.url, data=cuerpo, headers={"Authorization": "DeepL-Auth-Key " + self.k})
            out += [x["text"] for x in json.loads(urllib.request.urlopen(req, timeout=60).read())["translations"]]
        return out


def idioma_de(todas):
    """Idioma original de cada texto (titular o resumen)."""
    out = {}
    for n in todas:
        de = GDELT.get(n.get("l"))
        for x in [n["t"]] + ([n["x"]] if n.get("x") else []):
            out[x] = de
    return out


def repasar(hechas, idiomas):
    """Arregla nombres y números de todas las traducciones (nuevas y guardadas) y quita las rotas, las del mismo
    idioma del original y las hechas pasando por el inglés con el motor anterior. Devuelve cuántas quitó."""
    n = 0
    for orig, trs in hechas.items():
        de = idiomas.get(orig)
        for a in list(trs):
            if trs[a] is None:  # ya descartada: no se vuelve a intentar con el mismo motor
                continue
            trs[a] = re.sub(r"([.!?]\s+)([a-zà-ÿ])", lambda m: m.group(1) + m.group(2).upper(), arreglar_nombres(orig, trs[a]))
            trs[a] = numeros(orig, trs[a], a)
            malo = "mismo idioma" if a == de else ("pasó por el inglés" if de and de != "en" and a != "en" and CONFIG.get("traductor") == "opus" else "")
            # los resúmenes largos no se revisan palabra por palabra (solo los titulares, que es lo que se lee primero)
            malo = malo or (valida(orig, trs[a], de or "en", a) if len(orig) < 160 else "")
            if malo:
                trs[a] = None
                n += 1
    return n


def main():
    motor_nombre = CONFIG.get("traductor", "argos")
    if motor_nombre == "ninguno":
        return
    try:
        motor = DeepL() if motor_nombre == "deepl" else Opus()
    except Exception as e:  # sin motor: se deja todo como está
        print("traductor no disponible:", e, flush=True)
        return
    datos = json.loads(RUTA.read_text(encoding="utf-8"))
    todas = [n for v in datos.get("temas", {}).values() for n in v]
    # Traducciones ya hechas (por titular), para no repetir.
    hechas = {n["t"]: n["tr"] for n in todas if n.get("tr")}
    previas_path = RAIZ / "pipeline" / ".traducciones.json"
    try:
        previas = json.loads(previas_path.read_text(encoding="utf-8"))
        hechas = {**previas, **{k: {**previas.get(k, {}), **v} for k, v in hechas.items()}}
        for k, v in previas.items():  # lo descartado (None) sigue descartado
            for a, x in v.items():
                if x is None:
                    hechas[k][a] = None
    except (OSError, ValueError):
        pass
    comunes = {w.lower() for n in todas if GDELT.get(n.get("l")) == "en"
               for w in re.findall(r"(?<![.:?!] )\b[a-z][a-z']+\b", n["t"])}
    comunes |= set("the a an and or of to in on for with at by from as is are was be has have will after over "
                   "into than this that its it new how why what who stock stocks shares market price says report".split())
    for n in todas:  # resúmenes ya traducidos (por texto)
        if n.get("x") and n.get("trx"):
            hechas.setdefault(n["x"], {}).update(n["trx"])
    titulares = {n["t"] for n in todas}
    pendientes = {}  # (de, a) -> [textos: titulares y resúmenes]
    for n in todas:
        de = GDELT.get(n.get("l"))
        if not de:
            continue
        for texto in [n["t"]] + ([n["x"]] if n.get("x") else []):
            ya = hechas.get(texto, {})
            for a in LANGS:
                if a != de and a not in ya and motor.puede(de, a):
                    pendientes.setdefault((de, a), []).append(texto)
    total = 0
    for (de, a), titulos in pendientes.items():
        titulos = list(dict.fromkeys(titulos))
        titulos_l = [re.sub(r"(\d), (\d{3})\b", r"\1,\2", t) for t in titulos]
        prep = [proteger(caso_frase(guiones(t), comunes) if de == "en" and t in titulares else guiones(t)) for t in titulos_l]
        try:
            res = motor.traducir([p for p, _ in prep], de, a)
        except Exception as e:
            print("traducir", de, a, e, flush=True)
            continue
        for t, (_, vuelta), r in zip(titulos, prep, res):
            if r:
                hechas.setdefault(t, {})[a] = devolver(r, vuelta)
                total += 1
    descartes = repasar(hechas, idioma_de(todas))
    vivos = {n["t"] for n in todas} | {n["x"] for n in todas if n.get("x")}
    for n in todas:
        if n["t"] in hechas:
            n["tr"] = {k: v for k, v in hechas[n["t"]].items() if v and k != GDELT.get(n.get("l"))}
        if n.get("x") and n["x"] in hechas:
            n["trx"] = {k: v for k, v in hechas[n["x"]].items() if v and k != GDELT.get(n.get("l"))}
    datos["traductor"] = motor_nombre
    RUTA.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # Guarda solo lo que sigue en uso (para no crecer sin fin).
    previas_path.write_text(json.dumps({k: v for k, v in hechas.items() if k in vivos}, ensure_ascii=False), encoding="utf-8")
    print(total, "traducciones nuevas con", motor_nombre, "·", descartes, "descartadas (se muestra el original)", flush=True)


if __name__ == "__main__":
    sys.exit(main())
