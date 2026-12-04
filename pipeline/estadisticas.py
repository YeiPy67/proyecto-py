#!/usr/bin/env python3
"""Proyecto Py: resumen de uso (estadísticas anónimas con consentimiento), cuentas, avisos y mensajes.

Uso (en este PC; la llave del bot está en ~/.config/proyecto-py/bot-clave.txt y nunca se imprime):
  python3 pipeline/estadisticas.py            -> resumen de 30 días
  python3 pipeline/estadisticas.py 7          -> resumen de 7 días
  python3 pipeline/estadisticas.py --leidos   -> marca los mensajes de contacto como leídos
  python3 pipeline/estadisticas.py --correos  -> lista de correos que aceptaron recibir novedades
Habla con Supabase por la API (funciones bot_* de supabase/bot.sql).
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CFG = (RAIZ / "app/config.js").read_text(encoding="utf-8")
URL = re.search(r'supabaseUrl:\s*"([^"]+)"', CFG).group(1)
KEY = re.search(r'supabaseKey:\s*"([^"]+)"', CFG).group(1)
CLAVE = (Path.home() / ".config/proyecto-py/bot-clave.txt").read_text().strip()


def rpc(nombre, **args):
    req = urllib.request.Request(URL + "/rest/v1/rpc/" + nombre, data=json.dumps({"p": CLAVE, **args}).encode(),
                                 headers={"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        b = r.read()
    return json.loads(b) if b.strip() else None


def tabla(titulo, filas, cab):
    print("\n" + titulo)
    if not filas:
        print("  (nada todavía)")
        return
    anchos = [max(len(str(x)) for x in col) for col in zip(cab, *filas)]
    print("  " + "  ".join(str(c).ljust(a) for c, a in zip(cab, anchos)))
    for f in filas:
        print("  " + "  ".join(str(c).ljust(a) for c, a in zip(f, anchos)))


def main():
    if "--leidos" in sys.argv:
        rpc("bot_leidos")
        return print("Mensajes marcados como leídos")
    if "--correos" in sys.argv:
        for f in rpc("bot_correos"):
            print(f["correo"], f.get("nombre") or "", f.get("idioma") or "", sep="\t")
        return
    dias = next((int(a) for a in sys.argv[1:] if a.isdigit()), 30)
    r = rpc("bot_resumen", dias=dias)
    print(f"Últimos {dias} días: {r['personas']} personas (aparatos), {r['visitas']} visitas, {r['acciones']} acciones; "
          f"{r['instalada']} con la app instalada.")
    print(f"Cuentas: {r['cuentas']} · aceptan correos: {r['aceptan_correos']} · notificaciones activas: {r['avisos_activos']}")
    tabla("Por día", [(d["dia"], d["personas"], d["visitas"]) for d in r["por_dia"]], ["día", "personas", "visitas"])
    orden = lambda d: sorted(d.items(), key=lambda x: -x[1])  # noqa: E731
    tabla("Pantallas más usadas", orden(r["pantallas"]), ["pantalla", "veces"])
    tabla("Empresas más abiertas", orden(r["empresas"]), ["empresa", "personas"])
    tabla("Idiomas", orden(r["idiomas"]), ["idioma", "personas"])
    tabla("Aparatos", orden(r["aparatos"]), ["tipo", "personas"])
    tabla("Zonas horarias (país aproximado)", orden(r["zonas"]), ["zona", "personas"])
    tabla("Otras acciones", orden(r["otras"]), ["acción", "veces"])
    tabla("Mensajes de contacto sin leer", [(m["fecha"], m["tipo"], m.get("correo") or "-", m["texto"][:120]) for m in r["mensajes"]],
          ["fecha", "tipo", "correo", "mensaje"])


if __name__ == "__main__":
    main()
