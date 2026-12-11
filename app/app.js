"use strict";
const IS_SHOT=/[?&]shot=/.test(location.search);
const todayISO=()=>(IS_SHOT&&END?new Date(END):new Date()).toLocaleDateString("sv-SE");
const HAS_VOICE=!!(window.SpeechRecognition||window.webkitSpeechRecognition); /* iPhone/Safari: no hay dictado en la web */
if(!HAS_VOICE)document.documentElement.classList.add("no-voice"); /* modo captura, visible para todos los módulos */
if(/[?&]shot=/.test(location.search)){addEventListener("error",e=>{const d=document.createElement("pre");d.style.cssText="position:fixed;bottom:0;left:0;right:0;z-index:99;background:#b00;color:#fff;font:12px monospace;padding:8px;white-space:pre-wrap";d.textContent="ERROR: "+e.message+" @"+e.lineno+":"+e.colno;document.body.append(d)});addEventListener("unhandledrejection",e=>{const d=document.createElement("pre");d.style.cssText="position:fixed;bottom:0;left:0;right:0;z-index:99;background:#b00;color:#fff;font:12px monospace;padding:8px;white-space:pre-wrap";d.textContent="ERROR: "+(e.reason&&(e.reason.message+" | "+e.reason.stack)||e.reason);document.body.append(d)})}
/* Seed — app web instalable. Todo lo del usuario se guarda en este aparato (localStorage). */
const $=id=>document.getElementById(id);
const el=(t,a={},txt)=>{const e=document.createElement(t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
const NS="http://www.w3.org/2000/svg";
const sv=(t,a={})=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const svt=(a,txt)=>{const e=sv("text",a);e.textContent=txt;return e};
const store={get(k,d=null){try{const v=localStorage.getItem("py."+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("py."+k,JSON.stringify(v));if(k!=="lastSync")window.PyCuenta?.changed()}catch(e){}},del(k){try{localStorage.removeItem("py."+k)}catch(e){}}};

/* ---------- Idioma ---------- */
const LCODES=LANGS.map(l=>l[0]);
const LOCALE={es:"es",en:"en",pt:"pt-BR",fr:"fr",de:"de"};
const GDELT_LANG={es:"Spanish",en:"English",pt:"Portuguese",fr:"French",de:"German"};
/* ?lang=xx (los enlaces de conoce/ y conoce/en/) solo elige el idioma si la persona aún no escogió uno */
const QLANG=(new URLSearchParams(location.search).get("lang")||"").slice(0,2);
let LANG=store.get("lang")||(LCODES.includes(QLANG)?QLANG:null)||(LCODES.includes(navigator.language.slice(0,2))?navigator.language.slice(0,2):"en");
const t=(k,v={})=>{const row=TXT[k];let s=row?row[LCODES.indexOf(LANG)]||row[1]:k;for(const x in v)s=s.split("{"+x+"}").join(v[x]);return s};/* todas las apariciones: "{d}" puede salir dos veces */
function applyI18n(){document.documentElement.lang=LANG;if(typeof PyGlos!=="undefined")PyGlos.label();
  document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));
  /* Ejemplos en los campos con «Ej.:» delante, para que no parezcan valores ya escritos (prueba con 5 personas) */
  document.querySelectorAll("[data-eg]").forEach(e=>{const v=e.dataset.eg,n=+v;e.placeholder=t("ph.eg",{x:v&&!isNaN(n)?n.toLocaleString(loc()):v})});
  document.querySelectorAll("[data-tp]").forEach(e=>{e.placeholder=t(e.dataset.tp);if(!e.labels?.length&&(!e.hasAttribute("aria-label")||e.dataset.tpl))e.setAttribute("aria-label",e.dataset.tpl=e.placeholder)});try{const m=document.getElementById("bMoneyL");if(m)m.textContent=t("imp.orMoney",{c:CUR})}catch(e){}}

/* ---------- Formatos ---------- */
const loc=()=>LOCALE[LANG];
const fix=(v,d=2)=>v.toLocaleString(loc(),{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:"always"});
const pctf=v=>(v>0?"+":v<0?"−":"")+Math.abs(v).toLocaleString(loc(),{minimumFractionDigits:1,maximumFractionDigits:1})+" %";
const T=d=>Date.parse(d+"T00:00:00Z");
const fT=(ms,o)=>new Date(ms).toLocaleDateString(loc(),Object.assign({timeZone:"UTC"},o));
const fD=(s,o={day:"numeric",month:"short"})=>fT(T(s),o);
const NODEC=["COP","CLP","JPY","ARS"];
const CUR_REG={CO:"COP",MX:"MXN",BR:"BRL",AR:"ARS",CL:"CLP",PE:"PEN",GB:"GBP",CA:"CAD",JP:"JPY",ES:"EUR",FR:"EUR",DE:"EUR",IT:"EUR",PT:"EUR",NL:"EUR",BE:"EUR",AT:"EUR",IE:"EUR",FI:"EUR"};
let CUR=store.get("cur")||CUR_REG[(navigator.languages||[navigator.language]).map(l=>(l||"").split("-")[1]).find(Boolean)?.toUpperCase()]||"USD";
const money=(v,c=CUR)=>new Intl.NumberFormat(loc(),{style:"currency",currency:c,maximumFractionDigits:NODEC.includes(c)?0:2,minimumFractionDigits:NODEC.includes(c)?0:2,useGrouping:"always"}).format(v);
const usd=v=>money(v,"USD");
const short=v=>{const a=Math.abs(v);return a>=1e9?fix(v/1e9,1)+" B":a>=1e6?fix(v/1e6,1)+" M":a>=1e3?fix(v/1e3,a>=1e4?0:1)+" k":fix(v,0)};
const chg=v=>el("span",{class:"chg "+(v>=0?"up":"dn")},pctf(v));
const toast=(m,undo)=>{const e=$("toast");e.textContent=m;if(undo){const b=document.createElement("button");b.type="button";b.className="t-undo";b.textContent=t("t.undo");b.onclick=()=>{e.hidden=true;undo()};e.append(" ",b)}e.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>e.hidden=true,undo?5000:2400)};
const confirmBtn=(b,fn)=>{if(b.dataset.sure!=="1"){b.dataset.sure="1";const old=b.textContent;b.textContent=t("mkt.sure");setTimeout(()=>{b.dataset.sure="";b.textContent=old},3000);return}b.dataset.sure="";applyI18n();fn()};
const PAL=["--p0","--p1","--p2","--p3","--p4","--p5","--p6","--p7"];

/* ---------- Activos ---------- */
const INFO={VOO:["Vanguard S&P 500","funds"],QQQ:["Invesco QQQ (Nasdaq 100)","funds"],VT:["Vanguard Total World","funds"],SCHD:["Schwab US Dividend","funds"],GLD:["SPDR Gold","funds"],"^VIX":["VIX","funds"],"BZ=F":["Brent","funds"],
  ANT:["Anthropic","ai"],NVDA:["Nvidia","ai"],AMD:["AMD","ai"],AVGO:["Broadcom","ai"],TSM:["TSMC","ai"],ASML:["ASML","ai"],PLTR:["Palantir","ai"],
  GOOGL:["Alphabet","tech"],GOOG:["Alphabet (C)","tech"],META:["Meta Platforms","tech"],AAPL:["Apple","tech"],MSFT:["Microsoft","tech"],AMZN:["Amazon","tech"],TSLA:["Tesla","tech"],NFLX:["Netflix","tech"],
  JPM:["JPMorgan","fin"],V:["Visa","fin"],KO:["Coca-Cola","fin"],MELI:["MercadoLibre","latam"],NU:["Nu Holdings","latam"],EC:["Ecopetrol","latam"],CIB:["Bancolombia","latam"],
  "BTC-USD":["Bitcoin","crypto"],"ETH-USD":["Ethereum","crypto"],"SOL-USD":["Solana","crypto"],
  SPY:["SPDR S&P 500","funds"],IVV:["iShares Core S&P 500","funds"],VTI:["Vanguard Total Stock Market","funds"],VEA:["Vanguard Developed Markets","funds"],VWO:["Vanguard Emerging Markets","funds"],IWM:["iShares Russell 2000","funds"],DIA:["SPDR Dow Jones","funds"],ARKK:["ARK Innovation","funds"],IBIT:["iShares Bitcoin Trust","funds"],
  ORCL:["Oracle","tech"],CRM:["Salesforce","tech"],ADBE:["Adobe","tech"],INTC:["Intel","ai"],UBER:["Uber","tech"],ABNB:["Airbnb","tech"],SHOP:["Shopify","tech"],SPOT:["Spotify","tech"],PYPL:["PayPal","tech"],BABA:["Alibaba","tech"],COIN:["Coinbase","crypto"],HOOD:["Robinhood","fin"],MSTR:["Strategy (MicroStrategy)","crypto"],
  "BRK-B":["Berkshire Hathaway","fin"],MA:["Mastercard","fin"],BAC:["Bank of America","fin"],GS:["Goldman Sachs","fin"],
  WMT:["Walmart","fin"],COST:["Costco","fin"],MCD:["McDonald’s","fin"],PEP:["PepsiCo","fin"],PG:["Procter & Gamble","fin"],JNJ:["Johnson & Johnson","fin"],LLY:["Eli Lilly","fin"],UNH:["UnitedHealth","fin"],DIS:["Disney","fin"],NKE:["Nike","fin"],SBUX:["Starbucks","fin"],BA:["Boeing","fin"],XOM:["ExxonMobil","fin"],CVX:["Chevron","fin"],
  PBR:["Petrobras","latam"],VALE:["Vale","latam"],ITUB:["Itaú Unibanco","latam"],GGAL:["Grupo Galicia","latam"],YPF:["YPF","latam"],
  "XRP-USD":["XRP","crypto"],"DOGE-USD":["Dogecoin","crypto"],"ADA-USD":["Cardano","crypto"],"BNB-USD":["BNB","crypto"]};
const LAB={"^VIX":"VIX","BZ=F":"Brent","BTC-USD":"BTC","ETH-USD":"ETH","SOL-USD":"SOL","XRP-USD":"XRP","DOGE-USD":"DOGE","ADA-USD":"ADA","BNB-USD":"BNB","BRK-B":"BRK.B"};
let D,NEWS,AN,BR,EV,ALL=[],END=0,EV_RAW=[];
/* Fechas de dividendos (pipeline/armar.py): vienen sin textos y para todo el mercado; solo se muestran las de lo que
   tienes, con el título y la explicación armados en los 5 idiomas. Las que no están confirmadas van como "estimada". */
function divEv(e){if(!e.div||e.t)return e;const LS=["es","en","pt","fr","de"],L=lab(e.sym),fr=e.div.fr,t0={},d0={};
  LS.forEach((g,i)=>{const pick=k=>(TXT[k]||[])[i]||(TXT[k]||[])[1]||"",m="US$ "+Number(e.div.m).toLocaleString(LOCALE[g],{minimumFractionDigits:2,maximumFractionDigits:4});
    t0[g]=pick("dv.t").replace("{s}",L);
    d0[g]=[pick(e.div.est?"dv.est":"dv.real").replace("{s}",L),pick(e.div.est?"dv.mEst":"dv.m").replace("{m}",m)+(fr?" "+pick("dv.fr."+fr):""),pick("dv.how")].join(" ")});
  return Object.assign(e,{t:t0,d:d0})}
function evSync(){if(!Array.isArray(EV_RAW)||!D)return;const own=new Set(ownSyms());EV=EV_RAW.filter(e=>!e.div||own.has(e.sym)).map(divEv)}
const lab=s=>LAB[s]||s;
const nm=s=>(INFO[s]||[D?.precios[s]?.nombre||s])[0];
const unitOf=s=>s==="^VIX"?"pts":"USD";
const fmtPx=(s,v)=>v>=10000?Math.round(v).toLocaleString(loc()):fix(v,v<1?4:2);
const serie=s=>PyMkt.serie(s); /* mercado.js: baja la historia a pedido y nunca falla */
const fxNow=()=>CUR==="USD"?1:(D.fx[CUR]?.precio||1);
function valAt(sr,date){const tt=typeof date==="number"?date:T(date);if(tt<=T(sr[0][0]))return sr[0][1];let lo=0,hi=sr.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(T(sr[m][0])<=tt)lo=m;else hi=m-1}return sr[lo][1]}
const fxAt=d=>CUR==="USD"||!D.fx[CUR]?1:valAt(D.fx[CUR].serie,d);

/* ---------- Estado del usuario ---------- */
let premium=store.get("premium",false);
let targets=store.get("targets",{}),alerts=store.get("alerts",{});
/* Lo que tienes: {id, s, q (unidades), px (precio promedio USD o null), d, acct, fx}. Ahorro: {id, name, amt, cur, rate, acct} */
let holdings=store.get("holdings");
if(!holdings){holdings=(store.get("buys",[])||[]).map(b=>({id:Math.random().toString(36).slice(2,9),s:b.s,q:b.u/b.px,px:b.px,d:b.d,acct:"",fx:b.fx||1}));store.set("holdings",holdings)}
let cash=store.get("cash",[]);
/* Defensa ante datos dañados (respaldo viejo, edición manual): siempre listas de objetos con número válido. */
if(!Array.isArray(holdings))holdings=[];holdings=holdings.filter(h=>h&&typeof h.s==="string"&&Number.isFinite(+h.q)&&+h.q>0);
if(!Array.isArray(cash))cash=[];cash=cash.filter(c=>c&&Number.isFinite(+c.amt));
/* Al guardar se bajan las series de lo nuevo: traen los dividendos (div12), así lo importado por CSV o anotado a mano
   tiene los mismos datos que lo que ya estaba al abrir la app. */
const saveHoldings=()=>{store.set("holdings",holdings);store.set("holdT",Date.now());store.set("cash",cash);window.PySocial?.changed();
  const need=[...new Set(holdings.map(h=>h.s))].filter(s=>D?.precios?.[s]?.sinSerie&&D.precios[s].hs);
  if(need.length&&window.PyMkt?.ensure)PyMkt.ensure(need).then(()=>{if(VIEW==="portfolio"&&!document.querySelector(".sheet-wrap"))rPortfolio()})};
/* Historial de movimientos (compras, ventas, importaciones): solo para que la persona vea qué anotó y cuándo. */
const logMove=o=>{const mv=store.get("moves",[]);mv.unshift({...o,d:o.d||todayISO()});store.set("moves",mv.slice(0,300))};
const hasAny=()=>holdings.length||cash.length;
let custom=store.get("profiles",[]),follows=store.get("follows",["mine","thermo"]);
const PRESETS=[
  {id:"mine",k:"pf.mine",syms:()=>{const s=[...new Set(holdings.map(b=>b.s))];return s.length?s:["VOO","NVDA","GOOGL","ANT"]}},
  {id:"thermo",k:"pf.thermo",syms:()=>["VOO","QQQ","^VIX","GLD","BZ=F","BTC-USD"]},
  {id:"bigtech",k:"pf.bigtech",syms:()=>["AAPL","MSFT","GOOGL","AMZN","META","NVDA","TSLA","NFLX"]},
  {id:"ai",k:"pf.ai",syms:()=>["NVDA","AMD","AVGO","TSM","ASML","INTC","ANT","PLTR"]},
  {id:"funds",k:"pf.funds",syms:()=>["VOO","SPY","IVV","VTI","QQQ","VT","VEA","VWO","IWM","DIA","SCHD","ARKK","IBIT","GLD"]},
  {id:"tech",k:"cat.tech",syms:()=>["NFLX","ORCL","CRM","ADBE","UBER","ABNB","SHOP","SPOT","PYPL","BABA","HOOD"]},
  {id:"fin",k:"cat.fin",syms:()=>["BRK-B","JPM","V","MA","BAC","GS","KO","PEP","WMT","COST","MCD","PG","JNJ","LLY","UNH","DIS","NKE","SBUX","BA","XOM","CVX"]},
  {id:"latam",k:"pf.latam",syms:()=>["MELI","NU","EC","CIB","PBR","VALE","ITUB","GGAL","YPF"]},
  {id:"crypto",k:"pf.crypto",syms:()=>["BTC-USD","ETH-USD","SOL-USD","XRP-USD","BNB-USD","DOGE-USD","ADA-USD","IBIT","COIN","MSTR"]}
];
let profId=store.get("prof","mine");
const profiles=()=>[...PRESETS.map(p=>({id:p.id,name:t(p.k),syms:p.syms()})),...custom.map(c=>({id:c.id,name:c.name,syms:c.syms,mine:true}))];
const prof=()=>profiles().find(p=>p.id===profId)||profiles()[0];
const psyms=()=>[...new Set([sel,...mySyms()])].filter(s=>D.precios[s]);
const colorOf=s=>`var(${PAL[Math.max(0,psyms().indexOf(s))%PAL.length]})`;
/* Lo que se sigue: solo lo que la persona eligió. Quien llega nuevo empieza sin nada marcado (antes venían NVDA y GOOGL
   y llenaban Noticias y Tu análisis de empresas que no tenía); a quien ya usaba la app se le dejan las de antes. */
let watch=store.get("watch");if(!Array.isArray(watch)){watch=[...new Set([...(custom||[]).flatMap(c=>c.syms),...(store.get("onboarded")?["VOO","NVDA","GOOGL","AAPL"]:[])])];store.set("watch",watch)}
const ownSyms=()=>[...new Set(holdings.map(b=>b.s))].filter(s=>D.precios[s]);
const mySyms=()=>[...new Set([...ownSyms(),...watch])].filter(s=>D.precios[s]);
const isWatched=s=>watch.includes(s);
function toggleWatch(s,on=!isWatched(s)){watch=watch.filter(x=>x!==s);if(on)watch.unshift(s);store.set("watch",watch);PyMedir.ev(on?"seguir":"dejar",s);PyAvisos.cambio();toast(on?t("co.followed",{s:lab(s)}):t("co.unfollowed",{s:lab(s)}))}

/* ---------- Tema ---------- */
function applyTheme(){const th=store.get("theme","system");if(th==="system")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",th)}
applyTheme();
$("themeBtn").addEventListener("click",()=>{const cur=document.documentElement.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");store.set("theme",cur==="dark"?"light":"dark");applyTheme();render()});

/* ---------- Gráfico genérico ---------- */
/* Marcas "redondas" del eje Y (1, 2 o 5 × 10^n) dentro de [lo, hi]; tickLbl quita los ",00" que sobran en una marca redonda. */
function niceTicks(lo,hi,n=5){const span=hi-lo;if(!(span>0))return[lo];const p=Math.pow(10,Math.floor(Math.log10(span/n)));
  const mk=st=>{const out=[];for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+st*1e-9;v+=st)out.push(+(Math.round(v/st)*st).toPrecision(12));return out};
  /* el paso 1-2-5 que deja un número de marcas más cercano a n (si empatan, el de menos marcas) */
  return[.5,1,2,5,10,20].map(k=>mk(k*p)).filter(o=>o.length>1).sort((a,b)=>Math.abs(a.length-n)-Math.abs(b.length-n)||a.length-b.length)[0]||[lo]}
const tickLbl=s=>String(s).replace(/[.,]0{1,2}(?=\D*$)/,"");
function chart(svgId,boxId,tipId,cfg){
  const svg=$(svgId),box=$(boxId),tip=$(tipId);const W=Math.max(280,box.clientWidth),H=cfg.h||(W<520?220:290),m={l:8,r:72,t:14,b:26};
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.innerHTML="";tip.hidden=true;if(cfg.label)svg.setAttribute("aria-label",cfg.label);svg.setAttribute("role",(cfg.dots||[]).length?"group":"img");
  const lines=cfg.lines.filter(l=>l.pts.length);
  if(!lines.length){svg.append(svt({x:W/2,y:H/2,"text-anchor":"middle",fill:"var(--muted)","font-size":"13"},t("mkt.nodata")));svg.onpointermove=null;return}
  const xs=lines.flatMap(l=>[l.pts[0][0],l.pts.at(-1)[0]]),x0=Math.min(...xs),x1=Math.max(...xs);
  const ys=lines.flatMap(l=>l.pts.map(p=>p[1]));(cfg.refs||[]).forEach(r=>ys.push(r.v));if(cfg.zero)ys.push(0);
  let y0=Math.min(...ys),y1=Math.max(...ys);const pd=(y1-y0||Math.abs(y1)*.05||1)*.08;y0-=pd;y1+=pd;if(cfg.floor0&&y0<0)y0=0;
  const X=v=>m.l+(W-m.l-m.r)*(x1===x0?.5:(v-x0)/(x1-x0)),Y=v=>m.t+(H-m.t-m.b)*(1-(v-y0)/(y1-y0));
  svg.append(sv("line",{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,stroke:"var(--line)"}));
  {let ly=null;niceTicks(y0,y1).forEach(v=>{const y=Y(v);if(y<H-m.b-1)svg.append(sv("line",{x1:m.l,x2:W-m.r,y1:y,y2:y,stroke:"var(--line)","stroke-dasharray":"2 4"}));
    const lb=tickLbl(cfg.yfmt(v));if(lb!==ly)svg.append(svt({x:W-m.r+6,y:y+4,"font-size":"11",fill:"var(--faint)","font-family":"Seed Grotesca, system-ui, sans-serif"},lb));ly=lb})}
  const nt=W<520?3:5,seen=new Set();
  for(let k=0;k<nt;k++){const v=x1===x0?x0:x0+(x1-x0)*k/(nt-1),s=cfg.xfmt(v,x1-x0);if(seen.has(s))continue;seen.add(s);
    svg.append(svt({x:X(v),y:H-6,"text-anchor":k===0?"start":k===nt-1?"end":"middle","font-size":"11",fill:"var(--faint)"},s))}
  if(cfg.zero)svg.append(sv("line",{x1:m.l,x2:W-m.r,y1:Y(0),y2:Y(0),stroke:"var(--muted)"}));
  (cfg.refs||[]).forEach(r=>{const y=Y(r.v);svg.append(sv("line",{x1:m.l,x2:W-m.r,y1:y,y2:y,stroke:r.c,"stroke-dasharray":"5 4","stroke-width":"1.2"}),svt({x:m.l+4,y:y-5,"font-size":"11","font-weight":"600",fill:r.c},r.label))});
  {let lastX=-99;(cfg.marks||[]).forEach(mk=>{const v=T(mk.d);if(v<x0||v>x1)return;const x=X(v),hw=mk.l.length*2.9+4,tx=Math.min(W-m.r-hw,Math.max(m.l+hw,x));if(tx-hw<lastX)return;lastX=tx+hw+4;
    svg.append(sv("line",{x1:x,x2:x,y1:m.t+14,y2:H-m.b,stroke:"var(--faint)","stroke-dasharray":"2 3"}),svt({x:tx,y:m.t+8,"text-anchor":"middle","font-size":"10",fill:"var(--muted)"},mk.l))})}
  const defs=sv("defs");svg.append(defs);
  lines.forEach((l,li)=>{const P=l.pts.map(p=>[X(p[0]),Y(p[1])]),d="M"+P.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L");
    if(l.area){const id="g"+svgId+li,g=sv("linearGradient",{id,x1:"0",x2:"0",y1:"0",y2:"1"});g.append(sv("stop",{offset:"0","stop-color":l.c,"stop-opacity":".22"}),sv("stop",{offset:"1","stop-color":l.c,"stop-opacity":"0"}));defs.append(g);
      svg.append(sv("path",{d:d+`L${P.at(-1)[0]},${H-m.b}L${P[0][0]},${H-m.b}Z`,fill:`url(#${id})`,class:cfg.anim?"area-in":""}))}
    const ln=sv("path",{d,fill:"none",stroke:l.c,"stroke-width":l.w||2,"stroke-dasharray":l.dash||"none","stroke-linejoin":"round"});svg.append(ln);if(cfg.anim&&!l.dash&&!RM.matches){try{ln.style.setProperty("--len",ln.getTotalLength());ln.classList.add("draw")}catch(e){}}
    if(l.end){const e=P.at(-1);if(l.end==="pill"){svg.append(sv("circle",{cx:e[0],cy:e[1],r:4,fill:l.c}),sv("rect",{x:W-m.r+2,y:e[1]-9,width:m.r-4,height:18,rx:4,fill:l.c}),svt({x:W-m.r+6,y:e[1]+4,"font-size":"11","font-weight":"600",fill:"#fff","font-family":"Seed Grotesca, system-ui, sans-serif"},cfg.yfmt(l.pts.at(-1)[1])))}
      else svg.append(svt({x:W-m.r+6,y:e[1]+4,"font-size":"11","font-weight":"700",fill:l.c,"font-family":"Seed Grotesca, system-ui, sans-serif"},l.end))}});
  const g=sv("g",{opacity:"0"}),vl=sv("line",{y1:m.t,y2:H-m.b,stroke:"var(--faint)","stroke-dasharray":"3 3"});g.append(vl);svg.append(g);
  (cfg.dots||[]).forEach(dt=>{if(dt.x<x0||dt.x>x1)return;const b=sv("g",{class:"c-dot",role:"button",tabindex:"0","aria-label":dt.label||""});
    b.append(sv("circle",{cx:X(dt.x),cy:Y(dt.y),r:11,fill:"transparent"}),sv("circle",{cx:X(dt.x),cy:Y(dt.y),r:5.5,fill:"var(--red,#ff3b30)",stroke:"var(--surface)","stroke-width":"2"}));
    b.addEventListener("click",e=>{e.stopPropagation();dt.on()});b.addEventListener("keydown",e=>{if(e.key==="Enter")dt.on()});svg.append(b)});
  const near=(pts,x)=>{let lo=0,hi=pts.length-1;while(hi-lo>1){const md=(lo+hi)>>1;if(pts[md][0]<x)lo=md;else hi=md}return Math.abs(pts[lo][0]-x)<=Math.abs(pts[hi][0]-x)?pts[lo]:pts[hi]};
  const move=e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width,xv=x0+(px-m.l)/(W-m.l-m.r)*(x1-x0),main=near(lines[0].pts,xv),xx=X(main[0]);
    g.setAttribute("opacity","1");vl.setAttribute("x1",xx);vl.setAttribute("x2",xx);g.querySelectorAll("circle").forEach(c=>c.remove());tip.hidden=false;tip.innerHTML="";
    const hd=el("div",{class:"r"});hd.append(el("span",{style:"opacity:.7"},cfg.tipx(main[0])));tip.append(hd);
    lines.map(l=>{const p=near(l.pts,main[0]);return cfg.strict&&Math.abs(p[0]-main[0])>8*864e5?null:{l,p}}).filter(Boolean).sort((a,b)=>b.p[1]-a.p[1]).forEach(({l,p})=>{
      g.append(sv("circle",{cx:X(p[0]),cy:Y(p[1]),r:4,fill:l.c,stroke:"var(--surface)","stroke-width":"2"}));
      const d=el("div",{class:"r"}),a=el("span");if(lines.length>1)a.append(el("i",{style:`background:${l.c}`}));a.append(document.createTextNode(l.name||""));d.append(a,el("span",{},cfg.tipy(l,p)));tip.append(d)});
    const sx=xx*r.width/W,tw=tip.offsetWidth;tip.style.left=Math.min(r.width-tw-4,Math.max(4,sx-tw/2))+"px"};
  svg.onpointermove=move;svg.onpointerdown=move;svg.onpointerleave=()=>{g.setAttribute("opacity","0");tip.hidden=true};
}
const timeFmt=(v,span)=>fT(v,span>8*365*864e5?{year:"numeric"}:span>400*864e5?{month:"short",year:"2-digit"}:{day:"numeric",month:"short"});
const timeTip=v=>fT(v,{day:"numeric",month:"short",year:"numeric"});

/* Íconos de línea fina (reemplazan los emojis) */
const ICON={
 camera:'<svg viewBox="0 0 24 24" class="ico"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
 mic:'<svg viewBox="0 0 24 24" class="ico"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
 keys:'<svg viewBox="0 0 24 24" class="ico"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h1M11 10h1M15 10h1M7 14h10"/></svg>',
 link:'<svg viewBox="0 0 24 24" class="ico"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
 bulb:'<svg viewBox="0 0 24 24" class="ico"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/></svg>',
 bell:'<svg viewBox="0 0 24 24" class="ico"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/></svg>',
 table:'<svg viewBox="0 0 24 24" class="ico"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/></svg>'};
const icoEl=(n,txt)=>{const s=el("span",{class:"ico-wrap"});s.innerHTML=ICON[n];if(txt)s.append(document.createTextNode(" "+txt));return s};
/* Ojo para ocultar montos (para abrir la app en público) */
const EYE_ON='<svg viewBox="0 0 24 24" class="ico"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 EYE_OFF='<svg viewBox="0 0 24 24" class="ico"><path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.5 9.5 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
function eyeBtn(){const b=el("button",{class:"eye",type:"button"});const set=()=>{const h=document.documentElement.classList.contains("hide-money");b.innerHTML=h?EYE_OFF:EYE_ON;b.setAttribute("aria-label",t(h?"money.show":"money.hide"));b.title=b.getAttribute("aria-label")};
  b.onclick=e=>{e.stopPropagation();setHide(!document.documentElement.classList.contains("hide-money"))};b.addEventListener("sync",set);set();return b}
document.documentElement.classList.toggle("hide-money",!!store.get("hide",false));
function setHide(h){document.documentElement.classList.toggle("hide-money",h);store.set("hide",h);document.querySelectorAll(".eye").forEach(x=>x.dispatchEvent(new Event("sync")));const c=document.getElementById("setHide");if(c)c.checked=h}
/* ---------- Ventana emergente (hoja) y animaciones ---------- */
const RM=matchMedia("(prefers-reduced-motion: reduce)");
function sheet(build){const w=el("div",{class:"sheet-wrap"}),s=el("div",{class:"sheet",role:"dialog","aria-modal":"true"}),back=document.activeElement,sh=document.querySelector(".shell");if(sh)sh.inert=true;
  const x=el("button",{class:"ob x",type:"button","aria-label":t("ad.close")},"✕");s.append(el("div",{class:"grab"}),x);
  /* Atrás (celular) cierra la hoja: se agrega una entrada al historial con la misma dirección */
  const sid=sheet.n=(sheet.n||0)+1;let byPop=false;try{history.pushState(Object.assign({},history.state,{sheet:sid}),"")}catch(e){}
  const pop=e=>{if(!(e.state?.sheet>=sid)){byPop=true;close()}};addEventListener("popstate",pop);
  let closed=false;const close=()=>{if(closed)return;closed=true;removeEventListener("popstate",pop);if(!byPop)setTimeout(()=>{if(history.state?.sheet===sid&&!goMode.busy)history.back()},0);w.classList.remove("open");removeEventListener("keydown",esc);removeEventListener("hashchange",close);if(sh&&![...document.querySelectorAll(".sheet-wrap.open")].some(z=>z!==w)&&!document.querySelector(".st-ov"))sh.inert=false;if(back?.isConnected)back.focus?.({preventScroll:true});setTimeout(()=>{w.remove();if(!document.querySelector(".sheet-wrap"))document.documentElement.classList.remove("sheet-open")},RM.matches?0:480)};
  const esc=e=>{if(e.key==="Escape"&&[...document.querySelectorAll(".sheet-wrap")].at(-1)===w)close()};addEventListener("keydown",esc);setTimeout(()=>addEventListener("hashchange",close),0);w.onclick=e=>{if(e.target===w)close()};x.onclick=close;
  build(s,close);if(typeof PyVentanas!=="undefined")PyVentanas.lay(s);{const h=s.querySelector("h2");if(h){h.id||="sh"+Date.now();s.setAttribute("aria-labelledby",h.id)}}w.append(s);document.body.append(w);document.documentElement.classList.add("sheet-open");requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add("open")));
  let y0=null;s.addEventListener("touchstart",e=>{y0=s.scrollTop<=0?e.touches[0].clientY:null},{passive:true});
  s.addEventListener("touchmove",e=>{if(y0==null)return;const dy=e.touches[0].clientY-y0;if(dy>0){s.style.transition="none";s.style.transform=`translateY(${dy}px)`}},{passive:true});
  s.addEventListener("touchend",e=>{if(y0==null)return;const dy=e.changedTouches[0].clientY-y0;s.style.transition="";s.style.transform="";y0=null;if(dy>110)close()});
  setTimeout(()=>x.focus(),60);return close}
/* El dinero aparece pasando de símbolos matemáticos a la cifra real (solo la primera vez y al entrar a una vista) */
const SYMS="0123456789",noAnim=()=>RM.matches||window.LIVE_TICK||document.documentElement.classList.contains("noanim");let ROUTE_T=0;
function scramble(node,final,d=950){if(noAnim()){node.textContent=final;return}const ch=[...final],dg=ch.map((c,i)=>/\d/.test(c)?i:-1).filter(i=>i>=0),n=dg.length||1,t0=performance.now(),tok=node._scr=Symbol();
  const cur=ch.map(c=>/\d/.test(c)?SYMS[Math.random()*SYMS.length|0]:c);let sw=0;node.classList.add("scr");
  const step=now=>{if(node._scr!==tok)return;const e=now-t0,swap=now-sw>70;if(swap)sw=now;node.textContent="";
    ch.forEach((c,i)=>{const k=dg.indexOf(i);if(k<0||e>=180+(d-180)*(k+1)/n)node.append(c);else{if(swap)cur[i]=SYMS[Math.random()*SYMS.length|0];const sp=document.createElement("span");sp.className="sx";sp.textContent=cur[i];node.append(sp)}});
    if(e<d)requestAnimationFrame(step);else{node.textContent=final;node.classList.remove("scr")}};requestAnimationFrame(step)}
function rollIn(box){if(performance.now()-ROUTE_T>1500)return;box.querySelectorAll("[data-roll]").forEach(n=>scramble(n,n.textContent))}
function countUp(node,to,fmt,key){countUp.p=countUp.p||{};if(noAnim()){node.textContent=fmt(to);countUp.p[key]=to;return}if(!key||countUp.p[key]==null||performance.now()-ROUTE_T<400){countUp.p[key]=to;node.dataset.v=to;scramble(node,fmt(to));return}const from=countUp.p[key];node._scr=null;node.classList.remove("scr");countUp.p[key]=to;const t0=performance.now(),d=750;node.dataset.v=to;
  const step=now=>{const k=Math.min(1,(now-t0)/d),e=1-Math.pow(1-k,3);node.textContent=fmt(from+(to-from)*e);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
const miniSpark=(s,w=300,h=70)=>{const sr=serie(s).slice(-66),ys=sr.map(q=>q[1]),mn=Math.min(...ys),mx=Math.max(...ys),r=mx-mn||1,up=sr.at(-1)[1]>=sr[0][1];
  const pts=sr.map((q,i)=>[4+(w-8)*i/(sr.length-1),4+(h-8)*(1-(q[1]-mn)/r)]),g=sv("svg",{viewBox:`0 0 ${w} ${h}`,style:"width:100%;height:auto"});
  const c=up?"var(--up)":"var(--down)",d="M"+pts.map(p=>p.map(v=>v.toFixed(1)).join(",")).join("L");
  g.append(sv("path",{d:d+`L${w-4},${h}L4,${h}Z`,fill:c,opacity:".12",class:"area-in"}));const ln=sv("path",{d,fill:"none",stroke:c,"stroke-width":"2.2","stroke-linejoin":"round"});g.append(ln);
  requestAnimationFrame(()=>{try{ln.style.setProperty("--len",ln.getTotalLength());ln.classList.add("draw")}catch(e){}});return g};
/* newsSheet: ahora en noticias.js (historia con resumen, por qué y cómo te afecta) */
function assetSheet(sym){location.hash="#market?"+encodeURIComponent(sym)}

/* ---------- Navegación ---------- */
const NI={home:'<svg viewBox="0 0 24 24" class="ico"><path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/></svg>',
 news:'<svg viewBox="0 0 24 24" class="ico"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h10A1.5 1.5 0 0 1 17 5.5V19a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h2.5a.5.5 0 0 1 .5.5V19a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h4"/></svg>',
 what:'<svg viewBox="0 0 24 24" class="ico"><path d="M3.5 20.5h17M5 16l4.5-4.5 3.5 3 6.5-7"/><path d="M15 7h4.5v4.5"/></svg>',
 search:'<svg viewBox="0 0 24 24" class="ico"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16 16"/></svg>',
 more:'<svg viewBox="0 0 24 24" class="ico"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>'};
const MI={"share":"<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7\"/></svg>","portfolio": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z\"/><path d=\"M15 3.8A8.5 8.5 0 0 1 20.2 9H15z\"/></svg>", "sim": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M3.5 20.5h17M5 17c3-1 5-4 7-7s4.5-4.5 7-5\"/></svg>", "steps": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M9 6.5h11M9 12h11M9 17.5h11M4 6.5l1 1 2-2M4 12l1 1 2-2M4 17.5l1 1 2-2\"/></svg>", "brokers": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5\"/></svg>", "dates": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"2\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/></svg>", "analysis": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><circle cx=\"10.5\" cy=\"10.5\" r=\"7\"/><path d=\"M20.5 20.5 15.5 15.5M7 12.5l2.2-2.4 2 1.6 2.6-3.4\"/></svg>", "learn": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M4 5.5A1.5 1.5 0 0 1 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5zM12 4h6.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H12\"/></svg>", "glos": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M6 20V6a2 2 0 0 1 2-2h10v13H8a2 2 0 0 0-2 2 1 1 0 0 0 1 1h11M10 9h5\"/></svg>", "tour": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5\"/></svg>", "premium": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/></svg>", "settings": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z\"/></svg>", "search": "<svg viewBox=\"0 0 24 24\" class=\"ico\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20.5 20.5 16 16\"/></svg>"};
/* Dos mitades: "Tu dinero" y "Comunidad". El botón del centro cambia de una a otra. */
const SI={people:'<svg viewBox="0 0 24 24" class="ico"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.8c2.2.6 3.6 2.4 4 5.2"/></svg>',
  feed:'<svg viewBox="0 0 24 24" class="ico"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5"/></svg>',
  post:'<svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14"/></svg>',
  me:'<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c.8-4 4-6 8-6s7.2 2 8 6"/></svg>',
  money:'<svg viewBox="0 0 24 24" class="ico"><path d="M3.5 18.5 9 13l4 4 7.5-8.5"/><path d="M15 8.5h5.5V14"/></svg>'};
SI.search='<svg viewBox="0 0 24 24" class="ico"><circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5 16 16"/></svg>';
SI.top='<svg viewBox="0 0 24 24" class="ico"><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20.5h7M10 17h4"/></svg>';
SI.msgs='<svg viewBox="0 0 24 24" class="ico"><path d="M20.5 11.5a8.5 8 0 0 1-12.3 7.2L3.5 20l1.4-4.1A8 8 0 0 1 3.5 11.5a8.5 8 0 0 1 17 0z"/></svg>';
/* Navegación: cinco destinos fijos, iguales en celular y computador. Lo demás vive como pestaña dentro de su sección
   (SUBNAV) o en Ajustes. Comunidad conserva su color azul, pero ya no cambia la barra de abajo. */
const NAV_MAIN=[["home",NI.home,"nav.home"],["portfolio",MI.portfolio,"nav.portfolio"],["news",NI.news,"nav.news"],["analysis",MI.analysis,"nav.analysis"],["social",SI.people,"so.nav.comm"]];
const NAV_MONEY=NAV_MAIN,NAV_SOC=NAV_MAIN;
let NAV=NAV_MAIN;
const navItems=()=>NAV;
/* Pestañas dentro de cada sección: [vista, texto] */
const SUBNAV={news:[["news","nav.news"],["dates","nav.dates"]],
  analysis:[["analysis","nav.analysis"],["what","nav.what"]],
  social:[["social","s2.side.feed"],["msgs","m.tab"],["friends","nav.people"],["me","s2.nav.me"]]};
/* Rutas antiguas que ya no son pantalla propia: siguen funcionando (enlaces y avisos push) */
const ALIAS={more:"settings"};
async function sharePy(){const url=location.origin+location.pathname,txt=t("share.txt");PyMedir.ev("compartir","");
  try{if(navigator.share){await navigator.share({title:"Seed",text:txt,url});return}await navigator.clipboard.writeText(txt+" "+url);toast(t("share.copied"))}catch(e){}}
/* Destino de la barra al que pertenece cada vista, y pestaña interna que se marca cuando la vista no tiene una propia */
const TAB_OF={dates:"news",what:"analysis",sim:"analysis",semana:"analysis",informe:"analysis",friends:"social",me:"social",u:"social",top:"social",msgs:"social",chat:"social",tema:"social"};
const SUB_OF={sim:"what",semana:"analysis",informe:"analysis",chat:"msgs",u:"friends",tema:"social",top:"social"};
/* Dos colores: Tu dinero (negro/blanco/rojo) y Comunidad (azul). Se entra a Comunidad por su pestaña (o deslizando de lado);
   al cruzar de un lado al otro, el color nuevo se esparce desde la pestaña tocada. */
const MODE_LAST={money:"#home",soc:"#social"};
const isSoc=()=>document.documentElement.classList.contains("soc-mode");
function goSoc(h){MODE_LAST.soc=h;if(isSoc())location.hash=h;else goMode(true)}
function goMode(soc,btn,hash,from){if(soc===isSoc()||goMode.busy)return;
  const go=()=>{location.hash=hash||(soc?MODE_LAST.soc:MODE_LAST.money)};
  if(RM.matches||document.hidden){go();return}goMode.busy=true;dropFx(soc,go,from).finally(()=>{goMode.busy=false})}
/* Cambio de color: se esparce como líquido desde la pestaña tocada hasta la esquina opuesta (sin gota visible). */
async function dropFx(soc,go,from){const sw=from||null,r=sw?.getBoundingClientRect(),W=innerWidth,H=innerHeight,dark=document.documentElement.dataset.theme==="dark"||(document.documentElement.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
  const x=r?r.left+r.width/2:(soc?W-60:60),y=r?r.top+r.height/2:H-40;
  const R=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))*1.08,N=90,K=18,ph=Math.random()*6.28,ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  const frames=[];for(let k=0;k<=K;k++){const f=k/K,rad=Math.max(2,R*ease(f)),amp=Math.sin(Math.PI*f)*Math.min(34,rad*.16),pts=[];
    for(let i=0;i<N;i++){const a=i/N*6.2832,w=Math.sin(a*4+ph+f*5)*.5+Math.sin(a*7-ph*1.3-f*7)*.3+Math.sin(a*11+ph*2+f*3)*.2,rr=Math.max(0,rad+amp*w);pts.push(`${(x+Math.cos(a)*rr).toFixed(1)}px ${(y+Math.sin(a)*rr).toFixed(1)}px`)}
    frames.push({clipPath:`polygon(${pts.join(",")})`})}
  const done=()=>setTimeout(()=>sw?.classList.remove("flip"),300);
  if(document.startViewTransition){document.documentElement.classList.add("vt-drop");
    const vt=document.startViewTransition(()=>new Promise(res=>{addEventListener("hashchange",()=>setTimeout(res,40),{once:true});setTimeout(res,600);go()}));
    try{await vt.ready;document.documentElement.animate(frames,{duration:900,easing:"linear",pseudoElement:"::view-transition-new(root)"});await vt.finished}catch(e){}
    document.documentElement.classList.remove("vt-drop");done();return}
  // Sin View Transitions: una capa del color de destino se esparce, se cambia debajo y se desvanece
  const fx=el("div",{class:"dropfx","aria-hidden":"true"}),lay=el("i",{class:"dfx-layer"});lay.style.background=soc?(dark?"#06111f":"#eef5ff"):(dark?"#0d131a":"#f4f6f8");fx.append(lay);document.body.append(fx);
  await lay.animate(frames,{duration:700,easing:"linear",fill:"forwards"}).finished;go();await new Promise(r=>setTimeout(r,120));
  await lay.animate([{opacity:1},{opacity:0}],{duration:260,fill:"forwards"}).finished;fx.remove();done()}
/* El interruptor "Tu dinero / Comunidad" de arriba ya no existe: Comunidad es la quinta pestaña.
   Se deja la función para no romper llamadas antiguas; solo quita un interruptor viejo si quedara. */
function modeBtn(){$("modeBtn")?.remove()}
/* Globo de la pestaña Comunidad: solicitudes de amistad + mensajes sin leer, en un solo número */
function navBadge(){const req=window.PySocial?.rel?.()?.entrantes?.size||0,un=window.PyMsg?.unread?.()||0,n=req+un;
  document.querySelectorAll('#tabs a[data-v="social"],#sidenav a[data-v="social"]').forEach(a=>{a.querySelector(".so-badge")?.remove();
    if(n)a.append(el("span",{class:"so-badge","aria-label":t("nav.commN",{n})},String(Math.min(n,99))))})}
window.navBadge=navBadge;
/* Deslizar de lado (celular): a la izquierda → Comunidad; a la derecha → Tu dinero */
(()=>{let sx=0,sy=0,st=0,ok=false;
  const blocked=n=>{for(;n&&n!==document.body;n=n.parentElement){if(n.matches?.("input,textarea,select,canvas,.sheet-wrap,.st-ov,[data-noswipe],.tabs,.chartbox"))return true;
    if(n.tagName==="svg"&&n.getBoundingClientRect().width>120)return true;const cs=getComputedStyle(n);if(/(auto|scroll)/.test(cs.overflowX)&&n.scrollWidth>n.clientWidth+2)return true}return false};
  addEventListener("touchstart",e=>{ok=false;if(e.touches.length!==1)return;const p=e.touches[0];sx=p.clientX;sy=p.clientY;st=Date.now();
    ok=sx>18&&sx<innerWidth-18&&!document.querySelector(".sheet-wrap,.st-ov")&&!blocked(e.target)},{passive:true});
  addEventListener("touchend",e=>{if(!ok)return;ok=false;const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;
    if(Date.now()-st>650||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.55)return;if(dx<0&&!isSoc())goMode(true);else if(dx>0&&isSoc())goMode(false)},{passive:true})})();
function buildNav(){
  const add=(box,[id,ic,k])=>{const a=el("a",{href:"#"+id,"data-v":id}),i=el("span",{class:"ic","aria-hidden":"true"});i.innerHTML=ic;a.append(i,el("span",{},t(k)));
    /* Al cruzar entre Tu dinero y Comunidad, el color nuevo se esparce desde la pestaña tocada */
    a.addEventListener("click",e=>{const soc=id==="social";if(soc===isSoc()||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();
      goMode(soc,false,soc?MODE_LAST.soc:a.getAttribute("href"),a)});box.append(a);return a};
  const side=$("sidenav");side.innerHTML="";NAV_MAIN.forEach(n=>add(side,n));
  const tabs=$("tabs");tabs.innerHTML="";tabs.classList.remove("soc");tabs.append(el("span",{class:"ind","aria-hidden":"true"}));NAV_MAIN.forEach(n=>add(tabs,n));
  subNav.done=null;window.PySocial?.badge();navBadge()}
/* Pestañas de la sección (Noticias · Fechas, Análisis · Simular, Feed · Mensajes · Personas · Perfil; Top sigue en la copa del feed).
   Viven fuera de las vistas para que no se borren al redibujarlas. */
function subNav(){let s=$("subnav");const grp=TAB_OF[VIEW]||VIEW,items=SUBNAV[grp];
  if(!s){s=el("nav",{id:"subnav",class:"subnav"});$("views").prepend(s)}
  s.hidden=!items;if(!items)return;const cur=SUB_OF[VIEW]||VIEW,key=grp+"|"+LANG+"|"+cur;
  if(subNav.done===key)return;subNav.done=key;s.innerHTML="";s.setAttribute("aria-label",t(NAV_MAIN.find(n=>n[0]===grp)[2]));
  const row=el("div",{class:"sn-row"});
  items.forEach(([id,k])=>{const a=el("a",{href:"#"+id,"data-v":id},t(k));if(id===cur)a.setAttribute("aria-current","page");row.append(a)});s.append(row);
  if(grp==="social"){const c=el("button",{type:"button",class:"sn-new"});c.innerHTML=SI.post;c.append(el("span",{},t("s2.nav.create")));
    c.onclick=()=>PySocial.create(()=>{if(VIEW==="social"||VIEW==="me")render()});s.append(c)}
  row.querySelector("[aria-current]")?.scrollIntoView?.({block:"nearest",inline:"nearest"});
  window.PySocial?.badge()}
let VIEW="home";
let ROUTE_ARG="";
function route(){const hs=(location.hash||"#home").slice(1).split("?");
  if(hs[0]==="learn"||hs[0]==="glos"||hs[0]==="lessons"){history.replaceState(null,"","#home");hs[0]="home";hs[1]="";if(!store.get("movedTip")){store.set("movedTip",1);setTimeout(()=>toast(t("nav.moved")),700)}}
  if(hs[0]==="brokers"){history.replaceState(null,"","#"+(route.last||"home"));openBrokers();if(route.last)return;hs[0]="home"}
  if(ALIAS[hs[0]]){hs[0]=ALIAS[hs[0]];history.replaceState(history.state,"","#"+hs[0]+(hs[1]?"?"+hs[1]:""))}
  VIEW=hs[0];ROUTE_ARG=hs[1]||"";if(!$("v-"+VIEW))VIEW="home";
  if(window.PyInvitado?.guardia(VIEW,route.last))return;
  {const soc=PySocial.SOC_VIEWS.has(VIEW),changed=soc!==isSoc();MODE_LAST[soc?"soc":"money"]="#"+VIEW+(ROUTE_ARG?"?"+ROUTE_ARG:"");
    if(changed){document.documentElement.classList.toggle("soc-mode",soc);const vs=$("views");vs.classList.remove("sw-l","sw-r");void vs.offsetWidth;if(route.did&&!goMode.busy)vs.classList.add(soc?"sw-l":"sw-r");
      document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{m.dataset.c??=m.content;m.content=soc?(/dark/.test(m.media)?"#06111f":"#eef5ff"):m.dataset.c})}
    route.did=true;modeBtn()}
  document.querySelectorAll(".view").forEach(v=>v.hidden=v.id!=="v-"+VIEW);
  /* Pestaña marcada: la de la sección; la ficha de una empresa marca la pestaña desde la que se abrió */
  if(VIEW!=="market")route.tab=TAB_OF[VIEW]||(NAV_MAIN.some(n=>n[0]===VIEW)?VIEW:"");const tabOf=VIEW==="market"?(route.tab==="social"?"":route.tab||"home"):(TAB_OF[VIEW]||VIEW);
  /* Sin cuenta, Análisis abre Simular (el análisis personal pide cuenta) */
  {const g=!!window.PyInvitado?.es();document.querySelectorAll('#tabs a[data-v="analysis"],#sidenav a[data-v="analysis"]').forEach(a=>a.setAttribute("href",g?"#what":"#analysis"))}
  document.querySelectorAll("#sidenav a,#tabs a").forEach(a=>{const on=a.dataset.v===tabOf;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  subNav();
  ROUTE_T=performance.now();render();window.scrollTo(0,0);
  const v=$("v-"+VIEW);[...v.children].forEach((c,i)=>c.style.setProperty("--i",Math.min(i,8)));v.classList.remove("enter");void v.offsetWidth;v.classList.add("enter");moveInd();route.last=VIEW+(ROUTE_ARG?"?"+ROUTE_ARG:"");PyTour.maybe(VIEW);PyMedir.vista(VIEW,ROUTE_ARG);PyMedir.quizas();interMaybe()}
function moveInd(){const tb=$("tabs"),a=tb.querySelector("a.on"),ind=tb.querySelector(".ind");if(!ind)return;ind.style.opacity=a?"":"0";if(!a)return;ind.style.width=(a.offsetWidth-12)+"px";ind.style.transform=`translateX(${a.offsetLeft+6}px)`}
addEventListener("resize",()=>moveInd());
addEventListener("hashchange",route);
addEventListener("hashchange",()=>setTimeout(()=>{const sh=document.querySelector(".shell");if(sh?.inert&&!document.querySelector(".sheet-wrap.open,.st-ov,.wel:not(.bye)"))sh.inert=false},500));{const tb=document.querySelector(".tabs");if(tb&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty("--tabs-h",(getComputedStyle(tb).display==="none"?0:tb.getBoundingClientRect().height)+"px")).observe(tb)}{const tp=document.querySelector(".top");if(tp&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty("--top-h",tp.offsetHeight+"px")).observe(tp)}
/* Redibujo silencioso (precios en vivo, noticias nuevas, cambios de cuenta): sin animaciones de entrada y sin mover el scroll,
   para que no parezca que la página se recargó. */
function renderQuieto(){const H=document.documentElement,y=scrollY;window.LIVE_TICK=true;H.classList.add("live-tick");
  try{render()}finally{scrollTo(0,y);clearTimeout(renderQuieto.t);renderQuieto.t=setTimeout(()=>{window.LIVE_TICK=false;H.classList.remove("live-tick")},500)}}
function render(){({home:rHome,market:rMarket,search:rSearch,what:rWhat,portfolio:rPortfolio,news:rNews,sim:rSim,analysis:rAnalysis,semana:()=>window.PySemana?.page(),informe:()=>window.PyInforme?.page(),learn:rLearn,dates:rDates,steps:rSteps,premium:rPremium,settings:rSettings,social:PySocial.rFeed,friends:PySocial.rFriends,me:()=>PySocial.rProfile(),top:PySocial.rTop,msgs:PyMsg.rList,tema:PySocial.rTema,chat:PyMsg.rChat,u:()=>PySocial.rProfile(safeDec(ROUTE_ARG))})[VIEW]?.();fillAds()}


/* ---------- Encabezado ---------- */
function header(){
  /* De cuándo son los precios ("hace 3 min"); se repinta cada minuto y cada vez que llegan precios nuevos (PyMkt.refrescar) */
  {const u=$("upd"),g=Date.parse(D.generado);u.textContent=t("upd.ago",{t:PyMkt.hora(g)});u.title=new Date(g).toLocaleString(loc(),{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});u.classList.toggle("viejo",Date.now()-g>45*6e4&&PyMkt.us().k!=="closed")}
  /* Estado del mercado: una sola función (PyMkt.us, en mercado.js) para todas las pantallas; festivos y medias jornadas incluidos */
  const M=PyMkt.us(),open=M.k==="open",hh=m=>`${Math.floor(m/60)} h ${m%60} min`;$("mk").classList.toggle("open",open);$("mk").dataset.k=M.k;
  if(open)$("mkTxt").textContent=t("mk.open",{t:hh(M.toClose)});
  else{const add=M.toOpen,sm=innerWidth<640,tt2=add>=1440?Math.floor(add/1440)+" d "+(sm?Math.floor(add%1440/60)+" h":hh(add%1440)):hh(add),key=M.k==="pre"?"mk.pre":M.k==="post"?"mk.post":"mk.closed";
    $("mkTxt").textContent=t(sm?key+"S":key,{t:tt2})}
  $("mk").title=$("mkTxt").textContent;if(innerWidth<400)$("mkTxt").textContent=t(open?"mk.openXS":M.k==="pre"?"mk.preXS":M.k==="post"?"mk.postXS":"mk.closedXS");
  $("topPremium").classList.toggle("on",!!premium);
  {const lb=(e,k)=>{if(e){e.setAttribute("aria-label",t(k));e.title=t(k)}};lb($("topPremium"),premium?"top.premOn":"top.premA");lb($("topSearch"),"nav.search");lb(document.querySelector('.top-actions a.iconbtn[href="#settings"]'),"nav.settings")}
}
setInterval(()=>D&&header(),60000);

/* ---------- Precios de Premium (regionales, redondos) ---------- */
const PRICES={USD:[2.99,19.99],COP:[12900,79900],MXN:[59,399],BRL:[14.9,99.9],EUR:[2.99,19.99],ARS:[2999,19999],CLP:[2990,19990],PEN:[11.9,79.9],GBP:[2.49,16.99],CAD:[3.99,26.99],JPY:[450,2900]};
function fillPrices(){if(!$("prM"))return;const [m,y]=PRICES[CUR]||PRICES.USD,c=PRICES[CUR]?CUR:"USD",f=v=>money(v,c),sv=Math.round((1-y/(m*12))*100);
  const set=(id,v,per,extra)=>{const e=$(id);if(!e)return;e.innerHTML="";e.append(document.createTextNode(v));if(per)e.append(el("small",{},"/"+t(per)));if(extra)e.append(el("span",{class:"pr-save"},extra))};
  set("pr0",f(0));set("prM",f(m),"pr.perM");set("prY",f(y),"pr.perY",t("pr.save",{x:sv}))}
/* ---------- Anuncios (AdSense o promos de la casa) ---------- */
function fillAds(){fillPrices();document.querySelectorAll("[data-ad]").forEach(s=>{s.innerHTML="";s.hidden=premium;if(!premium)s.append(PyAnuncios.espacio("normal"))});
  const sa=$("sideAd");sa.innerHTML="";if(!premium)sa.append(PyAnuncios.espacio("lateral"));PyAnuncios.ancla?.()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ph]");if(!b)return;$("phMsg").textContent=t(b.dataset.ph==="pay"?"ph.pay":"ph.aff");$("phModal").hidden=false});
$("phClose").addEventListener("click",()=>$("phModal").hidden=true);
/* Anuncio de pantalla completa: nunca al abrir; como mucho 1 vez al día, desde la 3.ª visita,
   después de 4 cambios de pantalla y sin recorrido, aviso u hoja abiertos. */
let navCount=0;
function interMaybe(){if(premium||IS_SHOT||++navCount<4||store.get("visits",0)<3)return;const last=store.get("interAt",0);if(Date.now()-last<864e5)return;
  if(!store.get("consent")||document.querySelector(".tour,.sheet-wrap,#consent,.wel,#acctWall")||!store.get("tourDone",{}).home)return;store.set("interAt",Date.now());interstitial()}
function interstitial(){return;/* sin intersticiales propios: lo prohíbe la política de AdSense */const o=$("inter"),b=$("interClose");o.hidden=false;let n=3;b.disabled=true;b.textContent=t("ad.closeIn",{n});
  const iv=setInterval(()=>{n--;if(n>0)b.textContent=t("ad.closeIn",{n});else{clearInterval(iv);b.disabled=false;b.textContent=t("ad.close")}},1000)}
$("interClose").addEventListener("click",()=>$("inter").hidden=true);

/* ---------- Inicio: tu día en una frase · tu dinero · accesos · lo importante · extra según nivel ---------- */
function portfolioHistory(days=30){const cashU=cash.reduce((a,c)=>a+cashUSD(c),0);if(!holdings.length)return[];
  /* Decisión (N9): la curva es lo que tienes HOY (mismas cantidades y el mismo ahorro) con los precios de cada día,
     como si lo tuvieras desde antes. Antes cada compra entraba el día en que la anotaste y se veía un salto vertical
     que parecía una subida (o, empezando en la primera compra, saltos con cada compra siguiente). Así la curva solo
     muestra cómo se movió el mercado con lo tuyo, igual que "Tu dinero hoy", y el último punto es el total de arriba. */
  const lim=END-days*864e5,dates=serie("VOO").filter(p=>T(p[0])>=lim).map(p=>p[0]);
  return dates.map(d=>[T(d),cashU+holdings.reduce((a,h)=>D.precios[h.s]?a+h.q*valAt(serie(h.s),d):a,0)])}
function rHome(){const P=D.precios,tt=totals();
  const h=new Date().getHours(),pf=store.get("profile",{});const hl=$("hello");hl.innerHTML="";
  hl.append(document.createTextNode(t(h<12?"home.morning":h<19?"home.afternoon":"home.evening")+(pf.name?", "+pf.name:"")));
  $("helloDate").textContent=new Date().toLocaleDateString(loc(),{weekday:"long",day:"numeric",month:"long"});
  const body=$("homeBody");body.innerHTML="";const add=c=>{if(c)body.append(c)};
  // 1) Tu día en una frase
  const v=P.VOO.cambio,mk=t(v>1?"day.mkUp":v<-1?"day.mkDown":"day.mkFlat");const day=el("p",{class:"day-line"});
  if(holdings.length){const pc=tt.dayPct,x=fix(Math.abs(pc),1)+" %";
    const key=pc>.3?"day.mineUp":pc<-.3?"day.mineDown":"day.mineFlat",txt=t(key,{x});const i=txt.indexOf(x);
    if(i>=0){day.append(document.createTextNode(txt.slice(0,i)),el("span",{class:"mark "+(pc<0?"dn":"up")},x),document.createTextNode(txt.slice(i+x.length)+" "))}else day.append(document.createTextNode(txt+" "));
    day.append(el("span",{class:"muted"},mk))}
  else{const v2=P.VOO.cambio,x=fix(Math.abs(v2),1)+" %",txt=marketSentence(),i=txt.indexOf(x);
    if(i>=0)day.append(document.createTextNode(txt.slice(0,i)),el("span",{class:"mark "+(v2<0?"dn":"up")},x),document.createTextNode(txt.slice(i+x.length)));else day.append(document.createTextNode(txt))}
  /* la frase del día ahora vive dentro del total ("Hoy, sobre todo por…") */
  // 2) Tu dinero, con su curva de 30 días
  if(hasAny()){const c=el("section",{class:"card hero-money"}),top=el("div",{class:"hm-top"}),l=el("div",{class:"stack0"}),bn=el("div",{class:"big-n",id:"homeTotal"});
    {const lr=el("span",{class:"lbl lbl-eye"});lr.append(document.createTextNode(t("home.money")),eyeBtn());l.append(lr,bn)}countUp(bn,tt.totalUSD*fxNow(),q=>money(q),"home");
    const dc=tt.dayUSD,pc=tt.dayPct,chip=el("span",{class:"chg "+(dc>=0?"up":"dn"),id:"homeChg"},dayTxt(tt));
    top.append(l,chip);c.append(top);
    {const lt=store.get("lastTot",null),now=tt.totalUSD*fxNow(),old=lt&&Date.now()-lt.ts>6*36e5;if(old&&lt.cur===CUR&&Date.now()-lt.ts<30*864e5){const d=now-lt.v;if(Math.abs(d)>=0.01)c.append(el("p",{class:"note hm-since"},t("home.since",{d:new Date(lt.ts).toLocaleDateString(loc(),{weekday:"long"}),v:(d>=0?"+":"−")+money(Math.abs(d))})))}
      if(!lt||old||lt.cur!==CUR)store.set("lastTot",{v:now,ts:Date.now(),cur:CUR})}
    {const by=tt.dayBy;
      const k=Object.keys(by).sort((a,b)=>(dc>=0?by[b]-by[a]:by[a]-by[b]))[0];
      if(k&&Math.abs(pc)>=.1&&Math.sign(by[k])===Math.sign(dc)){const w=el("a",{class:"hm-why",href:"#market?"+encodeURIComponent(k)});w.append(document.createTextNode(t(PyMkt.esHoy(k)?"home.why":"home.whyLast",{s:nm(k)})+" "),el("b",{class:D.precios[k].cambio>=0?"up":"dn"},pctf(D.precios[k].cambio)));c.append(w)}}
    const hist=portfolioHistory();if(hist.length>3){const box=el("div",{class:"chartbox hm-chart",id:"hmBox"}),svgE=sv("svg",{class:"big",id:"hmChart"}),tip=el("div",{class:"tip",id:"hmTip",hidden:""});box.append(svgE,tip);c.append(box);
      requestAnimationFrame(()=>chart("hmChart","hmBox","hmTip",{h:120,label:t("home.30d"),anim:!window.LIVE_TICK,lines:[{pts:hist.map(p=>[p[0],p[1]*fxNow()]),c:hist.at(-1)[1]>=hist[0][1]?"var(--up)":"var(--down)",area:true}],yfmt:q=>short(q),xfmt:timeFmt,tipx:timeTip,tipy:(x,q)=>money(q[1])}))}
    const foot=el("div",{class:"hm-foot"});foot.append(el("span",{class:"note"},(hist.length>3?t("home.30d")+" · ":"")+t(tt.places===1?"home.in1":"home.in",{n:tt.places})+" · "+PyMkt.etiqueta(PyMkt.us().k)+" · "+t("upd.ago",{t:PyMkt.hora(Date.parse(D.generado))})),el("a",{class:"more-link",href:"#portfolio"},t("home.detail")+" ›"));c.id="homeMoney";c.addEventListener("click",e=>{if(!e.target.closest("button,a,.chartbox"))location.hash="#portfolio"});c.append(foot);c.classList.add("a-money");add(c)}
  else{const c=el("section",{class:"card start-card"});c.append(el("span",{class:"hand"},t("home.start")+" ↓"),el("p",{},t("home.startTxt")));const r=el("div",{class:"row"});
    [["photo","camera","imp.photo"],["voice","mic","imp.voice"],["text","keys","imp.text"]].filter(x=>x[0]!=="voice"||HAS_VOICE).forEach(([k,ic,l2],i)=>{const b=el("button",{class:"btn"+(i?"":" pri"),type:"button"});b.append(icoEl(ic,t(l2)));b.onclick=()=>PyImport.open(k);r.append(b)});c.append(r);
    /* Para quien llega nuevo: su lista de pasos (antes escondida en "Más") */
    c.append(el("a",{class:"more-link start-steps",href:"#steps"},t("more.steps")+" ›"));c.classList.add("a-money");add(c)}
  // (el reparto va después de las noticias)
  // 3) Tu análisis (lo que da valor) y 4) las noticias en islas. Tus inversiones ya están en "Cómo está repartido" y en Cartera.
  /* Orden: lo tuyo primero (dinero → Tu semana si eres Premium → fechas → noticias), después anuncio, reparto y análisis.
     Sin Premium, "Tu semana" es una tarjeta pequeña al final (en PC, columna derecha debajo de "Tu análisis"). */
  /* Orden (v68): cada bloque responde "¿qué le pasó a mi dinero y por qué?".
     1 cuánto tienes y qué lo movió → 2 por qué (Tu análisis) → 3 lo que viene esta semana → 4 las noticias de lo tuyo
     → 5 cómo está repartido → anuncio y extras al final. Premium se ve en su tarjeta, sin bloques borrosos. */
  const guest=!!window.PyInvitado?.es(),sem=window.PySemana?.home();
  if(sem&&premium&&!guest)add(sem);
  add(cardDejar());/* recién anotado: ofrecer dejar de seguir lo que solo se sigue */
  if(!guest)add(homeAnalysis());
  add(window.PyPremium?.avisosHome());/* avisos diarios gratis: invitación suave desde la 2.ª visita */
  add(window.PyIdeas?.home());// racha de constancia con un amigo (si eligió uno)
  {const wk=homeWeek();if(wk){wk.classList.add("a-side");add(wk)}}
  add(window.PyNotiVivo?.isla("home"));/* titulares recién llegados (supabase/vivo.sql), arriba de las noticias */
  add(homeStories());
  add(homePie());
  /* sin cuenta no hay análisis: tarjeta con candado que lleva a crear cuenta (después de ver lo gratis) */
  if(guest&&mySyms().length)add(PyInvitado.candado("an"));
  /* Sin Premium no va "Tu semana" en Inicio: un solo aviso de Premium (el de Tu análisis) basta (pedido del dueño, 11 dic) */
  /* Anuncio nativo al final (nunca para Premium) */
  if(!premium&&window.PyAnuncios){const ad=el("div",{class:"ad-slot home-ad",id:"homeAd"});ad.append(PyAnuncios.espacio("inicio"));add(ad)}
  // (Lo importante hoy: ahora vive dentro de "Tu análisis")

  // (ya no hay niveles: el Inicio es igual para todos)
  if(false){const c=el("section",{class:"card kpi-strip"});const k=(l2,val,cls)=>{const q=el("div",{class:"ks"});q.append(el("span",{class:"lbl"},l2),el("b",{class:cls||""},val));c.append(q)};
    k(t("home.market"),pctf(P.VOO.cambio),P.VOO.cambio>=0?"up":"dn");if(P["^VIX"])k(t("home.fear"),fix(P["^VIX"].precio,1),P["^VIX"].precio>=30?"dn":"");if(CUR!=="USD"&&D.fx[CUR])k(t("home.fx",{c:CUR}),money(D.fx[CUR].precio));k("Bitcoin",usd(P["BTC-USD"].precio));c.classList.add("a-side");add(c)}
  [...body.children].forEach((c,i)=>c.style.setProperty("--i",i));
  // En computador: dos columnas independientes (sin huecos negros entre tarjetas de distinta altura)
  body.classList.toggle("two",WIDE.matches);if(WIDE.matches){const Lc=el("div",{class:"hcol hcol-l"}),Rc=el("div",{class:"hcol hcol-r"}),right=new Set(["homeWeek","homePie","homeAn","homeWatch"]);
    [...body.children].forEach(c=>{if(c.classList.contains("a-day"))return;(right.has(c.id)||c.classList.contains("a-side")?Rc:Lc).append(c)});body.append(Lc,Rc)}}
/* Después de anotar inversiones (hasta 3 días): si sigue empresas que no tiene, se ofrece dejar de seguirlas una vez.
   Sin ventanas: una tarjeta en el Inicio que se cierra con cualquiera de los dos botones. */
function cardDejar(){const own=ownSyms();if(!own.length||Date.now()-store.get("holdT",0)>3*864e5)return null;const solo=watch.filter(s=>!own.includes(s)&&D.precios[s]);if(!solo.length)return null;
  const firma=solo.slice().sort().join(",");if(store.get("dejarVisto")===firma)return null;const uno=solo.length===1;
  const c=el("section",{class:"card pad dejar-card",id:"homeDejar"});c.append(el("p",{},t(uno?"dj.txt1":"dj.txt",{s:(()=>{try{return new Intl.ListFormat(loc(),{type:"conjunction"}).format(solo.map(lab))}catch(e){return solo.map(lab).join(", ")}})()})));
  const r=el("div",{class:"row",style:"margin-top:10px"}),si=el("button",{class:"btn sm",type:"button"},t(uno?"dj.go1":"dj.go")),no=el("button",{class:"btn ghost sm",type:"button"},t("dj.keep"));
  si.onclick=()=>{watch=watch.filter(s=>!solo.includes(s));store.set("watch",watch);window.PyAvisos?.cambio?.();PyMedir.ev("dejar_solo",String(solo.length));toast(t("dj.done"));render()};
  no.onclick=()=>{store.set("dejarVisto",firma);c.remove()};r.append(si,no);c.append(r);return c}
const WIDE=matchMedia("(min-width:1100px)");WIDE.addEventListener?.("change",()=>{if(VIEW==="home")rHome()});
const dayTxt=tt=>(tt.dayUSD>=0?"+":"−")+money(Math.abs(tt.dayUSD)*fxNow())+" · "+pctf(tt.dayPct);
window.homeLive=()=>{const tt=totals(),n=$("homeTotal");if(n)countUp(n,tt.totalUSD*fxNow(),q=>money(q),"home");
  const c=$("homeChg");if(c){c.textContent=dayTxt(tt);c.className="chg "+(tt.dayUSD>=0?"up":"dn")}};
/* Totales en USD: inversiones, movimiento del día, ahorro y por dónde lo tienes */
const fxOf=c=>c==="USD"?1:(D.fx[c]?.precio||1);
const cashUSD=c=>c.amt/fxOf(c.cur||CUR);
/* Porcentajes enteros que siempre suman 100 (se reparte el resto a los de mayor decimal) */
function pct100(vals){const tot=vals.reduce((a,b)=>a+b,0);if(!tot)return vals.map(()=>0);const raw=vals.map(v=>v/tot*100),fl=raw.map(Math.floor);let rest=100-fl.reduce((a,b)=>a+b,0);
  raw.map((v,i)=>[v-fl[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(rest>0){fl[i]++;rest--}});return fl}
/* Cambio del día: UNA sola cuenta para Inicio, Cartera, la noticia ("Lo tuyo hoy"), Tu análisis y Tu semana.
   Siempre contra el cierre oficial anterior de PyMkt (el mismo % que se ve junto a cada símbolo), también para lo
   anotado hoy: así "Tu dinero hoy" y "Lo tuyo hoy" de una noticia cuadran siempre. En USD.
   El % es sobre TODO lo que se muestra al lado (inversiones + ahorro/CDT, que hoy no se mueve), como valía al cierre
   anterior: −448.559 sobre un total de 40,8 M es −1,1 %, no el −2,1 % de solo lo invertido. pctInv es el de solo lo
   invertido: si se usa, el texto tiene que decirlo. */
const diaDe=(s,q)=>{const p=D.precios[s];return p&&q>0?q*(p.precio-(p.prev||p.precio)):0};
function diaCartera(){let usd=0,val=0;const por={};holdings.forEach(h=>{const p=D.precios[h.s];if(!p||!(h.q>0))return;const d=diaDe(h.s,h.q);usd+=d;val+=h.q*p.precio;por[h.s]=(por[h.s]||0)+d});
  const cU=(typeof cash!=="undefined"&&Array.isArray(cash)?cash:[]).reduce((a,c)=>a+cashUSD(c),0),base=val+cU-usd;
  return{usd,pct:base>0?usd/base*100:0,pctInv:val-usd>0?usd/(val-usd)*100:0,por,val}}
function totals(){const P=D.precios;let investUSD=0,cUSD=0;const byAcct={};
  holdings.forEach(h=>{const p=P[h.s];if(!p)return;const v=h.q*p.precio;investUSD+=v;const a=h.acct||"";byAcct[a]=(byAcct[a]||0)+v});
  const dia=diaCartera(),dayUSD=dia.usd;
  cash.forEach(c=>{const v=cashUSD(c);cUSD+=v;const a=c.acct||c.name;byAcct[a]=(byAcct[a]||0)+v});
  return{investUSD,dayUSD,dayPct:dia.pct,dayBy:dia.por,cashUSD:cUSD,totalUSD:investUSD+cUSD,byAcct,places:Object.keys(byAcct).filter(Boolean).length||1}}

/* Ganancia en tu moneda, con el dólar del día en que compraste: la misma cifra en Cartera (resumen y columna) y en la ficha */
/* pxo/mo: precio por unidad tal como lo escribiste y su moneda (98,50 EUR, 180 USD). Si es tu moneda, se usa tal cual. */
const costLocal=h=>h.mo===CUR&&h.pxo>0?h.q*h.pxo:h.mo==="USD"&&h.pxo>0?h.q*h.pxo*fxAt(h.d||todayISO()):h.q*h.px*(h.cur===CUR&&h.fx?h.fx:fxAt(h.d||todayISO()));
function gainLocal(hs){let c=0,v=0;hs.forEach(h=>{const p=D.precios[h.s];if(!p||!h.px)return;c+=costLocal(h);v+=h.q*p.precio*fxNow()});return{g:v-c,c,v,pc:c?(v-c)/c*100:0}}

/* ---------- Mercado ---------- */
const DMAX=1826,DMIN=7,lnR=Math.log(DMAX/DMIN),v2d=v=>Math.round(DMIN*Math.exp(lnR*v/1000)),d2v=d=>Math.round(1000*Math.log(d/DMIN)/lnR);
const RANGES=[["1S","1W","1S","1S","1W"],["1M"],["3M"],["6M"],["1A","1Y","1A","1A","1J"],["2A","2Y","2A","2A","2J"],["5A","5Y","5A","5A","5J"]];
const RDAYS=[7,30,91,182,365,730,1826];
let ANIM=true,days=store.get("days",182),mode=store.get("mode","one"),sel=store.get("sel","NVDA"),cmpOff=store.get("cmpOff",{}),editing=null;
const dLabel=d=>d<14?t("u.d",{n:d}):d<60?t("u.w",{n:Math.round(d/7)}):d<700?t("u.m",{n:Math.round(d/30.4)}):t("u.y",{n:(d/365).toLocaleString(loc(),{maximumFractionDigits:1})});
const sliceD=s=>{const cut=END-days*864e5,sr=serie(s),o=sr.filter(p=>T(p[0])>=cut);return o.length>=2?o:sr.slice(-2)};
function rMarket(){const a=safeDec(ROUTE_ARG);if(a&&D.precios[a]){sel=a;store.set("sel",a)}if(!D.precios[sel])sel="VOO";mode="one";buildSeg();drawMarket()}
function markRanges(){[...$("rangeSeg").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(Math.abs(RDAYS[i]-days)<=RDAYS[i]*.04)));$("periodLbl").textContent=dLabel(days)}
function buildSeg(){const rs=$("rangeSeg");rs.innerHTML="";const li=LCODES.indexOf(LANG);
  RANGES.forEach((r,i)=>{const b=el("button",{type:"button"},r[li]||r[0]);b.addEventListener("click",()=>{days=RDAYS[i];store.set("days",days);$("period").value=d2v(days);markRanges();ANIM=true;drawChart()});rs.append(b)});
  $("period").value=d2v(days);markRanges();
  [...$("modeSeg").children].forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.m===mode));b.onclick=()=>{mode=b.dataset.m;store.set("mode",mode);buildSeg();drawMarket()}})}
$("period").addEventListener("input",e=>{ANIM=false;days=v2d(+e.target.value);markRanges();cancelAnimationFrame(rMarket.raf);rMarket.raf=requestAnimationFrame(drawChart)});
$("period").addEventListener("change",()=>store.set("days",days));
const spark=(sr,w,h)=>{const ys=sr.map(q=>q[1]),mn=Math.min(...ys),mx=Math.max(...ys),r=mx-mn||1;return sr.map((q,i)=>`${(2+(w-4)*i/Math.max(1,sr.length-1)).toFixed(1)},${(2+(h-4)*(1-(q[1]-mn)/r)).toFixed(1)}`).join(" ")};
function linksFor(s){const y=`https://finance.yahoo.com/quote/${encodeURIComponent(s)}`;if(/USD$|^\^|=F$/.test(s))return[["Yahoo Finance",y]];
  return[["Yahoo Finance",y],["TradingView",`https://www.tradingview.com/symbols/${s}/`],["Google Finance",`https://www.google.com/finance/quote/${s}`],["SEC",`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${s}&owner=include&count=40`]]}
function drawMarket(){ANIM=!window.LIVE_TICK;coRender(sel);const s=sel,p=D.precios[s];
  $("cName").textContent=`${lab(s)} · ${nm(s)}`;$("cPx").textContent=unitOf(s)==="USD"?usd(p.precio):fmtPx(s,p.precio)+" "+unitOf(s);
  const cc=$("cChg");cc.innerHTML="";cc.append(chg(p.cambio),el("span",{class:"small muted",style:"margin-left:6px"},t("mkt.today")));if(p.live)cc.append(el("span",{class:"live",style:"margin-left:8px"},t("live")));
  {const w=PyMkt.cuando(s);if(w)cc.append(el("div",{class:"small px-when"+(w.viejo?" viejo":""),"data-k":w.k},w.txt))}
  {const x=PyMkt.ext(s);if(x)cc.append(el("div",{class:"small muted px-ext","data-ext":x.k},t("px.ext."+x.k,{p:unitOf(s)==="USD"?usd(x.p):fmtPx(s,x.p),x:pctf(x.cambio)})+" · "+PyMkt.hora(x.t*1e3)))}
  if(!PyMkt.esHoy(s))cc.querySelector(".small.muted").textContent=t("px.lastSession");
  if(!PyMkt.tieneSerie(s))cc.append(el("div",{class:"small muted px-nohist"},t("px.noHist")));
  if(CUR!=="USD"&&unitOf(s)==="USD")cc.append(el("span",{class:"small muted px-local"},t("px.approx",{x:money(p.precio*fxNow())})));
  /* Si se movió fuerte hoy, un atajo a las noticias (la respuesta a "¿por qué bajó?") */
  if(Math.abs(p.cambio)>=1.5&&typeof newsOf==="function"&&newsOf(s).length){const w=el("button",{class:"co-why",type:"button"},t("co.why"));w.onclick=()=>{const n=document.querySelector("#v-market .co-news");if(n){n.scrollIntoView({behavior:RM.matches?"auto":"smooth",block:"start"});n.querySelector("button,a")?.focus({preventScroll:true})}};cc.append(w)}
  const L=$("cLinks");L.innerHTML="";linksFor(s).forEach(([tx,u])=>L.append(el("a",{class:"pill",href:u,target:"_blank",rel:"noopener"},tx+" ↗")));
  $("targetRow").hidden=mode==="cmp";$("target").value=targets[s]??"";$("targetU").textContent="("+unitOf(s)+")";targetMsg();$("legend").hidden=mode!=="cmp";drawChart()}
function drawChart(){if(VIEW!=="market")return;if(mode==="cmp")return drawCompare();
  const s=sel,p=D.precios[s],sr=sliceD(s),pts=sr.map(q=>[T(q[0]),q[1]]),per=(p.precio-sr[0][1])/sr[0][1]*100,isShort=T(serie(s)[0][0])>END-days*864e5;
  $("cRange").textContent=`${pctf(per)} ${isShort?t("mkt.sinceStart"):t("mkt.inP",{p:dLabel(days)})} · ${t("mkt.since",{d:fD(sr[0][0],{day:"numeric",month:"short",year:"numeric"})})}`;
  const ys=sr.map(q=>q[1]),st=$("stats");st.innerHTML="";
  [["mkt.hiP",Math.max(...ys)],["mkt.loP",Math.min(...ys)],["mkt.hiY",p.max52],["mkt.loY",p.min52]].forEach(([l,v])=>{const d=el("div",{class:"stat"});d.append(el("span",{class:"lbl"},t(l)),el("b",{},v!=null?fmtPx(s,v):"—"));st.append(d)});
  const c=sr.at(-1)[1]>=sr[0][1]?"var(--up)":"var(--down)",refs=[];
  if(s==="ANT")refs.push({v:83,label:t("mkt.ipo")+" 83",c:"var(--muted)"});if(targets[s])refs.push({v:targets[s],label:t("mkt.yours")+" "+fmtPx(s,targets[s]),c:"var(--accent)"});
  const dots=[];{const by={};newsOf(s).forEach(n=>{const k=String(n.d||"").slice(0,8);if(k)(by[k]=by[k]||[]).push(n)});
    Object.entries(by).forEach(([k,ns])=>{const tx=Date.UTC(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6,8));let i=pts.findIndex(q=>q[0]>=tx-12*36e5);if(i<1||Math.abs(pts[i][0]-tx)>3*864e5)return;
      const mv=(pts[i][1]/pts[i-1][1]-1)*100;if(Math.abs(mv)<1.5)return;dots.push({x:pts[i][0],y:pts[i][1],label:nT(ns[0]),on:()=>newsSheet(ns[0])})})}
  chart("big","chartbox","tip",{anim:ANIM,dots:dots.slice(-6),lines:[{pts,c,area:true,end:"pill"}],refs,yfmt:v=>fmtPx(s,v),xfmt:timeFmt,tipx:timeTip,tipy:(l,q)=>`${fmtPx(s,q[1])} ${unitOf(s)}  ${pctf((q[1]-sr[0][1])/sr[0][1]*100)}`})}
function drawCompare(){const lg=$("legend");lg.innerHTML="";const syms=psyms();
  syms.forEach(s=>{const b=el("button",{class:"lg",type:"button","aria-pressed":String(!cmpOff[s])});b.append(el("i",{style:`background:${s===sel?"var(--fg)":colorOf(s)}`}),document.createTextNode(lab(s)));b.addEventListener("click",()=>{cmpOff[s]=!cmpOff[s];store.set("cmpOff",cmpOff);drawCompare()});lg.append(b)});
  const lines=syms.filter(s=>!cmpOff[s]).sort((a,b)=>(b===sel)-(a===sel)).map((s,i)=>{const sr=sliceD(s),b0=sr[0][1];return{name:lab(s),c:s===sel?"var(--fg)":colorOf(s),w:s===sel?2.8:1.6,dash:s===sel?"none":["none","6 4","2 3"][i%3],end:lab(s),pts:sr.map(q=>[T(q[0]),(q[1]-b0)/b0*100])}});
  chart("big","chartbox","tip",{anim:ANIM,lines,zero:true,strict:true,yfmt:pctf,xfmt:timeFmt,tipx:timeTip,tipy:(l,q)=>pctf(q[1])});
  $("cRange").textContent=t("mkt.cmpT",{p:dLabel(days)});$("stats").innerHTML=""}
function targetMsg(){const v=(PyParse.num($("target").value)||0),m=$("targetMsg"),px=D.precios[sel].precio;if(!v){m.textContent=t("mkt.tHint");m.className="muted small";return}
  if(px<=v){m.textContent=t("mkt.tBelow");m.className="up small"}else{m.textContent=t("mkt.tLeft",{p:fix((px-v)/px*100,1)+" %"});m.className="muted small"}}
$("target").addEventListener("input",()=>{const v=(PyParse.num($("target").value)||0);if(v)targets[sel]=v;else delete targets[sel];store.set("targets",targets);targetMsg();drawChart()});
$("alertBtn").addEventListener("click",()=>{if(window.PyInvitado?.pedir("avisos"))return;if(!premium){location.hash="#premium";toast(t("pr.locked"));return}const v=(PyParse.num($("target").value)||0);if(!v){toast(t("mkt.tHint"));return}alerts[sel]=v;store.set("alerts",alerts);toast(t("t.saved"));PyAvisos.trasAlerta()});

/* ---------- Cartera ---------- */
const CAT_DROP={funds:.3,tech:.5,ai:.5,fin:.5,latam:.5,crypto:.7};
function rPortfolio(){
  {const empty=!holdings.length&&!cash.length;document.querySelector("#v-portfolio .donutcard").hidden=empty;$("v-portfolio").classList.toggle("is-empty",empty)}
  $("thLocal").textContent=t("port.local",{c:"US$"});document.querySelector(".t-buys").classList.toggle("no-local",CUR==="USD");{const cc=$("cCur");if(!cc.options.length||cc.dataset.c!==CUR){cc.innerHTML="";CURS.forEach(([c])=>cc.append(el("option",{value:c},c)));cc.value=CUR;cc.dataset.c=CUR}}$("cAmtL").textContent=t("cash.amount",{c:$("cCur").value});if(!rPortfolio.mi){moneyInput("cAmt");rPortfolio.mi=1}
  const P=D.precios,tb=$("buys"),tt=totals();tb.innerHTML="";let cost=0,costed=0;const by={};
  if(!holdings.length){const tr=el("tr");tr.append(el("td",{colspan:"8",class:"empty"},t("port.empty")));tb.append(tr)}
  [...holdings].sort((a,b)=>(a.acct||"").localeCompare(b.acct||"")||a.s.localeCompare(b.s)).forEach(h=>{const p=P[h.s];if(!p){/* sin precio (retirado o desconocido): se muestra para poder borrarlo */
      const tr=el("tr",{class:"port-tr"}),x=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕"),td=el("td",{colspan:"7"});td.append(el("b",{},h.s),el("div",{class:"note"},t("port.noPrice")));
      x.onclick=()=>{const bk=holdings.slice();holdings=holdings.filter(o=>o.id!==h.id);saveHoldings();rPortfolio();toast(t("t.deleted"),()=>{holdings=bk;saveHoldings();rPortfolio()})};const lt=el("td",{class:"r"});lt.append(x);tr.append(td,lt);tb.append(tr);return}
    const val=h.q*p.precio;by[h.s]=(by[h.s]||0)+val;
    const tr=el("tr"),x=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕"),lt=el("td",{class:"r"});x.onclick=()=>{const bk=holdings.slice();holdings=holdings.filter(o=>o.id!==h.id);saveHoldings();rPortfolio();toast(t("t.deleted"),()=>{holdings=bk;saveHoldings();rPortfolio()})};lt.append(x);
    const a=el("td",{class:"port-go"});a.append(el("b",{},lab(h.s)),el("div",{class:"note"},nm(h.s)+" ›"));tr.classList.add("port-tr");tr.onclick=e=>{if(!e.target.closest("button"))location.hash="#market?"+encodeURIComponent(h.s)};
    /* Todo en TU moneda primero (costo por unidad, valor y ganancia con el cambio del día de compra); el US$ queda como detalle */
    const vl=val*fxNow();let gEl,lEl,cEl;
    if(h.px){const c=h.q*h.px,g=val-c;cost+=c;costed+=val;const il=costLocal(h),gl=vl-il;
      gEl=el("td",{class:"r num "+(gl>=0?"up":"dn")},`${gl>=0?"+":"−"}${money(Math.abs(gl))} (${pctf(gl/il*100)})`);
      lEl=el("td",{class:"r num note-num"},`${usd(val)} · ${g>=0?"+":"−"}${usd(Math.abs(g))}`);
      cEl=el("td",{class:"r num"},money(il/h.q));if(h.mo&&h.mo!==CUR&&h.pxo>0)cEl.append(el("div",{class:"note"},money(h.pxo,h.mo)))}
    else{gEl=el("td",{class:"r note"},t("port.noCost"));lEl=el("td",{class:"r num note-num"},usd(val));cEl=el("td",{class:"r num"},"—")}
    const wEl=h.acct?el("td",{},h.acct):el("td",{class:"note acct-none"},t("port.noBroker"));
    tr.append(a,wEl,el("td",{class:"r num"},h.q.toLocaleString(loc(),{maximumFractionDigits:6})),cEl,el("td",{class:"r num"},money(vl)),gEl,lEl,lt);tb.append(tr)});
  $("investTot").textContent=holdings.length?(CUR==="USD"?usd(tt.investUSD):money(tt.investUSD*fxNow())+" · "+usd(tt.investUSD)):"";
  // Resumen
  const ps=$("portSummary");ps.innerHTML="";const pbn=el("div",{class:"big-n"});{const lr=el("span",{class:"lbl lbl-eye"});lr.append(document.createTextNode(t("port.total")),eyeBtn());ps.append(lr,pbn)}countUp(pbn,tt.totalUSD*fxNow(),v=>money(v),"port");
  if(hasAny()){ps.append(el("div",{class:"small muted"},`${t("port.invest")} ${money(tt.investUSD*fxNow())} · ${t("port.cashL")} ${money(tt.cashUSD*fxNow())}`));
    if(holdings.length&&tt.investUSD)ps.append(el("div",{class:"small port-day "+(tt.dayUSD>=0?"up":"dn"),id:"portDay"},t("port.today",{x:dayTxt(tt)})));
    ps.append(el("div",{class:"small muted port-when"},PyMkt.etiqueta(PyMkt.us().k)+" · "+t("upd.ago",{t:PyMkt.hora(Date.parse(D.generado))})));
    if(cost){const G=gainLocal(holdings),g=G.g;ps.append(el("div",{class:g>=0?"up":"dn"},t(g>=0?"port.youGain":"port.youLose",{x:money(Math.abs(g))+" ("+pctf(G.pc)+")"})))}
    const chips=el("div",{class:"acct-chips"}),accs=Object.entries(tt.byAcct).sort((a,b)=>b[1]-a[1]),apc=pct100(accs.map(x=>x[1]));accs.forEach(([k,v],i)=>{const c=el("span",{class:"acct"+(k?"":" acct-none")});c.append(k?el("b",{},k):el("span",{},t("port.noBroker")),document.createTextNode(" "+apc[i]+" %"));chips.append(c)});ps.append(el("span",{class:"lbl"},t("port.byAcct")),chips)}
  else ps.append(el("p",{class:"small muted"},t("home.moneyEmpty")));
  // Torta (inversiones + ahorro)
  if(tt.cashUSD)by["__cash"]=tt.cashUSD;
  const svg=$("donut"),lg=$("dlegend"),tot=tt.totalUSD;svg.innerHTML="";svg.setAttribute("aria-label",t("port.split"));lg.innerHTML="";const R=84,cx=110,cy=110,C=2*Math.PI*R;let off=0;
  svg.append(sv("circle",{cx,cy,r:R,fill:"none",stroke:"var(--sunk)","stroke-width":"34"}));
  const ent=Object.entries(by).sort((a,b)=>b[1]-a[1]),epc=pct100(ent.map(x=>x[1]));
  const cols=PyColor.lista(ent.map(x=>x[0]));ent.forEach(([s,v],i)=>{const len=C*v/tot,c=cols[i];svg.append(sv("circle",{cx,cy,r:R,fill:"none",stroke:c,"stroke-width":"34",class:"dseg","data-i":i,"stroke-dasharray":`${Math.max(0,len-(ent.length>1?3:0))} ${C}`,"stroke-dashoffset":String(-off),transform:`rotate(-90 ${cx} ${cy})`}));off+=len;
    const it=el("span",{"data-i":i});it.append(el("i",{style:`background:${c}`}),document.createTextNode(`${s==="__cash"?t("port.cashL"):lab(s)} ${epc[i]} %`));lg.append(it)});
  if(!ent.length)lg.append(el("span",{class:"note"},t("port.splitEmpty")));
  /* centro de la rueda: la porción elegida (al empezar, la más grande); tocar una porción o la leyenda la cambia */
  if(ent.length){const tN=sv("text",{x:cx,y:cy-6,"text-anchor":"middle",class:"dc-n"}),tP=sv("text",{x:cx,y:cy+22,"text-anchor":"middle",class:"dc-p"});svg.append(tN,tP);
    const pick=(i,dim=true)=>{const [s0]=ent[i];tN.textContent=s0==="__cash"?t("port.cashL"):lab(s0);tP.textContent=epc[i]+" %";
      svg.querySelectorAll(".dseg").forEach(x=>x.classList.toggle("off",dim&&+x.dataset.i!==i));lg.querySelectorAll("[data-i]").forEach(x=>x.classList.toggle("on",dim&&+x.dataset.i===i))};
    pick(0,false);svg.onclick=e=>{const g=e.target.closest(".dseg");if(g)pick(+g.dataset.i)};lg.onclick=e=>{const g=e.target.closest("[data-i]");if(g)pick(+g.dataset.i)}}
  // Ahorro
  {let mb=$("movesBox");if(!mb){mb=el("details",{class:"card pad an-det",id:"movesBox"});$("v-portfolio").append(mb)}const mv=store.get("moves",[]);mb.hidden=!mv.length;mb.innerHTML="";
    if(mv.length){mb.append(el("summary",{},t("mv.title",{n:mv.length})));const L=el("div",{class:"mv-list"});mv.slice(0,50).forEach(x=>{const r=el("div",{class:"mv-row"});
      r.append(el("span",{class:"note"},new Date(x.d+"T12:00").toLocaleDateString(loc(),{day:"numeric",month:"short"})),el("span",{},t("mv."+x.k,{s:lab(x.s),q:(+x.q).toLocaleString(loc(),{maximumFractionDigits:6})})+(x.acct?" · "+x.acct:"")),el("b",{class:"num"},money((x.v||0)*fxNow())));L.append(r)});mb.append(L)}}
  const cl=$("cashList");cl.innerHTML="";cash.forEach(c=>{const r=el("div",{class:"cash-row"}),x=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕");x.onclick=()=>{const bk=cash.slice();cash=cash.filter(o=>o.id!==c.id);saveHoldings();rPortfolio();toast(t("t.deleted"),()=>{cash=bk;saveHoldings();rPortfolio()})};
    const year=c.rate?" · "+t("div.year",{x:money(cashUSD(c)*fxNow()*c.rate/100)}):"";
    const nmEl=el("span",{class:"stack0"});nmEl.append(el("b",{},c.name),el("span",{class:"note"},(c.acct&&c.acct!==c.name?c.acct:"")+(c.rate?" · "+fix(c.rate,1)+" %":"")+year));r.append(nmEl,el("b",{class:"num"},money(cashUSD(c)*fxNow())),x);cl.append(r)});
  // Dividendos
  const db=$("divBody");db.innerHTML="";let dsum=0;const rowsD=[];
  Object.keys(by).filter(s=>s!=="__cash").forEach(s=>{const per=P[s].div12||0;if(!per)return;const q=holdings.filter(h=>h.s===s).reduce((a,h)=>a+h.q,0),v=q*per;dsum+=v;rowsD.push([s,v,per/P[s].precio*100])});
  /* Los dividendos llegan con la serie de cada activo: si falta alguna (recién importado), se pide y no se dice "ninguno" todavía */
  const dwT=rPortfolio.dwT||(rPortfolio.dwT=new Set()),divWait=Object.keys(by).filter(s=>s!=="__cash"&&P[s].sinSerie&&P[s].hs&&!dwT.has(s));
  if(divWait.length){divWait.forEach(s=>dwT.add(s));PyMkt.ensure(divWait).then(()=>{if(VIEW==="portfolio"&&!document.querySelector(".sheet-wrap"))rPortfolio()})}
  if(!rowsD.length)db.append(el("p",{class:"small muted"},!holdings.length?t("port.splitEmpty"):divWait.length?t("div.wait"):t("div.none")));
  else{db.append(el("div",{class:"big-n sm"},t("div.year",{x:money(dsum*fxNow())})));rowsD.sort((a,b)=>b[1]-a[1]).forEach(([s,v,y])=>{const r=el("div",{class:"cash-row"});r.append(el("b",{},lab(s)),el("span",{class:"note"},fix(y,2)+" %"),el("span",{class:"num"},money(v*fxNow())));db.append(r)})}
  // Alertas (Premium)
  const ab=$("alertsBody");ab.innerHTML="";
  if(!premium){const lk=el("div",{class:"locked"});lk.append(el("div",{class:"blur"},"NVDA 120 · ANT 80 · VOO 600 · BTC 55 000"));const ov=el("div",{class:"over"});ov.append(el("a",{class:"btn pri sm",href:"#premium"},"★ "+t("pr.see")));lk.append(ov);ab.append(lk)}
  else{const syms=[...new Set(holdings.map(b=>b.s))];if(!syms.length)ab.append(el("p",{class:"small muted"},t("port.empty")));
    syms.forEach(s=>{const r=el("div",{class:"alert-row"}),inp=el("input",{type:"number",step:"0.5",min:"0","aria-label":lab(s)});inp.value=alerts[s]??"";
      const b=el("button",{class:"btn sm",type:"button","aria-label":t("mkt.tAlert")});b.innerHTML=ICON.bell;b.onclick=()=>{const v=+inp.value;if(v)alerts[s]=v;else delete alerts[s];store.set("alerts",alerts);toast(t("t.saved"));PyAvisos.trasAlerta()};
      r.append(el("span",{},`${lab(s)} · ${fmtPx(s,D.precios[s].precio)} USD`),inp,b);ab.append(r)})}
}
/* "Agregar a mano": el buscador completo y el mismo formulario de la ficha ("Ya tengo de esta"), en anotar.js */
$("bManual").addEventListener("click",()=>PyAnotar.manual());
$("cCur").addEventListener("change",()=>$("cAmtL").textContent=t("cash.amount",{c:$("cCur").value}));
$("cAdd").addEventListener("click",()=>{const name=$("cNameIn").value.trim()||t("port.cashL"),amt=numVal("cAmt");if(!(amt>0)){toast(t("port.need"));return}
  cash.push({id:Math.random().toString(36).slice(2,9),name,amt,cur:$("cCur").value||CUR,rate:+$("cRate").value||0,acct:$("cAcct").value.trim()});saveHoldings();["cNameIn","cAmt","cRate","cAcct"].forEach(i=>$(i).value="");rPortfolio();toast(t("t.saved"))});

/* ---------- Noticias ---------- */
let ntab=store.get("ntab","you"),nAll=false;
const TAGC=["--p0","--p1","--p2","--p3","--p4","--p5","--p6"];
function rNews(){
  const keys=Object.keys(NEWS.temas).filter(k=>NEWS.temas[k].length);
  const mine=mySyms().filter(s=>keys.includes(s));if(ROUTE_ARG&&keys.includes(safeDec(ROUTE_ARG))){ntab=safeDec(ROUTE_ARG);ROUTE_ARG=""}const tabs=[["you",t("news.mine")],...mine.map(s=>[s,lab(s)]),["MERCADO",t("news.market")],["MUNDO",t("news.world")]];
  if(!tabs.some(x=>x[0]===ntab))ntab="you";
  const box=$("ntabs");box.innerHTML="";tabs.forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(k===ntab)},l);b.addEventListener("click",()=>{ntab=k;nAll=false;store.set("ntab",k);rNews()});box.append(b)});
  {const pk=el("button",{type:"button",class:"pick-btn",id:"newsPick"},"✎ "+t("news.pick"));pk.onclick=()=>pickCompanies(rNews);box.prepend(pk)}
  $("newsAn")?.remove();{const ab=el("button",{type:"button",class:"an-cta",id:"newsAn"});ab.append(el("b",{},t("an.title")),el("span",{},(anInsights()[0]?t(anInsights()[0].k,anInsights()[0].v):t("an.calm"))+" ›"));ab.onclick=()=>openAnalysis("news");box.parentElement.insertBefore(ab,box)}
  $("nLang").checked=store.get("nLang",false);
  const src=ntab==="you"?[...mine,"MERCADO"]:[ntab];
  // Se intercalan los temas (uno de cada uno) para que "Para ti" no muestre primero todo de una sola empresa.
  const lists=src.map(k=>(NEWS.temas[k]||[]).map(n=>({...n,k})).sort((a,b)=>b.d.localeCompare(a.d)));let items=[];
  for(let i=0;lists.some(l=>i<l.length);i++)lists.forEach(l=>{if(l[i])items.push(l[i])});
  const seen=new Set();items=items.filter(n=>{const x=n.t.toLowerCase().slice(0,60);if(seen.has(x))return false;seen.add(x);return true});
  items=$("nLang").checked?items.filter(n=>nSrc(n)===LANG):items.filter(nOk);
  const q=$("nq").value.trim().toLowerCase();if(q)items=items.filter(n=>(n.t+" "+nT(n)+" "+n.f).toLowerCase().includes(q));
  const brief=ntab!=="you"&&brOf(ntab==="MERCADO"?"VOO":ntab);$("aiBrief").hidden=!brief;if(brief)$("aiBriefBody").textContent=brief;
  const list=$("newsList");list.innerHTML="";const total=items.length;
  if(!q){const nv=window.PyNotiVivo?.isla("news",ntab);if(nv)list.append(nv)}/* recién llegadas, arriba */if(!q&&!nAll)items=items.slice(0,14);
  items.forEach((n,i)=>{if(!/^https?:\/\//.test(n.u))return;list.append(newsRow(n));
    if(!premium&&i>=3&&(i-3)%6===0&&i<items.length-1){const ad=el("div",{class:"news-ad"});ad.append(PyAnuncios.espacio("noticias"));list.append(ad)}});
  if(!list.children.length)list.append(el("div",{class:"empty"},t("news.none")));
  if(total>items.length){const m=el("div",{class:"more-btn"}),b=el("button",{class:"btn",type:"button"},t("news.more",{n:total}));b.addEventListener("click",()=>{nAll=true;rNews()});m.append(b);list.append(m)}
}
$("nq").addEventListener("input",rNews);$("nLang").addEventListener("change",()=>{store.set("nLang",$("nLang").checked);rNews()});

/* Montos legibles: se muestran con separadores (3.500.000) y se leen como número */
const numVal=id=>{const v=String($(id).value||"").trim();if(!v)return 0;const n=PyParse.num(v);return Number.isFinite(n)&&n>0&&n<1e13?n:0};
const safeDec=x=>{try{return decodeURIComponent(x||"")}catch(e){return ""}};
function moneyInput(id){const e=$(id);e.type="text";e.inputMode="decimal";e.autocomplete="off";
  const fmt=()=>{const v=numVal(id);e.value=v?v.toLocaleString(loc(),{maximumFractionDigits:2}):""};
  e.addEventListener("blur",fmt);e.addEventListener("focus",()=>{const v=numVal(id);e.value=v?String(v).replace(".",loc().startsWith("en")?".":","):""});fmt()}
/* ---------- Simulador ---------- */
const SC0=()=>[{k:"sim.s0",r:0,c:"var(--faint)"},{k:"sim.s1",r:3,c:"var(--p0)"},{k:"sim.s2",r:7,c:"var(--up)"},{k:"sim.s3",r:10,c:"var(--p4)"}];
let SC=store.get("scen")||SC0();
function simDefaults(){const f=fxNow(),r=v=>{const m=Math.pow(10,Math.max(0,Math.floor(Math.log10(v))-1));return Math.round(v/m)*m};
  const s=store.get("sim");$("sIni").value=s?.ini??r(1000*f);$("sMes").value=s?.mes??r(100*f);$("sSube").value=s?.sube??0;$("sMeta").value=s?.meta??"";$("sAnios").value=s?.y??10}
function grow(P,M,r,Y,up,meta){const o=[P];let v=P,m=M,hit=null;const mr=Math.pow(1+r/100,1/12)-1;
  for(let k=1;k<=Y*12;k++){v=v*(1+mr)+m;if(meta&&hit==null&&v>=meta)hit=k;if(k%12===0){o.push(v);m*=1+up/100}}
  if(meta&&hit==null){let k=Y*12;while(v<meta&&k<1200){k++;v=v*(1+mr)+m;if(k%12===0)m*=1+up/100}if(v>=meta)hit=k}return{o,hit}}
function rSim(){document.querySelectorAll(".cur").forEach(e=>e.textContent=CUR);if(!rSim.init){simDefaults();["sIni","sMes","sMeta"].forEach(moneyInput);rSim.init=true}drawProj();rTM();{const h=$("esSim");if(h)h.replaceChildren(PyEstres.card())}}
function drawProj(){if(VIEW!=="sim")return;
  const P=Math.max(0,numVal("sIni")||0),M=Math.max(0,numVal("sMes")||0),Y=+$("sAnios").value,up=Math.max(0,+$("sSube").value||0),meta=Math.max(0,numVal("sMeta")||0);
  $("sAniosL").textContent=t("sim.years",{n:Y});const res=SC.map(s=>grow(P,M,s.r,Y,up,meta));let put=P,m=M;for(let k=1;k<=Y*12;k++){put+=m;if(k%12===0)m*=1+up/100}
  const yr=new Date().getFullYear();
  chart("projChart","projBox","ptip",{label:t("sim.have",{n:Y}),lines:SC.map((s,k)=>({name:`${t(s.k)} (${s.r} %)`,c:["var(--faint)","var(--p2)","var(--fg)","var(--p1)"][k],w:k===2?2.8:1.8,dash:k===0?"4 4":"none",pts:res[k].o.map((v,i)=>[i,v])})),refs:meta?[{v:meta,label:t("sim.goalL")+" "+short(meta),c:"var(--accent)"}]:[],
    floor0:true,yfmt:short,xfmt:v=>Math.round(v)===0?t("sim.now"):String(yr+Math.round(v)),tipx:v=>v===0?t("sim.now"):t("sim.year",{n:v})+` (${yr+v})`,tipy:(l,q)=>money(q[1])});
  const box=$("scen");box.innerHTML="";box.append(el("h2",{class:"h3"},t("sim.have",{n:Y})),el("p",{class:"small muted"},t("sim.put",{x:money(put)})));
  SC.forEach((s,k)=>{const d=el("div",{class:"sc"+(k===2?" main":"")}),inp=el("input",{type:"number",step:"0.5",min:"-20",max:"30","aria-label":t(s.k)});inp.value=s.r;
    inp.addEventListener("change",()=>{s.r=+inp.value||0;store.set("scen",SC);drawProj()});const pc=el("span",{style:"display:flex;align-items:center;gap:3px"});pc.append(inp,document.createTextNode("%"));
    d.append(el("i",{style:`background:${["var(--faint)","var(--p2)","var(--fg)","var(--p1)"][k]}`}),el("span",{},t(s.k)),pc,el("b",{},short(res[k].o.at(-1))));box.append(d);
    if(meta){const h=res[k].hit;box.append(el("span",{class:"note",style:"padding-left:26px;margin-top:-4px"},h?t("sim.reachX",{x:[Math.floor(h/12)?t(Math.floor(h/12)===1?"u.y1":"u.yN",{n:Math.floor(h/12)}):"",h%12?t(h%12===1?"u.m1":"u.mN",{n:h%12}):""].filter(Boolean).join(" "+t("u.and")+" ")||t("u.mN",{n:0})}):t("sim.noReach")))}});
  const rs=el("button",{class:"btn sm",type:"button",style:"justify-self:start"},t("sim.reset"));rs.addEventListener("click",()=>{store.del("scen");SC=SC0();drawProj()});box.append(rs);
}
["sIni","sMes","sSube","sMeta","sAnios"].forEach(id=>$(id).addEventListener("input",()=>{store.set("sim",{ini:numVal("sIni"),mes:numVal("sMes"),sube:+$("sSube").value,meta:$("sMeta").value,y:+$("sAnios").value});drawProj()}));
/* Máquina del tiempo: con historia larga (data/historia.json, mensual y con dividendos) llega hasta 60 años atrás */
let HIST=null,histP=null;const loadHist=()=>histP||(histP=fetch("data/historia.json",{cache:"no-cache"}).then(r=>r.json()).then(h=>{HIST=h.series;HIST._g=h.generado.slice(0,10);return HIST}).catch(()=>null));
const CRISES=[["1973-10-15","cr.oil"],["1987-10-19","cr.87"],["2000-03-24","cr.com"],["2008-09-15","cr.08"],["2020-03-16","cr.cov"],["2022-06-16","cr.inf"]];
function tmSerie(s){const sr=serie(s),h=(HIST&&HIST[s])||(typeof PyEstres!=="undefined"&&PyEstres.mensual?.(s));if(!h||h.length<13||!(h._g||HIST?._g))return{sr,k:1,long:false};
  /* historia.json trae las populares; el resto (NAFTRAC, WALMEX, UCITS…) viene de data/largo/<s>.json cuando ya se bajó (PyEstres.cargar) */
  /* El valor mensual de historia.json es el CIERRE de ese mes (Yahoo, interval=1mo): va con fecha de fin de mes.
     Antes iba con fecha "-01" y todo quedaba un mes corrido (el pico de una crisis salía más bajo). */
  const finMes=m=>{const[y,mo]=m.split("-").map(Number);return new Date(Date.UTC(y,mo,0)).toISOString().slice(0,10)};
  const g=h._g||HIST._g,k=h.at(-1)[1]/valAt(sr,g),old=h.map(p=>[finMes(p[0]),p[1]]).filter(p=>p[0]<g);return{sr:[...old,...sr.filter(p=>p[0]>=g).map(p=>[p[0],p[1]*k])],k,long:true}}
function rTM(){const S=$("tmSym");if(!S.options.length){ALL.filter(s=>s!=="^VIX"&&s!=="BZ=F").forEach(s=>S.append(el("option",{value:s},s==="VOO"?`S&P 500 (VOO)`:`${lab(s)} · ${nm(s)}`)));const tm=store.get("tm2",{});S.value=tm.s||"VOO";$("tmMode").value=tm.mode||"dca";$("tmAmt").value=tm.amt||+(100*fxNow()).toPrecision(2);$("tmYrs").value=tm.m||360;moneyInput("tmAmt")}
  [...$("tmMode").options].forEach(o=>o.textContent=t(o.dataset.t));drawTM();if(!HIST)loadHist().then(h=>h&&drawTM())}
function drawTM(){if(VIEW!=="sim")return;const s=$("tmSym").value;if(HIST&&!HIST[s]&&typeof PyEstres!=="undefined"&&!PyEstres.listo([s]))PyEstres.cargar([s]).then(()=>{if($("tmSym").value===s)drawTM()});const mode=$("tmMode").value,amt=Math.max(0,numVal("tmAmt")||0),months=+$("tmYrs").value;store.set("tm2",{s,mode,amt,m:months});
  const per=months<24?t("u.m",{n:months}):t("u.y",{n:Math.round(months/12)});$("tmYrsL").textContent=t("sim.ago",{p:per});
  const{sr,k,long}=tmSerie(s),first=T(sr[0][0]),start=Math.max(END-months*30.44*864e5,first),pts=sr.filter(p=>T(p[0])>=start),out=$("tmOut");out.innerHTML="";
  if(pts.length<2||!amt){chart("tmChart","tmBox","tmTip",{h:230,label:t("sim.tm"),lines:[],yfmt:short,xfmt:timeFmt,tipx:timeTip,tipy:()=>""});return}
  // Antes de 2021 no hay tipo de cambio guardado: se calcula en dólares y se pasa a tu moneda con el cambio de hoy.
  const fxOK=CUR==="USD"||!D.fx[CUR]||pts[0][0]>=D.fx[CUR].serie[0][0],fxf=d=>fxOK?fxAt(d):fxNow();
  let units=0,put=0,lastM="";const val=[],pl=[];
  pts.forEach(p=>{const tt=T(p[0]),fx=fxf(p[0]),mo=p[0].slice(0,7);if(mode==="once"?units===0:mo!==lastM){units+=amt/fx/p[1];put+=amt;lastM=mo}val.push([tt,units*p[1]*fx]);pl.push([tt,put])});
  const endV=units*D.precios[s].precio*k*fxNow();if(END>val.at(-1)[0]){val.push([END,endV]);pl.push([END,put])}
  const g=endV-put,ini=fT(T(pts[0][0]),months>=120?{month:"long",year:"numeric"}:{day:"numeric",month:"short",year:"numeric"});
  const stats=[["sim.tmPut",money(put),mode==="once"?t("sim.tmOn",{d:ini}):t("sim.tmEvery",{x:money(amt),d:ini})],["sim.tmNow",money(endV),pctf(g/put*100)],[g>=0?"sim.tmGain":"sim.tmLoss",money(Math.abs(g)),CUR==="USD"||!D.fx[CUR]?"":fxOK?t("sim.tmFx",{a:fix(fxAt(pts[0][0]),0),b:fix(fxNow(),0)}):t("sim.tmFxNow",{c:CUR})]];
  stats.forEach(([l,v,n],i)=>{const d=el("div",{class:"stat"});d.append(el("span",{class:"lbl"},t(l)),el("b",{class:i===2?(g>=0?"up":"dn"):"",...(i>0?{"data-roll":""}:{})},v),el("span",{class:"note"},n));out.append(d)});
  if(put>0&&endV>put*1.5)out.append(el("p",{class:"tm-x",style:"grid-column:1/-1"},t("sim.tmX",{x:fix(endV/put,endV/put<10?1:0)})));
  if(first>END-months*30.44*864e5)out.append(el("p",{class:"note",style:"grid-column:1/-1"},t("sim.tmSince",{s:lab(s),d:fT(first,{day:"numeric",month:"short",year:"numeric"})})));
  if(long)out.append(el("p",{class:"note",style:"grid-column:1/-1"},t("sim.tmDiv")));
  chart("tmChart","tmBox","tmTip",{h:250,label:t("sim.tm"),marks:CRISES.map(([d,l])=>({d,l:t(l)})),lines:[{name:t("sim.value"),c:g>=0?"var(--up)":"var(--down)",pts:val,area:true},{name:t("sim.putL"),c:"var(--muted)",dash:"4 4",w:1.6,pts:pl}],floor0:true,yfmt:short,xfmt:timeFmt,tipx:months>=120?(v=>fT(v,{month:"short",year:"numeric"})):timeTip,tipy:(l,q)=>money(q[1])});
  rollIn(out)}
["tmSym","tmMode","tmAmt","tmYrs"].forEach(id=>$(id).addEventListener("input",drawTM));

/* ---------- Análisis ---------- */
function rAnalysis(){anPage();if(!AN){$("anWk").hidden=true;return}
  $("anDate").textContent=fD(AN.fecha_iso,{weekday:"long",day:"numeric",month:"long",year:"numeric"});$("anTit").textContent=AN.titular[LANG];$("anSub").textContent=AN.bajada[LANG];
  $("anWkT").textContent=AN.titular[LANG];
  const cf=$("anCif");cf.innerHTML="";AN.cifras.forEach(c=>{const d=el("div",{class:"an-c"});d.append(el("span",{},c.l[LANG]),el("b",{class:c.t||""},c.v),el("span",{},c.s[LANG]));cf.append(d)});
  const age=Math.floor((Date.now()-T(AN.fecha_iso))/864e5)-1;$("anOld").hidden=age<3;if(age>=3)$("anOld").textContent=t("an.old",{n:age});
  if(!rAnalysis.done){$("anWk").open=age<=7;rAnalysis.done=1}
  const box=$("anSecs");box.innerHTML="";AN.secciones.forEach((s,i)=>{const c=el("div",{class:"card an-s"+(s.ti?" wide":"")}),h=el("h3"),ul=el("ul");h.append(el("span",{class:"n"},String(i+1)),document.createTextNode(s.titulo[LANG]));
    s.puntos[LANG].forEach(p=>ul.append(el("li",{},p)));c.append(h,ul);box.append(c)});
  const f=$("anSrc");f.innerHTML="";AN.fuentes.forEach(([tx,u])=>{const li=el("li");li.append(el("a",{href:u,target:"_blank",rel:"noopener"},tx));f.append(li)})}

/* ---------- Fechas ---------- */
let etab=store.get("etab","mine");
const pad=n=>String(n).padStart(2,"0"),zs=x=>`${x.getUTCFullYear()}${pad(x.getUTCMonth()+1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00Z`;
const nyOff=f=>{const d=new Date(f+"T12:00:00Z"),h=+new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"numeric",hourCycle:"h23"}).format(d);return 12-h};
function evDates(e){if(e.h){const [h,m]=e.h.split(":").map(Number),s=new Date(T(e.f)+(h+nyOff(e.f))*36e5+m*6e4);return[zs(s),zs(new Date(s.getTime()+36e5))]}
  const n=new Date(T(e.f)+864e5);return[e.f.replace(/-/g,""),`${n.getUTCFullYear()}${pad(n.getUTCMonth()+1)}${pad(n.getUTCDate())}`]}
const gLink=e=>{const [a,b]=evDates(e);return"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent((e.imp?"⭐ ":"")+e.t[LANG])+"&dates="+a+"/"+b+"&details="+encodeURIComponent(e.d[LANG]+"\n\nSeed")};
function icsOne(e){const [a,b]=evDates(e),esc=x=>x.replace(/[\\;,]/g,m=>"\\"+m),dt=e.h?`DTSTART:${a}\r\nDTEND:${b}`:`DTSTART;VALUE=DATE:${a}\r\nDTEND;VALUE=DATE:${b}`;
  return`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//proyecto-py//${LANG}\r\nBEGIN:VEVENT\r\nUID:${e.f}-${encodeURIComponent(e.t.en).slice(0,30)}@proyecto-py\r\nDTSTAMP:${zs(new Date())}\r\n${dt}\r\nSUMMARY:${esc(e.t[LANG])}\r\nDESCRIPTION:${esc(e.d[LANG])}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`}
function rDates(){evSync();
  const url=new URL(`data/fechas-${LANG}.ics`,location.href).href,wc=url.replace(/^https?:/,"webcal:");$("icsUrl").textContent=url;
  $("gcal").href="https://calendar.google.com/calendar/render?cid="+encodeURIComponent(wc);$("webcal").href=wc;
  const tabs=$("evTabs");tabs.innerHTML="";[["mine","dt.mine"],["all","dt.all"],["co","dt.co"],["mk","dt.mk"]].forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(k===etab)},t(l));b.addEventListener("click",()=>{etab=k;store.set("etab",k);rDates()});tabs.append(b)});
  const tl=$("tl");tl.innerHTML="";const today=new Date(new Date().toDateString());let nx=false;const pastBox=el("details",{class:"ev-past"}),pastL=el("div",{class:"stack0"});let np=0;
  {const my=new Set(mySyms());var EVf=EV.filter(e=>etab==="all"||(etab==="mine"?(e.tipo!=="co"||my.has(e.sym)):e.tipo===etab))}EVf.forEach(e=>{const dt=new Date(e.f+"T12:00"),n=Math.floor((dt-today)/864e5),isNext=!nx&&n>=0;if(isNext){nx=true;$("nextEv").textContent=t(n<=0?"dt.next0":n===1?"dt.next1":"dt.next",{t:e.t[LANG],n})}
    const r=el("button",{type:"button",class:"evc"+(n<0?" past":"")+(isNext?" next":"")}),d=el("span",{class:"d"});d.append(el("b",{},e.f.slice(8)),document.createTextNode(fT(T(e.f),{month:"short"})));
    const mid=el("span",{style:"display:grid;min-width:0"}),tg=el("span",{class:"tags"});tg.append(el("span",{class:"tag"},t(e.tipo==="co"?"dt.co":"dt.mk")));if(e.imp)tg.append(el("span",{class:"tag w"},t("dt.imp")));if(e.aprox)tg.append(el("span",{class:"tag soft"},t("dt.approx")));if(e.div)tg.append(el("span",{class:"tag"},t("dv.tag")));if(e.div?.est)tg.append(el("span",{class:"tag soft"},t("dv.estTag")));
    mid.append(tg,el("span",{class:"tt"},e.t[LANG]));if(n>=0){const fl=window.PyFechas?.linea(e);if(fl)mid.append(el("span",{class:"fx-row"},fl.txt))}r.append(d,mid,el("span",{class:"cd num small muted"},n<0?t("dt.past"):t("dt.d",{n})));r.onclick=()=>eventSheet(e,n);if(n<0){np++;pastL.append(r)}else tl.append(r)});
  if(np){const sm=el("summary",{},t("dt.pastN",{n:np}));pastBox.append(sm,pastL);tl.append(pastBox)}}
function eventSheet(e,n){sheet(s=>{s.classList.add("ev-sheet");s._ev=e;const tg=el("div",{class:"tags"});tg.append(el("span",{class:"tag"},t(e.tipo==="co"?"dt.co":"dt.mk")));if(e.sym)tg.append(el("span",{class:"tag"},lab(e.sym)));if(e.imp)tg.append(el("span",{class:"tag w"},t("dt.imp")));if(e.aprox)tg.append(el("span",{class:"tag soft"},t("dt.approx")));if(e.div)tg.append(el("span",{class:"tag"},t("dv.tag")));if(e.div?.est)tg.append(el("span",{class:"tag soft"},t("dv.estTag")));
  s.append(tg,el("h2",{"data-glos":""},e.t[LANG]),el("div",{class:"meta"},fD(e.f,{weekday:"long",day:"numeric",month:"long",year:"numeric"})+(e.h?" · "+e.h+" (NY)"+(window.PyDev?.horaLocal?.(e)||""):"")+" · "+(n<0?t("dt.past"):t("dt.d",{n}))),el("p",{"data-glos":""},e.d[LANG]));
  /* Por qué te importa a ti (fechas.js): Premium completo; sin Premium, el adelanto con los grupos y activos */
  {const fx=window.PyFechas?.seccion(e,n);if(fx)s.append(fx)}
  if(n>=0){const r=el("div",{class:"row"}),ics=el("button",{class:"btn",type:"button"},"⬇ .ics");r.append(el("a",{class:"btn pri",href:gLink(e),target:"_blank",rel:"noopener"},"＋ Google Calendar"),ics);
    ics.onclick=()=>{const u=URL.createObjectURL(new Blob([icsOne(e)],{type:"text/calendar"})),a2=el("a",{href:u,download:e.f+".ics"});document.body.append(a2);a2.click();a2.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};s.append(r)}
  /* Enviar la fecha por el chat de la app (adjunto "date", ver dev.js) */
  if(window.PyMsg){const sf=el("button",{class:"btn ev-send",type:"button"},"➤ "+t("m.sendFriend"));sf.onclick=()=>window.PyDev?.sendDate(e);s.append(sf)}})}
$("copyIcs").addEventListener("click",()=>navigator.clipboard.writeText($("icsUrl").textContent).then(()=>toast(t("dt.copied")),()=>{const r=document.createRange();r.selectNodeContents($("icsUrl"));getSelection().removeAllRanges();getSelection().addRange(r)}));

/* ---------- Pasos ---------- */
const defSteps=()=>t("st.defaults").split("|").map(x=>({t:x,done:false}));
let steps=store.get("steps");
const saveSteps=()=>store.set("steps",steps);
function rSteps(){const list=steps||defSteps(),ol=$("steps");ol.innerHTML="";
  const own=()=>{if(!steps){steps=list;}};
  list.forEach((s,i)=>{const li=el("li",{class:s.done?"done":""}),cb=el("input",{type:"checkbox","aria-label":"✓"}),tx=el("textarea",{class:"tx",rows:"1","aria-label":t("st.stepN",{n:i+1})}),ops=el("div",{class:"ops"});
    cb.checked=s.done;cb.addEventListener("change",()=>{own();s.done=cb.checked;saveSteps();rSteps()});tx.value=s.t;const fit=()=>{tx.style.height="auto";tx.style.height=tx.scrollHeight+"px"};tx.addEventListener("input",fit);tx.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();tx.blur()}});requestAnimationFrame(fit);document.fonts?.ready.then(fit);tx.addEventListener("change",()=>{own();s.t=tx.value.replace(/\s+/g," ").trim()||s.t;saveSteps()});
    const mk=(sym,f)=>{const b=el("button",{class:"ob",type:"button"},sym);b.addEventListener("click",()=>{own();f();saveSteps();rSteps()});ops.append(b)};
    mk("↑",()=>{if(i>0)[steps[i-1],steps[i]]=[steps[i],steps[i-1]]});mk("↓",()=>{if(i<steps.length-1)[steps[i+1],steps[i]]=[steps[i],steps[i+1]]});mk("✕",()=>steps.splice(i,1));
    li.append(cb,tx,ops);ol.append(li)});
  const d=list.filter(s=>s.done).length;$("stepCount").textContent=t("st.of",{a:d,b:list.length});$("stepBar").style.width=(list.length?d/list.length*100:0)+"%"}
$("stepForm").addEventListener("submit",e=>{e.preventDefault();const v=$("stepNew").value.trim();if(!v)return;if(!steps)steps=defSteps();steps.push({t:v,done:false});saveSteps();$("stepNew").value="";rSteps()});
$("stepsReset").addEventListener("click",e=>confirmBtn(e.currentTarget,()=>{steps=null;store.del("steps");rSteps()}));

/* ---------- Premium y ajustes ---------- */
function srcText(){const m=D?.menciones;const p=document.querySelector('[data-t="set.srcTxt"]');if(!p||!m?.length)return;p.textContent=t("set.srcDyn",{m:m.map(x=>/^Banco Central Europeo/.test(x)?t("src.ecb"):x).join(", ")})}
function rPremium(){window.PyPremium?.page();$("prState").textContent=""}
const CURS=[["USD","US$"],["EUR","€"],["GBP","£"],["MXN","MX$"],["BRL","R$"],["COP","COL$"],["ARS","AR$"],["CLP","CL$"],["PEN","S/"],["CAD","CA$"],["JPY","¥"]].filter(c=>c[0]==="USD"||D?.fx?.[c[0]]);
function rSettings(){
  {const w=$("setWhat");if(w)w.href=LANG==="es"?"conoce/":"conoce/en/"}
  const sl=$("setLang");sl.innerHTML="";LANGS.forEach(([c,n])=>sl.append(el("option",{value:c},n)));sl.value=LANG;sl.onchange=()=>setLang(sl.value);{const ps=$("setPremS");if(ps)ps.textContent=premium?t("set.premOn"):t("pr.sub")}
  const sc=$("setCur");sc.innerHTML="";CURS.forEach(([c,s])=>sc.append(el("option",{value:c},`${c} · ${s}`)));sc.value=CUR;
  const st=$("setTheme");st.innerHTML="";[["system","set.system"],["light","set.light"],["dark","set.dark"]].forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(store.get("theme","system")===k)},t(l));b.addEventListener("click",()=>{store.set("theme",k);applyTheme();rSettings()});st.append(b)});
  $("setPie").checked=store.get("homePie",true);PyCuenta.draw();PyMedir.draw();PyAvisos.draw();if(ROUTE_ARG==="contacto")setTimeout(openContact,300);srcText();window.PyDev?.draw();
}
function setLang(c){LANG=c;store.set("lang",c);applyI18n();buildNav();header();route()}
$("setCur").addEventListener("change",e=>{const f0=fxNow();CUR=e.target.value;const r=fxNow()/f0;
  /* los montos guardados en la moneda anterior se convierten a la nueva */
  {const tm=store.get("tm2",null);if(tm&&tm.amt){tm.amt=Math.round(tm.amt*r);store.set("tm2",tm);const tA=$("tmAmt");if(tA)tA.value=tm.amt.toLocaleString(loc())}
   const pc=store.get("planC",null);if(pc&&pc.a){pc.a=Math.round(pc.a*r);store.set("planC",pc)}}store.set("cur",CUR);rSim.init=false;store.del("sim");header();toast(t("t.saved"))});
$("setWelcome").addEventListener("click",()=>welcome(a=>{applyI18n();buildNav();header();route()}));
$("ctBtn").addEventListener("click",()=>openContact());
$("setTour")?.addEventListener("click",()=>{PyTour.reset();location.hash="#home"});
$("setShare")?.addEventListener("click",()=>sharePy());
$("setBrokers")?.addEventListener("click",()=>openBrokers());
$("setPie").addEventListener("change",e=>{store.set("homePie",e.target.checked);toast(t("t.saved"))});
/* El viejo interruptor "Modo demo: activar Premium" se quitó: ahora Premium sí/no está solo en el modo desarrollador (dev.js). */
$("expBtn").addEventListener("click",()=>{const dump={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("py."))dump[k]=localStorage.getItem(k)}
  const u=URL.createObjectURL(new Blob([JSON.stringify(dump,null,1)],{type:"application/json"})),a=el("a",{href:u,download:"seed-respaldo.json"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)});
/* Importar un respaldo: solo claves py.* con texto válido; las listas deben ser listas. Si hay cuenta, se sube enseguida. */
const LISTS=["py.holdings","py.cash","py.watch","py.moves"];
$("impFile").addEventListener("change",async e=>{let d;try{d=JSON.parse(await e.target.files[0].text())}catch(x){toast(t("set.bad"));return}
  const ok=d&&typeof d==="object"&&!Array.isArray(d)?Object.entries(d).filter(([k,v])=>{if(!k.startsWith("py.")||k==="py.lastSync"||typeof v!=="string")return false;
    try{const x=JSON.parse(v);return !LISTS.includes(k)||Array.isArray(x)&&x.every(o=>k==="py.watch"?typeof o==="string":o&&typeof o==="object")}catch(_){return false}}):[];
  if(!ok.length){toast(t("set.bad"));e.target.value="";return}
  ok.forEach(([k,v])=>localStorage.setItem(k,v));toast(t("set.imported"));try{if(window.PyCuenta?.hay())await PyCuenta.push()}catch(_){}setTimeout(()=>location.reload(),600)});
$("wipeBtn").addEventListener("click",e=>confirmBtn(e.currentTarget,async()=>{Object.keys(localStorage).filter(k=>k.startsWith("py.")).forEach(k=>localStorage.removeItem(k));
  try{if(window.PyCuenta?.hay())await PyCuenta.push()}catch(_){}location.reload()}));
let installEv=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEv=e;$("installBtn").hidden=false});
$("installBtn").addEventListener("click",()=>installEv&&installEv.prompt());

/* ---------- Bienvenida (2 pasos) ---------- */
const CUR_BY_LANG={es:"USD",en:"USD",pt:"BRL",fr:"EUR",de:"EUR"};
const CUR_BY_ZONE={Bogota:"COP",Mexico_City:"MXN",Monterrey:"MXN",Sao_Paulo:"BRL",Buenos_Aires:"ARS",Santiago:"CLP",Lima:"PEN",London:"GBP",Toronto:"CAD",Tokyo:"JPY",Madrid:"EUR",Paris:"EUR",Berlin:"EUR",Lisbon:"EUR",Rome:"EUR"};
function guessCur(){const z=(Intl.DateTimeFormat().resolvedOptions().timeZone||"").split("/").pop();return CUR_BY_ZONE[z]||CUR_BY_LANG[LANG]||"USD"}
function onboarding(done){
  const o=$("onb");o.hidden=false;if(!store.get("cur"))CUR=guessCur();
  const step=n=>o.querySelectorAll(".onb-step").forEach(s=>s.hidden=+s.dataset.step!==n);
  const draw=()=>{applyI18n();const L=$("onbLangs");L.innerHTML="";LANGS.forEach(([c,n])=>{const b=el("button",{type:"button","aria-pressed":String(c===LANG)},n);b.onclick=()=>{LANG=c;store.set("lang",c);draw()};L.append(b)});
    const C=$("onbCur");C.innerHTML="";CURS.forEach(([c,sy])=>C.append(el("option",{value:c},`${c} · ${sy}`)));C.value=CUR};
  $("onbCur").onchange=e=>{CUR=e.target.value};
  $("onbNext").onclick=()=>{store.set("cur",CUR);step(2)};
  o.querySelectorAll("[data-onb]").forEach(b=>b.onclick=()=>{store.set("onboarded",true);o.hidden=true;const k=b.dataset.onb;done(k==="skip");if(k!=="skip")PyImport.open(k)});
  step(1);draw()}

/* Precio fuera de horario: ya no se mezcla con el precio oficial; ver PyMkt.ext en mercado.js */
/* ---------- Arranque ---------- */
async function boot(){
  applyI18n();buildNav();
  const get=(f,def)=>fetch("data/"+f,{cache:"no-cache"}).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{if(def===undefined)throw e;return def});
  try{[D,NEWS,AN,BR,EV]=await Promise.all([PyMkt.cargar(get),get("noticias.json",{temas:{}}),get("analisis.json",{}),get("resumenes.json",{}),get("eventos.json",[])]);EV_RAW=Array.isArray(EV)?EV:[];evSync()}
  catch(e){const k=$("skel");k.innerHTML="";const b=el("button",{class:"btn pri",type:"button"},t("off.retry"));b.onclick=()=>location.reload();
    k.append(el("span",{class:"logo big"},"Seed"),el("p",{class:"muted",style:"margin:16px 24px;text-align:center"},t("off.msg")),b);return}
  /* Los datos pueden llegar antes que los scripts que van después de app.js (cuenta.js, informe.js, semanal.js…):
     con caché rápida salía "PyCuenta is not defined" y claves crudas en Inicio. Se espera a que estén todos. */
  if(document.readyState==="loading")await new Promise(ok=>document.addEventListener("DOMContentLoaded",ok,{once:true}));
  if(CUR!=="USD"&&!D.fx?.[CUR])CUR="USD";document.body.classList.remove("loading");$("skel").remove();ALL=PyMkt.base();END=PyMkt.end();
  CURS.splice(0,CURS.length,...[["USD","US$"],["EUR","€"],["GBP","£"],["MXN","MX$"],["BRL","R$"],["COP","COL$"],["ARS","AR$"],["CLP","CL$"],["PEN","S/"],["CAD","CA$"],["JPY","¥"]].filter(c=>c[0]==="USD"||D.fx[c[0]]));
  // Vista previa para capturas: ?shot=1 salta la bienvenida y el anuncio y usa compras de ejemplo (no guarda nada).
  const Q=new URLSearchParams(location.search),SHOT=Q.has("shot");if(SHOT&&!Q.has("anim"))document.documentElement.classList.add("noanim");
  if(SHOT){if(Q.get("mode"))mode=Q.get("mode");document.documentElement.classList.toggle("hide-money",Q.has("hide"));if(Q.get("nivel"))store.set("nivel",Q.get("nivel"));if(Q.get("lang"))LANG=Q.get("lang");if(Q.get("cur"))CUR=Q.get("cur");premium=Q.has("premium");applyI18n();buildNav();
    if(!Q.has("empty")&&!holdings.length){holdings=[{id:"a",s:"VOO",q:.0944,px:635.54,d:"2026-11-20",acct:"Hapi",fx:fxAt("2026-11-20")},{id:"b",s:"ANT",q:.39,px:88.91,d:"2026-11-20",acct:"Hapi",fx:fxAt("2026-11-20")},{id:"c",s:"NVDA",q:.5,px:null,d:"2026-11-20",acct:"Hapi",fx:fxAt("2026-11-20")},{id:"d",s:"GOOGL",q:.13,px:190,d:"2025-11-20",acct:"eToro",fx:fxAt("2025-11-20")},{id:"e",s:"BTC-USD",q:.001,px:61000,d:"2026-10-01",acct:"Binance",fx:fxAt("2026-10-01")}];cash=[{id:"f",name:"CDT",amt:240000,cur:"COP",rate:13,acct:"Lulo"}]}}
  header();
  setTimeout(()=>{if(IS_SHOT||window.PyCuenta?.cliente?.()?.user)PySocial.start().catch(()=>{})},4000);
  PyImport.init();PyCuenta.init();PyVivo.init();route();if(SHOT&&Q.has("an"))openAnalysis();if(SHOT&&Q.has("brokers"))openBrokers();if(SHOT&&Q.get("plan")){store.set("plan",Q.get("plan"));route()}if(SHOT&&Q.get("hold"))holdSheet(Q.get("hold"),Q.get("hm")||"buy");
  const start=(action)=>{applyI18n();buildNav();header();{route();if(action&&action.startsWith("imp:"))setTimeout(()=>PyImport.open(action.slice(4),{first:true}),400)}};
  if((SHOT&&Q.has("onb"))||(!SHOT&&!store.get("onboarded")))welcome(start,+(Q.get("welstep")||0));else if(SHOT&&Q.has("ad"))interstitial();else if(!SHOT)store.set("visits",store.get("visits",0)+1);
  if(SHOT){if(!Q.has("anim"))document.documentElement.classList.add("noanim");const sh=Q.get("sheet");
    if(sh==="asset")assetSheet(Q.get("s")||"NVDA");if(sh==="news")newsSheet({...NEWS.temas.NVDA[0],k:"NVDA"});if(sh==="event")eventSheet(EV[2],19);if(Q.get("les"))openLesson(Q.get("les"),+(Q.get("lesk")||0))}
  if(SHOT&&Q.get("vt"))PyVideo.open(+Q.get("vt"));
  if(SHOT&&Q.has("glos"))setTimeout(()=>{PyGlos.scan();$("glosBtn")?.click()},120);
  if(SHOT&&Q.has("wide"))setTimeout(()=>{const W=innerWidth,o=[];document.querySelectorAll("body *").forEach(n=>{const r=n.getBoundingClientRect();if(r.width&&r.right>W+1)o.push((n.id?"#"+n.id:n.tagName.toLowerCase()+"."+[...n.classList].join("."))+" r="+Math.round(r.right))});const d=document.createElement("pre");d.style.cssText="position:fixed;top:0;left:0;right:0;z-index:99;background:#000;color:#0f0;font:10px monospace;padding:6px;white-space:pre-wrap;max-height:80vh;overflow:auto";d.textContent="W="+W+" sw="+document.documentElement.scrollWidth+"\n"+o.slice(0,60).join("\n");document.body.append(d)},200);
  if(SHOT&&Q.get("imp")){PyImport.open(Q.get("imp"));if(Q.get("impq"))PyImport.review(Q.get("impq"),Q.get("imp"),"")}
  /* Solo se redibuja si cambia el ancho: abrir el teclado del celular (o que se esconda la barra del navegador) cambia
     solo el alto, y redibujar ahí borraba lo escrito y cerraba el teclado. */
  let rt,lastW=innerWidth;addEventListener("resize",()=>{if(Math.abs(innerWidth-lastW)<2)return;clearTimeout(rt);rt=setTimeout(()=>{lastW=innerWidth;render()},150)});
  if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
}
boot();
/* Atajos de teclado en computador: N = anotar compra, O = ocultar montos, Esc lo maneja cada ventana */
document.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)||a?.isContentEditable)return;
  if(document.querySelector(".sheet-wrap,.wel,.story")||!$("impModal").hidden)return;const k=e.key.toLowerCase();
  if(k==="n"){e.preventDefault();PyImport.open("menu")}else if(k==="o"){e.preventDefault();setHide(!document.documentElement.classList.contains("hide-money"))}});
document.querySelector(".add-cta")?.setAttribute("aria-keyshortcuts","N");
{const c=$("setHide");if(c){c.checked=document.documentElement.classList.contains("hide-money");c.addEventListener("change",()=>setHide(c.checked))}}

/* ---------- Calidad de vida (prueba con 5 personas) ---------- */
/* Saltar al contenido: con Tab, el primer enlace lleva directo a la pantalla (sin cambiar la dirección) */
document.querySelector(".skip-link")?.addEventListener("click",e=>{e.preventDefault();const v=$("v-"+VIEW),h=v?.querySelector("h1,h2")||v;if(!h)return;if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");h.focus()});
/* Con teclado: al abrir una pantalla desde el menú, el foco pasa a su título (antes se quedaba en el menú) */
let kbdNav=0;addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")kbdNav=performance.now()},true);
/* Volver atrás deja la pantalla donde estaba (mismo punto de la lista) */
const SCR={};let scrT=0;addEventListener("scroll",()=>{clearTimeout(scrT);scrT=setTimeout(()=>{SCR[location.hash||"#home"]=scrollY},120)},{passive:true});
let navN=history.state?.qaN||0;if(!navN){navN=1;try{history.replaceState(Object.assign({},history.state,{qaN:1}),"")}catch(e){}}
addEventListener("hashchange",()=>{const st=history.state;let back=false;
  if(st?.qaN){back=st.qaN<navN;navN=st.qaN}else{navN++;try{history.replaceState(Object.assign({},st,{qaN:navN}),"")}catch(e){}}
  if(back&&SCR[location.hash]>0){const y=SCR[location.hash];requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,y)))}
  const a=document.activeElement;if(performance.now()-kbdNav<1000&&a&&a.closest?.("#sidenav,#tabs,#subnav,.top-actions,.brand")){const v=$("v-"+VIEW),h=v?.querySelector("h1,h2");if(h){if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
  if(!IS_SHOT)try{localStorage.setItem("seed.lastRoute",JSON.stringify({h:location.hash,ts:Date.now()}))}catch(e){}});
/* Si Atrás cae en la entrada de una hoja o de "Anotar" que ya se cerró, se salta (no hay toques de Atrás "muertos") */
addEventListener("popstate",e=>{const s=e.state;if(!(s?.sheet||s?.imp))return;setTimeout(()=>{const h=history.state;if((h?.sheet&&!document.querySelector(".sheet-wrap.open"))||(h?.imp&&!h?.sheet&&$("impModal").hidden))history.back()},30)});
/* Al volver a abrir la app (menos de 2 horas después) sigues donde estabas */
if(!IS_SHOT&&!location.hash&&store.get("onboarded")){try{const lr=JSON.parse(localStorage.getItem("seed.lastRoute")||"null");if(lr&&Date.now()-lr.ts<2*36e5&&/^#[a-z]/.test(lr.h))history.replaceState(history.state,"",lr.h)}catch(e){}}
/* Más atajos en computador: / buscar · 1–5 pestañas · C cambia de modo · ? ayuda */
function keysHelp(){if(document.querySelector(".keys-sheet"))return;sheet(s=>{s.classList.add("keys-sheet");s.append(el("h2",{},t("qa.keysT")));const g=el("div",{class:"keys-list"});
  [["N","qa.kN"],["O","qa.kO"],["/","qa.kS"],["1 – 5","qa.kTabs"],["C","qa.kC"],["Esc","qa.kEsc"],["?","qa.kHelp"]].forEach(([k,l])=>g.append(el("kbd",{},k),el("span",{},t(l))));s.append(g)})}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("phModal").hidden){$("phModal").hidden=true;return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)||a?.isContentEditable)return;
  if(document.querySelector(".sheet-wrap,.wel,.story,#acctWall,.tour")||!$("impModal").hidden)return;const k=e.key;
  if(k==="?"){e.preventDefault();keysHelp()}
  else if(k==="/"){e.preventDefault();if(VIEW!=="search")location.hash="#search";setTimeout(()=>$("sq")?.focus(),80)}
  else if(/^[1-5]$/.test(k)){const n=NAV[+k-1];if(n){e.preventDefault();if(n[0]==="x-post")$("tabs").querySelector('[data-v="x-post"]')?.click();else location.hash="#"+n[0]}}
  else if(k==="c"||k==="C"){e.preventDefault();goMode(!isSoc(),true)}});
/* Tirar hacia abajo para actualizar (solo en la app instalada: en el navegador ya existe) */
(()=>{if(!matchMedia("(display-mode: standalone)").matches||!("ontouchstart" in window))return;let y0=null,x0=0,dy=0,ind=null;
  const reset=()=>{y0=null;dy=0;if(ind){ind.style.transform="";ind.style.opacity=""}};
  addEventListener("touchstart",e=>{if(scrollY>0||e.touches.length!==1||VIEW==="chat"||document.querySelector(".sheet-wrap,.wel,.story,.st-ov,#acctWall")||!$("impModal").hidden)return;
    let n=e.target;for(;n&&n!==document.body;n=n.parentElement)if(n.scrollTop>0)return;y0=e.touches[0].clientY;x0=e.touches[0].clientX},{passive:true});
  addEventListener("touchmove",e=>{if(y0==null)return;const p=e.touches[0];dy=p.clientY-y0;if(dy<0||Math.abs(p.clientX-x0)>dy){if(dy<-10||Math.abs(p.clientX-x0)>30)reset();return}
    if(!ind){ind=el("div",{class:"ptr","aria-hidden":"true"});ind.append(el("i"),el("span",{},t("qa.pull")));document.body.append(ind)}
    ind.lastChild.textContent=t(dy>90?"qa.pull":"qa.pull0");ind.style.transform=`translate(-50%,${Math.min(dy,120)*.6-70}px)`;ind.style.opacity=Math.min(1,dy/90)},{passive:true});
  addEventListener("touchend",()=>{if(y0==null)return;if(dy>90&&ind){ind.classList.add("go");ind.style.transform="translate(-50%,0)";setTimeout(()=>location.reload(),250)}else reset()},{passive:true})})();
