import json, re, sys, unicodedata
from playwright.sync_api import sync_playwright
T = json.load(open(sys.argv[1], encoding="utf-8"))
social = open(sys.argv[2], encoding="utf-8").read()

def db_filtro(x):  # private.social_filtro() de social.sql
    n = unicodedata.normalize("NFKD", x)
    n = re.sub("[̀-ͯ​-‏⁠﻿­]", "", n).lower()
    tr = str.maketrans("013457@$" + "аеорсх", "oieastasaeopcx")
    sq = re.sub("[^a-z]", "", n.translate(tr))
    if re.search(r"(whatsapp|watsap|wasap|telegram|tlgrm|grupovip|vipgroup|canalvip|senal(es)?(de|para)?(compra|venta|comprar|vender)|(buy|sell|trading)signals?|signals?(group|channel|vip)|codigo(de)?(referid|invitaci|ref)|(mi|tu|link|enlace)(de)?referid|referral|reflink|invitecode)", sq):
        return True
    if re.search(r"(\b(wa|t)\s*\.\s*me\b|bit\s*\.\s*ly|\+\s*\d[\d\s().-]{7,}\d)", n):
        return True
    return False

malos = [t for t in T["filtro"] if db_filtro(t)]
print("filtro de la base: rechaza", len(malos), malos[:5])

ini = social.index("const HOMO=")
fin = social.index("/* Texto con @menciones")
code = social[ini:fin]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.set_content("<html></html>")
    res = pg.evaluate("([code, xs]) => { const f = new Function(code + '; return badText;')(); return xs.filter(x => f(x)); }",
                      [code, T["filtro"] + T["chat"]])
    b.close()
print("badText de la app: rechaza", len(res), res[:5])
print("total revisados", len(T["filtro"]) + len(T["chat"]))
