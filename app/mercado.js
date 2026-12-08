"use strict";
/* SEED — mercado grande y UNA sola fuente de verdad para precio, cambio del día y estado del mercado.

   Datos (los arma pipeline/datos.py):
   - data/mercado.json       monedas, fuentes y lista de populares (liviano)
   - data/cotizaciones.json  precio de todo el universo: [precio, cierre anterior, hora, fecha de sesión, máx52, mín52, ¿serie?, ext precio, ext hora, ext tipo]
   - data/universo.json      índice de búsqueda: [símbolo, nombre, categoría, tipo]
   - data/series/<s>.json    historia de 5 años; se baja solo cuando una pantalla la necesita

   Reglas (como en los brókers), iguales en todas las pantallas:
   - precio  = último precio de la sesión normal (en horario: el de ahora; fuera de horario: el cierre oficial)
   - cambio  = % contra el cierre oficial anterior
   - antes de abrir / después del cierre: precio aparte, con su etiqueta, y su % contra el último cierre oficial
   - estado del mercado: uno solo (Abierto · Antes de abrir · Después del cierre · Cerrado), del reloj de Nueva York */
Object.assign(TXT,{
"mk.st.open":["Abierto","Open","Aberto","Ouvert","Offen"],
"mk.st.pre":["Antes de abrir","Pre-market","Pré-mercado","Pré-ouverture","Vorbörslich"],
"mk.st.post":["Después del cierre","After hours","Após o fechamento","Après la clôture","Nachbörslich"],
"mk.st.closed":["Cerrado","Closed","Fechado","Fermé","Geschlossen"],
"mk.st.24h":["Abierto 24 h","Open 24 h","Aberto 24 h","Ouvert 24 h","24 h offen"],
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
  const kind=s=>/-USD$/.test(s)?"24h":/=X$/.test(s)?"fx":"us";
  /* Estado de UN símbolo: cripto 24 h; monedas de lunes a viernes; el resto, el horario de Nueva York. */
  function estado(s,now){const k=kind(s);if(k==="24h")return"24h";if(k==="fx"){const d=ny(now||Date.now()).dow;return d===0||d===6?"closed":"open"}return us(now).k}
  const etiqueta=k=>t("mk.st."+k);

  /* ---------- Precio y cambio del día (único) ---------- */
  const pct=(a,b)=>b?+((a/b-1)*100).toFixed(2):0;
  /* ¿El cambio del día es de hoy o de la última sesión (fin de semana, antes de abrir)? */
  function esHoy(s){const p=D.precios[s];if(!p?.d)return true;if(kind(s)==="24h")return true;return p.d===us().ymd}
  /* Precio fuera de horario: solo si coincide con el estado del mercado de ahora (así nunca hay dos etiquetas distintas). */
  function ext(s,now){const p=D.precios[s],e=p?.ext;if(!e||kind(s)!=="us"||p.live||!(e.p>0)||!(e.t>(p.t||0)))return null;
    const m=us(now);if(m.k==="open")return null;const eDay=ny(e.t*1000).ymd;
    if(m.k==="pre"&&(e.k!=="pre"||eDay!==m.ymd))return null;
    if(m.k!=="pre"&&e.k!=="post")return null;
    return{p:e.p,k:e.k,t:e.t,cambio:pct(e.p,p.precio)}}
  /* En vivo (vivo.js): el cambio se cuenta igual, contra el cierre oficial anterior. */
  function vivo(s,px){const p=D.precios[s];if(!p||!(px>0))return false;if(kind(s)==="us"&&us().k!=="open")return false;/* fuera de horario no toca el precio oficial */p.precio=px;p.cambio=pct(px,p.prev||px);p.live=true;
    const sr=p.serie;if(sr?.length)sr[sr.length-1][1]=px;return true}

  /* ---------- Series (historia) a pedido ---------- */
  function synth(p){const d=p.d||iso(Date.now());let pd=Date.parse(d+"T00:00:00Z")-DAY;while([0,6].includes(new Date(pd).getUTCDay()))pd-=DAY;
    return[[iso(pd),p.prev||p.precio],[d,p.precio]]}
  /* La serie puede venir de ayer: el último punto siempre es el precio de cotizaciones.json. */
  function patch(p,sr){sr=sr.map(x=>[x[0],x[1]]);const d=p.d;if(d&&sr.length){const l=sr.at(-1)[0];if(l===d)sr.at(-1)[1]=p.precio;else if(l<d)sr.push([d,p.precio])}return sr}
  function load(s){if(LOADED.has(s))return Promise.resolve(true);if(PEND.has(s))return PEND.get(s);const p=D.precios[s];if(!p||!p.hs){return Promise.resolve(false)}
    const pr=fetch(fileOf(s),{cache:"no-cache"}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{if(!Array.isArray(j.s)||j.s.length<2)return false;
      p.serie=patch(p,j.s);p.sinSerie=false;if(j.d12!=null)p.div12=j.d12;if(!p.nombre||p.nombre===s)p.nombre=j.n||s;LOADED.add(s);return true}).catch(()=>false).finally(()=>PEND.delete(s));
    PEND.set(s,pr);return pr}
  const ensure=syms=>Promise.all([...new Set(syms)].filter(s=>D.precios[s]).map(load));
  let rt=null;
  function rerender(){clearTimeout(rt);rt=setTimeout(()=>{const a=document.activeElement;
    if(document.querySelector(".sheet-wrap")||!$("impModal")?.hidden||(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))return rerender();
    if(typeof render==="function")render()},120)}
  /* serie(s) nunca falla: si no está bajada, devuelve la de 2 puntos (ayer→hoy) y la pide; al llegar, se vuelve a dibujar. */
  function serie(s){const p=D.precios[s];if(!p)return[];if(p.sinSerie&&p.hs&&!LOADED.has(s)&&!WANT.has(s)){WANT.add(s);load(s).then(ok=>{WANT.delete(s);if(ok)rerender()})}return p.serie}

  /* ---------- Buscador ---------- */
  const N=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ\s.\-&,']/g,"");
  function buscar(q,max=40){const qq=N(q);if(!qq)return[];const up=q.trim().toUpperCase(),out=[];
    UNI.forEach((u,i)=>{const s=u[0];if(!D.precios[s])return;const ls=N(s),ll=N(lab(s)),nn=N(nm(s)),un=N(u[1]);let sc=-1;
      if(s===up||lab(s)===up)sc=0;else if(ls.startsWith(qq)||ll.startsWith(qq))sc=1;else if(nn.startsWith(qq)||un.startsWith(qq))sc=2;
      else if(String(nm(s)+" "+u[1]).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").split(/[\s.,&'()-]+/).some(w=>N(w).startsWith(qq)))sc=3;else if(nn.includes(qq)||un.includes(qq)||ls.includes(qq))sc=4;
      if(sc>=0)out.push([sc,POP.includes(s)?0:1,i,s])});
    out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);return out.slice(0,max).map(x=>x[3])}
  /* Para importar: "compré 3 HD" → HD si existe en el universo (solo acciones y fondos, no monedas). */
  const NO_TICKER=new Set(["USD","COP","MXN","BRL","EUR","ARS","CLP","PEN","GBP","CAD","JPY","ETF","CDT","OK","YO","MI","EL","LA","DE","EN","UN"]);
  function ticker(w){if(!w||w.length<2||NO_TICKER.has(w))return null;const s=w.replace(".","-");return UNI.some(u=>u[0]===s&&u[3]!=="c"&&u[3]!=="i")&&D.precios[s]?s:null}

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
    Q0=C;D=d;
    /* Se bajan ya las series de lo que se ve al abrir: lo tuyo, lo que sigues, el elegido y VOO (calendario de Inicio). */
    const own=(typeof holdings!=="undefined"?holdings:[]).map(h=>h.s),w=typeof watch!=="undefined"&&Array.isArray(watch)?watch:[];
    await ensure(["VOO",...own,...w,typeof sel!=="undefined"?sel:"NVDA"]);
    return d}
  /* Símbolos para las listas (selects): populares + lo tuyo + lo que sigues. El resto se encuentra en Buscar. */
  function base(){const own=(typeof holdings!=="undefined"?holdings:[]).map(h=>h.s),w=typeof watch!=="undefined"&&Array.isArray(watch)?watch:[];
    return[...new Set([...POP,...own,...w])].filter(s=>D.precios[s])}
  /* Última fecha con datos (para los gráficos): la sesión más reciente entre populares. */
  function end(){let m=0;(POP.length?POP:Object.keys(D.precios)).forEach(s=>{const p=D.precios[s];const v=p?.d?Date.parse(p.d+"T00:00:00Z"):p?.serie?.length?Date.parse(p.serie.at(-1)[0]+"T00:00:00Z"):0;if(v>m)m=v});return m||Date.parse(iso(Date.now())+"T00:00:00Z")}
  return{cargar,us,estado,etiqueta,esHoy,ext,vivo,serie,ensure,load,buscar,ticker,base,end,kind,total:()=>UNI.length||Object.keys(D?.precios||{}).length,tieneSerie:s=>!D.precios[s]?.sinSerie};
})();
window.PyMkt=PyMkt;
