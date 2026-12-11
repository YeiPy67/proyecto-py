"use strict";
/* Proyecto Py — cargar lo que tienes: pantallazos (lectura de texto en el navegador), voz o texto.
   Todo gratis y en el aparato. Más adelante se puede cambiar el analizador por uno con IA (config ia_importar). */

const PyParse=(()=>{
  const ALIAS={VOO:["voo","vanguard s&p 500 etf","vanguard s&p 500","s&p 500","s&p500","sp500","sp 500","vanguard s&p"],QQQ:["qqq","nasdaq 100","nasdaq-100"],VT:["vanguard total world"],SCHD:["schd","schwab dividend"],GLD:["spdr gold"],IAU:["ishares gold"],GDX:["gold miners"],
    ANT:["anthropic"],NVDA:["nvidia","nvda"],GOOGL:["alphabet","google","googl","alphabet inc. class a","clase a","class a"],GOOG:["goog","alphabet inc. class c","clase c","class c"],META:["meta platforms","meta","facebook"],AAPL:["apple","aapl"],MSFT:["microsoft","msft"],AMZN:["amazon","amzn"],
    TSLA:["tesla","tsla"],NFLX:["netflix","nflx"],AMD:["advanced micro devices","amd"],AVGO:["broadcom","avgo"],TSM:["tsmc","taiwan semiconductor"],ASML:["asml"],PLTR:["palantir","pltr"],
    JPM:["jpmorgan","jp morgan","jpm"],V:["visa inc","visa"],KO:["coca-cola","coca cola","cocacola"],MELI:["mercadolibre","mercado libre","meli"],NU:["nubank","nu holdings"],EC:["ecopetrol"],CIB:["bancolombia","grupo cibest","cibest"],
    "BTC-USD":["bitcoin","btc","btcusd","btc-usd","xbt"],"ETH-USD":["ethereum","ether","eth","ethusd","eth-usd"],"SOL-USD":["solana","solusd"],
    SPY:["spy","spdr s&p"],IVV:["ivv","ishares core s&p"],VTI:["vti","total stock market"],VEA:["vea","developed markets"],VWO:["vwo","emerging markets"],IWM:["iwm","russell 2000"],DIA:["dow jones industrial","spdr dow"],ARKK:["arkk","ark innovation"],IBIT:["ibit","ishares bitcoin"],
    ORCL:["oracle","orcl"],CRM:["salesforce","crm"],ADBE:["adobe","adbe"],INTC:["intel","intc"],UBER:["uber"],ABNB:["airbnb","abnb"],SHOP:["shopify"],SPOT:["spotify"],PYPL:["paypal","pypl"],BABA:["alibaba","baba"],COIN:["coinbase"],HOOD:["robinhood markets"],MSTR:["microstrategy","mstr","strategy inc"],
    "BRK-B":["berkshire","brk.b","brk-b","brk b"],MA:["mastercard"],BAC:["bank of america"],GS:["goldman sachs","goldman"],
    WMT:["walmart","wmt"],COST:["costco"],MCD:["mcdonald's","mcdonalds","mcdonald"],PEP:["pepsico","pepsi"],PG:["procter & gamble","procter and gamble","procter"],JNJ:["johnson & johnson","johnson and johnson","jnj"],LLY:["eli lilly","lilly"],UNH:["unitedhealth","unh"],DIS:["disney","walt disney"],NKE:["nike","nke"],SBUX:["starbucks","sbux"],BA:["boeing"],XOM:["exxon","exxonmobil","xom"],CVX:["chevron","cvx"],
    PBR:["petrobras"],VALE:["vale s.a","vale sa"],ITUB:["itau","itub"],GGAL:["galicia","ggal"],YPF:["ypf"],
    "XRP-USD":["xrp","ripple"],"DOGE-USD":["dogecoin","doge"],"ADA-USD":["cardano"],"BNB-USD":["bnb","binance coin"],
    /* oro y plata físicos (por gramo, ver mercado.js); "plata" sola no: en buena parte de Latinoamérica es "dinero" */
    "XAU-G":["oro fisico","oro","ouro","gold bullion","physical gold","gold","lingote de oro","lingotes de oro"],"XAG-G":["plata fisica","silver","prata"],
    /* Bolsa Mexicana, Bolsa de Colombia y ETF UCITS de Europa */
    "WALMEX.MX":["walmex","walmart de mexico","wal-mart de mexico","walmart mexico"],"NAFTRAC.MX":["naftrac"],"AMXB.MX":["america movil"],"GFNORTEO.MX":["banorte","gfnorte"],"FEMSAUBD.MX":["femsa"],"BIMBOA.MX":["bimbo"],"CEMEXCPO.MX":["cemex"],"GMEXICOB.MX":["grupo mexico"],"KOFUBL.MX":["coca-cola femsa","coca cola femsa"],"TLEVISACPO.MX":["televisa"],"IVVPESO.MX":["ivvpeso"],
    "ICOLCAP.CL":["icolcap","colcap"],"PFCIBEST.CL":["pfcibest","pfbcolom","preferencial bancolombia"],"ISA.CL":["interconexion electrica"],"GEB.CL":["grupo energia bogota"],"PFAVAL.CL":["grupo aval"],"GRUPOSURA.CL":["grupo sura","grupo suramericana"],"NUTRESA.CL":["nutresa"],"CELSIA.CL":["celsia"],
    "VWCE.DE":["vwce","vanguard ftse all-world","vanguard ftse all-world ucits","ftse all-world","all-world"],"CSPX.L":["cspx","ishares core s&p 500 ucits","ishares core s&p 500"],"IWDA.AS":["iwda","msci world","ishares core msci world","ishares core msci world ucits"],"SWDA.L":["swda"],"EUNL.DE":["eunl"],"SXR8.DE":["sxr8"],"VUAA.DE":["vuaa"],"VUSA.L":["vusa","vanguard s&p 500 ucits"],"VWRL.L":["vwrl"],"EIMI.L":["eimi","ishares core msci em imi"],"IS3N.DE":["is3n"],"SXRV.DE":["sxrv"],"XDWD.DE":["xdwd","xtrackers msci world"],"IUSQ.DE":["iusq","msci acwi","ishares msci acwi"],"SPPW.DE":["sppw","spdr msci world"],
    "SAN.MC":["banco santander"],"ITX.MC":["inditex"],"IBE.MC":["iberdrola"]};
  const UPPER={MA:"MA",BA:"BA",PG:"PG",GS:"GS",DIS:"DIS",COST:"COST",SHOP:"SHOP",SPOT:"SPOT",HOOD:"HOOD",COIN:"COIN",VALE:"VALE",ADA:"ADA-USD",DIA:"DIA",BAC:"BAC",CRM:"CRM",ANT:"ANT",NU:"NU",EC:"EC",CIB:"CIB",KO:"KO",V:"V",VT:"VT",SOL:"SOL-USD",TSM:"TSM",GLD:"GLD",GOLD:"GLD"};
  /* Bancos y billeteras: sirven para saber DÓNDE está algo. Un banco nombrado solo ("un CDT en Bancolombia", "2 millones en Nu")
     no es una acción: solo cuenta como acción si dice "acciones de Bancolombia" o el símbolo en mayúsculas (CIB). */
  const BANKS=["bancolombia","davivienda","banco de bogota","bbva","santander","banorte","nubank","nu","itau","bradesco","scotiabank","banamex","citibanamex","galicia","banco popular","colpatria","av villas","lulo","lulo bank","nequi","daviplata","caixa","banco do brasil","n26","caixabank","sabadell","openbank","bankinter","chase","wells fargo","bank of america","hsbc","citibank","bancoestado","banco estado","bci","interbank","bcp","banco pichincha","uala","hey banco","klar","stori","banco azteca","cetesdirecto"];
  const BANK_ALIAS=new Set(["bancolombia","grupo cibest","cibest","nubank","nu holdings","nu","itau","bank of america","galicia","jpmorgan","jp morgan","banorte","banco santander"]);
  const APPS=["hapi","trii","etoro","interactive brokers","ibkr","robinhood","binance","mercado pago","schwab","fidelity","webull","coinbase","kraken","tyba","flink","revolut","degiro","trade republic","xtb","gbm","bitso","bursanet","kuspit","actinver","scalable capital","myinvestor","xp investimentos","nuinvest",...BANKS];
  const NICE={ibkr:"Interactive Brokers",gbm:"GBM",xtb:"XTB",etoro:"eToro",bbva:"BBVA",hsbc:"HSBC",bci:"BCI",bcp:"BCP",n26:"N26",itau:"Itaú",uala:"Ualá",nu:"Nu","banco de bogota":"Banco de Bogotá","av villas":"AV Villas","mercado pago":"Mercado Pago","xp investimentos":"XP Investimentos",nuinvest:"NuInvest",myinvestor:"MyInvestor",cetesdirecto:"Cetesdirecto"};
  const CONN=/\s(?:y|and|e|et|und|plus)\s|[;\n]|,\s/;
  /* Partes de una frase: "50 gramos de oro | un CDT de 20 millones en Bancolombia" */
  const CONNG=/\s(?:y|and|e|et|und|plus|tambien|also|tambem|aussi|auch|ademas)\s|[;\n]|,\s|\.\s/g;
  const UNITS=/^\s*(acciones?|accion|shares?|stocks?|acoes|acao|actions?|aktien?|unidades?|units?|titulos?|participaciones|cuotas?|coins?|monedas?|tokens?|btc|eth|sol)\b/;
  const UNITS_BEFORE=/(acciones|cantidad|unidades|shares|quantity|qty|titulos|participaciones|cuotas|aktien|anzahl|quantite|quantidade|acoes)\s*:?\s*$/;
  /* ¤ = "en tu moneda": lo pone mult() cuando se escribe "20 millones" sin decir de qué */
  const LOCAL_AFTER=/^\s*(mil\s+)?(?:(pesos?|cop|mxn|clp|ars|pen|soles?|bolivianos?|lucas?|barras?)\b|(¤))/;
  const MONEY_AFTER=/^\s*(usd|us\$|u\$s|dolares?|dollars?|dolar|dollar|euros?|eur|reais|reales)\b/;
  const MONEY_BEFORE=/(\$|(?<![\/a-z])usd|us\$|u\$s|€)[ \t]*$/;
  const PRICE_BEFORE=/(\ba|\bat|\bpor|@|precio( promedio)?|price|average|avg|costo|cost|preco( medio)?|prix|preis|kurs|compre a|bought at|cada una a)\s*(de\s*)?\$?\s*$/;
  const HALF=/\b(media|medio|half|meia|meio|demi|demie|halbe?)\s+(accion|acciones|share|acao|action|aktie|unidad|bitcoin|btc)/;
  const ONE=/\b(una|un|one|uma|um|une|eine?)\s+(accion|share|acao|action|aktie|unidad)\b/;
  const strip=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"");
  const isW=c=>!!c&&/[a-z0-9]/i.test(c);
  const CURX=()=>typeof CUR!=="undefined"?CUR:"USD";
  const rateOf=c=>c===CURX()&&typeof fxNow==="function"?fxNow():c==="USD"?1:(typeof D!=="undefined"&&D?.fx?.[c]?.precio)||1;
  const hasPx=s=>typeof D==="undefined"||!D?.precios||!!D.precios[s];
  /* Números en cualquier formato: 1,234.56 · 1.234,56 · 0,5 · 1.500 (mil quinientos) · 0.512 */
  function num(str){let s=str.replace(/\s/g,"").replace(/[.,]+$/,"");const c=s.lastIndexOf(","),d=s.lastIndexOf(".");
    const thousands=(sep)=>{const p=s.split(sep);return p.length>2||(p[1].length===3&&p[0]!=="0"&&p[0].length<=3)};
    if(c>=0&&d>=0)s=c>d?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");
    else if(c>=0)s=thousands(",")?s.replace(/,/g,""):s.replace(",",".");
    else if(d>=0&&thousands("."))s=s.replace(/\./g,"");
    const v=parseFloat(s);return isFinite(v)?v:null}
  /* "20 millones" → 20000000 · "25 mil pesos" → 25000 pesos · "50k" → 50000. Sin moneda al lado se marca ¤ (tu moneda). */
  const CURW=/^\s*(?:de\s+)?(pesos?|cop|mxn|clp|ars|pen|soles?|usd|us\$|u\$s|dolares?|dollars?|euros?|eur|reais|reales|€)(?![a-z])/i;
  function mult(txt){return txt.replace(/(\d[\d.,]*)\s*(millones|millon|millions?|millionen|milhoes|milhao|mio\.?|palos?|mil|k|lucas?)(?![a-z])/gi,(m,n,w,off,all)=>{const v=num(n);if(v==null)return m;
    const f=/^(mil|k|lucas?)$/i.test(w)?1e3:1e6,rest=all.slice(off+m.length),cur=rest.match(CURW);
    return String(Math.round(v*f*100)/100)+(cur?" ":" ¤")})}
  function mentions(low,up,strict){const out=[];
    for(const [s,al] of Object.entries(ALIAS)){if(!hasPx(s))continue;for(const a of al){let i=low.indexOf(a);while(i>=0){if(!isW(low[i-1])&&!isW(low[i+a.length]))out.push({i,end:i+a.length,s,len:a.length,a});i=low.indexOf(a,i+1)}}}
    const re=/\b([A-Z]{1,7}(?:\.[A-B])?)\b/g;let m;while((m=re.exec(up))){const s=UPPER[m[1]]||window.PyMkt?.ticker(m[1]);if(s&&hasPx(s))out.push({i:m.index,end:m.index+m[1].length,s,len:m[1].length,a:m[1].toLowerCase()})}
    out.sort((a,b)=>a.i-b.i||b.len-a.len);const res=[];for(const x of out){if(x.len<=5&&/\d[ \t]*$/.test(low.slice(Math.max(0,x.i-3),x.i))&&res.length&&res.at(-1).s===x.s)continue;const last=res.at(-1);if(last&&x.i<last.end)continue;if(last&&last.s===x.s&&x.i-last.end<40&&!/\d/.test(low.slice(last.end,x.i))){last.end=x.end;continue}res.push(x)}
    if(!strict)return res;
    /* un banco nombrado solo es una cuenta, no una acción */
    const UW=/(acciones?|accion|shares?|stocks?|acoes|acao|aktien?|actions?|titulos?|papeles)\s*(?:de|of|da|do|von|en|d')?\s*$/,UA=/^\s*(acciones?|shares?|stocks?|acoes|aktien?|actions?)\b/;
    return res.filter(x=>!BANK_ALIAS.has(x.a)||UW.test(low.slice(Math.max(0,x.i-30),x.i))||UA.test(low.slice(x.end,x.end+15)))}
  function account(ctx){let best=null;for(const a of APPS){let i=ctx.indexOf(a);while(i>=0){if(!isW(ctx[i-1])&&!isW(ctx[i+a.length])){if(!best||i<best.i||i===best.i&&a.length>best.a.length)best={i,a};break}i=ctx.indexOf(a,i+1)}}
    return best?NICE[best.a]||best.a.replace(/\b\w/g,c=>c.toUpperCase()):""}
  function numbers(ctx){const out=[],re=/[+-]?\$?\s?\d[\d.,]*/g;let m;
    while((m=re.exec(ctx))){const raw=m[0].replace(/^[+\-$\s]+/,"");let v=num(raw);if(v==null)continue;
      const before=ctx.slice(Math.max(0,m.index-24),m.index+(m[0].indexOf("$")>=0?m[0].indexOf("$")+1:0)),after=ctx.slice(m.index+m[0].length,m.index+m[0].length+22);
      if(/^\s*%/.test(after)||/[+\-]$/.test(ctx.slice(m.index-1,m.index))&&/^\s*%?/.test(after)&&/^[+-]/.test(m[0]))continue;
      if(/^\s*(dias?|days?|años?|anos|years?|meses|months?|h\b|min)/.test(after))continue;
      const dec=(raw.match(/[.,](\d+)$/)||[])[1]||"";
      let kind="";let lc=null;const lm=after.match(LOCAL_AFTER);
      if(lm){if(lm[1])v*=1000;if(lm[3]){if(CURX()==="USD")kind="money";else{kind="lmoney";lc=CURX()}}else{kind="lmoney";const w=(lm[2]||"").toUpperCase();lc=/^(COP|MXN|CLP|ARS|PEN)$/.test(w)?w:/^SOL/.test(w)?"PEN":(!/^(USD|EUR)$/.test(CURX())?CURX():"COP")}}
      else if(UNITS.test(after)||UNITS_BEFORE.test(before))kind="units";else if(dec.length>=4&&!/[.,]\d{3}[.,]/.test(raw))kind="units";else if(PRICE_BEFORE.test(before))kind="price";else if(MONEY_BEFORE.test(before)||m[0].includes("$")||MONEY_AFTER.test(after))kind="money";
      else kind=(raw.split(/[.,]/)[1]||"").length>2?"units":"money";
      out.push({v,kind,lc})}
    return out}
  const usdOf=n=>n.kind==="lmoney"?n.v/rateOf(n.lc):n.v;
  function clauses(low){const out=[];let a=0,m;CONNG.lastIndex=0;while((m=CONNG.exec(low))){out.push([a,m.index]);a=m.index+m[0].length}out.push([a,low.length]);return out.filter(([x,y])=>y>x)}
  const blank=(s,a,b)=>s.slice(0,a)+" ".repeat(b-a)+s.slice(b);
  /* Oro y plata por peso: "50 gramos de oro", "2 oz gold", "1 kilo de plata", "oro: 20 g" */
  const OZ=31.1034768,MU="kilogramos?|kilos?|kg|gramos?|grs?|g|onzas?(?:\\s+troy)?|oz|oncas?|ounces?|unzen",MM="oro|ouro|gold|or|plata|prata|silver|argent|silber";
  const METAL1=new RegExp("(\\d[\\d.,]*)\\s*("+MU+")\\.?\\s*(?:de\\s+|of\\s+|d'|da\\s+|do\\s+|en\\s+|in\\s+|em\\s+)?("+MM+")(?![a-z])","g"),METAL2=new RegExp("(?<![a-z])("+MM+")\\s*:?\\s*(\\d[\\d.,]*)\\s*("+MU+")(?![a-z])","g");
  const grams=u=>/^k/.test(u)?1000:/^(on|oz|ou|un)/.test(u)?OZ:1,metalSym=m=>/^(oro|ouro|gold|or)$/.test(m)?"XAU-G":"XAG-G";
  /* Ahorro: CDT, depósitos a plazo, cuentas de ahorro, efectivo… van a "Ahorro y efectivo", no son acciones */
  const SAV=/(?<![a-z])(cdts?|cdbs?|depositos? (?:a|de) (?:plazo|termino)(?: fijo)?|plazo fijo|cuentas? de ahorros?|cuenta ahorros?|ahorros?|efectivo|cash|savings(?: account)?|term deposits?|poupanca|caixinha|cajita|bolsillo|festgeld|tagesgeld|sparkonto|sparbuch|livret(?: a)?|compte (?:d'|d )?epargne|depot a terme|certificados? de deposito|tesouro direto|cetes)(?![a-z])/;
  function cashCur(c){if(/(?<![a-z])(usd|us\$|u\$s|dolares?|dollars?)(?![a-z])/.test(c))return"USD";if(/(?<![a-z])(euros?|eur)(?![a-z])|€/.test(c))return"EUR";if(/(?<![a-z])(reais|brl)(?![a-z])/.test(c))return"BRL";
    const m=c.match(/(?<![a-z])(cop|mxn|clp|ars|pen)(?![a-z])/);if(m&&(typeof D==="undefined"||D?.fx?.[m[1].toUpperCase()]))return m[1].toUpperCase();return CURX()}
  function cashAmt(c){let amt=null,rate=null;const re=/\d[\d.,]*/g;let m;while((m=re.exec(c))){const v=num(m[0]);if(v==null)continue;const after=c.slice(m.index+m[0].length,m.index+m[0].length+12);
      if(/^\s*%/.test(after)){if(rate==null)rate=v;continue}if(/^\s*(dias?|days?|años?|anos|years?|meses|months?)/.test(after))continue;if(amt==null||v>amt)amt=v}return{amt,rate}}
  /* Palabras que no son nombres de activos (para "No reconocí: …") */
  const STOP=new Set(("tengo tenia tambien ademas compre compro comprar invertido inverti puse meti mis mi mio con por para que del los las una uno unos unas como mas pero solo cada precio promedio costo aprox aproximadamente "+
    "acciones accion unidades unidad titulos cuotas participaciones pesos peso dolares dolar mil millones millon euros reales soles cop mxn usd eur brl "+
    "have bought own shares share units unit of in at my and also with for the dollars million thousand about around each "+
    "tenho comprei acoes acao reais milhoes meu minha com tambem "+"avoir achete actions action mes dans avec aussi "+"ich habe gekauft aktien aktie meine mit auch und "+
    "hoy ayer enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre").split(" "));
  function unknownIn(o,l){const ws=[...o.matchAll(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9&'.-]*/g)].filter(m=>m[0].length>=3&&!STOP.has(m[0].toLowerCase())&&!/^\d/.test(m[0]));
    if(!ws.length)return"";const cap=ws.filter(m=>/^[A-Z]/.test(m[0]));if(cap.length)return cap.map(m=>m[0]).join(" ");
    const u=l.match(/(?:acciones?|accion|shares?|acoes|aktien?|actions?|unidades?)\s+(?:de|of|da|do|von|en|d')?\s*([a-z][a-z0-9&'.-]{2,}(?:\s+[a-z][a-z0-9&'.-]{2,})?)/);return u?u[1]:""}
  function parse(text,mode,priceOf){
    if(mode==="ocr")return parseOld(text,priceOf);
    let orig=mult(strip(text||"")),low=orig.toLowerCase();const cl=clauses(low),clauseOf=i=>cl.find(([a,b])=>i>=a&&i<b)||[0,low.length];
    const metal=[],cashRows=[],unknown=[];
    const addMetal=(i,end,q,m)=>{const [a,b]=clauseOf(i),ctxL=low.slice(a,i)+" "+low.slice(end,b);let px=null;
      const ns=numbers(ctxL).filter(n=>/money/.test(n.kind));if(ns.length&&q>0)px=usdOf(ns[0])/q;
      metal.push({s:metalSym(m),q:+q.toFixed(4),px:px!=null?+px.toFixed(4):null,acct:account(ctxL),note:""});orig=blank(orig,a,b);low=blank(low,a,b)};
    for(const re of [METAL1,METAL2]){re.lastIndex=0;let m;const found=[];while((m=re.exec(low)))found.push([m.index,m.index+m[0].length,m]);
      found.forEach(([i,end,m])=>{if(re===METAL1){const q=num(m[1]);if(q>0&&hasPx(metalSym(m[3])))addMetal(i,end,q*grams(m[2]),m[3])}else{const q=num(m[2]);if(q>0&&hasPx(metalSym(m[1])))addMetal(i,end,q*grams(m[3]),m[1])}})}
    /* Ahorro y bancos nombrados solos */
    cl.forEach(([a,b])=>{const l=low.slice(a,b);if(!l.trim())return;const assets=mentions(l,orig.slice(a,b),true);if(assets.length)return;
      const sv=l.match(SAV),bank=!sv&&BANKS.find(w=>new RegExp("(?<![a-z])"+w.replace(/ /g,"\\s+")+"(?![a-z])").test(l));const {amt,rate}=cashAmt(l);
      if(!sv&&!(bank&&amt))return;
      const nmRaw=sv?orig.slice(a,b).slice(sv.index,sv.index+sv[1].length):"",acct=account(l);
      const name=sv?(/^(cdts?|cdbs?|cetes)$/.test(sv[1])?sv[1].replace(/s$/,"").toUpperCase():nmRaw.charAt(0).toUpperCase()+nmRaw.slice(1)):acct||(NICE[bank]||bank.replace(/\b\w/g,c=>c.toUpperCase()));
      cashRows.push({name,amt,cur:cashCur(l),rate,acct});orig=blank(orig,a,b);low=blank(low,a,b)});
    const ms=mentions(low,orig,true),rows=[];
    ms.forEach((m,k)=>{const prevEnd=k?ms[k-1].end:0,nextI=k<ms.length-1?ms[k+1].i:low.length;
      let before=low.slice(prevEnd,m.i),after=low.slice(m.end,nextI);
      {const parts=before.split(CONN);before=parts.at(-1)||"";after=after.split(CONN)[0]||""}
      let q=null,px=null,money=null;
      // "0,5 bitcoin", "3 de Nvidia": un número pegado al nombre son unidades
      const glued=before.match(/(\d[\d.,]*)\s*(?:de|of|da|do|von|en|em|d')?\s*$/);
      if(glued){q=num(glued[1]);before=before.slice(0,glued.index)}
      const ctx=before+" § "+after;
      if(q==null&&HALF.test(ctx))q=.5;else if(q==null&&ONE.test(before))q=1;
      numbers(ctx).forEach(n=>{if(n.kind==="units"&&q==null)q=n.v;else if(n.kind==="price"&&px==null)px=n.v;else if(/money/.test(n.kind)&&money==null)money=usdOf(n)});
      const cur=priceOf(m.s);let note="";
      if(q==null&&money!=null&&px)q=money/px;
      else if(q==null&&money!=null&&cur){q=money/cur;note="value"}
      rows.push({s:m.s,q:q!=null?+q.toFixed(10):null,px:px!=null?+px.toFixed(4):null,acct:account(before+" "+after),note})});
    /* Lo que tenía números pero no se entendió: se avisa en vez de perderlo */
    let rest=low,restO=orig;ms.forEach(m=>{rest=blank(rest,m.i,m.end);restO=blank(restO,m.i,m.end)});
    clauses(rest).forEach(([a,b])=>{const l=rest.slice(a,b),o=restO.slice(a,b);if(!/\d/.test(l)&&!/(acciones?|shares?|acoes|aktien?|actions?)/.test(l))return;
      if(ms.some(m=>m.i>=a&&m.end<=b))return;let nm=unknownIn(o.replace(new RegExp(APPS.map(x=>"(?<![a-z])"+x.replace(/ /g,"\\s+")+"(?![a-z])").join("|"),"gi")," "),l);if(!nm)return;
      let q=null,money=null;numbers(l).forEach(n=>{if(n.kind==="units"&&q==null)q=n.v;else if(/money/.test(n.kind)&&money==null)money=usdOf(n)});
      {const g=l.match(/(\d[\d.,]*)\s*(?:acciones?|accion|shares?|unidades?|acoes|aktien?|actions?)/);if(g&&q==null)q=num(g[1])}
      if(!unknown.some(u=>u.name.toLowerCase()===nm.toLowerCase()))unknown.push({name:nm.trim(),q,money,acct:account(l)})});
    const all=[...metal,...rows];
    // Un mismo activo mencionado dos veces seguidas sin datos se junta
    // ...y si el mismo activo trae unidades leídas, gana a la que se calculó con el dinero
    const out=all.filter((r,i)=>!((r.q==null||r.note==="value")&&all.some((o,j)=>j!==i&&o.s===r.s&&o.q!=null&&o.note!=="value")));
    out.cash=cashRows;out.unknown=unknown;return out}
  /* Texto de pantallazos (OCR) de otras apps: como antes */
  function parseOld(text,priceOf){
    const orig=strip(text),low=orig.toLowerCase(),ms=mentions(low,orig,false),rows=[];
    ms.forEach(m=>{let after=low.slice(m.end,ms[ms.indexOf(m)+1]?.i??low.length);
      let q=null,px=null,money=null;
      numbers(" § "+after).forEach(n=>{if(n.kind==="units"&&q==null)q=n.v;else if(n.kind==="price"&&px==null)px=n.v;else if(/money/.test(n.kind)&&money==null)money=usdOf(n)});
      const cur=priceOf(m.s);let note="";
      if(q==null&&money!=null&&px)q=money/px;
      else if(q==null&&money!=null&&cur){q=money/cur;note="value"}
      rows.push({s:m.s,q:q!=null?+q.toFixed(10):null,px:px!=null?+px.toFixed(4):null,acct:account(after),note})});
    const out=rows.filter((r,i)=>!((r.q==null||r.note==="value")&&rows.some((o,j)=>j!==i&&o.s===r.s&&o.q!=null&&o.note!=="value")));out.cash=[];out.unknown=[];return out}
  /* Lo que escribe la persona: si hay un solo separador y es el decimal de su idioma, es decimal ("1,125" en español = 1,125 unidades; "1.125" en inglés = 1.125).
     parse() (texto de pantallazos de otras apps) sigue usando num(), que no depende del idioma. */
  function numL(str){let s=String(str??"").replace(/\s/g,"").replace(/[.,]+$/,"");const dec=(1.5).toLocaleString(typeof loc==="function"?loc():"en").includes(",")?",":".",c=(s.match(/,/g)||[]).length,d=(s.match(/\./g)||[]).length;
    if(c+d===1&&s.includes(dec)){const v=parseFloat(s.replace(",","."));return isFinite(v)?v:null}return num(s)}
  /* Para la importación de Excel/CSV: nombre o símbolo → símbolo de la app */
  function resolve(name){const o=strip(String(name||"")).trim();if(!o)return null;const up=o.toUpperCase();
    if(typeof D!=="undefined"&&D?.precios){if(D.precios[up])return up;if(D.precios[up.replace(".","-")])return up.replace(".","-");if(D.precios[up+"-USD"])return up+"-USD"}
    const t1=window.PyMkt?.ticker(up);if(t1)return t1;const low=o.toLowerCase();for(const [s,al] of Object.entries(ALIAS))if(hasPx(s)&&al.includes(low))return s;return null}
  return{parse,num:numL,numRaw:num,resolve,isCash:s=>SAV.test(strip(String(s||"")).toLowerCase())};
})();

/* ---------- Ventana de importar ---------- */
const PyImport=(()=>{
  let rows=[],cashRows=[],unknown=[],source="text",rec=null,listening=false;
  const SPEECH_LANG={es:"es-ES",en:"en-US",pt:"pt-BR",fr:"fr-FR",de:"de-DE"};
  const priceOf=s=>D?.precios?.[s]?.precio||null;
  /* Al cerrar, el foco vuelve a donde estaba; Atrás del celular cierra la ventana (no la pantalla de detrás) */
  let back=null;
  addEventListener("popstate",e=>{if(!$("impModal").hidden&&!e.state?.imp&&!document.querySelector(".sheet-wrap"))close(true)});
  /* first: viene del primer uso (bienvenida). Al guardar se va a Inicio, a ver "Tu dinero hoy", y no a Cartera. */
  let first=false;
  function open(mode,opt){first=!!opt?.first;if(mode==="manual"){window.PyAnotar?.manual();return}const m=$("impModal");if(m.hidden){back=document.activeElement;try{history.pushState(Object.assign({},history.state,{imp:1}),"")}catch(e){}}m.hidden=false;show(mode||"menu");setTimeout(()=>(m.querySelector("#imp-"+(mode||"menu")+" button, #imp-"+(mode||"menu")+" input, #impClose"))?.focus(),60)}
  addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("impModal").hidden&&!document.querySelector(".sheet-wrap"))close()});
  addEventListener("hashchange",()=>{if(!$("impModal").hidden&&$("imp-review").hidden&&$("imp-csv").hidden)close()});
  function close(byPop){if($("impModal").hidden)return;setTimeout(()=>{first=false},0);stopVoice();$("impModal").hidden=true;
    if(byPop!==true)setTimeout(()=>{if(history.state?.imp)history.back()},0);
    if(back?.isConnected&&back!==document.body)back.focus?.({preventScroll:true});back=null}
  function show(mode){if(mode==="connect")mode="csv";source=mode;$("impBack").hidden=mode==="menu";["menu","photo","voice","text","csv","review"].forEach(k=>$("imp-"+k).hidden=k!==mode);
    if(mode==="voice"){$("impVoiceTxt").value="";$("impMic").innerHTML=ICON.mic+" "+t("imp.listen");$("impNoVoice").hidden=!!(window.SpeechRecognition||window.webkitSpeechRecognition)}
    if(mode==="csv")window.PyAnotar?.csvPanel($("imp-csv"));
    if(mode==="text")$("impText").focus()}
  // Pantallazos
  async function loadTesseract(){if(window.Tesseract)return;await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";s.onload=ok;s.onerror=ko;document.head.append(s)})}
  async function readImages(files){if(!files.length)return;const st=$("impPhotoStatus");st.hidden=false;let all="";
    try{st.textContent=t("imp.reading",{p:0});await loadTesseract();
      for(let i=0;i<files.length;i++){const r=await Tesseract.recognize(files[i],"eng+spa",{logger:m=>{if(m.status==="recognizing text")st.textContent=t("imp.reading",{p:Math.round((i+m.progress)/files.length*100)})}});all+="\n"+r.data.text}
      st.hidden=true;review(all,"ocr",$("impPhotoApp").value)}
    catch(e){st.textContent=t("imp.ocrFail")}}
  // Voz
  function toggleVoice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$("impNoVoice").hidden=false;return}
    if(listening){stopVoice();return}
    rec=new SR();rec.lang=SPEECH_LANG[LANG];rec.continuous=true;rec.interimResults=true;let base=$("impVoiceTxt").value;
    rec.onresult=e=>{let fin="",tmp="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)fin+=r[0].transcript+" ";else tmp+=r[0].transcript}
      base+=fin;$("impVoiceTxt").value=(base+tmp).trim()};
    rec.onerror=()=>stopVoice();rec.onend=()=>{if(listening)stopVoice()};
    try{rec.start();listening=true;$("impMic").textContent="⏹ "+t("imp.stop");$("impMic").classList.add("rec")}catch(e){$("impNoVoice").hidden=false}}
  function stopVoice(){listening=false;try{rec&&rec.stop()}catch(e){}const b=$("impMic");if(b){b.innerHTML=ICON.mic+" "+t("imp.listen");b.classList.remove("rec")}}
  /* Lo que pagaste se muestra y se escribe en TU moneda (total), no en dólares por unidad */
  const costOf=r=>r.px&&r.q?r.px*r.q*fxNow():null;
  const fmtQ=q=>q==null?"":q.toLocaleString(loc(),{maximumFractionDigits:q<1?6:q<100?4:2,useGrouping:false});
  const fmtM=v=>v==null?"":(Math.round(v*100)/100).toLocaleString(loc(),{maximumFractionDigits:2,useGrouping:false});
  const N=v=>PyParse.num(v);
  // Revisión
  function review(text,mode,app){const res=PyParse.parse(text||"",mode,priceOf);rows=[...res];cashRows=res.cash||[];unknown=res.unknown||[];
    if(mode!=="photo"&&mode!=="ocr"){const ac=[...new Set(rows.map(r=>r.acct).filter(Boolean))];if(ac.length===1)rows.forEach(r=>{if(!r.acct)r.acct=ac[0]});
      const sold=/(?<!\p{L})(vend[ií]|vendo|sold|sell|vendu|verkauft|vendi)(?!\p{L})/iu.test(text||"");if(sold){rows=[];cashRows=[];unknown=[];setTimeout(()=>toast(t("imp.sellHint")),400)}}
    SRC=mode;dupMode=mode!=="photo"&&mode!=="ocr"&&/compr|bought|buy|achet|kauf|gekauft/i.test(text||"")?"add":"replace";if(app)rows.forEach(r=>{if(!r.acct)r.acct=app});
    rows.forEach(r=>{r.cost=r.cost0=costOf(r)});
    $("impRaw").textContent=String(text||"").trim();show("review");drawRows()}
  /* Para la importación de Excel/CSV: llega ya armado */
  function reviewRows(list,cashList){rows=list;rows.forEach(r=>r.cost0=r.cost);cashRows=cashList||[];unknown=[];SRC="csv";dupMode="add";$("impRaw").textContent="";show("review");drawRows()}
  const field=(k,inp,full)=>{const f=el("label",{class:"field"});full=full||t(k);const m=full.match(/\s*\(([^)]*)\)\s*$/);if(m&&!inp.value)inp.placeholder=m[1];f.append(el("span",{title:full},m?full.slice(0,m.index):full),inp);return f};
  function count(){return rows.filter(r=>r.q>0&&D.precios[r.s]).length+cashRows.filter(c=>c.amt>0).length}
  function upd(){$("impSave").textContent=t("imp.save",{n:count()});$("impSave").disabled=!count();total()}
  function drawRows(){const box=$("impRows");box.innerHTML="";
    $("impNone").hidden=!!(rows.length||cashRows.length||unknown.length);
    rows.forEach((r,i)=>{const row=el("div",{class:"imp-row"});
      const pick=el("button",{type:"button",class:"imp-pick","aria-label":t("port.what")});const lbl=()=>{pick.textContent=D.precios[r.s]?`${lab(r.s)} · ${nm(r.s)}`:t("an.pick")};lbl();
      pick.onclick=()=>window.PyAnotar?.pick(s=>{r.s=s;lbl();upd()},"");
      const q=el("input",{type:"text",inputmode:"decimal",placeholder:"0",autocomplete:"off","aria-label":t("imp.units")});q.value=fmtQ(r.q);q.oninput=()=>{const v=N(q.value);r.q=q.value===""||!isFinite(v)?null:v;upd()};
      const px=el("input",{type:"text",inputmode:"decimal",autocomplete:"off","aria-label":t("an.paid",{c:CUR})});px.value=fmtM(r.cost);px.oninput=()=>{const v=N(px.value);r.cost=px.value===""||!isFinite(v)?null:v};
      const ac=el("input",{type:"text",placeholder:t("imp.where"),"aria-label":t("imp.where"),list:"impApps"});ac.value=r.acct||"";ac.oninput=()=>r.acct=ac.value;
      const del=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕");del.onclick=()=>{rows.splice(i,1);drawRows()};
      row.append(field("port.what",pick),field("imp.units",q),field("",px,t("an.paid",{c:CUR})),field("imp.where",ac),del);box.append(row)});
    cashRows.forEach((c,i)=>{const row=el("div",{class:"imp-row imp-cash"});
      const n=el("input",{type:"text",autocomplete:"off"});n.value=c.name||"";n.oninput=()=>c.name=n.value;
      const a=el("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"0"});a.value=fmtM(c.amt);a.oninput=()=>{const v=N(a.value);c.amt=a.value===""||!isFinite(v)?null:v;upd()};
      const r=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});r.value=c.rate!=null?fmtM(c.rate):"";r.oninput=()=>{const v=N(r.value);c.rate=isFinite(v)?v:null};
      const ac=el("input",{type:"text",list:"impApps"});ac.value=c.acct||"";ac.oninput=()=>c.acct=ac.value;
      const del=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕");del.onclick=()=>{cashRows.splice(i,1);drawRows()};
      row.append(field("",n,t("an.cashName")),field("",a,t("cash.amount",{c:c.cur||CUR})),field("",r,t("an.rate")),field("imp.where",ac),del);box.append(row)});
    drawUnknown();upd()}
  /* "No reconocí: Walmex, NAFTRAC" con botones para buscarlo o anotarlo a mano (con su valor, en Ahorro y otros) */
  function drawUnknown(){let b=$("impUnk");if(!b){b=el("div",{id:"impUnk",class:"imp-unk",role:"status"});$("impRows").before(b)}b.innerHTML="";b.hidden=!unknown.length;if(!unknown.length)return;
    b.append(el("b",{},t("an.unk",{x:unknown.map(u=>u.name).join(", ")})),el("p",{class:"note"},t("an.unkSub")));
    unknown.forEach((u,i)=>{const r=el("div",{class:"imp-unk-r"}),s=el("button",{type:"button",class:"btn sm pri"},t("an.find",{x:u.name})),m=el("button",{type:"button",class:"btn sm"},t("an.byHand")),x=el("button",{type:"button",class:"ob","aria-label":t("mkt.del")},"✕");
      s.onclick=()=>window.PyAnotar?.pick(sym=>{const p=D.precios[sym]?.precio;rows.push({s:sym,q:u.q!=null?u.q:u.money&&p?+(u.money/p).toFixed(8):null,px:null,cost:null,acct:u.acct||"",note:""});unknown.splice(i,1);drawRows()},u.name);
      m.onclick=()=>{cashRows.push({name:u.name,amt:u.money!=null?+(u.money*fxNow()).toFixed(2):null,cur:CUR,rate:null,acct:u.acct||""});unknown.splice(i,1);drawRows()};
      x.onclick=()=>{unknown.splice(i,1);drawRows()};r.append(el("span",{class:"imp-unk-n"},u.name),s,m,x);b.append(r)})}
  // Suma de lo detectado: si no coincide con lo que dice tu app, falta algo
  /* Si ya tenías alguno de estos activos, se pregunta: la captura muestra tu TOTAL, así que lo normal es reemplazar. */
  let dupMode="replace",SRC="photo";
  const same=(h,r)=>h.s===r.s&&(!r.acct||!h.acct||h.acct===r.acct);
  function dupBox(){let b=$("impDup");const d=rows.filter(r=>r.q>0&&holdings.some(h=>same(h,r)));
    if(!b){b=el("div",{id:"impDup",class:"imp-dup"});$("impTotal").after(b)}b.innerHTML="";b.hidden=!d.length;if(!d.length)return;
    b.append(el("b",{},t("imp.dupT",{s:[...new Set(d.map(r=>lab(r.s)))].join(", ")})));
    (SRC==="photo"||SRC==="ocr"?[["replace","imp.dupR","imp.dupRs"],["add","imp.dupA","imp.dupAs"]]:[["add","imp.dupA","imp.dupAs2"],["replace","imp.dupR2","imp.dupRs2"]]).forEach(([k,a,s])=>{const l=el("label",{class:"imp-dup-o"}),i=el("input",{type:"radio",name:"impDupM",value:k});i.checked=dupMode===k;i.onchange=()=>dupMode=k;
      const x=el("span",{});x.append(el("b",{},t(a)),el("small",{class:"muted"},t(s)));l.append(i,x);b.append(l)})}
  function total(){dupBox();const e=$("impTotal"),v=rows.reduce((a,r)=>a+(r.q>0&&D.precios[r.s]?r.q*D.precios[r.s].precio:0),0)+cashRows.reduce((a,c)=>a+(c.amt>0?c.amt/fxOf(c.cur||CUR):0),0);
    e.hidden=!(rows.length||cashRows.length);if(e.hidden)return;
    e.innerHTML="";e.append(el("b",{},t("imp.total",{v:money(v*fxNow())})),document.createTextNode(" "+t("imp.totalHint")))}
  function save(){const ok=rows.filter(r=>r.q>0&&D.precios[r.s]),cs=cashRows.filter(c=>c.amt>0),fu=first;PyMedir.ev("importar",String(ok.length+cs.length));const today=todayISO();
    ok.forEach(r=>{r.d=r.d&&r.d<=today?r.d:today;const f=r.d===today?fxNow():fxAt(r.d);r.px=r.cost>0?r.cost/f/r.q:null;r.fx=f;
      /* costo original y su moneda: si el monto no se cambió en la revisión, el de la hoja (98,50 EUR, 180 USD); si no, el escrito en tu moneda */
      if(r.cost>0){const o=r.orig&&r.orig.c>0&&r.cost===r.cost0?r.orig:{c:r.cost,m:CUR};r.pxo=+(o.c/r.q).toPrecision(12);r.mo=o.m}});
    if(dupMode==="replace")ok.forEach(r=>{const old=holdings.filter(h=>same(h,r));if(!r.px&&old.length){const q=old.reduce((a,h)=>a+h.q,0),c=old.reduce((a,h)=>a+(h.px?h.q*h.px:0),0);if(c&&old.every(h=>h.px))r.px=c/q}if(!r.acct&&old.length===1)r.acct=old[0].acct;holdings=holdings.filter(h=>!same(h,r))});
    ok.forEach(r=>holdings.push(Object.assign({id:Math.random().toString(36).slice(2,9),s:r.s,q:r.q,px:r.px||null,d:r.d,acct:(r.acct||"").trim(),fx:r.fx,cur:CUR},r.px&&r.pxo>0?{pxo:r.pxo,mo:r.mo}:{})));
    cs.forEach(c=>cash.push({id:Math.random().toString(36).slice(2,9),name:(c.name||"").trim()||t("port.cashL"),amt:c.amt,cur:c.cur||CUR,rate:c.rate>0?c.rate:0,acct:(c.acct||"").trim()}));
    ok.forEach(r=>logMove({k:dupMode==="replace"?"imp":"buy",s:r.s,q:r.q,v:r.px?r.q*r.px:r.q*(D.precios[r.s]?.precio||0),acct:r.acct||""}));saveHoldings();toast(t("imp.saved",{n:ok.length+cs.length}));close();
    if(fu){first=false;if(VIEW==="home"&&(location.hash==="#home"||!location.hash))route();else location.hash="#home";scrollTo(0,0);return}
    if(VIEW==="portfolio")rPortfolio();if(dupMode!=="replace")window.PyIdeas?.compra(ok.map(r=>r.s));else location.hash="#portfolio"}
  function init(){
    document.querySelectorAll("[data-imp]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.imp;if(k==="manual"){close();window.PyAnotar?.manual();return}if($("impModal").hidden)open(k);else show(k)}));
    $("impClose").onclick=close;$("impBack").onclick=()=>show("menu");
    $("impFiles").onchange=e=>readImages([...e.target.files]);
    $("impMic").onclick=toggleVoice;
    $("impVoiceGo").onclick=()=>{stopVoice();review($("impVoiceTxt").value,"voice")};
    $("impTextGo").onclick=()=>review($("impText").value,"text");
    $("impAddRow").onclick=()=>window.PyAnotar?.pick(s=>{rows.push({s,q:null,px:null,cost:null,acct:"",note:""});drawRows()},"");
    $("impSave").onclick=save;
    $("impModal").addEventListener("click",e=>{if(e.target.id==="impModal")close()})}
  return{open,close,init,review,reviewRows};
})();
window.PyParse=PyParse; /* visible como window.PyParse para los demás módulos */
window.PyImport=PyImport; /* visible como window.PyImport para los demás módulos */
