"use strict";
/* Seed — "Tu semana" (Premium): qué pasó con tu dinero en los últimos 7 días, explicado en simple.
   Todo se calcula EN EL TELÉFONO con reglas y los datos que ya tiene la app (precios, noticias, fechas, plan):
   cuánto cambió y por qué (qué inversión aportó más, qué noticias, comparación con el S&P 500), qué fechas vienen,
   cómo va tu constancia y "a largo plazo" (si sigues tu plan, rango de resultados con la historia real del S&P 500).
   No usa IA. Gancho para un texto con IA opcional (pipeline/ia.py --semanal, apagado; ver docs/costos-ia.md):
   si PY_CONFIG.semanaIA es true se lee la fila propia de la tabla semana_ia; con "IA de ejemplo" del modo
   desarrollador se muestra data/semana-ia-ejemplo.json.
   Dónde aparece: tarjeta en el Inicio los lunes (o al abrir la app después de 7 días sin entrar) y página #semana
   (entrada desde Análisis). Se comparte por chat como adjunto "ins" con sem:1 (solo porcentajes, nunca montos).
   Además: avisos de prueba del modo desarrollador (probar). */
const PySemana=(()=>{
  const DIA=864e5;
  const dev=()=>!!window.PyDev?.on?.();
  const siempre=()=>dev()&&!!window.PyDev?.semSiempre?.();
  const r1=v=>v==null||!isFinite(v)?null:Math.round(v*10)/10;
  const E=(tag,at,...k)=>{const x=el(tag,at||{});k.forEach(y=>{if(y!=null&&y!=="")x.append(y)});return x};
  const signo=v=>(v>=0?"+":"−")+money(Math.abs(v));
  const m0=v=>new Intl.NumberFormat(loc(),{style:"currency",currency:CUR,maximumFractionDigits:0}).format(v);

  /* ---------- ¿Cuándo se muestra la tarjeta del Inicio? ---------- */
  {const prev=store.get("semAbre",0),now=Date.now();if(prev&&now-prev>=7*DIA)store.set("semPend",1);if(!prev||now-prev>36e5)store.set("semAbre",now)}
  const hoy0=()=>new Date(new Date().toDateString()).getTime();
  function toca(){if(siempre())return true;if(store.get("semVisto",0)>=hoy0())return false;
    return new Date().getDay()===1||!!store.get("semPend",0)}
  function visto(){store.set("semVisto",Date.now());store.del("semPend")}

  /* ---------- Cálculo ---------- */
  const precioHace=(s,ms)=>{const sr=serie(s);return sr&&sr.length?valAt(sr,ms):null};
  function racha(){const ms=new Set(holdings.map(h=>String(h.d||"").slice(0,7)).filter(Boolean)),d=new Date();d.setDate(1);
    const key=()=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");if(!ms.has(key()))d.setMonth(d.getMonth()-1);
    let k=0;while(ms.has(key())&&k<600){k++;d.setMonth(d.getMonth()-1)}return k}
  function calc(){const hoy=todayISO(),fin=T(hoy),ini=fin-7*DIA,P=D.precios,fx=fxNow();
    const by={};let base=0,end=0,nuevo=0;
    holdings.forEach(h=>{const p=P[h.s];if(!p)return;const hd=h.d?T(h.d):0,dentro=hd>ini;
      const pIni=dentro?(h.px||precioHace(h.s,hd)||p.precio):precioHace(h.s,ini);if(!pIni)return;
      const a=h.q*pIni,b=h.q*p.precio;if(dentro)nuevo+=a;base+=a;end+=b;
      const o=by[h.s]||(by[h.s]={s:h.s,a:0,b:0});o.a+=a;o.b+=b});
    const cos=Object.values(by).map(o=>{const p0=precioHace(o.s,ini),w=p0?(P[o.s].precio/p0-1)*100:null;return{s:o.s,c:(o.b-o.a)*fx,w,peso:end?o.b/end*100:0}})
      .sort((x,y)=>Math.abs(y.c)-Math.abs(x.c));
    let cambio=(end-base)*fx,pct=base>0?(end-base)/base*100:0;
    const v0=precioHace("VOO",ini);let sp=v0&&P.VOO?(P.VOO.precio/v0-1)*100:null;
    /* Con historia diaria: la semana encadenada día a día (PyInforme.semanaCadena), para que los días, el total y lo que
       aportó cada posición cuadren entre sí. Las compras de la semana no cuentan como subida. */
    const z=window.PyInforme?.semanaCadena?.();
    if(z&&z.dias.length){pct=z.total;cambio=z.cambio*fx;if(z.sp!=null)sp=z.sp;
      cos.forEach(o=>{if(z.sem[o.s]!=null)o.w=z.sem[o.s];o.ap=z.aportes[o.s]||0;o.c=o.ap/100*z.v0*fx});cos.sort((x,y)=>Math.abs(y.c)-Math.abs(x.c))}
    /* noticias de la semana de lo que más pesó en el cambio */
    const syms=cos.slice(0,3).map(c=>c.s),nws=[];let pos=0,neg=0;
    syms.forEach(s=>{(typeof newsOf==="function"?newsOf(s):[]).filter(n=>Date.now()-nDate(n)<7*DIA).forEach(n=>{const k=toneOf(n.t);if(k>0)pos++;else if(k<0)neg++;nws.push({n,s,k})})});
    nws.sort((a,b)=>(syms.indexOf(a.s)-syms.indexOf(b.s))||(nDate(b.n)-nDate(a.n)));
    /* fechas de los próximos 7 días que te tocan (mercado o tus empresas) */
    const my=new Set(mySyms()),today=new Date(new Date().toDateString());
    const evs=(Array.isArray(EV)?EV:[]).map(e=>({e,n:Math.floor((new Date(e.f+"T12:00")-today)/DIA)}))
      .filter(x=>x.n>=0&&x.n<=7&&(x.e.tipo!=="co"||!x.e.sym||my.has(x.e.sym))).slice(0,6);
    /* constancia: meses seguidos con compras, lo puesto este mes y el plan */
    const mes=hoy.slice(0,7),esteMes=holdings.filter(h=>String(h.d||"").startsWith(mes)).reduce((a,h)=>a+h.q*(h.px||precioHace(h.s,T(h.d))||0),0)*fx;
    const zz=z&&z.dias.length;
    return{ini:zz?T(z.desde):ini,fin:zz?T(z.dias.at(-1).f):fin,base:base*fx,end:end*fx,cambio,pct,sp,cos,nuevo:nuevo*fx,nws,pos,neg,evs,racha:racha(),esteMes,
      plan:typeof anPlan==="function"?anPlan():null,planMes:typeof planMonthly==="function"?planMonthly():0,total:totals().totalUSD*fx}}
  /* Rango a 10 años (percentiles 10/50/90 de periodos reales del S&P 500) con lo que tienes + tu aporte mensual */
  function largo(c){if(typeof histRange!=="function"||typeof grow2!=="function")return null;const h=120,rg=histRange("VOO",h);if(!rg)return null;
    if(typeof HIST!=="undefined"&&!HIST&&!largo.pidio){largo.pidio=1;loadHist()?.then(x=>{if(x&&VIEW==="semana")page()})}
    const C=c.plan==="more"?c.planMes:0,sc=rg.p.map(R=>grow2(c.total,C,h,R).end);return{sc,puesto:c.total+C*h,C,desde:rg.from,kind:rg.kind}}

  /* ---------- Frases ---------- */
  const rango=c=>fT(c.ini,{day:"numeric",month:"short"})+" – "+fT(c.fin,{day:"numeric",month:"short"});
  function titular(c){return t(Math.abs(c.pct)<.3?"sem.flat":c.pct>0?"sem.up":"sem.dn",{x:pctf(c.pct).replace(/^[+−]/,""),v:signo(c.cambio)})}
  function frasePor(c){const top=c.cos[0];if(!top||Math.abs(c.cambio)<.005)return t("sem.whyNone");
    return t(top.c>=0?"sem.whyUp":"sem.whyDn",{s:nm(top.s),x:top.w==null?"":pctf(top.w),v:top.c>=0?signo(top.c):money(Math.abs(top.c))})}
  function fraseSP(c){if(c.sp==null)return"";const d=c.pct-c.sp;return t(Math.abs(d)<.5?"sem.spSame":d>0?"sem.spBetter":"sem.spWorse",{m:pctf(c.sp)})}
  function fraseNoticias(c){if(!c.nws.length)return t("sem.nNone");const s=nm(c.nws[0].s);
    return t(c.pos>=c.neg+2?"sem.nPos":c.neg>=c.pos+2?"sem.nNeg":"sem.nMix",{n:c.nws.length,p:c.pos,q:c.neg,s})}
  function fraseConstancia(c){const out=[];out.push(c.racha>=2?t("sem.streak",{n:c.racha}):c.racha===1?t("sem.streak1"):t("sem.streak0"));
    if(c.nuevo>0)out.push(t("sem.added",{v:money(c.nuevo)}));
    if(c.plan==="more"&&c.planMes>0)out.push(c.esteMes>=c.planMes*.95?t("sem.planOk",{v:money(c.esteMes),p:money(c.planMes)}):t("sem.planLeft",{v:money(c.esteMes),p:money(c.planMes),r:money(Math.max(0,c.planMes-c.esteMes))}));
    else if(!c.plan)out.push(t("sem.planNone"));return out}

  /* ---------- Tarjeta del Inicio ---------- */
  function home(){if(!holdings.length||!toca()||!D?.precios?.VOO)return null;const c=calc();
    const card=E("section",{class:"card sem-home"+(premium?"":" locked"),id:"homeSemana"});
    const hd=E("div",{class:"sem-hd"});hd.append(E("span",{class:"sem-k"},"✦ "+t("sem.title")+" · "+rango(c)),E("span",{class:"pill-pr"},"★ Premium"));card.append(hd);
    const nums=E("div",{class:"sem-nums"});
    nums.append(E("div",{class:"sem-n"},E("span",{class:"lbl"},t("sem.you")),E("b",{class:"sem-big "+(c.pct>=0?"up":"dn")},pctf(c.pct)),E("span",{class:"note num"},signo(c.cambio))));
    if(c.sp!=null)nums.append(E("div",{class:"sem-n"},E("span",{class:"lbl"},"S&P 500"),E("b",{class:"sem-mid "+(c.sp>=0?"up":"dn")},pctf(c.sp))));
    /* Sin Premium: el número real de su semana (el "ajá") y, debajo, lo que falta explicar, con sus propios datos */
    if(!premium){const top=[...c.cos].sort((a,b)=>Math.abs(b.c)-Math.abs(a.c))[0];
      const ul=E("ul",{class:"sem-mini sem-teaser"});ul.append(E("li",{},"🔎 "+t(top?"sem.tWhy":"sem.tWhy0")));
      if(c.evs.length)ul.append(E("li",{},"◷ "+t(c.evs.length===1?"sem.ev1":"sem.evN",{n:c.evs.length})));ul.append(E("li",{},"🌱 "+t("sem.tPlan")));
      const g=E("a",{class:"an-gate",href:"#premium"},E("b",{class:"lk"},t("sem.lockT")),E("span",{class:"note"},t("sem.lockS")),E("span",{class:"btn pri sm"},t("an.gateBtn")));
      card.append(nums,ul,g);if(!siempre()){const ok=E("button",{class:"btn sm ghost sem-ok",type:"button"},t("sem.done"));ok.onclick=()=>{visto();card.classList.add("bye");setTimeout(()=>card.remove(),260)};card.append(ok)}return card}
    card.append(nums,E("p",{class:"sem-line"},frasePor(c)));
    const ul=E("ul",{class:"sem-mini"});
    if(c.evs.length)ul.append(E("li",{},"◷ "+t(c.evs.length===1?"sem.ev1":"sem.evN",{n:c.evs.length})));
    ul.append(E("li",{},"🌱 "+fraseConstancia(c)[0]));card.append(ul);
    const f=E("div",{class:"sem-foot"}),go=E("a",{class:"btn pri sm",href:"#semana"},t("sem.open")+" ›"),ok=E("button",{class:"btn sm",type:"button"},t("sem.done"));
    ok.onclick=()=>{visto();card.classList.add("bye");setTimeout(()=>card.remove(),260)};f.append(go);if(!siempre())f.append(ok);card.append(f);return card}

  /* ---------- Entrada en la página de Análisis ---------- */
  function entry(){if(!mySyms().length)return null;const a=E("a",{class:"card sem-entry",href:"#semana"});
    a.append(E("span",{class:"sem-eic","aria-hidden":"true"},"✦"),E("span",{class:"stack0"},E("b",{},t("sem.title")),E("span",{class:"note"},t("sem.entryS"))),E("span",{class:"pill-pr"},"★ Premium"),E("span",{class:"chev","aria-hidden":"true"},"›"));return a}

  /* ---------- Página #semana ---------- */
  function sec(tit,ic){const s=E("section",{class:"card pad sem-sec"});s.append(E("h3",{},tit));return s}  /* títulos sin emoji delante (docs/marca.md) */
  function barras(c){const box=E("div",{class:"sem-bars",role:"img"});const mx=Math.max(1,Math.abs(c.pct),Math.abs(c.sp||0));
    const fila=(l,v)=>{const r=E("div",{class:"sem-br"}),tr=E("span",{class:"sem-tr"}),b=E("i",{class:v>=0?"up":"dn"});b.style.width=Math.max(2,Math.abs(v)/mx*50)+"%";if(v<0)b.style.right="50%";else b.style.left="50%";tr.append(b);r.append(E("span",{class:"sem-bl"},l),tr,E("b",{class:"num "+(v>=0?"up":"dn")},pctf(v)));box.append(r)};
    fila(t("sem.youS"),c.pct);if(c.sp!=null)fila("S&P 500",c.sp);box.setAttribute("aria-label",t("sem.you")+" "+pctf(c.pct)+(c.sp!=null?" · S&P 500 "+pctf(c.sp):""));return box}
  async function iaBox(c){const cfg=window.PY_CONFIG||{};let txt=null,ej=false,est=null;
    /* Texto estructurado (función de servidor "informe", tipo "semana"; o el ejemplo de data/informe-ejemplo.json) */
    try{est=await window.PyInforme?.iaTexto?.("semana");if(est?.ej)ej=true}catch(e){}
    if(!est)try{if(dev()&&localStorage.getItem("seeddev.iaej")==="1"){const d=await fetch("data/semana-ia-ejemplo.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null);txt=d?.t?.[LANG]||d?.t?.en;ej=!!txt}
      else if(cfg.semanaIA&&window.PyCuenta?.hay?.()){const {sb,user}=PyCuenta.cliente();const r=await sb.from("semana_ia").select("texto,semana").eq("user_id",user.id).order("semana",{ascending:false}).limit(1).maybeSingle();const x=r.data?.texto?.[LANG]||null;if(x&&typeof x==="object")est=x;else txt=x}}catch(e){}
    const s=sec(t("sem.iaT"),"✦");s.classList.add("sem-ia");if(ej)s.querySelector("h3").append(" ",E("span",{class:"tag soft"},t("sem.iaEj")));
    if(est){if(est.titulo)s.append(E("p",{class:"sem-iat"},est.titulo));(est.parrafos||[]).forEach(p=>s.append(E("p",{},p)));
      if(est.dias?.length){const ul=E("ul",{class:"sem-iad"});est.dias.forEach(d=>ul.append(E("li",{},E("b",{},fD(d.f,{weekday:"short",day:"numeric"})+" "),d.texto)));s.append(ul)}
      if(est.vigilar?.length){s.append(E("span",{class:"lbl"},t("inf.s.vigilar")));const ul=E("ul",{class:"sem-list"});est.vigilar.forEach(v=>ul.append(E("li",{},v)));s.append(ul)}}
    else if(txt)String(txt).split(/\n+/).forEach(p=>s.append(E("p",{},p)));
    else{const b=c&&window.PyInforme?.botonIA?.("semana",PyInforme.semanaEntrada(c),()=>page());if(!b)return null;s.append(b)}
    s.append(E("small",{class:"note"},t("sem.iaNote")));return s}
  function page(){const box=$("semBody");if(!box)return;box.innerHTML="";visto();
    document.querySelectorAll("#v-semana [data-t]").forEach(e=>e.textContent=t(e.dataset.t));
    if(!holdings.length){const c=E("section",{class:"card pad"});c.append(E("p",{},t("sem.empty")));c.append(E("a",{class:"btn pri",href:"#portfolio"},t("home.addMore")));box.append(c);return}
    const c=calc();$("semSub").textContent=rango(c);
    /* 1) Lo que pasó */
    const hero=E("section",{class:"card pad sem-hero"});hero.append(E("p",{class:"sem-h"},titular(c)),barras(c),E("p",{},fraseSP(c)));
    if(c.nuevo>0)hero.append(E("p",{class:"note"},t("sem.newNote",{v:money(c.nuevo)})));box.append(hero);
    /* Sin Premium (v77): de qué trata el resto de tu semana (sus partes y tus activos), sin el contenido */
    if(!premium){const top=[...c.cos].sort((a,b)=>Math.abs(b.c)-Math.abs(a.c)).slice(0,4).map(x=>x.s);
      box.append(PyAdelanto.caja({id:"semana",cls:"sem-adl",t:t("sem.lockT"),s:t("sem.lockS"),syms:top,
        partes:[{l:t("sem.iaT")},{l:t("sem.whyT"),r:c.cos.length?PyAdelanto.n("adl.nAssets",Math.min(5,c.cos.length)):""},{l:t("sem.newsT"),r:c.nws.length?PyAdelanto.n("adl.nNews",c.nws.length):""},{l:t("sem.nextT"),r:c.evs.length?PyAdelanto.n("adl.nDates",c.evs.length):""},{l:t("sem.steadyT")},{l:t("sem.longT")}]}));return}
    /* 1b) La semana explicada con IA (si existe; o el botón para pedirla) */
    {const ia=E("div",{});box.append(ia);iaBox(c).then(x=>{if(x)ia.replaceWith(x)})}
    /* 2) Por qué */
    {const s=sec(t("sem.whyT"),"🔎");s.append(E("p",{},frasePor(c)));const mx=Math.max(...c.cos.map(x=>Math.abs(x.c)),1e-9),ul=E("div",{class:"sem-cos"});
      c.cos.slice(0,5).forEach(x=>{const b=E("button",{type:"button",class:"sem-co"}),bar=E("span",{class:"sem-cb"}),i=E("i",{class:x.c>=0?"up":"dn"});i.style.width=Math.max(3,Math.abs(x.c)/mx*100)+"%";bar.append(i);
        b.append(E("span",{class:"st-tile "+((x.w||0)>=0?"up":"dn")},lab(x.s).slice(0,5)),E("span",{class:"stack0"},E("b",{},nm(x.s)),bar),E("span",{class:"sem-cv"},E("b",{class:"num "+(x.c>=0?"up":"dn")},signo(x.c)),E("small",{class:"note"},x.w==null?"":t("an.f.w",{x:pctf(x.w)}))));
        b.onclick=()=>typeof insightSheet==="function"&&insightSheet({s:x.s,k:(x.w||0)>=0?"an.wUp":"an.wDn",v:{s:lab(x.s),x:fix(Math.abs(x.w||0),1)},wk:1,mv:(x.w||0)/100});ul.append(b)});
      s.append(ul);box.append(s)}
    /* 2b) Día a día y cada inversión en la semana (informe.js) */
    (window.PyInforme?.semanaSecs?.(c)||[]).forEach(x=>box.append(x));
    /* 3) Noticias */
    {const s=sec(t("sem.newsT"),"📰");s.append(E("p",{},fraseNoticias(c)));if(c.nws.length&&typeof storyCard==="function"){const g=E("div",{class:"ins-news sem-news"});c.nws.slice(0,3).forEach(x=>g.append(storyCard(x.n,false)));s.append(g)}
      s.append(E("small",{class:"note"},t("st.maybe")));box.append(s)}
    /* 4) Lo que viene */
    {const s=sec(t("sem.nextT"),"◷");if(!c.evs.length)s.append(E("p",{class:"note"},t("sem.nextNone")));
      c.evs.forEach(({e,n})=>{const b=E("button",{type:"button",class:"an-ev sem-ev"});b.append(E("span",{class:"an-ic"},"◷"),E("span",{},(e.t[LANG]||e.t.en)+(e.sym&&mySyms().includes(e.sym)?" · "+lab(e.sym):"")),E("small",{class:"note"},n===0?t("wk.today"):n===1?t("wk.tomorrow"):fD(e.f,{weekday:"long",day:"numeric"})));b.onclick=()=>eventSheet(e,n);s.append(b)});box.append(s)}
    /* 5) Constancia */
    {const s=sec(t("sem.steadyT"),"🌱");const ul=E("ul",{class:"sem-list"});fraseConstancia(c).forEach(x=>ul.append(E("li",{},x)));s.append(ul);
      if(!c.plan||(c.plan==="more"&&!c.planMes)){const b=E("button",{class:"btn sm",type:"button"},t("sem.setPlan")+" ›");b.onclick=()=>typeof openAnalysis==="function"?openAnalysis("plan"):location.hash="#analysis";s.append(b)}box.append(s)}
    /* 6) A largo plazo */
    {const s=sec(t("sem.longT"),"⏳"),L=largo(c);
      if(!L)s.append(E("p",{class:"note"},"—"));else{
        s.append(E("p",{},L.C>0?t("sem.longPlan",{a:money(L.C)}):t("sem.longHold")));
        const g=E("div",{class:"sem-tiles"});[["sm.bad","dn",0],["sm.mid","",1],["sm.good","up",2]].forEach(([k,cl,i])=>g.append(E("div",{class:"sem-tile "+cl},E("span",{class:"lbl"},t(k)),E("b",{class:"num"},m0(L.sc[i])))));
        s.append(g,E("p",{class:"note"},t("sem.longPut",{v:m0(L.puesto)})+" "+t(L.kind==="hist"?"sem.longSrc":"sem.longModel",{d:L.desde})))}
      box.append(s)}
    /* 8) Compartir y aviso */
    {const r=E("div",{class:"ss-act sem-act"});if(window.PyMsg){const sf=E("button",{class:"btn pri",type:"button"},"➤ "+t("m.sendFriend"));sf.onclick=()=>enviar(c);r.append(sf)}
      const a=E("a",{class:"btn",href:"#analysis"},t("an.open"));r.append(a);box.append(r)}
    box.append(E("p",{class:"sm-disc"},t("sem.disc")))}

  /* ---------- Compartir (adjunto "ins" con sem:1; solo %) ---------- */
  function enviar(c){if(!premium){location.hash="#premium";return}
    window.PyMsg?.share({t:"ins",sem:1,k:"sem.title",p:{w:r1(c.pct),sp:r1(c.sp)},top:c.cos.slice(0,3).map(x=>({s:x.s,w:r1(x.w)})),
      ev:c.evs.length,ra:c.racha,f:todayISO()})}
  function att(a,c){c.classList.add("ins","sem-att");const kick="✦ "+t("sem.title");
    const ch=E("span",{class:"m-chips"});const w=a.p?.w,sp=a.p?.sp;
    if(w!=null)ch.append(E("span",{class:"an-chip "+(w>=0?"up":"dn")},t("sem.attW",{x:pctf(w)})));if(sp!=null)ch.append(E("span",{class:"an-chip "+(sp>=0?"up":"dn")},"S&P 500 "+pctf(sp)));
    const top=(Array.isArray(a.top)?a.top:[]).filter(x=>x&&typeof x.s==="string").slice(0,3).map(x=>lab(x.s)+(x.w!=null?" "+pctf(+x.w):"")).join(" · ");
    c.append(E("span",{class:"m-att-k"},kick),E("b",{class:"m-att-h"},w==null?t("sem.title"):t(Math.abs(w)<.3?"sem.attFlat":w>0?"sem.attUp":"sem.attDn",{x:pctf(Math.abs(w)).replace(/^[+−]/,"")})),ch);
    if(top)c.append(E("span",{class:"note"},t("sem.attTop",{s:top})));if(a.ra>0)c.append(E("span",{class:"note"},"🌱 "+t(a.ra===1?"sem.streak1":"sem.streak",{n:a.ra})));
    c.onclick=()=>{location.hash="#semana"};return c}

  /* ---------- Avisos de prueba (modo desarrollador) ---------- */
  function avisosDePrueba(){const P=D.precios,mine=mySyms(),own=typeof ownSyms==="function"?ownSyms():[];
    const out=[];const first=own[0]||mine[0]||"VOO";
    {const all=[...new Set([...own,...mine])].flatMap(s=>(typeof newsOf==="function"?newsOf(s):[]).slice(0,1));const n=all.sort((a,b)=>nDate(b)-nDate(a))[0];
      out.push({k:"news",ic:"📰",title:t("sem.pN",{s:lab(n?.k||first)}),body:n?(typeof nT==="function"?nT(n):n.t):t("sem.pNx"),url:"#news"+(n?.k?"?"+n.k:"")})}
    {const s=(mine.length?mine:["NVDA"]).filter(x=>P[x]).sort((a,b)=>Math.abs(P[b].cambio)-Math.abs(P[a].cambio))[0]||"VOO",v=P[s]?.cambio||0;
      out.push({k:"move",ic:v>=0?"▲":"▼",title:t(v>=0?"sem.pUp":"sem.pDn",{s:lab(s),x:pctf(Math.abs(v)).replace(/^[+−]/,"")}),body:t("sem.pMoveB"),url:"#market?"+encodeURIComponent(s)})}
    {const today=new Date(new Date().toDateString()),my=new Set(mine),ev=(Array.isArray(EV)?EV:[]).map(e=>({e,n:Math.floor((new Date(e.f+"T12:00")-today)/DIA)})).filter(x=>x.n>=1&&(x.e.tipo!=="co"||my.has(x.e.sym)))[0];
      out.push({k:"date",ic:"◷",title:t("sem.pDate"),body:ev?(ev.e.t[LANG]||ev.e.t.en)+(ev.e.h?" · "+ev.e.h+" NY":""):t("sem.pDatex"),url:"#dates"})}
    {let b=t("sem.pWeekx");try{if(holdings.length&&P.VOO){const c=calc();b=t("sem.pWeekB",{x:pctf(c.pct),m:c.sp==null?"—":pctf(c.sp)})}}catch(e){}
      out.push({k:"week",ic:"✦",title:t("sem.title"),body:b,url:"#semana"})}
    out.push({k:"msg",ic:"💬",title:t("sem.pMsg"),body:t("sem.pMsgB"),url:"#msgs"});return out}
  let pila=null;
  function banner(a,i){if(!pila||!pila.isConnected){pila=E("div",{class:"sem-avisos","aria-live":"polite"});document.body.append(pila)}
    const b=E("button",{type:"button",class:"sem-aviso"});b.style.setProperty("--d",(i*.12)+"s");
    b.append(E("span",{class:"sem-aic","aria-hidden":"true"},a.ic),E("span",{class:"stack0"},E("small",{class:"note"},"Seed · "+t("sem.pNow")),E("b",{},a.title.startsWith(a.ic)?a.title.slice(a.ic.length).trim():a.title),E("span",{},a.body)));
    const x=()=>{b.classList.add("bye");setTimeout(()=>{b.remove();if(pila&&!pila.children.length){pila.remove();pila=null}},250)};
    b.onclick=()=>{x();location.hash=a.url};pila.append(b);setTimeout(x,9000+i*700)}
  async function probar(){const L=avisosDePrueba();L.forEach((a,i)=>setTimeout(()=>banner(a,i),i*450));
    let sis=false;try{if("Notification" in window&&Notification.permission==="granted"&&navigator.serviceWorker){const reg=await navigator.serviceWorker.ready;
      for(const a of L){await reg.showNotification(a.title,{body:a.body,icon:"icon-192.png",badge:"icon-192.png",tag:"prueba-"+a.k,data:{url:a.url}})}sis=true}}catch(e){console.warn("avisos de prueba",e)}
    setTimeout(()=>toast(t(sis?"sem.pSys":"sem.pNoSys")),L.length*450+300);return sis}

  return{home,entry,page,calc,att,toca,probar,avisosDePrueba};
})();
window.PySemana=PySemana;

Object.assign(TXT,{
"sem.title":["Tu semana","Your week","Sua semana","Votre semaine","Deine Woche"],
"sem.sub":["Qué pasó con tu dinero en los últimos 7 días, explicado en simple","What happened to your money in the last 7 days, in plain words","O que aconteceu com seu dinheiro nos últimos 7 dias, explicado de forma simples","Ce qui est arrivé à votre argent ces 7 derniers jours, expliqué simplement","Was in den letzten 7 Tagen mit deinem Geld passiert ist, einfach erklärt"],
"sem.entryS":["Qué pasó con tu dinero en 7 días, por qué y lo que viene","What happened to your money in 7 days, why, and what's next","O que aconteceu com seu dinheiro em 7 dias, por quê e o que vem","Votre argent sur 7 jours : ce qui s'est passé, pourquoi, et la suite","Dein Geld in 7 Tagen: was passiert ist, warum und was kommt"],
"sem.youS":["Lo tuyo","Yours","O seu","Vous","Deins"],
"sem.you":["Tu dinero invertido","Your invested money","Seu dinheiro investido","Votre argent investi","Dein angelegtes Geld"],
"sem.up":["Esta semana tu dinero invertido subió {x} ({v}).","This week your invested money went up {x} ({v}).","Nesta semana seu dinheiro investido subiu {x} ({v}).","Cette semaine, votre argent investi a monté de {x} ({v}).","Diese Woche ist dein angelegtes Geld um {x} gestiegen ({v})."],
"sem.dn":["Esta semana tu dinero invertido bajó {x} ({v}).","This week your invested money went down {x} ({v}).","Nesta semana seu dinheiro investido caiu {x} ({v}).","Cette semaine, votre argent investi a baissé de {x} ({v}).","Diese Woche ist dein angelegtes Geld um {x} gefallen ({v})."],
"sem.flat":["Esta semana tu dinero invertido casi no cambió ({v}).","This week your invested money barely changed ({v}).","Nesta semana seu dinheiro investido quase não mudou ({v}).","Cette semaine, votre argent investi a peu bougé ({v}).","Diese Woche hat sich dein angelegtes Geld kaum verändert ({v})."],
"sem.whyUp":["Lo que más lo empujó hacia arriba fue {s} ({x} en la semana): aportó {v}.","The biggest push up came from {s} ({x} this week): it added {v}.","O que mais empurrou para cima foi {s} ({x} na semana): somou {v}.","La plus forte hausse vient de {s} ({x} sur la semaine) : {v}.","Am stärksten nach oben zog {s} ({x} in der Woche): {v}."],
"sem.whyDn":["Lo que más lo bajó fue {s} ({x} en la semana): restó {v}.","The biggest drag was {s} ({x} this week): it took away {v}.","O que mais puxou para baixo foi {s} ({x} na semana): tirou {v}.","Le plus gros frein vient de {s} ({x} sur la semaine) : {v}.","Am stärksten nach unten zog {s} ({x} in der Woche): {v}."],
"sem.whyNone":["Ninguna de tus inversiones se movió de forma importante.","None of your investments moved much.","Nenhum dos seus investimentos se moveu muito.","Aucun de vos placements n'a beaucoup bougé.","Keine deiner Anlagen hat sich stark bewegt."],
"sem.spSame":["El S&P 500 (las 500 empresas más grandes de EE. UU.) hizo {m}: te fue parecido al mercado.","The S&P 500 (the 500 biggest US companies) did {m}: you did about the same as the market.","O S&P 500 (as 500 maiores empresas dos EUA) fez {m}: você foi parecido com o mercado.","Le S&P 500 (les 500 plus grandes entreprises américaines) a fait {m} : comme le marché.","Der S&P 500 (die 500 größten US-Firmen) machte {m}: ungefähr wie der Markt."],
"sem.spBetter":["El S&P 500 (las 500 empresas más grandes de EE. UU.) hizo {m}: a lo tuyo le fue mejor que al mercado.","The S&P 500 (the 500 biggest US companies) did {m}: yours did better than the market.","O S&P 500 (as 500 maiores empresas dos EUA) fez {m}: o seu foi melhor que o mercado.","Le S&P 500 (les 500 plus grandes entreprises américaines) a fait {m} : vous avez fait mieux que le marché.","Der S&P 500 (die 500 größten US-Firmen) machte {m}: deine Anlagen liefen besser als der Markt."],
"sem.spWorse":["El S&P 500 (las 500 empresas más grandes de EE. UU.) hizo {m}: a lo tuyo le fue peor que al mercado.","The S&P 500 (the 500 biggest US companies) did {m}: yours did worse than the market.","O S&P 500 (as 500 maiores empresas dos EUA) fez {m}: o seu foi pior que o mercado.","Le S&P 500 (les 500 plus grandes entreprises américaines) a fait {m} : vous avez fait moins bien que le marché.","Der S&P 500 (die 500 größten US-Firmen) machte {m}: deine Anlagen liefen schlechter als der Markt."],
"sem.newNote":["Esta semana pusiste {v} nuevos: no cuentan como ganancia ni pérdida.","You put in {v} of new money this week: it doesn't count as gain or loss.","Nesta semana você colocou {v} novos: não contam como ganho nem perda.","Vous avez ajouté {v} cette semaine : ce n'est ni un gain ni une perte.","Diese Woche hast du {v} neu eingezahlt: das zählt weder als Gewinn noch als Verlust."],
"sem.whyT":["¿Por qué?","Why?","Por quê?","Pourquoi ?","Warum?"],
"sem.newsT":["Noticias que lo pudieron mover","News that may have moved it","Notícias que podem ter movido","Actualités qui ont pu jouer","Nachrichten, die es bewegt haben könnten"],
"sem.nPos":["Esta semana salieron {n} noticias de {s} y tus otras empresas grandes. Buenas: {p}; malas: {q}. Pesaron más las buenas.","{n} news items this week about {s} and your other big holdings. Good: {p}; bad: {q}. The good ones weighed more.","Saíram {n} notícias de {s} e das suas outras empresas grandes. Boas: {p}; ruins: {q}. Pesaram mais as boas.","{n} actualités cette semaine sur {s} et vos autres grosses lignes. Bonnes : {p} ; mauvaises : {q}. Les bonnes l'emportent.","{n} Nachrichten diese Woche zu {s} und deinen anderen großen Werten. Gut: {p}; schlecht: {q}. Die guten überwogen."],
"sem.nNeg":["Esta semana salieron {n} noticias de {s} y tus otras empresas grandes. Buenas: {p}; malas: {q}. Pesaron más las malas.","{n} news items this week about {s} and your other big holdings. Good: {p}; bad: {q}. The bad ones weighed more.","Saíram {n} notícias de {s} e das suas outras empresas grandes. Boas: {p}; ruins: {q}. Pesaram mais as ruins.","{n} actualités cette semaine sur {s} et vos autres grosses lignes. Bonnes : {p} ; mauvaises : {q}. Les mauvaises l'emportent.","{n} Nachrichten diese Woche zu {s} und deinen anderen großen Werten. Gut: {p}; schlecht: {q}. Die schlechten überwogen."],
"sem.nMix":["Esta semana salieron {n} noticias de {s} y tus otras empresas grandes, sin un tono claro. Tócalas para ver de qué tratan.","{n} news items this week about {s} and your other big holdings, with no clear tone. Tap to see what they're about.","Saíram {n} notícias de {s} e das suas outras empresas grandes, sem tom claro. Toque para ver.","{n} actualités cette semaine sur {s} et vos autres grosses lignes, sans ton net. Touchez pour lire.","{n} Nachrichten diese Woche zu {s} und deinen anderen großen Werten, ohne klare Richtung. Antippen zum Lesen."],
"sem.nNone":["No hubo noticias de tus empresas que más se movieron: puede haber sido el ánimo general del mercado.","No news about your biggest movers: it may have been the general market mood.","Não houve notícias das suas empresas que mais se moveram: pode ter sido o clima geral do mercado.","Pas d'actualité sur vos plus fortes variations : peut-être l'humeur générale du marché.","Keine Nachrichten zu deinen größten Bewegungen: vielleicht die allgemeine Marktstimmung."],
"sem.nextT":["Lo que viene en los próximos 7 días","Coming up in the next 7 days","O que vem nos próximos 7 dias","À venir dans les 7 prochains jours","Was in den nächsten 7 Tagen kommt"],
"sem.nextNone":["No hay fechas importantes para lo tuyo en los próximos 7 días.","No key dates for your investments in the next 7 days.","Não há datas importantes para o seu nos próximos 7 dias.","Pas de date clé pour vos placements dans les 7 prochains jours.","Keine wichtigen Termine für deine Anlagen in den nächsten 7 Tagen."],
"sem.ev1":["Viene 1 fecha que te toca en los próximos 7 días","1 date that matters to you in the next 7 days","Vem 1 data que te afeta nos próximos 7 dias","1 date vous concerne dans les 7 prochains jours","1 Termin für dich in den nächsten 7 Tagen"],
"sem.evN":["Vienen {n} fechas que te tocan en los próximos 7 días","{n} dates that matter to you in the next 7 days","Vêm {n} datas que te afetam nos próximos 7 dias","{n} dates vous concernent dans les 7 prochains jours","{n} Termine für dich in den nächsten 7 Tagen"],
"sem.steadyT":["Tu constancia","Your consistency","Sua constância","Votre régularité","Deine Beständigkeit"],
"sem.streak":["Llevas {n} meses seguidos metiendo dinero. La constancia es lo que más pesa a largo plazo.","You've added money {n} months in a row. Consistency is what matters most in the long run.","Você colocou dinheiro {n} meses seguidos. A constância é o que mais pesa no longo prazo.","{n} mois d'affilée à investir. La régularité compte le plus sur le long terme.","Du zahlst seit {n} Monaten in Folge ein. Beständigkeit zählt langfristig am meisten."],
"sem.streak1":["Este mes ya metiste dinero. Si lo repites cada mes, se vuelve costumbre.","You've added money this month. Repeat it every month and it becomes a habit.","Este mês você já colocou dinheiro. Repetindo todo mês, vira hábito.","Vous avez investi ce mois-ci. Répété chaque mois, ça devient une habitude.","Diesen Monat hast du schon eingezahlt. Jeden Monat wiederholt, wird es zur Gewohnheit."],
"sem.streak0":["Este mes todavía no has anotado compras. No pasa nada: lo importante es el hábito, no el momento.","You haven't logged any buys this month yet. That's fine: the habit matters more than the timing.","Este mês você ainda não anotou compras. Tudo bem: o hábito importa mais que o momento.","Aucun achat noté ce mois-ci. Pas grave : l'habitude compte plus que le moment.","Diesen Monat noch keine Käufe erfasst. Kein Problem: die Gewohnheit zählt mehr als der Zeitpunkt."],
"sem.added":["Esta semana pusiste {v} nuevos.","You put in {v} this week.","Nesta semana você colocou {v}.","Vous avez ajouté {v} cette semaine.","Diese Woche hast du {v} eingezahlt."],
"sem.planOk":["Tu plan es {p} al mes y este mes llevas {v}: vas al día.","Your plan is {p} a month and you've put in {v} this month: you're on track.","Seu plano é {p} por mês e este mês você já colocou {v}: em dia.","Votre plan : {p} par mois ; ce mois-ci {v} : vous êtes à jour.","Dein Plan: {p} pro Monat; diesen Monat {v}: du liegst im Plan."],
"sem.planLeft":["Tu plan es {p} al mes y este mes llevas {v}. Te faltan {r} para cumplirlo.","Your plan is {p} a month and you've put in {v} this month. {r} to go.","Seu plano é {p} por mês e este mês você colocou {v}. Faltam {r}.","Votre plan : {p} par mois ; ce mois-ci {v}. Il reste {r}.","Dein Plan: {p} pro Monat; diesen Monat {v}. Es fehlen {r}."],
"sem.planNone":["Aún no elegiste tu plan: con él te digo si vas al día.","You haven't picked your plan yet: with it I can tell you if you're on track.","Você ainda não escolheu seu plano: com ele digo se está em dia.","Vous n'avez pas encore choisi votre plan : avec lui, je vous dis si vous êtes à jour.","Du hast noch keinen Plan gewählt: damit sage ich dir, ob du im Plan liegst."],
"sem.setPlan":["Elegir mi plan","Pick my plan","Escolher meu plano","Choisir mon plan","Meinen Plan wählen"],
"sem.longT":["A largo plazo","In the long run","No longo prazo","Sur le long terme","Langfristig"],
"sem.longPlan":["Si sigues tu plan ({a} al mes) durante 10 años, así habría terminado tu dinero en periodos reales del S&P 500:","If you follow your plan ({a} a month) for 10 years, here's how your money would have ended up in real S&P 500 periods:","Se seguir seu plano ({a} por mês) por 10 anos, assim teria terminado seu dinheiro em períodos reais do S&P 500:","Si vous suivez votre plan ({a} par mois) pendant 10 ans, voici où aurait fini votre argent sur des périodes réelles du S&P 500 :","Wenn du deinem Plan ({a} pro Monat) 10 Jahre folgst, so hätte dein Geld in echten S&P-500-Zeiträumen geendet:"],
"sem.longHold":["Si dejas lo que tienes 10 años sin sacar ni meter más, así habría terminado en periodos reales del S&P 500:","If you leave what you have for 10 years without adding or taking out, here's how it would have ended in real S&P 500 periods:","Se deixar o que tem por 10 anos sem tirar nem colocar, assim teria terminado em períodos reais do S&P 500:","Si vous laissez ce que vous avez 10 ans sans rien ajouter ni retirer, voici où cela aurait fini sur des périodes réelles du S&P 500 :","Wenn du dein Geld 10 Jahre liegen lässt, ohne ein- oder auszuzahlen, so hätte es in echten S&P-500-Zeiträumen geendet:"],
"sem.longPut":["En total habrías puesto {v}.","In total you'd have put in {v}.","No total você teria colocado {v}.","Au total vous auriez mis {v}.","Insgesamt hättest du {v} eingezahlt."],
"sem.longSrc":["Calculado con la historia real del S&P 500 desde {d}. Es el pasado, no una predicción.","Calculated with real S&P 500 history since {d}. It's the past, not a prediction.","Calculado com a história real do S&P 500 desde {d}. É o passado, não uma previsão.","Calculé avec l'historique réel du S&P 500 depuis {d}. C'est le passé, pas une prévision.","Berechnet mit der echten S&P-500-Historie seit {d}. Vergangenheit, keine Prognose."],
"sem.longModel":["Estimado con cómo se ha movido el S&P 500 desde {d}. Es una estimación, no una predicción.","Estimated from how the S&P 500 has moved since {d}. It's an estimate, not a prediction.","Estimado com como o S&P 500 se moveu desde {d}. É uma estimativa, não uma previsão.","Estimé d'après les mouvements du S&P 500 depuis {d}. C'est une estimation, pas une prévision.","Geschätzt aus den Bewegungen des S&P 500 seit {d}. Eine Schätzung, keine Prognose."],
"sem.iaT":["Resumen escrito con IA","Summary written with AI","Resumo escrito com IA","Résumé rédigé par IA","Mit KI geschriebene Zusammenfassung"],
"sem.iaEj":["Ejemplo","Example","Exemplo","Exemple","Beispiel"],
"sem.iaNote":["Lo escribe una IA con tus porcentajes (nunca tus montos). Puede equivocarse y no es un consejo.","Written by an AI from your percentages (never your amounts). It can be wrong and it isn't advice.","Escrito por uma IA com suas porcentagens (nunca seus valores). Pode errar e não é conselho.","Rédigé par une IA à partir de vos pourcentages (jamais vos montants). Elle peut se tromper ; ce n'est pas un conseil.","Von einer KI aus deinen Prozenten geschrieben (nie deinen Beträgen). Kann sich irren, keine Beratung."],
"sem.open":["Ver mi semana","See my week","Ver minha semana","Voir ma semaine","Meine Woche ansehen"],
"sem.done":["Listo, lo vi","Got it","Pronto, vi","C'est vu","Gesehen"],
"sem.lockT":["El porqué de tu semana está en Premium","The why behind your week is in Premium","O porquê da sua semana está no Premium","Le pourquoi de votre semaine est dans Premium","Das Warum deiner Woche gibt es mit Premium"],
"sem.tWhy":["Qué empresa movió más tu dinero y la noticia detrás","Which company moved your money most, and the news behind it","Qual empresa mais mexeu no seu dinheiro e a notícia por trás","Quelle entreprise a le plus bougé votre argent, et pourquoi","Welche Firma dein Geld am meisten bewegt hat und die News dazu"],
"sem.tWhy0":["Por qué cambió tu dinero","Why your money changed","Por que seu dinheiro mudou","Pourquoi votre argent a bougé","Warum sich dein Geld verändert hat"],
"sem.tPlan":["Cómo vas con tu plan del mes","How your monthly plan is going","Como vai seu plano do mês","Où en est votre plan du mois","Wie dein Monatsplan läuft"],
"sem.lockS":["Las noticias que lo explican, las fechas que vienen y tu plan, con tus números.","The news that explains it, the dates ahead and your plan, with your numbers.","As notícias que explicam, as datas que vêm e seu plano, com seus números.","Les actualités qui l’expliquent, les dates à venir et votre plan, avec vos chiffres.","Die News dazu, die kommenden Termine und dein Plan, mit deinen Zahlen."],
"sem.empty":["Anota lo que tienes y cada semana verás aquí qué pasó con tu dinero.","Log what you own and each week you'll see here what happened to your money.","Anote o que tem e toda semana verá aqui o que aconteceu com seu dinheiro.","Notez vos avoirs et chaque semaine vous verrez ici ce qui est arrivé à votre argent.","Erfasse deine Anlagen und sieh hier jede Woche, was mit deinem Geld passiert ist."],
"sem.disc":["Hecho automáticamente con precios, noticias y fechas. Describe lo que pasó; no es un consejo de inversión. Seed no es un bróker.","Made automatically from prices, news and dates. It describes what happened; it isn't investment advice. Seed is not a broker.","Feito automaticamente com preços, notícias e datas. Descreve o que aconteceu; não é conselho de investimento. O Seed não é corretora.","Généré automatiquement à partir des cours, actualités et dates. Décrit ce qui s'est passé ; ce n'est pas un conseil. Seed n'est pas un courtier.","Automatisch aus Kursen, Nachrichten und Terminen erstellt. Beschreibt, was passiert ist; keine Anlageberatung. Seed ist kein Broker."],
"sem.attW":["semana {x}","week {x}","semana {x}","semaine {x}","Woche {x}"],
"sem.attUp":["Su semana: subió {x}","Their week: up {x}","Semana: subiu {x}","Sa semaine : +{x}","Die Woche: +{x}"],
"sem.attDn":["Su semana: bajó {x}","Their week: down {x}","Semana: caiu {x}","Sa semaine : −{x}","Die Woche: −{x}"],
"sem.attFlat":["Su semana: casi sin cambios","Their week: almost flat","Semana: quase sem mudança","Sa semaine : quasi stable","Die Woche: kaum verändert"],
"sem.attTop":["Lo que más se movió: {s}","Biggest movers: {s}","O que mais se moveu: {s}","Plus fortes variations : {s}","Größte Bewegungen: {s}"],
"sem.pNow":["ahora","now","agora","maintenant","jetzt"],
"sem.pN":["📰 Noticia importante de {s}","📰 Big news about {s}","📰 Notícia importante de {s}","📰 Actualité importante sur {s}","📰 Wichtige Nachricht zu {s}"],
"sem.pNx":["Una noticia importante de una de tus empresas. Toca para ver cómo te afecta.","Big news about one of your companies. Tap to see how it affects you.","Uma notícia importante de uma das suas empresas. Toque para ver como te afeta.","Une actualité importante sur l'une de vos entreprises. Touchez pour voir l'effet.","Wichtige Nachricht zu einer deiner Firmen. Tippe, um die Wirkung zu sehen."],
"sem.pUp":["▲ {s} sube {x} hoy","▲ {s} is up {x} today","▲ {s} sobe {x} hoje","▲ {s} monte de {x} aujourd'hui","▲ {s} steigt heute um {x}"],
"sem.pDn":["▼ {s} baja {x} hoy","▼ {s} is down {x} today","▼ {s} cai {x} hoje","▼ {s} baisse de {x} aujourd'hui","▼ {s} fällt heute um {x}"],
"sem.pMoveB":["Un movimiento fuerte en algo tuyo. Toca para ver por qué pudo pasar.","A big move in something you own. Tap to see why it may have happened.","Um movimento forte em algo seu. Toque para ver por quê.","Un gros mouvement sur l'un de vos placements. Touchez pour voir pourquoi.","Eine starke Bewegung bei deinen Anlagen. Tippe für das Warum."],
"sem.pDate":["◷ Mañana tienes una fecha","◷ You have a date tomorrow","◷ Amanhã você tem uma data","◷ Demain, une date importante","◷ Morgen ist ein Termin"],
"sem.pDatex":["Una fecha que mueve el mercado o a una de tus empresas.","A date that moves the market or one of your companies.","Uma data que move o mercado ou uma das suas empresas.","Une date qui fait bouger le marché ou l'une de vos entreprises.","Ein Termin, der den Markt oder eine deiner Firmen bewegt."],
"sem.pWeekB":["Tu dinero invertido {x} en 7 días (S&P 500: {m}). Toca para ver por qué y lo que viene.","Your invested money {x} in 7 days (S&P 500: {m}). Tap to see why and what's next.","Seu dinheiro investido {x} em 7 dias (S&P 500: {m}). Toque para ver por quê e o que vem.","Votre argent investi {x} sur 7 jours (S&P 500 : {m}). Touchez pour voir pourquoi et la suite.","Dein angelegtes Geld {x} in 7 Tagen (S&P 500: {m}). Tippe für das Warum und das Kommende."],
"sem.pWeekx":["Cómo le fue a tu dinero esta semana y lo que viene.","How your money did this week and what's next.","Como foi seu dinheiro nesta semana e o que vem.","Votre argent cette semaine et la suite.","Wie es deinem Geld diese Woche ging und was kommt."],
"sem.pMsg":["💬 Mensaje nuevo","💬 New message","💬 Nova mensagem","💬 Nouveau message","💬 Neue Nachricht"],
"sem.pMsgB":["Valentina: ¿viste lo de Nvidia? (ejemplo)","Valentina: did you see the Nvidia news? (example)","Valentina: viu a da Nvidia? (exemplo)","Valentina : tu as vu pour Nvidia ? (exemple)","Valentina: Hast du das von Nvidia gesehen? (Beispiel)"],
"sem.pSys":["Listo: también llegaron como notificaciones del sistema.","Done: they also arrived as system notifications.","Pronto: também chegaram como notificações do sistema.","C'est fait : elles sont aussi arrivées en notifications système.","Fertig: sie kamen auch als Systembenachrichtigungen."],
"sem.pNoSys":["Solo se ven dentro de la app: para verlas como notificación, actívalas en Ajustes › Notificaciones.","Only shown inside the app: to see them as notifications, turn them on in Settings › Notifications.","Só aparecem dentro do app: para vê-las como notificação, ative em Ajustes › Notificações.","Visibles seulement dans l'app : pour les recevoir en notification, activez-les dans Réglages › Notifications.","Nur in der App sichtbar: für Benachrichtigungen unter Einstellungen › Benachrichtigungen aktivieren."]
});
