"""Copia los prompts informe.md y semana.md y los esquemas de esquemas.json a la función de Supabase
(supabase/functions/informe/prompts.ts y esquemas.ts), para que haya una sola fuente de verdad.

Uso: python3 pipeline/prompts/sincronizar.py
No usa red ni clave."""
import json
import re
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
DEST = RAIZ / "supabase/functions/informe"


def prompt(nombre):
    s = (AQUI / f"{nombre}.md").read_text(encoding="utf-8")
    return re.sub(r"^\s*<!--.*?-->\s*", "", s, count=1, flags=re.S).strip()


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    cab = "// Generado por pipeline/prompts/sincronizar.py. No editar a mano: edita pipeline/prompts/ y vuelve a correrlo.\n"
    p = {k: prompt(k) for k in ("informe", "semana")}
    (DEST / "prompts.ts").write_text(cab + "export const PROMPTS: Record<string, string> = "
                                     + json.dumps(p, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    e = json.loads((AQUI / "esquemas.json").read_text(encoding="utf-8"))
    (DEST / "esquemas.ts").write_text(cab + "export const ESQUEMAS: Record<string, Record<string, unknown>> = "
                                      + json.dumps(e, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print("listo:", DEST / "prompts.ts", DEST / "esquemas.ts")


if __name__ == "__main__":
    main()
