#!/usr/bin/env python3
"""Proyecto Py: resumen de las estadísticas de uso (anónimas, con consentimiento).

Uso (en este PC, que es el único con la contraseña de la base):
  ~/.local/opt/proyecto-py-db/bin/python pipeline/estadisticas.py            -> resumen de 30 días
  ~/.local/opt/proyecto-py-db/bin/python pipeline/estadisticas.py 7          -> resumen de 7 días
  ~/.local/opt/proyecto-py-db/bin/python pipeline/estadisticas.py --aplicar supabase/eventos.sql

La contraseña se lee de ~/.config/proyecto-py/clave-supabase.txt y nunca se imprime.
"""
import sys
from pathlib import Path

import pg8000.native

REF = "gijkojbqenhwaqzsnhzo"
HOSTS = ["aws-0-us-east-1.pooler.supabase.com", "aws-1-us-east-1.pooler.supabase.com"]


def conectar():
    clave = (Path.home() / ".config/proyecto-py/clave-supabase.txt").read_text().strip()
    ultimo = None
    for h in HOSTS:
        try:
            return pg8000.native.Connection(user="postgres." + REF, password=clave, host=h, port=5432,
                                            database="postgres", ssl_context=True, timeout=20)
        except Exception as e:  # noqa: BLE001
            ultimo = type(e).__name__ + ": " + str(e).replace(clave, "***")[:200]
    raise SystemExit("No se pudo conectar: " + str(ultimo))


def tabla(titulo, filas, cab):
    print("\n" + titulo)
    if not filas:
        print("  (nada todavía)")
        return
    anchos = [max(len(str(x)) for x in col) for col in zip(cab, *filas)]
    print("  " + "  ".join(str(c).ljust(a) for c, a in zip(cab, anchos)))
    for f in filas:
        print("  " + "  ".join(str(c).ljust(a) for c, a in zip(f, anchos)))


def resumen(c, dias):
    w = "creado > now() - make_interval(days => :d)"
    tot = c.run(f"select count(distinct anon), count(distinct sesion), count(*) from eventos where {w}", d=dias)[0]
    print(f"Últimos {dias} días: {tot[0]} personas (aparatos), {tot[1]} visitas, {tot[2]} acciones.")
    tabla("Por día", c.run(f"select to_char(date_trunc('day', creado),'YYYY-MM-DD'), count(distinct anon), count(distinct sesion) "
                           f"from eventos where {w} group by 1 order by 1 desc limit 14", d=dias), ["día", "personas", "visitas"])
    tabla("Pantallas más usadas", c.run(f"select vista, count(*) from eventos where tipo='vista' and {w} group by 1 order by 2 desc limit 12", d=dias), ["pantalla", "veces"])
    tabla("Empresas más abiertas", c.run(f"select dato, count(distinct anon) from eventos where tipo='vista' and vista in ('market','what','news') and dato<>'' and {w} "
                                          "group by 1 order by 2 desc limit 12", d=dias), ["empresa", "personas"])
    tabla("Más seguidas (nuevas)", c.run(f"select dato, count(*) from eventos where tipo='seguir' and {w} group by 1 order by 2 desc limit 10", d=dias), ["empresa", "veces"])
    tabla("Idiomas", c.run(f"select idioma, count(distinct anon) from eventos where {w} group by 1 order by 2 desc", d=dias), ["idioma", "personas"])
    tabla("Aparatos", c.run(f"select disp, bool_or(instalada), count(distinct anon) from eventos where {w} group by 1 order by 3 desc", d=dias), ["tipo", "alguno instalada", "personas"])
    tabla("Zonas horarias (país aproximado)", c.run(f"select zona, count(distinct anon) from eventos where {w} group by 1 order by 2 desc limit 10", d=dias), ["zona", "personas"])
    tabla("Otras acciones", c.run(f"select tipo, count(*) from eventos where tipo not in ('vista') and {w} group by 1 order by 2 desc", d=dias), ["acción", "veces"])


def main():
    c = conectar()
    if "--aplicar" in sys.argv:
        sql = Path(sys.argv[sys.argv.index("--aplicar") + 1]).read_text(encoding="utf-8")
        c.run("begin")
        try:
            # pg8000 ejecuta una sentencia a la vez: se separan respetando los bloques $$ ... $$
            partes, actual, dentro = [], [], False
            for linea in sql.splitlines():
                if linea.strip().startswith("--") and not dentro:
                    continue
                actual.append(linea)
                dentro ^= linea.count("$$") % 2 == 1
                if not dentro and linea.rstrip().endswith(";"):
                    partes.append("\n".join(actual))
                    actual = []
            for p in partes:
                c.run(p)
            c.run("commit")
            print("Aplicado:", len(partes), "sentencias")
        except Exception:
            c.run("rollback")
            raise
        return
    dias = next((int(a) for a in sys.argv[1:] if a.isdigit()), 30)
    resumen(c, dias)


if __name__ == "__main__":
    main()
