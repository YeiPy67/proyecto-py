"""Prueba los prompts de pipeline/prompts/ con las entradas reales de pipeline/prompts/pruebas/.

  python3 pipeline/prompts/probar.py --medir     # sin red y sin clave: arma los pedidos y estima tokens y costo
  python3 pipeline/prompts/probar.py --validar   # sin red: valida los ejemplos de pipeline/ia_ejemplos.json contra el
                                                 # esquema "noticia" y revisa reglas de texto (sin consejo, sin "plata"…)
  python3 pipeline/prompts/probar.py --directo   # SOLO con ANTHROPIC_API_KEY: manda las 8 pruebas (gasta ~0,02 USD)
                                                 # y guarda las respuestas en pipeline/prompts/pruebas/salidas/

Precios de Claude Haiku 5.5 (USD por millón de tokens): entrada 0,10 · salida 0,50 · Batch a mitad de precio.
Los tokens se estiman con ~3,7 caracteres por token (+30 % por el tokenizador nuevo); es una cota, no una medida."""
import json
import os
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
import ia  # noqa: E402  (pipeline/ia.py)

PRUEBAS = AQUI / "pruebas"
MODELO = "claude-haiku-5-5"
P_IN, P_OUT = 0.10, 0.50
SAL_NOTICIA = ia.SALIDA_TOKENS  # tokens de salida por noticia (3 niveles + lecturas, 5 idiomas); ver --validar
SAL = {"informe": 3300, "semana": 1300}  # salida esperada en un idioma


def tok(chars):
    return round(chars / 3.7 * 1.3)


def pedidos():
    syms = ia.simbolos()
    tickers = list(syms)
    sis_n = ia.sistema(syms)
    esq_n = ia.esquema(tickers)
    esquemas = json.loads((AQUI / "esquemas.json").read_text(encoding="utf-8"))
    for f in sorted(PRUEBAS.glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        if "noticia" in d:
            us = ia.usuario(d["noticia"], d["tema"], syms, None)
            yield f.stem, "noticia", sis_n, us, esq_n, 16000
        else:
            tipo = d["tipo"]
            yield f.stem, tipo, ia.leer_prompt(tipo), json.dumps(d["datos"], ensure_ascii=False), esquemas[tipo], 6000


def medir():
    filas = []
    for nombre, tipo, sis, us, esq, _ in pedidos():
        cin = len(sis) + len(us) + len(json.dumps(esq, ensure_ascii=False))
        # Una noticia lleva además hasta ~6000 caracteres del artículo (aquí no se lee: sin red).
        extra = 6000 if tipo == "noticia" else 0
        tin = tok(cin + extra)
        tout = SAL_NOTICIA if tipo == "noticia" else SAL[tipo]
        batch = 0.5 if tipo == "noticia" else 1.0
        usd = (tin * P_IN + tout * P_OUT) / 1e6 * batch
        filas.append({"prueba": nombre, "tipo": tipo, "tokens_entrada": tin, "tokens_salida": tout,
                      "batch": tipo == "noticia", "usd": round(usd, 5)})
    print(json.dumps(filas, ensure_ascii=False, indent=1))


def directo():
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("Falta ANTHROPIC_API_KEY: no se llama a nada. Usa --medir para probar sin gastar.")
        return
    import anthropic
    cli = anthropic.Anthropic()
    sal = PRUEBAS / "salidas"
    sal.mkdir(exist_ok=True)
    for nombre, tipo, sis, us, esq, maxt in pedidos():
        msg = cli.messages.create(
            model=MODELO, max_tokens=maxt,
            system=[{"type": "text", "text": sis, "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": us}],
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": esq}},
        )
        if msg.stop_reason == "refusal":
            print(nombre, "rechazado")
            continue
        txt = next((b.text for b in msg.content if b.type == "text"), "")
        (sal / f"{nombre}.json").write_text(txt, encoding="utf-8")
        print(nombre, msg.usage.input_tokens, msg.usage.output_tokens, msg.stop_reason)


# ---------------------------------------------------------------- validar sin red
def errores_esquema(x, e, ruta="$"):
    """Validador mínimo de JSON Schema (lo que usa esquemas.json: type, enum, required, properties,
    additionalProperties, items). Devuelve una lista de errores."""
    out = []
    tipo = e.get("type")
    py = {"object": dict, "array": list, "string": str, "boolean": bool}
    if tipo and not isinstance(x, py[tipo]):
        return [f"{ruta}: se esperaba {tipo}"]
    if "enum" in e and x not in e["enum"]:
        out.append(f"{ruta}: {x!r} no está en {e['enum'][:8]}")
    if tipo == "object":
        for k in e.get("required", []):
            if k not in x:
                out.append(f"{ruta}: falta {k}")
        props = e.get("properties", {})
        for k, v in x.items():
            if k in props:
                out += errores_esquema(v, props[k], f"{ruta}.{k}")
            elif e.get("additionalProperties") is False:
                out.append(f"{ruta}: sobra {k}")
    if tipo == "array":
        for i, v in enumerate(x):
            out += errores_esquema(v, e.get("items", {}), f"{ruta}[{i}]")
    return out


# Frases de consejo (no palabras sueltas: "vender autos" o "compra menos cosas" son válidas)
PROHIBIDO = [r"(raz[oó]n|momento|hora) (para|de) (comprar|vender)", r"deber[ií]as (comprar|vender|mantener)", r"\b(compra|vende) (ya|ahora)\b",
             r"buen momento", r"oportunidad de (compra|entrada)", r"\bplata\b", r"precio objetivo", r"te recomiendo",
             r"recomendamos", r"(te )?conviene (comprar|vender|entrar|salir|mantener)", r"—"]


def textos(x, ruta="$"):
    if isinstance(x, dict):
        if set(x) == set(ia.LANGS):
            yield ruta, x
        else:
            for k, v in x.items():
                yield from textos(v, f"{ruta}.{k}")
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from textos(v, f"{ruta}[{i}]")


def validar():
    import re
    tickers = list(ia.simbolos())
    esq = ia.esquema(tickers)
    ej = json.loads((AQUI.parent / "ia_ejemplos.json").read_text(encoding="utf-8"))
    noticias = {n["u"] for _, n in ia.todas_las_noticias()}
    total = 0
    for e in ej:
        s = e["salida"]
        errs = errores_esquema(s, esq)
        avisos = []
        for ruta, t5 in textos(s):
            for l, v in t5.items():
                if s.get("relevante") and not v.strip() and not ruta.startswith("$.terminos"):
                    avisos.append(f"{ruta}.{l} vacío")
                if l == "es":
                    for pat in PROHIBIDO:
                        if re.search(pat, v, re.I):
                            avisos.append(f"{ruta}.es contiene /{pat}/: {v[:70]}…")
        b, nm, av = s["basico"], s["normal"], s["avanzado"]
        if not (1 <= len(nm["a_favor"]) <= 3 and 1 <= len(nm["en_contra"]) <= 3):
            avisos.append("normal: a_favor/en_contra fuera de 1-3")
        if not (2 <= len(av["a_favor"]) <= 4 and 2 <= len(av["en_contra"]) <= 4):
            avisos.append("avanzado: a_favor/en_contra fuera de 2-4")
        # pareja: largo parecido de los dos lados (falso equilibrio se revisa a mano; aquí solo que no haya un lado de relleno)
        for nivel, f, c in (("basico", [b["a_favor"]], [b["en_contra"]]), ("normal", nm["a_favor"], nm["en_contra"]),
                            ("avanzado", av["a_favor"], av["en_contra"])):
            lf, lc = sum(len(x["es"]) for x in f), sum(len(x["es"]) for x in c)
            if min(lf, lc) and max(lf, lc) / min(lf, lc) > 1.8:
                avisos.append(f"{nivel}: un lado mucho más largo ({lf} vs {lc} caracteres)")
        if len(b["resumen"]["es"].split(". ")) > 4:
            avisos.append("basico.resumen: más de 3 frases")
        # números: el básico no debería traer porcentajes; ningún % repetido entre niveles
        if re.search(r"\d+([.,]\d+)?\s?%", b["resumen"]["es"]):
            avisos.append("basico.resumen trae un porcentaje")
        out_chars = len(json.dumps(s, ensure_ascii=False))
        total += out_chars
        en_app = "sí" if e["u"] in noticias else "no (se busca por palabras)"
        print(f"{e['k']:8} esquema: {'OK' if not errs else str(len(errs)) + ' errores'} · avisos: {len(avisos)} · "
              f"{out_chars} caracteres de salida (~{tok(out_chars)} tokens) · noticia en noticias.json: {en_app}")
        for x in errs + avisos:
            print("   -", x)
    if ej:
        print(f"Promedio de salida: ~{tok(total / len(ej))} tokens por noticia (SALIDA_TOKENS = {ia.SALIDA_TOKENS})")


if __name__ == "__main__":
    if "--directo" in sys.argv:
        directo()
    elif "--validar" in sys.argv:
        validar()
    else:
        medir()
