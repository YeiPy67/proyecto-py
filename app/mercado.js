"use strict";
/* Seed — mercado grande y UNA sola fuente de verdad para precio, cambio del día y estado del mercado.

   Datos (los arma pipeline/datos.py):
   - data/mercado.json       monedas, fuentes y lista de populares (liviano)
   - data/cotizaciones.json  precio de todo el universo: [precio, cierre anterior, hora, fecha de sesión, máx52, mín52, ¿serie?, ext precio, ext hora, ext tipo]
   - data/universo.json      índice de búsqueda: [símbolo, nombre, categoría, tipo]
   - data/series/<s>.json    historia de 5 años; se baja solo cuando una pantalla la necesita

   Reglas (como en los brókers), iguales en todas las pantallas:
   - precio  = último precio de la sesión normal (en horario: el de ahora; fuera de horario: el cierre oficial)
   - cambio  = % contra el cierre oficial anterior
   - antes de abrir / después del cierre: precio aparte, con su etiqueta, y su % contra el último cierre oficial
   - estado del mercado: uno solo (Abierto · Antes de abrir · Después del cierre · Cerrado), del reloj de Nueva York
   - cada símbolo tiene su horario: cripto 24 h, monedas lun–vie, futuros (=F) casi 23 h, acciones y fondos el de Nueva York;
     "Sesión nocturna" (20:00–4:00) solo aparece si la fuente trae ese precio (ext.k = "night")
   - nunca un precio viejo como si fuera de ahora: cada precio lleva su hora (cuando/hora) y si el mercado está
     abierto pero el dato es viejo se dice ("Sin datos nuevos desde…")
   - cotizaciones.json se vuelve a pedir cada 5 minutos con la app abierta (el bot lo rehace cada 5 min en horario extendido) */
Object.assign(TXT,{
"mk.st.open":["Abierto","Open","Aberto","Ouvert","Offen"],
"mk.st.pre":["Antes de abrir","Pre-market","Pré-mercado","Pré-ouverture","Vorbörslich"],
"mk.st.post":["Después del cierre","After hours","Após o fechamento","Après la clôture","Nachbörslich"],
"mk.st.closed":["Cerrado","Closed","Fechado","Fermé","Geschlossen"],
"mk.st.24h":["Abierto 24 h","Open 24 h","Aberto 24 h","Ouvert 24 h","24 h offen"],
"mk.st.night":["Sesión nocturna","Overnight","Sessão noturna","Séance de nuit","Nachthandel"],
"px.ext.night":["Sesión nocturna: {p} ({x}). El precio y el % de arriba son del último cierre oficial.","Overnight: {p} ({x}). The price and % above are from the last official close.","Sessão noturna: {p} ({x}). O preço e o % acima são do último fechamento oficial.","Séance de nuit : {p} ({x}). Le prix et le % ci-dessus sont ceux de la dernière clôture officielle.","Nachthandel: {p} ({x}). Kurs und % oben sind vom letzten offiziellen Schluss."],
"px.when":["Precio de {t}","Price as of {t}","Preço de {t}","Prix de {t}","Kurs von {t}"],
"px.close":["Cierre oficial de {t}","Official close, {t}","Fechamento oficial de {t}","Clôture officielle, {t}","Offizieller Schluss, {t}"],
"px.stale":["Sin datos nuevos desde {t}","No new data since {t}","Sem dados novos desde {t}","Pas de nouvelles données depuis {t}","Keine neuen Daten seit {t}"],
"px.live2":["en vivo","live","ao vivo","en direct","live"],
"px.prices":["Precios","Prices","Preços","Prix","Kurse"],
"upd.ago":["Revisado {t}","Checked {t}","Verificado {t}","Vérifié {t}","Geprüft {t}"],
"t.today":["hoy {h}","today {h}","hoje {h}","aujourd'hui {h}","heute {h}"],
"t.yday":["ayer {h}","yesterday {h}","ontem {h}","hier {h}","gestern {h}"],
"mk.pre":["Antes de abrir · abre en {t}","Pre-market · opens in {t}","Pré-mercado · abre em {t}","Pré-ouverture · ouvre dans {t}","Vorbörslich · öffnet in {t}"],
"mk.post":["Después del cierre · abre en {t}","After hours · opens in {t}","Após o fechamento · abre em {t}","Après la clôture · ouvre dans {t}","Nachbörslich · öffnet in {t}"],
"mk.preS":["Antes de abrir · {t}","Pre-market · {t}","Pré-mercado · {t}","Pré-ouv. · {t}","Vorbörse · {t}"],
"mk.postS":["Después del cierre · {t}","After hours · {t}","Após fech. · {t}","Après clôture · {t}","Nachbörse · {t}"],
"mk.preXS":["Antes de abrir","Pre-market","Pré-mercado","Pré-ouv.","Vorbörse"],
"mk.postXS":["Tras el cierre","After hours","Após fech.","Après clôture","Nachbörse"],
"px.ext.pre":["Antes de abrir: {p} ({x}). El precio y el % de arriba son del último cierre oficial.","Pre-market: {p} ({x}). The price and % above are from the last official close.","Pré-mercado: {p} ({x}). O preço e o % acima são do último fechamento oficial.","Pré-ouverture : {p} ({x}). Le prix et le % ci-dessus sont ceux de la dernière clôture officielle.","Vorbörslich: {p} ({x}). Kurs und % oben sind vom letzten offiziellen Schluss."],
"px.ext.post":["Después del cierre: {p} ({x}). El precio y el % de arriba son del cierre oficial.","After hours: {p} ({x}). The price and % above are from the official close.","Após o fechamento: {p} ({x}). O preço e o % acima são do fechamento oficial.","Après la clôture : {p} ({x}). Le prix et le % ci-dessus sont ceux de la clôture officielle.","Nachbörslich: {p} ({x}). Kurs und % oben sind vom offiziellen Schluss."],
"px.lastSession":["última sesión","last session","última sessão","dernière séance","letzte Sitzung"],
"px.noHist":["Todavía no tenemos la historia de este símbolo: mostramos el precio de hoy. Se completa en unas horas.","We don't have this symbol's history yet: showing today's price. It fills in within hours.","Ainda não temos o histórico deste símbolo: mostramos o preço de hoje. Completa em algumas horas.","Pas encore d'historique pour ce symbole : voici le prix du jour. Il se complète en quelques heures.","Noch keine Historie für dieses Symbol: heutiger Kurs. Wird in einigen Stunden ergänzt."],
"srch.more":["Hay más resultados: escribe un poco más.","More results: keep typing.","Há mais resultados: digite um pouco mais.","Plus de résultats : continuez à taper.","Weitere Treffer: tippe weiter."],
"srch.hint":["Busca entre {n} acciones, fondos (ETF) y criptos: nombre o símbolo.","Search {n} stocks, funds (ETFs) and crypto: name or symbol.","Busque entre {n} ações, fundos (ETF) e criptos: nome ou símbolo.","Cherchez parmi {n} actions, fonds (ETF) et cryptos : nom ou symbole.","Suche in {n} Aktien, Fonds (ETF) und Krypto: Name oder Symbol."],
"cat.salud":["Salud","Health","Saúde","Santé","Gesundheit"],
"cat.energia":["Energía","Energy","Energia","Énergie","Energie"],
"cat.industria":["Industria","Industrials","Indústria","Industrie","Industrie"],
"cat.materiales":["Materiales","Materials","Materiais","Matériaux","Rohstoffe"],
"cat.inmob":["Inmobiliario","Real estate","Imobiliário","Immobilier","Immobilien"],
"mt.au":["Oro","Gold","Ouro","Or","Gold"],
"mt.ag":["Plata","Silver","Prata","Argent","Silber"],
"mt.auN":["Oro físico (gramo)","Physical gold (gram)","Ouro físico (grama)","Or physique (gramme)","Physisches Gold (Gramm)"],
"mt.agN":["Plata física (gramo)","Physical silver (gram)","Prata física (grama)","Argent physique (gramme)","Physisches Silber (Gramm)"],
"cat.servicios":["Servicios públicos","Utilities","Serviços públicos","Services publics","Versorger"]
});

const PyMkt=(()=>{
  let UNI=[],POP=[],Q0=null;const LOADED=new Set(),PEND=new Map(),WANT=new Set();
  const fileOf=s=>"data/series/"+s.replace(/[^A-Za-z0-9.-]/g,"_")+".json";
  const DAY=864e5,iso=ms=>new Date(ms).toISOString().slice(0,10);

  /* ---------- Reloj de Nueva York y estado del mercado (único) ---------- */
  const HALF=new Set(["2026-11-27","2026-12-24","2027-11-26","2027-12-23"]);
  const hol=()=>{if(hol.c&&hol.n===(EV||[]).length)return hol.c;hol.n=(EV||[]).length;return hol.c=new Set((EV||[]).filter(e=>/market closed/i.test(e.t?.en||"")).map(e=>e.f))};
  function ny(now){const p={};new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(new Date(now)).forEach(x=>p[x.type]=x.value);
    const ymd=`${p.year}-${p.month}-${p.day}`;return{ymd,dow:new Date(ymd+"T12:00:00Z").getUTCDay(),mins:(+p.hour%24)*60+ +p.minute}}
  const tradeDay=ymd=>{const d=new Date(ymd+"T12:00:00Z").getUTCDay();return d>=1&&d<=5&&!hol().has(ymd)};
  const nextYmd=ymd=>iso(Date.parse(ymd+"T12:00:00Z")+DAY);
  /* k: open | pre (4:00–9:30) | post (cierre–20:00) | closed. toOpen/toClose en minutos. */
  function us(now=Date.now()){const n=ny(now),td=tradeDay(n.ymd),closeAt=HALF.has(n.ymd)?780:960;let k="closed";
    if(td&&n.mins>=570&&n.mins<closeAt)k="open";else if(td&&n.mins>=240&&n.mins<570)k="pre";else if(td&&n.mins>=closeAt&&n.mins<1200)k="post";
    let toOpen=0;if(k!=="open"){if(td&&n.mins<570)toOpen=570-n.mins;else{toOpen=1440-n.mins+570;let d=nextYmd(n.ymd);while(!tradeDay(d)){toOpen+=1440;d=nextYmd(d)}}}
    return{k,ymd:n.ymd,toOpen,toClose:k==="open"?closeAt-n.mins:0}}
  const kind=s=>/-USD$/.test(s)?"24h":/=X$/.test(s)?"fx":METAL[s]?kind(fuenteMetal(s)?.[0]||METAL[s][1][0]):/=F$/.test(s)?"fut":/* el metal físico tiene el horario de su fuente (GLD: Nueva York) *//^\^/.test(s)?"idx":EU.test(s)?"eu":/\.HK$/.test(s)?"hk":"us";
  /* Futuros (petróleo, índices…): de domingo 18:00 a viernes 17:00 de Nueva York, con pausa diaria de 17:00 a 18:00. */
  function fut(now){const n=ny(now);if(n.dow===6)return"closed";if(n.dow===0)return n.mins>=1080?"open":"closed";if(n.dow===5&&n.mins>=1020)return"closed";return n.mins>=1020&&n.mins<1080?"closed":"open"}
  /* Estado de UN símbolo: cripto 24 h; monedas de lunes a viernes; futuros casi 23 h; el resto, el horario de Nueva York
     (y "Sesión nocturna" solo si hay un precio nocturno reciente de la fuente). */
  /* Bolsas europeas (Londres, Xetra, Ámsterdam, Madrid, París): de lunes a viernes, 8:00–16:30 de Londres (9:00–17:30 en el continente). */
  /* Bolsa de Hong Kong: de lunes a viernes, 9:30–12:00 y 13:00–16:00 de Hong Kong. */
  function hk(now){const p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Hong_Kong",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(new Date(now)).forEach(x=>p[x.type]=x.value);
    const m=(+p.hour%24)*60+ +p.minute;return/Sat|Sun/.test(p.weekday)?"closed":(m>=570&&m<720)||(m>=780&&m<960)?"open":"closed"}
  function eu(now){const p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(new Date(now)).forEach(x=>p[x.type]=x.value);
    const m=(+p.hour%24)*60+ +p.minute;return/Sat|Sun/.test(p.weekday)?"closed":m>=480&&m<990?"open":"closed"}
  function estado(s,now){now=now||Date.now();const k=kind(s);if(k==="24h")return"24h";if(k==="eu")return eu(now);if(k==="hk")return hk(now);if(k==="fx"){const d=ny(now).dow;return d===0||d===6?"closed":"open"}
    if(k==="fut")return fut(now);const m=us(now).k;
    /* Índices (^VIX…): algunos cotizan en horario extendido (Cboe desde las 3:00); si el dato es de hace menos de 30 min, está abierto */
    if(k==="idx"){const p=D.precios[s];return p&&m!=="open"&&now-(p.t||0)*1e3<30*6e4&&tradeDay(ny(now).ymd)?"open":m==="open"?"open":"closed"}if(m==="closed"&&ext(s,now)?.k==="night")return"night";return m}
  const etiqueta=k=>t("mk.st."+k);

  /* ---------- Precio y cambio del día (único) ---------- */
  /* Sin redondear: cada pantalla redondea al mostrar (pctf/fix), así el % de un símbolo y el de una cartera que solo
     tiene ese símbolo dan la misma cifra (redondear dos veces podía mover el último decimal). */
  const pct=(a,b)=>b?(a/b-1)*100:0;
  /* ¿El cambio del día es de hoy o de la última sesión (fin de semana, antes de abrir)? */
  function esHoy(s){const p=D.precios[s];if(!p?.d)return true;if(kind(s)==="24h")return true;return p.d===us().ymd}
  /* Precio fuera de horario: solo si coincide con el estado del mercado de ahora (así nunca hay dos etiquetas distintas). */
  function ext(s,now){const p=D.precios[s],e=p?.ext;if(!e||kind(s)!=="us"||p.live||!(e.p>0)||!(e.t>(p.t||0)))return null;
    const m=us(now);if(m.k==="open")return null;const eDay=ny(e.t*1000).ymd;
    if(m.k==="pre"&&(e.k!=="pre"||eDay!==m.ymd))return null;
    if(e.k==="night"){if(m.k!=="closed"||(now||Date.now())/1e3-e.t>2*3600)return null}/* nocturno: solo si es reciente */
    else if(m.k!=="pre"&&e.k!=="post")return null;
    return{p:e.p,k:e.k,t:e.t,cambio:pct(e.p,p.precio)}}
  /* ---------- Hora del dato (nunca un precio viejo como si fuera de ahora) ---------- */
  /* "hace 3 min" · "hoy 4:00 p. m." · "ayer 4:00 p. m." · "5 dic." */
  function hora(ms,now){now=now||Date.now();const d=now-ms;if(!(ms>0))return"";
    /* Hasta 12 h: relativo («hace 5 h»), sin hora que dependa de la zona horaria; después, día y hora locales */
    if(d<12*36e5){const rt=new Intl.RelativeTimeFormat(loc(),{numeric:"auto",style:"short"});return d<6e4?rt.format(0,"minute"):d<36e5?rt.format(-Math.round(d/6e4),"minute"):rt.format(-Math.round(d/36e5),"hour")}
    const h=new Date(ms).toLocaleTimeString(loc(),{hour:"numeric",minute:"2-digit"}),day=x=>new Date(x).toDateString();
    if(day(ms)===day(now))return t("t.today",{h});if(day(ms)===day(now-DAY))return t("t.yday",{h});
    return new Date(ms).toLocaleDateString(loc(),{weekday:"short",day:"numeric",month:"short"})+" "+h}
  /* ¿Cuánto puede tener un dato antes de ser "viejo" con el mercado abierto? (el bot pasa cada 5 min; Yahoo va ~15 min atrás en algunas bolsas) */
  const VIEJO={us:25,idx:40,fut:40,"24h":30,fx:90,eu:40,hk:40};
  /* Línea corta para debajo del precio: estado del símbolo + de cuándo es el precio. {txt, viejo, k} */
  function cuando(s,now){now=now||Date.now();const p=D.precios[s];if(!p)return null;const k=estado(s,now),ms=(p.t||0)*1e3;
    if(p.live)return{k,txt:etiqueta(k)+" · "+t("px.live2"),viejo:false};
    const abierto=k==="open"||k==="24h",min=(now-ms)/6e4,viejo=abierto&&min>(VIEJO[kind(s)]||25);
    const txt=etiqueta(k)+" · "+(viejo?t("px.stale",{t:hora(ms,now)}):!abierto&&/us|idx/.test(kind(s))&&p.d&&ny(ms).mins>=960?t("px.close",{t:hora(ms,now)}):t("px.when",{t:hora(ms,now)}));
    return{k,txt,viejo}}

  /* ---------- Precios frescos con la app abierta ---------- */
  /* Vuelve a pedir cotizaciones.json (el bot lo rehace cada 5 min en horario extendido) y solo cambia precio, cierre anterior,
     hora y fuera de horario; las series se conservan (el último punto es siempre el precio de ahora). */
  let ultimaG=null,pidiendo=false;
  async function refrescar(force){if(pidiendo||!D||(!force&&document.hidden))return false;pidiendo=true;
    try{const r=await fetch("data/cotizaciones.json",{cache:"no-cache"});if(!r.ok)return false;const C=await r.json();if(!C?.q||C.g===(ultimaG||D.generado))return false;
      let n=0;Object.entries(C.q).forEach(([s,f])=>{const p=D.precios[s];if(!p||!Array.isArray(f)||!(f[0]>0))return;if(p.live&&kind(s)==="24h")return;/* el canal en vivo manda */
        if(f[2]<(p.t||0))return;p.precio=f[0];p.prev=f[1]||f[0];p.t=f[2];p.d=f[3];p.cambio=pct(p.precio,p.prev);p.ext=f[7]>0?{p:f[7],t:f[8],k:f[9]}:null;
        if(p.serie?.length){if(p.sinSerie)p.serie=synth(p);else p.serie=patch(p,p.serie)}n++});
      metales();ultimaG=C.g;D.generado=C.g;Q0=C;if(n)rerender();if(typeof header==="function")header();return true}
    catch(e){return false}finally{pidiendo=false}}
  setInterval(()=>refrescar(),5*6e4);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&D&&Date.now()-Date.parse(ultimaG||D.generado)>4*6e4)refrescar()});

  /* En vivo (vivo.js): el cambio se cuenta igual, contra el cierre oficial anterior. */
  function vivo(s,px){const p=D.precios[s];if(!p||!(px>0))return false;if(kind(s)==="us"&&us().k!=="open")return false;/* fuera de horario no toca el precio oficial */p.precio=px;p.cambio=pct(px,p.prev||px);p.live=true;p.t=Date.now()/1e3;
    const sr=p.serie;if(sr?.length)sr[sr.length-1][1]=px;return true}

  /* ---------- Series (historia) a pedido ---------- */
  function synth(p){const d=p.d||iso(Date.now());let pd=Date.parse(d+"T00:00:00Z")-DAY;while([0,6].includes(new Date(pd).getUTCDay()))pd-=DAY;
    return[[iso(pd),p.prev||p.precio],[d,p.precio]]}
  /* La serie puede venir de ayer: el último punto siempre es el precio de cotizaciones.json. */
  function patch(p,sr){sr=sr.map(x=>[x[0],x[1]]);const d=p.d;if(d&&sr.length){const l=sr.at(-1)[0];if(l===d)sr.at(-1)[1]=p.precio;else if(l<d)sr.push([d,p.precio])}return sr}
  function load(s){if(METAL[s]){const m=fuenteMetal(s);return m?load(m[0]).then(ok=>{metales();return ok}):Promise.resolve(false)}if(LOADED.has(s))return Promise.resolve(true);if(PEND.has(s))return PEND.get(s);const p=D.precios[s];if(!p||!p.hs){return Promise.resolve(false)}
    const pr=fetch(fileOf(s),{cache:"no-cache"}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{if(!Array.isArray(j.s)||j.s.length<2)return false;
      p.serie=patch(p,j.s);p.sinSerie=false;if(j.d12!=null)p.div12=j.d12;if(!p.nombre||p.nombre===s)p.nombre=j.n||s;LOADED.add(s);return true}).catch(()=>false).finally(()=>PEND.delete(s));
    PEND.set(s,pr);return pr}
  const ensure=syms=>Promise.all([...new Set(syms)].filter(s=>D.precios[s]).map(load));
  let rt=null;
  function rerender(){clearTimeout(rt);rt=setTimeout(()=>{const a=document.activeElement;
    if(document.querySelector(".sheet-wrap")||!$("impModal")?.hidden||(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))return rerender();
    if(typeof renderQuieto==="function")renderQuieto()},120)}
  /* serie(s) nunca falla: si no está bajada, devuelve la de 2 puntos (ayer→hoy) y la pide; al llegar, se vuelve a dibujar. */
  function serie(s){const p=D.precios[s];if(!p)return[];if(p.sinSerie&&p.hs&&!LOADED.has(s)&&!WANT.has(s)){WANT.add(s);load(s).then(ok=>{WANT.delete(s);if(ok)rerender()})}return p.serie}

  /* ---------- Buscador ---------- */
  const N=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ\s.\-&,']/g,"");
  /* Palabras en español, portugués, inglés, francés y alemán que no están en el nombre oficial ("oro" no está en "SPDR Gold"):
     esos símbolos van primero. Cuenta la palabra entera o su comienzo (desde 3 letras). */
  const SIN=[
    [["oro","ouro","gold","or","lingote","lingotes"],["XAU-G","GLD","IAU","GLDM","GC=F","GDX"]],
    [["plata","prata","silver","argent","silber"],["XAG-G","SLV","SI=F"]],
    [["bitcoin","bitcoins","btc","cripto","crypto","criptomoneda","criptomonedas","kryptowahrung"],["BTC-USD","IBIT","FBTC","ETH-USD"]],
    [["ethereum","ether"],["ETH-USD","ETHA"]],
    [["petroleo","petrol","oil","petrole","erdol","crudo","brent"],["BZ=F","USO","XLE","EC","PBR"]],
    [["dolar","dolares","dollar","dollars"],["SGOV","BIL","SHV"]],
    [["bonos","bono","bonds","bond","obligations","anleihen"],["BND","AGG","TLT","SGOV"]],
    [["mexico","mexicana","mexicanas","bmv","ipc"],["NAFTRAC.MX","WALMEX.MX","AMXB.MX","GFNORTEO.MX","EWW"]],
    [["colombia","colombiana","colombianas","colcap","bvc"],["ICOLCAP.CL","ECOPETROL.CL","PFCIBEST.CL","CIB","EC"]],
    [["brasil","brazil","bovespa"],["EWZ","PBR","VALE","ITUB","NU"]],
    [["europa","europe","eurozona"],["VGK","EZU","VWCE.DE","IWDA.AS"]],
    [["mundo","world","mundial","monde","welt","global","allworld"],["VWCE.DE","IWDA.AS","VT","ACWI","VWRL.L","SWDA.L","EUNL.DE","XDWD.DE","IUSQ.DE","SPPW.DE"]],
    [["sp500","s&p500","s&p"],["VOO","SPY","IVV","CSPX.L","SXR8.DE","VUAA.DE"]],
    [["nasdaq"],["QQQ","QQQM","SXRV.DE"]],
    [["ucits"],["VWCE.DE","CSPX.L","IWDA.AS","SWDA.L","EUNL.DE","SXR8.DE","VUAA.DE","VUSA.L","XDWD.DE","IUSQ.DE","EIMI.L","IS3N.DE"]],
    [["walmex"],["WALMEX.MX"]],[["naftrac"],["NAFTRAC.MX"]],[["bancolombia","cibest"],["CIB","PFCIBEST.CL","CIBEST.CL"]],
    [["santander"],["SAN.MC"]],[["inditex","zara"],["ITX.MC"]]];
  const sin=qq=>{const out=[];if(qq.length<2)return out;SIN.forEach(([ws,ss])=>{if(ws.some(w=>{const n=N(w);return n===qq||qq.length>=3&&n.startsWith(qq)}))ss.forEach(s=>{if(!out.includes(s))out.push(s)})});return out};
  function buscar(q,max=40){const qq=N(q);if(!qq)return[];const up=q.trim().toUpperCase(),out=[],pri=sin(qq).filter(s=>D.precios[s]);
    UNI.forEach((u,i)=>{const s=u[0];if(!D.precios[s]||pri.includes(s))return;const ls=N(s),ll=N(lab(s)),nn=N(nm(s)),un=N(u[1]);let sc=-1;
      if(s===up||lab(s)===up)sc=0;else if(ls.startsWith(qq)||ll.startsWith(qq))sc=1;else if(nn.startsWith(qq)||un.startsWith(qq))sc=2;
      else if(String(nm(s)+" "+u[1]).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").split(/[\s.,&'()-]+/).some(w=>N(w).startsWith(qq)))sc=3;else if(qq.length>=4&&(nn.includes(qq)||un.includes(qq)||ls.includes(qq)))sc=4;
      if(sc>=0)out.push([sc,POP.includes(s)?0:1,i,s])});
    out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);return[...pri,...out.map(x=>x[3])].slice(0,max)}
  /* Para importar: "compré 3 HD" → HD si existe en el universo (solo acciones y fondos, no monedas). */
  const NO_TICKER=new Set(["USD","COP","MXN","BRL","EUR","ARS","CLP","PEN","GBP","CAD","JPY","ETF","CDT","OK","YO","MI","EL","LA","DE","EN","UN"]);
  function ticker(w){if(!w||w.length<2||NO_TICKER.has(w))return null;const s=w.replace(".","-");if(UNI.some(u=>u[0]===s&&u[3]!=="c"&&u[3]!=="i"&&u[3]!=="m")&&D.precios[s])return s;
    /* Bolsas locales: "WALMEX" → WALMEX.MX, "VWCE" → VWCE.DE (desde 4 letras, para no confundir siglas cortas) */
    if(w.length>=4){const u=UNI.find(u=>u[0].split(".")[0]===w&&/\.[A-Z]{1,2}$/.test(u[0])&&D.precios[u[0]]);if(u)return u[0]}return null}

  /* ---------- Oro y plata físicos, por gramo ----------
     No hay una cotización gratis de "oro físico": se deriva del precio que ya tiene la app, en este orden:
       1. GC=F (futuro del oro, USD por onza troy) / 31,1034768 g por onza;
       2. si no está, GLD (cada acción respalda unas 0,0912 onzas según SPDR; baja ~0,4 % al año por la comisión).
     Plata igual: SI=F / 31,1034768, o SLV (unas 0,904 onzas por acción). Es el precio internacional de referencia:
     lo que paga o cobra una joyería o un banco puede ser distinto (margen, pureza). */
  /* v75: primero el FONDO (GLD / SLV) y no el futuro. El futuro opera casi 23 h y cambia de sesión a medianoche:
     a las 6 de la mañana GC=F ya marcaba −2,1 % "de hoy" mientras GLD, IAU y GLDM seguían en el cierre de ayer
     (+2,3 %), y el oro físico salía al revés que sus fondos (N3). Con el fondo, el oro físico usa la misma sesión,
     el mismo cierre anterior y el mismo "antes de abrir" que GLD, IAU y GLDM. Onzas por acción: GLD nació con
     0,1 onzas (nov. 2004) y SLV con 1 (abr. 2006, ya con el split) y bajan cada año por la comisión (0,40 % y 0,50 %):
     hoy unas 0,0915 y 0,902, lo mismo que dice la proporción GC=F / GLD de los últimos meses (10,9-11,0). */
  const OZ=31.1034768,anios=d=>(Date.now()-Date.parse(d))/(365.25*864e5),
    METAL={"XAU-G":[["GLD",1/(.1*.996**anios("2004-11-18")*OZ)],["GC=F",1/OZ]],"XAG-G":[["SLV",1/(.995**anios("2006-04-28")*OZ)],["SI=F",1/OZ]]};
  const EU=/\.(DE|L|AS|PA|MC|MI|SW|F)$/;
  const fuenteMetal=s=>METAL[s].find(([x])=>D?.precios?.[x]?.precio>0);
  function metales(){Object.keys(METAL).forEach(s=>{const m=fuenteMetal(s);if(!m)return;const [x,f]=m,p=D.precios[x],o=D.precios[s]||(D.precios[s]={});
    Object.assign(o,{nombre:nm(s),precio:+(p.precio*f).toFixed(4),prev:+((p.prev||p.precio)*f).toFixed(4),cambio:p.cambio,t:p.t,d:p.d,max52:p.max52*f,min52:p.min52*f,hs:false,ext:p.ext?{...p.ext,p:+(p.ext.p*f).toFixed(4)}:null,div12:0,
      serie:(p.serie||[]).map(([d,v])=>[d,+(v*f).toFixed(4)]),sinSerie:!!p.sinSerie,de:x})})}
  function etiquetas(){
    Object.keys(METAL).forEach(s=>{const k=s==="XAU-G"?"au":"ag";Object.defineProperty(LAB,s,{get:()=>t("mt."+k),configurable:true,enumerable:true});
      INFO[s]=Object.defineProperty(["","funds"],0,{get:()=>t("mt."+k+"N"),enumerable:true});if(!UNI.some(u=>u[0]===s))UNI.unshift([s,s==="XAU-G"?"Oro físico gold ouro":"Plata física silver prata","funds","m"])});
    /* WALMEX.MX se muestra WALMEX; si dos bolsas tienen el mismo (IWDA.AS e IWDA.L) se deja el sufijo */
    const loc2=UNI.map(u=>u[0]).filter(s=>/\.[A-Z]{1,2}$/.test(s)),base=s=>s.replace(/\.[A-Z]{1,2}$/,"");
    loc2.forEach(s=>{if(!LAB[s]&&loc2.filter(x=>base(x)===base(s)).length===1&&!UNI.some(u=>u[0]===base(s)))LAB[s]=base(s)})}

  /* ---------- Carga ---------- */
  function fromQuote(s,f){const e=f[7]>0?{p:f[7],t:f[8],k:f[9]}:null;const p={nombre:INFO[s]?.[0]||s,precio:f[0],prev:f[1]||f[0],t:f[2],d:f[3],max52:f[4],min52:f[5],hs:!!f[6],ext:e,div12:0};
    p.cambio=pct(p.precio,p.prev);p.serie=synth(p);p.sinSerie=true;return p}
  async function cargar(get){
    const [M,C,U]=await Promise.all([get("mercado.json"),get("cotizaciones.json",null),get("universo.json",{l:[]})]);
    UNI=U.l||[];POP=M.populares||Object.keys(M.precios||{});
    UNI.forEach(([s,n,c,k])=>{if(!INFO[s])INFO[s]=[n,c];if(!LAB[s]){if(k==="c")LAB[s]=s.replace(/\d*-USD$/,"");else if(/^[A-Z]+-[A-Z]$/.test(s))LAB[s]=s.replace("-",".")}});
    const d={generado:C?.g||M.generado,fuente:M.fuente,fx:M.fx||{},fuentes:M.fuentes||{},menciones:M.menciones||[],precios:{}};
    if(C?.q){Object.entries(C.q).forEach(([s,f])=>{if(Array.isArray(f)&&f[0]>0)d.precios[s]=fromQuote(s,f)});}
    /* Respaldo: formato viejo de mercado.json (con precios y series adentro) */
    Object.entries(M.precios||{}).forEach(([s,o])=>{if(d.precios[s]&&!o.serie)return;const q=d.precios[s];
      if(!q){const prev=o.precio/(1+(o.cambio||0)/100);d.precios[s]={nombre:o.nombre,precio:o.precio,prev,cambio:o.cambio||0,max52:o.max52,min52:o.min52,div12:o.div12||0,hs:false,d:o.serie?.at(-1)?.[0],t:Date.parse((o.serie?.at(-1)?.[0]||"1970-01-01")+"T21:00:00Z")/1000,ext:null,serie:o.serie,sinSerie:!o.serie};if(o.serie)LOADED.add(s)}
      else if(o.serie&&!LOADED.has(s)){q.serie=patch(q,o.serie);q.sinSerie=false;q.div12=o.div12||0;LOADED.add(s)}});
    Q0=C;D=d;etiquetas();metales();
    /* Se bajan ya las series de lo que se ve al abrir: lo tuyo, lo que sigues, el elegido y VOO (calendario de Inicio). */
    const own=(typeof holdings!=="undefined"?holdings:[]).map(h=>h.s),w=typeof watch!=="undefined"&&Array.isArray(watch)?watch:[];
    await ensure(["VOO",...own,...w,typeof sel!=="undefined"?sel:"NVDA"]);
    return d}
  /* Símbolos para las listas (selects): populares + lo tuyo + lo que sigues. El resto se encuentra en Buscar. */
  function base(){const own=(typeof holdings!=="undefined"?holdings:[]).map(h=>h.s),w=typeof watch!=="undefined"&&Array.isArray(watch)?watch:[];
    return[...new Set([...POP,...own,...w])].filter(s=>D.precios[s])}
  /* Última fecha con datos (para los gráficos): la sesión más reciente entre populares. */
  function end(){let m=0;(POP.length?POP:Object.keys(D.precios)).forEach(s=>{const p=D.precios[s];const v=p?.d?Date.parse(p.d+"T00:00:00Z"):p?.serie?.length?Date.parse(p.serie.at(-1)[0]+"T00:00:00Z"):0;if(v>m)m=v});return m||Date.parse(iso(Date.now())+"T00:00:00Z")}
  return{cargar,us,estado,etiqueta,esHoy,ext,vivo,serie,hora,cuando,refrescar,ensure,load,buscar,ticker,base,end,kind,total:()=>UNI.length||Object.keys(D?.precios||{}).length,tieneSerie:s=>!D.precios[s]?.sinSerie};
})();
window.PyMkt=PyMkt;
