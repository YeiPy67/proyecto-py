#!/usr/bin/env python3
"""Seed: arma la lista de todo lo que se puede anotar (pipeline/universo.json).

- S&P 500 y Nasdaq-100: se leen de Wikipedia (tablas públicas, con su sector).
- ETFs populares, acciones y ADR de Latinoamérica y criptos: listas fijas de abajo.
- Cada símbolo se comprueba en Yahoo (mismo proveedor que datos.py); los que ya no cotizan se quitan.

No se corre cada 30 min: basta una vez al mes o cuando cambie el índice (sin claves).
Uso: python3 pipeline/universo.py
"""
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cotizaciones import cotizar  # noqa: E402
from proveedores import pedir  # noqa: E402

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / "universo.json"

# Fondos cotizados (ETF) que más se compran desde Hapi, trii, eToro, GBM o un bróker de EE. UU.
ETFS = """
SPY IVV VOO VTI ITOT SCHB SPLG RSP QQQ QQQM DIA IWM IWB IWF IWD IWN IWO IJH IJR MDY VB VO VV VUG VTV VOOG VOOV SPYM
IVW IVE SCHG SCHD SCHX SCHA SCHV MGK SPYG SPYV SPMO COWZ AVUV VIG VYM DGRO NOBL HDV SPYD SPHD JEPI JEPQ DIVO
QYLD XYLD USMV MTUM QUAL VLUE SPLV
VGT XLK XLF XLE XLV XLY XLP XLI XLB XLU XLRE XLC SMH SOXX IGV ARKK ARKW ARKG ARKF ARKQ VNQ VHT VDE VFH VCR
ICLN TAN LIT BOTZ ROBO HACK CIBR CLOU FINX ESPO PAVE ITA XAR JETS KRE KBE XBI IBB XHB ITB XRT URA COPX
VEA VWO VXUS VT IEFA IEMG EFA EEM ACWI SCHF SPDW IXUS VGK EZU EWJ EWG EWU EWC EWY EWT FXI MCHI KWEB INDA
EWZ EWW ILF ECH GXG EPU ARGT
BND AGG TLT IEF SHY BIL SGOV TIP LQD HYG JNK VCIT VCSH BSV BNDX EMB MUB GOVT SHV VTEB SCHP
GLD IAU SLV GLDM GDX GDXJ USO UNG DBC PDBC CPER
IBIT FBTC GBTC ETHA ETHE BITO BITB ARKB
TQQQ SQQQ SOXL SOXS UPRO SPXL TNA UVXY
""".split()

# Acciones y ADR de Latinoamérica que se compran en EE. UU. (desde Colombia, México, Brasil, Chile, Perú…).
LATAM = """
MELI NU PBR PBR-A VALE ITUB BBD BBDO XP STNE PAGS BSBR ABEV SBS CIG ELP EBR GGB SID BRFS UGP SUZ ERJ EMBJ VTEX
TIMB VIV CSAN ASAI AFYA BAK
AMX FMX KOF TV CX ASR OMAB PAC SIM VLRS
YPF GGAL BMA BBAR SUPV PAM TGS CEPU EDN TEO IRS CRESY LOMA VIST GLOB ARCO CAAP TX DLO
SQM BCH BSAC ENIC LTM CCU AKO-B
EC CIB AVAL TGLS GPRK
BAP SCCO BVN IFS
CPA BLX
""".split()

# Criptos principales (Yahoo usa un número en algunas para no confundirlas con otras del mismo nombre).
CRIPTO = """
BTC-USD ETH-USD SOL-USD XRP-USD BNB-USD DOGE-USD ADA-USD TRX-USD AVAX-USD LINK-USD DOT-USD TON11419-USD
SHIB-USD LTC-USD BCH-USD XLM-USD UNI7083-USD ATOM-USD NEAR-USD APT21794-USD ARB11841-USD OP-USD HBAR-USD
ICP-USD FIL-USD ETC-USD VET-USD ALGO-USD AAVE7278-USD SUI20947-USD PEPE24478-USD POL28321-USD USDT-USD USDC-USD
""".split()

# Bolsa Mexicana (BMV): lo que más se compra desde GBM, Bursanet o Flink. Yahoo los pide con ".MX" y cotizan en pesos;
# cotizaciones.py y proveedores.py los pasan a dólares como todo lo demás.
BMV = """
WALMEX.MX NAFTRAC.MX AMXB.MX GFNORTEO.MX FEMSAUBD.MX GMEXICOB.MX CEMEXCPO.MX BIMBOA.MX KOFUBL.MX GAPB.MX ASURB.MX
ORBIA.MX ALSEA.MX TLEVISACPO.MX BBAJIOO.MX IVVPESO.MX
""".split()

# Bolsa de Valores de Colombia (Yahoo usa ".CL" para Colombia; cotizan en pesos colombianos).
BVC = """
ECOPETROL.CL PFCIBEST.CL CIBEST.CL ISA.CL GEB.CL ICOLCAP.CL PFAVAL.CL CELSIA.CL GRUPOSURA.CL NUTRESA.CL
""".split()

# Europa: ETF UCITS populares (Trade Republic, DEGIRO, XTB, Revolut) y algunas acciones grandes de España.
EUROPA = """
VWCE.DE CSPX.L IWDA.AS IWDA.L SWDA.L EUNL.DE SXR8.DE VUAA.DE VUSA.L VUSA.DE VWRL.L EIMI.L IS3N.DE SXRV.DE
XDWD.DE IUSQ.DE SPPW.DE
SAN.MC ITX.MC BBVA.MC IBE.MC
IMEU.AS VEUR.AS EXSA.DE SXRT.DE EXW1.DE MEUD.PA SMEA.L
SAP.DE SIE.DE ALV.DE DTE.DE MBG.DE BMW.DE AIR.PA MC.PA OR.PA TTE.PA SAN.PA RMS.PA BNP.PA SU.PA ASML.AS ADYEN.AS
INGA.AS PRX.AS NESN.SW ROG.SW NOVN.SW UBSG.SW AZN.L SHEL.L HSBA.L ULVR.L BP.L RACE.MI ENEL.MI ISP.MI UCG.MI
IEUR FEZ HEDJ EWG EWU EWQ EWP EWI EWL EWN FXE NVO SAP SHEL AZN UL TTE BP HSBC
""".split()

# China: ETF y acciones que cotizan en EE. UU. y las grandes de Hong Kong (.HK, en dólares de Hong Kong).
CHINA = """
CQQQ ASHR GXC CHIQ CXSE KBA FLCH KWEB MCHI FXI
JD BIDU NIO LI XPEV TCEHY BILI TME NTES TCOM YUMC BEKE ZTO BYDDY XIACY VIPS HTHT PDD BABA
0700.HK 9988.HK 1810.HK 1211.HK 3690.HK 2318.HK 0941.HK 1299.HK 2800.HK
""".split()

# Oro y plata (futuros, USD por onza troy): la app deriva de aquí el "oro físico por gramo" (ver app/mercado.js).
METALES = ["GC=F", "SI=F"]

# Lo que ya estaba en la app y no es acción del S&P (índices, petróleo, Anthropic, etc.).
EXTRA = ["^VIX", "BZ=F", "ANT", "TSM", "ASML", "BABA", "SHOP", "SPOT", "HOOD", "MSTR", "COIN"]

# Nombres de la app cuando son más claros que el oficial
NOMBRE_BONITO = {"GOOGL": "Alphabet (Google) clase A", "GOOG": "Alphabet (Google) clase C", "META": "Meta (Facebook)",
                 "BRK-B": "Berkshire Hathaway", "^VIX": "Índice del miedo (VIX)", "BZ=F": "Petróleo Brent",
                 "GC=F": "Oro (onza)", "SI=F": "Plata (onza)", "WALMEX.MX": "Walmart de México (Walmex)",
                 "NAFTRAC.MX": "iShares NAFTRAC (IPC México)", "AMXB.MX": "América Móvil", "GFNORTEO.MX": "Grupo Financiero Banorte",
                 "FEMSAUBD.MX": "FEMSA", "GMEXICOB.MX": "Grupo México", "CEMEXCPO.MX": "Cemex", "BIMBOA.MX": "Grupo Bimbo",
                 "KOFUBL.MX": "Coca-Cola FEMSA", "TLEVISACPO.MX": "Televisa", "ECOPETROL.CL": "Ecopetrol (Bolsa de Colombia)",
                 "PFCIBEST.CL": "Grupo Cibest (Bancolombia) preferencial", "CIBEST.CL": "Grupo Cibest (Bancolombia)",
                 "ICOLCAP.CL": "iShares MSCI COLCAP", "VWCE.DE": "Vanguard FTSE All-World UCITS (Acc)",
                 "CSPX.L": "iShares Core S&P 500 UCITS (Acc)", "IWDA.AS": "iShares Core MSCI World UCITS (Acc)",
                 "IWDA.L": "iShares Core MSCI World UCITS (Acc)", "EUNL.DE": "iShares Core MSCI World UCITS (Acc)",
                 "SXR8.DE": "iShares Core S&P 500 UCITS (Acc)", "VUAA.DE": "Vanguard S&P 500 UCITS (Acc)",
                 "VUSA.L": "Vanguard S&P 500 UCITS", "VWRL.L": "Vanguard FTSE All-World UCITS", "EIMI.L": "iShares Core MSCI EM IMI UCITS",
                 "SXRV.DE": "iShares Nasdaq 100 UCITS (Acc)", "SAN.MC": "Banco Santander", "ITX.MC": "Inditex", "BBVA.MC": "BBVA",
                 "IBE.MC": "Iberdrola", "SWDA.L": "iShares Core MSCI World UCITS (Acc, Londres)",
                 "VUSA.DE": "Vanguard S&P 500 UCITS", "IS3N.DE": "iShares Core MSCI EM IMI UCITS (Acc)",
                 "XDWD.DE": "Xtrackers MSCI World UCITS (Acc)", "IUSQ.DE": "iShares MSCI ACWI UCITS (Acc)",
                 "SPPW.DE": "SPDR MSCI World UCITS (Acc)"}


class Tablas(HTMLParser):
    """Saca todas las tablas 'wikitable' como listas de filas de texto."""

    def __init__(self):
        super().__init__()
        self.tablas, self.fila, self.celda, self.prof = [], None, None, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table" and "wikitable" in (a.get("class") or ""):
            self.tablas.append([])
            self.prof += 1
        elif tag == "table" and self.prof:
            self.prof += 1
        elif self.prof == 1 and tag == "tr":
            self.fila = []
        elif self.prof == 1 and tag in ("td", "th") and self.fila is not None:
            self.celda = []
        elif tag == "br" and self.celda is not None:
            self.celda.append(" ")

    def handle_endtag(self, tag):
        if tag == "table" and self.prof:
            self.prof -= 1
        elif self.prof == 1 and tag in ("td", "th") and self.celda is not None:
            self.fila.append(re.sub(r"\s+", " ", "".join(self.celda)).strip())
            self.celda = None
        elif self.prof == 1 and tag == "tr" and self.fila is not None:
            if self.fila:
                self.tablas[-1].append(self.fila)
            self.fila = None

    def handle_data(self, data):
        if self.celda is not None:
            self.celda.append(data)


def wiki(pagina):
    texto = pedir("https://en.wikipedia.org/wiki/" + pagina).decode("utf-8", "replace")
    p = Tablas()
    p.feed(texto)
    out = []
    for t in p.tablas:
        if not t:
            continue
        cab = [c.lower() for c in t[0]]
        col_s = next((i for i, c in enumerate(cab) if c in ("symbol", "ticker")), None)
        col_n = next((i for i, c in enumerate(cab) if c in ("security", "company")), None)
        col_sec = next((i for i, c in enumerate(cab) if "sector" in c), None)
        col_sub = next((i for i, c in enumerate(cab) if "sub-industry" in c or "subsector" in c), None)
        if col_s is None or col_n is None:
            continue
        for f in t[1:]:
            if len(f) <= max(col_s, col_n):
                continue
            s = f[col_s].strip().upper().replace(".", "-")
            if not re.fullmatch(r"[A-Z][A-Z0-9-]{0,6}", s):
                continue
            out.append({"s": s, "n": html.unescape(f[col_n]), "sec": f[col_sec] if col_sec is not None and col_sec < len(f) else "",
                        "sub": f[col_sub] if col_sub is not None and col_sub < len(f) else ""})
        if out:
            break
    return out


def nasdaq100():
    """Lista oficial y pública de Nasdaq (Wikipedia ya no trae la tabla del Nasdaq-100)."""
    import urllib.request
    req = urllib.request.Request("https://api.nasdaq.com/api/quote/list-type/nasdaq100", headers={
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36", "Accept": "application/json"})
    filas = json.loads(urllib.request.urlopen(req, timeout=30).read())["data"]["data"]["rows"]
    limpio = re.compile(r"\s+(Class [A-C] )?(Common Stock|Ordinary Shares|American Depositary Shares?|Capital Stock|New|Common Shares).*$", re.I)
    return [{"s": f["symbol"].replace(".", "-"), "n": limpio.sub("", f["companyName"]).strip(), "sec": "", "sub": ""} for f in filas]


def main():
    lista = {}
    for pagina, marca in (("List_of_S%26P_500_companies", "sp"), ("Nasdaq-100", "ndx")):
        filas = wiki(pagina) if marca == "sp" else nasdaq100()
        print(pagina, len(filas), "símbolos", flush=True)
        for f in filas:
            x = lista.setdefault(f["s"], {"s": f["s"], "n": f["n"], "t": "accion", "sec": f["sec"], "sub": f["sub"], "i": []})
            x["i"].append(marca)
            if not x["sec"] and f["sec"]:
                x["sec"], x["sub"] = f["sec"], f["sub"]
    for s in ETFS:
        lista.setdefault(s, {"s": s, "t": "etf", "i": []})
    for s in LATAM:
        x = lista.setdefault(s, {"s": s, "t": "accion", "i": []})
        x["i"].append("latam")
    for grupo, marca in ((BMV, "mx"), (BVC, "co"), (EUROPA, "eu"), (CHINA, "cn")):
        for s in grupo:
            x = lista.setdefault(s, {"s": s, "t": "accion", "i": []})
            x["i"].append(marca)
    for s in METALES:
        lista.setdefault(s, {"s": s, "t": "indice", "i": []})
    for s in CRIPTO:
        lista.setdefault(s, {"s": s, "t": "cripto", "i": []})
    for s in EXTRA:
        lista.setdefault(s, {"s": s, "t": "indice" if s.startswith("^") or s.endswith("=F") else "accion", "i": []})
    # Comprobar que cotizan (y tomar el nombre oficial cuando falta)
    q = cotizar(list(lista))
    fuera = [s for s in lista if s not in q and s != "ANT"]
    for s in fuera:
        del lista[s]
    for s, x in lista.items():
        d = q.get(s) or {}
        if d.get("tipo") == "ETF" and x["t"] == "accion":
            x["t"] = "etf"
        x["n"] = NOMBRE_BONITO.get(s) or x.get("n") or d.get("nombre") or s
        x["i"] = sorted(set(x["i"]))
        x = {k: v for k, v in x.items() if v not in ("", [], None)}
        lista[s] = x
    datos = sorted(lista.values(), key=lambda x: x["s"])
    SALIDA.write_text(json.dumps({"_ayuda": "Lo genera pipeline/universo.py. t: accion|etf|cripto|indice; i: índices (sp, ndx, latam, mx, co, eu, cn).",
                                  "simbolos": datos}, ensure_ascii=False, indent=0), encoding="utf-8")
    cuenta = {}
    for x in datos:
        cuenta[x["t"]] = cuenta.get(x["t"], 0) + 1
    print(len(datos), "símbolos", cuenta, "· sin cotización (quitados):", " ".join(fuera) or "ninguno")


if __name__ == "__main__":
    main()
