#!/usr/bin/env python3
"""Une las hojas de estilo de la app en una sola, app/seed.css, para que el celular haga 1 petición en vez de 20.

Correr antes de publicar (y después de editar cualquier .css de app/):
    python3 tools/unir_css.py              # regenera app/seed.css
    python3 tools/unir_css.py --comprobar  # falla (código 1) si app/seed.css está desactualizado

- Los archivos fuente siguen siendo los de siempre (app/app.css, app/marca.css, ...): se editan ellos, nunca seed.css.
- El ORDEN de abajo es el orden de la cascada (el mismo que tenían los <link> en index.html). No lo cambies sin pensar:
  una regla de un archivo posterior gana a una igual de uno anterior.
- Una hoja nueva: agrégala al final de ORDEN (o en el lugar que necesite la cascada) y vuelve a correr esto.
- Solo quita comentarios y espacios sobrantes (fuera de los textos entre comillas); no toca selectores ni valores.
"""
import pathlib
import re
import sys

APP = pathlib.Path(__file__).resolve().parent.parent / "app"
SALIDA = APP / "seed.css"
ORDEN = [
    "app.css", "comunidad.css", "ia.css", "nav.css", "simular2.css", "comunidad2.css", "mercado.css", "dev.css", "qa.css",
    "pulido.css", "ventanas.css", "lego.css", "grupos.css", "ideas.css", "semanal.css", "invitado.css", "marca.css",
    "informe.css", "premium.css", "anotar.css", "adelanto.css", "chat.css",
]


def compactar(css: str) -> str:
    """Quita comentarios /* */ y junta espacios, respetando textos entre comillas."""
    out, i, n = [], 0, len(css)
    while i < n:
        c = css[i]
        if c in "\"'":  # texto entre comillas: se copia tal cual
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == "\\" else 1
            out.append(css[i:j + 1]); i = j + 1
        elif css.startswith("/*", i):
            j = css.find("*/", i + 2)
            j = n if j < 0 else j + 2
            out.append(" "); i = j  # un espacio: un comentario separa como un espacio
        elif c.isspace():
            j = i
            while j < n and css[j].isspace():
                j += 1
            out.append(" "); i = j
        else:
            j = i
            while j < n and css[j] not in "\"'" and not css[j].isspace() and not css.startswith("/*", j):
                j += 1
            out.append(css[i:j]); i = j
    s = "".join(out)
    # espacios junto a { } ; no significan nada en CSS (fuera de comillas; aquí solo se tocan los que quedaron fuera)
    partes = re.split(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')', s)
    for k in range(0, len(partes), 2):
        partes[k] = re.sub(r"\s*([{};])\s*", r"\1", partes[k])
    return "".join(partes).strip()


def generar() -> str:
    trozos = ["/* GENERADO por tools/unir_css.py a partir de: " + ", ".join(ORDEN) + ". No editar: edita esos archivos y vuelve a correrlo. */"]
    for nombre in ORDEN:
        trozos.append("/* " + nombre + " */" + compactar((APP / nombre).read_text(encoding="utf-8")))
    return "\n".join(trozos) + "\n"


if __name__ == "__main__":
    nuevo = generar()
    if "--comprobar" in sys.argv:
        viejo = SALIDA.read_text(encoding="utf-8") if SALIDA.exists() else ""
        if viejo != nuevo:
            print("app/seed.css está desactualizado: corre python3 tools/unir_css.py")
            sys.exit(1)
        print("app/seed.css al día")
    else:
        SALIDA.write_text(nuevo, encoding="utf-8")
        total = sum((APP / n).stat().st_size for n in ORDEN)
        print(f"app/seed.css: {len(ORDEN)} hojas, {total // 1024} KB -> {len(nuevo.encode()) // 1024} KB")
