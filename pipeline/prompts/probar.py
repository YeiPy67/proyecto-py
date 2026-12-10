"""Prueba los prompts de pipeline/prompts/ con las entradas reales de pipeline/prompts/pruebas/.

  python3 pipeline/prompts/probar.py --medir     # sin red y sin clave: arma los pedidos y estima tokens y costo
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
SAL_NOTICIA = 8700      # tokens de salida medidos en los ejemplos (5 idiomas + desglose)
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


if __name__ == "__main__":
    directo() if "--directo" in sys.argv else medir()
