"use strict";
/* Seed — resumen y análisis de cada noticia hechos con IA (pipeline/ia.py, una sola vez por noticia, para todos).
   Aquí solo se lee data/ia.json y se combina, EN EL TELÉFONO, el efecto por empresa con lo que tiene cada persona.
   - "En resumen" (para todos): tres niveles (Básico, Normal, Avanzado) con la lectura a favor y la lectura en contra.
   - "Cómo afecta a tu cartera" (Premium): cuánto de tu dinero toca la noticia, en corto y largo plazo.
   Si una noticia no tiene análisis, la ventana muestra lo de siempre. Con ?iaejemplo se cargan los ejemplos. */
const PyIA=(()=>{
  /* Ejemplos: con ?iaejemplo o con "Ver la IA de noticias con ejemplos" del modo desarrollador (localStorage "seeddev.iaej") */
  const EJ=()=>/[?&]iaejemplo/.test(location.search)||(()=>{try{return localStorage.getItem("seeddev.on")==="1"&&localStorage.getItem("seeddev.iaej")==="1"}catch(e){return false}})();let datos=null,prom=null;
  const cargar=()=>prom||(prom=fetch("data/"+(EJ()?"ia-ejemplo.json":"ia.json"),{cache:"no-cache"})
    .then(r=>r.ok?r.json():{n:{}}).catch(()=>({n:{}})).then(d=>(datos=d&&d.n?d:{n:{}})));
  const de=n=>n&&n.u&&datos?.n?.[n.u]||null;
  const L=o=>o?(o[LANG]||o.es||o.en||""):"";
  // Fondos que son "lo mismo" para efectos de la noticia (si tienes SPY y la noticia habla de VOO, te toca igual).
  const GRUPOS=[["VOO","SPY","IVV"],["BTC-USD","IBIT"]];
  const hermanos=s=>(GRUPOS.find(g=>g.includes(s))||[s]);
  const TONO={p:["up","▲","ia.tUp"],n:["dn","▼","ia.tDn"],m:["mx","↕","ia.tMx"],"0":["ne","•","ia.tNe"]};
  const chip=tn=>{const [c,ic,k]=TONO[tn]||TONO["0"];return el("span",{class:"ia-chip "+c},ic+" "+t(k))};
  const conf=q=>{const s=el("span",{class:"ia-conf",title:t("ia.conf")});s.append(document.createTextNode(t("ia.conf")+" "));
    for(let i=1;i<=3;i++)s.append(el("i",{class:i<=q?"on":""}));s.append(document.createTextNode(" "+t(q>=3?"ia.qHi":q==2?"ia.qMd":"ia.qLo")));return s};

  /* Lo que tiene la persona de cada empresa de la noticia (valor en USD y % de su dinero). */
  function cruce(a){let tot=0;try{tot=totals().totalUSD||0}catch(e){}
    const vistos=new Set(a.e.map(x=>x.s));
    return a.e.map(x=>{let v=0;const mias=[];hermanos(x.s).forEach(s=>{if(s!==x.s&&vistos.has(s))return;const q=ownQty(s),p=D.precios[s];if(q>0&&p){v+=q*p.precio;mias.push(s)}});
      return {...x,v,w:tot?v/tot*100:0,mias}}).sort((a,b)=>b.w-a.w);}

  /* Barra de 100 % de tu dinero: cuánto toca a la baja, al alza, mixto o sin efecto, en un horizonte. */
  function barra(filas,h){const sum={p:0,n:0,m:0,"0":0};filas.forEach(f=>{if(f.w>0)sum[f[h][0]]=(sum[f[h][0]]||0)+f.w});
    const box=el("div",{class:"ia-hz"});box.append(el("span",{class:"ia-hzl"},t(h==="c"?"ia.short":"ia.long")));
    const b=el("div",{class:"ia-bar",role:"img"});const partes=[["n","dn"],["m","mx"],["0","ne"],["p","up"]];
    partes.forEach(([k,c])=>{if(sum[k]>0){const s=el("span",{class:"ia-seg "+c});s.style.width=Math.max(2,Math.min(100,sum[k]))+"%";b.append(s)}});
    const txt=[];if(sum.n>=.5)txt.push(t("ia.mayDn",{x:fix(sum.n,0)+" %"}));if(sum.p>=.5)txt.push(t("ia.mayUp",{x:fix(sum.p,0)+" %"}));if(sum.m>=.5)txt.push(t("ia.mayMx",{x:fix(sum.m,0)+" %"}));if(sum["0"]>=.5)txt.push(t("ia.mayNe",{x:fix(sum["0"],0)+" %"}));
    if(!txt.length)txt.push(t("ia.calm"));b.setAttribute("aria-label",txt.join(" · "));box.append(b,el("small",{class:"note"},txt.join(" · ")));return box}

  function filaEmpresa(f,varias){const r=el("div",{class:"ia-co"});const hd=el("div",{class:"ia-cohd"});
    const p=D.precios[f.s];hd.append(el("span",{class:"st-tile "+(p?(p.cambio>=0?"up":"dn"):"")},lab(f.s).slice(0,5)),el("b",{},nm(f.s)));
    hd.append(el("span",{class:"ia-w"+(f.w>0?" own":"")},f.w>0?(varias?t("ia.ofYours",{x:(f.w<1?"<1":fix(f.w,0))+" %"}):t("ia.dg.own")):t("ia.notOwn")));r.append(hd);
    if(f.mias.length&&!f.mias.includes(f.s))r.append(el("small",{class:"note"},t("ia.alias",{a:f.mias.map(lab).join(", "),b:lab(f.s)})));
    const g=el("div",{class:"ia-hz2"});[["c","ia.short"],["l","ia.long"]].forEach(([h,k])=>{const c=el("div",{class:"ia-cell"});
      const top=el("div",{class:"ia-ctop"});top.append(el("span",{class:"lbl"},t(k)));if(f[h][0]&&f[h][0]!=="0")top.append(chip(f[h][0]));/* el tono solo se muestra si es positivo, negativo o mixto */c.append(top,el("p",{},L(f[h][1])));g.append(c)});
    r.append(g,conf(f.q));return r}

  function seccionCartera(a,n){const sec=el("div",{class:"ss-box ia-port"});const hd=el("div",{class:"ia-hd"});
    hd.append(el("span",{class:"ss-lbl"},t("ia.port")),el("span",{class:"pill-pr"},"★ Premium"));sec.append(hd);
    if(!premium){// Gratis: qué parte de TU dinero toca la noticia (dato real); el efecto en días y años queda con candado
      try{const fm=cruce(a).filter(f=>f.w>0),tw0=fm.reduce((q,f)=>q+f.w,0);if((totals().totalUSD||0)>0&&fm.length)sec.append(el("p",{class:"ia-big"},t("ia.touch",{x:(tw0<1?"<1":fix(tw0,0))+" %"})))}catch(e){}
      const lk=el("div",{class:"locked ia-lock"}),bl=el("div",{class:"blur","aria-hidden":"true"});["c","l"].forEach(h=>bl.append(barra([{w:12,c:["n"],l:["0"]},{w:6,c:["p"],l:["p"]}],h)));
      bl.append(el("p",{},"██████ ████ ███████ ██ ████ ██████ ███ ██████."));lk.append(bl);
      const ov=el("a",{class:"over",href:"#premium"});ov.append(el("b",{class:"lk"},t("ia.lockT")),el("span",{class:"note"},t("ia.lockS")),el("span",{class:"btn pri sm"},t("ia.lockB")));
      lk.append(ov);sec.append(lk);return sec}
    const filas=cruce(a),mias=filas.filter(f=>f.w>0),tw=mias.reduce((s,f)=>s+f.w,0);
    let hayCartera=false;try{hayCartera=(totals().totalUSD||0)>0}catch(e){}
    if(!hayCartera)sec.append(el("p",{class:"ia-big"},t("ia.noPort")));
    else if(!mias.length)sec.append(el("p",{class:"ia-big"},t("ia.none")));
    else{sec.append(el("p",{class:"ia-big"},t("ia.touch",{x:(tw<1?"<1":fix(tw,0))+" %"})));sec.append(barra(mias,"c"),barra(mias,"l"))}
    filas.forEach(f=>sec.append(filaEmpresa(f,mias.length>1)));
    sec.append(el("small",{class:"note"},t("ia.howCalc")));
    /* Enviar a un amigo (solo Premium): solo porcentajes, nunca montos (adjunto "iap", ver dev.js) */
    if(hayCartera&&window.PyMsg&&window.PyDev&&n){const sf=el("button",{class:"btn sm ia-send",type:"button"},"➤ "+t("m.sendFriend"));
      sf.onclick=()=>PyDev.sendPort(n,{tw,c:sumas(mias,"c"),l:sumas(mias,"l"),e:filas.slice(0,4).map(f=>({s:f.s,w:Math.round(f.w*10)/10,c:f.c[0],l:f.l[0]}))});sec.append(sf)}
    return sec}
  function sumas(filas,h){const o={p:0,n:0,m:0,"0":0};filas.forEach(f=>{if(f.w>0)o[f[h][0]]=(o[f[h][0]]||0)+f.w});Object.keys(o).forEach(k=>o[k]=Math.round(o[k]*10)/10);return o}

  /* ---------- Resumen con IA en tres niveles (formato 2 de ia.json, ver pipeline/ia.py compactar) ----------
     Básico, Normal o Avanzado (se recuerda en store "iaNivel"; por defecto Normal). En los tres, la lectura a favor
     y la lectura en contra van una al lado de la otra, con el mismo peso y sin colores de "bueno/malo". */
  const NIV=[["b","ia.lv.b"],["n","ia.lv.n"],["a","ia.lv.a"]];
  const nivel=()=>{const v=store.get("iaNivel","n");return NIV.some(x=>x[0]===v)?v:"n"};
  const FLECHA={u:["up","↑","ia.dg.x.u"],d:["dn","↓","ia.dg.x.d"],m:["mx","↔","ia.dg.x.m"],"0":["ne","•","ia.dg.x.0"]};
  const tengo=s=>!!s&&hermanos(s).some(x=>{try{return ownQty(x)>0}catch(e){return false}});
  const existe=s=>!!s&&!!(D?.precios?.[s]);
  function cerrarY(nodo,f){const x=nodo?.closest?.(".sheet")?.querySelector(".ob.x");if(x)x.click();setTimeout(f,240)}
  function plegable(tit,abierto,cls){const d=el("details",{class:"ia-dgs"+(cls?" "+cls:"")});if(abierto)d.open=true;
    const sm=el("summary",{});sm.append(el("span",{},tit));d.append(sm);return d}
  function puntos(q,max){const s=el("span",{class:"ia-dots","aria-hidden":"true"});for(let i=1;i<=(max||3);i++)s.append(el("i",{class:i<=q?"on":""}));return s}
  /* Término que explicó la IA: se abre como las palabras del diccionario (glosario.js) */
  function verTermino(m){const tt=L(m.t),dd=L(m.d);if(window.PyGlos?.ver)PyGlos.ver(tt,dd);else sheet(s=>{s.append(el("h2",{},tt),el("p",{},dd))})}
  /* Texto con la primera aparición de cada término convertida en botón (subrayado punteado, toque para ver) */
  function conTerminos(txt,tm,usados){const fr=document.createDocumentFragment();let rest=String(txt||"");
    const clave=m=>L(m.t).replace(/\s*\([^)]*\)\s*$/,"").trim();
    while(rest){let best=null;tm.forEach((m,i)=>{if(usados.has(i))return;const k=clave(m);if(k.length<2)return;const ix=rest.toLowerCase().indexOf(k.toLowerCase());
        if(ix>=0&&(!best||ix<best.ix))best={ix,i,len:k.length}});
      if(!best){fr.append(rest);break}
      fr.append(rest.slice(0,best.ix));const m=tm[best.i],b=el("button",{type:"button",class:"gw","aria-haspopup":"dialog",title:t("ia.lv.def")},rest.substr(best.ix,best.len));
      b.onclick=e=>{e.stopPropagation();verTermino(m)};fr.append(b);usados.add(best.i);rest=rest.slice(best.ix+best.len)}
    return fr}
  const ICO={f:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25"/><path d="M10 6.5v7M6.5 10h7"/></svg>',
    c:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25"/><path d="M6.5 10h7"/></svg>'};
  /* Las dos lecturas: misma caja, mismo tamaño, mismo color. En celular, una debajo de la otra. */
  function lecturas(f,c,P){const w=el("section",{class:"ia-lec","aria-label":t("ia.lv.both")});w.append(el("p",{class:"ia-lec-in"},t("ia.lv.both")));
    const g=el("div",{class:"ia-lec-g"});
    [[f,"f","ia.lv.for"],[c,"c","ia.lv.against"]].forEach(([xs,ic,k])=>{const items=(xs||[]).map(L).filter(Boolean);
      const col=el("div",{class:"ia-lec-c"}),h=el("h3",{class:"ia-lec-h"});h.innerHTML=ICO[ic];h.append(document.createTextNode(t(k)));col.append(h);
      if(!items.length)col.append(el("p",{class:"note"},t("ia.lv.none")));
      else if(items.length===1)col.append(P(items[0]));
      else{const ul=el("ul",{});items.forEach(x=>{const li=el("li",{});li.append(...P(x).childNodes);ul.append(li)});col.append(ul)}
      g.append(col)});
    w.append(g);return w}
  function filaAfectado(x,det){const [c,ic,k]=FLECHA[x.x]||FLECHA["0"],mia=tengo(x.s),r=el("div",{class:"ia-af "+c+(mia?" mine":"")});
    r.append(el("span",{class:"ia-arw "+c,title:t(k),"aria-label":t(k)},ic));
    const cuerpo=el("div",{class:"ia-afb"}),top=el("div",{class:"ia-aft"});
    if(existe(x.s)){const b=el("button",{type:"button",class:"ia-co-chip",title:t("ia.dg.tap")});b.append(el("b",{},lab(x.s)),document.createTextNode(" "+L(x.n)+" ›"));b.onclick=()=>cerrarY(b,()=>location.hash="#market?"+encodeURIComponent(x.s));top.append(b)}
    else top.append(el("span",{class:"ia-co-chip off"},(x.sx?x.sx+" · ":"")+L(x.n)));
    if(x.k&&x.k!=="e")top.append(el("span",{class:"ia-kind"},t("ia.dg.k."+x.k)));
    if(mia)top.append(el("span",{class:"ia-mine"},t("ia.dg.own")));
    cuerpo.append(top,el("p",{},L(x.y)));
    if(det){const meta=el("div",{class:"ia-afm"});meta.append(puntos(x.i),el("span",{},t("ia.dg.int"+(x.i||1))+" · "+t("ia.dg.h."+(x.h||"c"))));cuerpo.append(meta)}
    r.append(cuerpo);return r}
  /* Otros medios que cubren lo mismo (mismo par de días y al menos 3 palabras largas en común en el título) */
  function otrasFuentes(n){const pal=w=>new Set(String(w||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(x=>x.length>3));
    const a=pal(n.t),out=[];try{Object.entries(NEWS?.temas||{}).forEach(([k,v])=>v.forEach(o=>{if(o.u===n.u||!o.f||o.f===n.f||out.some(z=>z.f===o.f))return;
      if(Math.abs(nDate(o)-nDate(n))>3*864e5)return;const b=pal(o.t);let c=0;a.forEach(w=>{if(b.has(w))c++});if(c>=3)out.push({...o,k})}))}catch(e){}return out.slice(0,4)}
  /* Qué tan seguro es esto: certeza, lo que no se sabe y fuentes (plegado) */
  function certeza(n,a){const d=a.d||{},s=plegable(t("ia.dg.sure"),false,"ia-sure"),m=el("div",{class:"ia-ctm"});m.append(puntos(d.ct||1),el("b",{},t("ia.dg.c"+(d.ct||1))));s.append(m);
    if(L(d.cy))s.append(el("p",{},L(d.cy)));if(L(d.ns))s.append(el("span",{class:"lbl"},t("ia.dg.unknown")),el("p",{},L(d.ns)));
    s.append(el("span",{class:"lbl"},t("ia.dg.src")));const ul=el("ul",{class:"ia-src"}),li=el("li",{});
    if(/^https?:\/\//.test(n.u||""))li.append(el("a",{href:n.u,target:"_blank",rel:"noopener"},n.f||t("ia.outlet")));else li.append(document.createTextNode(n.f||t("ia.outlet")));
    li.append(document.createTextNode(": "+t(a.a==="art"?"ia.dg.read":"ia.dg.title2")));ul.append(li);
    const otras=otrasFuentes(n);if(otras.length){const l2=el("li",{});l2.append(document.createTextNode(t("ia.dg.also")+": "));
      otras.forEach((o,i)=>{const b=el("button",{type:"button",class:"ia-lnk"},o.f);b.onclick=()=>cerrarY(b,()=>newsSheet(o));l2.append(b);if(i<otras.length-1)l2.append(document.createTextNode(", "))});ul.append(l2)}
    s.append(ul);return s}

  function cuerpoNivel(n,a,lv,body){body.textContent="";const B=a.b||{},N=a.nm||{},A=a.av||{},tm=a.tm||[],us=new Set();
    const P=txt=>{const p=el("p",{});if(lv==="b")p.append(txt);else p.append(conTerminos(txt,tm,us));return p};
    const sub=(k,txt)=>{if(!txt)return;const d=el("div",{class:"ia-sub"});d.append(el("h3",{class:"lbl"},t(k)),P(txt));body.append(d)};
    if(!a.rel){body.append(el("p",{},L(B.r)),el("p",{class:"note"},t("ia.notRel")));return}
    if(lv==="b"){body.append(P(L(B.r)),lecturas([B.f],[B.c],P));return}
    sub("ia.lv.what",L(N.q));sub("ia.lv.cause",L(N.pq));sub("ia.lv.why",L(N.pi));
    if(lv==="a")sub("ia.lv.mech",L(A.mc));
    const av=lv==="a"&&(A.f?.length||A.c?.length);body.append(lecturas(av?A.f:N.f,av?A.c:N.c,P));
    if(lv==="a"){const rg=(A.rg||[]).map(L).filter(Boolean);if(rg.length){const d=el("div",{class:"ia-sub"}),ul=el("ul",{class:"ia-keys"});rg.forEach(x=>ul.append(el("li",{},x)));d.append(el("h3",{class:"lbl"},t("ia.lv.risks")),ul);body.append(d)}
      const vg=(A.vg||[]).filter(v=>L(v.y));if(vg.length){const d=el("div",{class:"ia-sub"}),ul=el("div",{class:"ia-watch"});
        vg.forEach(v=>{const r=el("div",{class:"ia-wr"});r.append(el("span",{class:"ia-wd"+(v.f?"":" off")},v.f?fD(v.f,{day:"numeric",month:"short"}):t("ia.dg.noDate")),el("p",{},L(v.y)));ul.append(r)});
        d.append(el("h3",{class:"lbl"},t("ia.lv.next")),ul);body.append(d)}}
    /* Términos que no aparecieron tal cual en el texto: igual se pueden tocar */
    const resto=tm.filter((m,i)=>!us.has(i)&&L(m.t));if(resto.length){const d=el("div",{class:"ia-terms"});d.append(el("span",{class:"lbl"},t("ia.lv.terms")));
      resto.forEach(m=>{const b=el("button",{type:"button",class:"gw","aria-haspopup":"dialog"},L(m.t));b.onclick=()=>verTermino(m);d.append(b)});body.append(d)}
    const af=a.d?.af||[];if(af.length){const d=el("div",{class:"ia-sub"});d.append(el("h3",{class:"lbl"},t("ia.dg.who")));const list=el("div",{class:"ia-afs"});
      [...af].sort((x,y)=>(tengo(y.s)-tengo(x.s))||(y.i-x.i)).forEach(x=>list.append(filaAfectado(x,lv==="a")));d.append(list);body.append(d)}
    body.append(certeza(n,a))}

  function cajaResumen(n,a,box){box.textContent="";box.classList.add("ia-sum");box.classList.remove("ns-src");
    const hd=el("div",{class:"ia-hd"});hd.append(el("span",{class:"ss-lbl"},t("st.sum")),el("span",{class:"ia-pill"},a.ej?t("ia.example"):"IA"));box.append(hd);
    if(!a.b){/* formato 1 (anterior): solo el resumen y por qué importa */box.append(el("p",{},L(a.r)));if(L(a.p)){const d=el("div",{class:"ia-sub"});d.append(el("span",{class:"lbl"},t("ia.why")),el("p",{},L(a.p)));box.append(d)}}
    else{let lv=nivel();const body=el("div",{class:"ia-body","data-glos":""});
      if(a.rel){const seg=el("div",{class:"seg ia-lv",role:"group","aria-label":t("ia.lv.label")});
        NIV.forEach(([k,lk])=>{const b=el("button",{type:"button","aria-pressed":String(k===lv)},t(lk));b.onclick=()=>{if(lv===k)return;lv=k;store.set("iaNivel",k);
          seg.querySelectorAll("button").forEach((x,i)=>x.setAttribute("aria-pressed",String(NIV[i][0]===k)));cuerpoNivel(n,a,k,body);try{PyMedir.ev("ia_nivel",k)}catch(e){}};seg.append(b)});
        box.append(seg)}
      cuerpoNivel(n,a,lv,body);box.append(body)}
    box.append(el("small",{class:"note"},t(a.a==="art"?"ia.srcArt":"ia.srcTit",{f:n.f||t("ia.outlet")})))}

  /* Lo llama newsSheet con la caja del resumen: si hay análisis, la reemplaza, quita "¿Qué significa?" (lo dice mejor
     el análisis) y agrega "Cómo afecta a tu cartera". El % de tu dinero queda una sola vez: en esa sección. */
  /* Sin Premium (v77): el resumen de Seed queda en Premium. Se ve DE QUÉ trata (sus partes, cuántas lecturas, a quién
     afecta) y el dato real de cuánto de tu dinero toca la noticia. Lo que dice el medio sigue a la vista, arriba. */
  function adelanto(n,a){const N=a.nm||{},B=a.b||{},af=a.d?.af||[],partes=[];
    if(!a.b)partes.push({l:t("ia.lv.what")},{l:t("ia.why")});
    else if(!a.rel)partes.push({l:t("ia.lv.what")});
    else{partes.push({l:t("ia.lv.what")});if(L(N.pq))partes.push({l:t("ia.lv.cause")});partes.push({l:t("ia.lv.why")});
      const nf=(N.f||[B.f]).filter(x=>L(x)).length,nc=(N.c||[B.c]).filter(x=>L(x)).length;partes.push({l:t("ia.lv.for"),n:nf||null},{l:t("ia.lv.against"),n:nc||null});
      if(af.length)partes.push({l:t("ia.dg.who"),n:af.length});if(a.e?.length)partes.push({l:t("ia.port")});partes.push({l:t("ia.dg.sure")})}
    const syms=[...new Set([...(a.e||[]).map(x=>x.s),...af.map(x=>x.s)])].filter(existe);
    const extra=[];if(a.rel&&a.e?.length)try{const fm=cruce(a).filter(f=>f.w>0),tw=fm.reduce((q,f)=>q+f.w,0);if((totals().totalUSD||0)>0&&fm.length)extra.push(el("p",{class:"ia-big"},t("ia.touch",{x:(tw<1?"<1":fix(tw,0))+" %"})))}catch(e){}
    return PyAdelanto.caja({id:"noticia",cls:"ia-adl",k:t("st.sum"),t:t("ia.teT"),s:a.b?t("ia.teS"):"",partes,syms,extra})}
  function montar(n,sh,box){cargar().then(()=>{const a=de(n);if(!a||!box.isConnected)return;
    if(!premium){const ad=adelanto(n,a);box.after(ad);if(ad.querySelector(".ia-big"))sh.querySelector(".ns-imp .ns-share")?.remove();
      const nt=box.querySelector("small.note");if(nt)nt.textContent=t("ia.srcOnly",{f:n.f||t("ia.outlet")});return}
    cajaResumen(n,a,box);sh.querySelector(".ss-box.why")?.remove();
    if(a.rel&&a.e?.length){sh.querySelector(".ns-imp .ns-share")?.remove();box.after(seccionCartera(a,n))}})}

  cargar();
  /* Vuelve a leer (al cambiar entre ejemplos y datos reales en el modo desarrollador) */
  const recargar=()=>{prom=null;datos=null;return cargar()};
  return {cargar,de,montar,recargar,ejemplo:EJ,barra,datos:()=>datos,hermanos,L};
})();
window.PyIA=PyIA; /* visible para dev.js (recargar ejemplos, barras en el chat) */

Object.assign(TXT,{
"ia.srcOnly":["Es la descripción que publicó {f}.","This is the description {f} published.","É a descrição que {f} publicou.","C’est la description publiée par {f}.","Das ist die Beschreibung von {f}."],
"ia.teT":["El resumen de Seed de esta noticia","Seed’s summary of this story","O resumo do Seed desta notícia","Le résumé de Seed de cette actualité","Die Seed-Zusammenfassung dieser Nachricht"],
"ia.teS":["En tres niveles, de básico a avanzado, con las dos lecturas lado a lado.","In three levels, basic to advanced, with both readings side by side.","Em três níveis, do básico ao avançado, com as duas leituras lado a lado.","En trois niveaux, de l’essentiel à l’avancé, avec les deux lectures côte à côte.","In drei Stufen, von einfach bis vertieft, mit beiden Lesarten nebeneinander."],
"ia.lv.label":["Nivel del resumen","Summary level","Nível do resumo","Niveau du résumé","Detailstufe"],
"ia.lv.b":["Básico","Basic","Básico","Essentiel","Einfach"],
"ia.lv.n":["Normal","Standard","Normal","Standard","Normal"],
"ia.lv.a":["Avanzado","Advanced","Avançado","Avancé","Vertieft"],
"ia.lv.what":["Qué pasó","What happened","O que aconteceu","Ce qui s’est passé","Was passiert ist"],
"ia.lv.cause":["Por qué pasó","Why it happened","Por que aconteceu","Pourquoi","Warum es passiert ist"],
"ia.lv.why":["Por qué importa","Why it matters","Por que importa","Pourquoi c’est important","Warum es zählt"],
"ia.lv.mech":["Cómo funciona por dentro","How it works underneath","Como funciona por dentro","Les mécanismes","Die Mechanik dahinter"],
"ia.lv.both":["Dos formas de leer la misma noticia. Tú decides cuál pesa más.","Two ways to read the same story. You decide which weighs more.","Duas formas de ler a mesma notícia. Você decide qual pesa mais.","Deux façons de lire la même nouvelle. À vous de juger laquelle pèse le plus.","Zwei Lesarten derselben Nachricht. Du entscheidest, welche schwerer wiegt."],
"ia.lv.for":["Lectura a favor","The case for","Leitura a favor","Lecture favorable","Lesart dafür"],
"ia.lv.against":["Lectura en contra","The case against","Leitura contra","Lecture défavorable","Lesart dagegen"],
"ia.lv.none":["La noticia no da base para este lado.","The story gives no basis for this side.","A notícia não dá base para este lado.","L’article ne donne pas d’argument de ce côté.","Die Nachricht gibt für diese Seite nichts her."],
"ia.lv.risks":["Qué podría cambiar la lectura","What could change the reading","O que pode mudar a leitura","Ce qui pourrait changer la lecture","Was die Lesart ändern könnte"],
"ia.lv.next":["Qué datos mirar después","What to watch next","Que dados acompanhar depois","Les données à suivre","Worauf du als Nächstes achten kannst"],
"ia.lv.terms":["Palabras de esta noticia","Terms in this story","Palavras desta notícia","Termes de cet article","Begriffe in dieser Nachricht"],
"ia.lv.def":["Toca para ver qué significa","Tap to see what it means","Toque para ver o que significa","Touchez pour voir la définition","Tippe für die Erklärung"],
"ia.dg.who":["Quiénes ganan y quiénes pierden","Who wins and who loses","Quem ganha e quem perde","Qui gagne, qui perd","Wer gewinnt, wer verliert"],
"ia.dg.own":["La tienes","You own it","Você tem","Vous l’avez","Im Depot"],
"ia.dg.tap":["Ver ficha","See details","Ver ficha","Voir la fiche","Details ansehen"],
"ia.dg.x.u":["Podría ganar","Could gain","Pode ganhar","Pourrait gagner","Könnte gewinnen"],
"ia.dg.x.d":["Podría perder","Could lose","Pode perder","Pourrait perdre","Könnte verlieren"],
"ia.dg.x.m":["Efecto mixto","Mixed effect","Efeito misto","Effet mitigé","Gemischte Wirkung"],
"ia.dg.x.0":["Sin efecto claro","No clear effect","Sem efeito claro","Pas d’effet clair","Keine klare Wirkung"],
"ia.dg.int1":["Efecto leve","Mild effect","Efeito leve","Effet léger","Schwache Wirkung"],
"ia.dg.int2":["Efecto moderado","Moderate effect","Efeito moderado","Effet modéré","Mittlere Wirkung"],
"ia.dg.int3":["Efecto fuerte","Strong effect","Efeito forte","Effet fort","Starke Wirkung"],
"ia.dg.h.c":["se notaría en días","within days","em dias","sous quelques jours","in Tagen"],
"ia.dg.h.m":["se notaría en meses","over months","em meses","sur des mois","über Monate"],
"ia.dg.h.l":["se notaría en años","over years","em anos","sur des années","über Jahre"],
"ia.dg.k.f":["Fondo","Fund","Fundo","Fonds","Fonds"],
"ia.dg.k.s":["Sector","Sector","Setor","Secteur","Sektor"],
"ia.dg.k.r":["Materia prima","Commodity","Matéria-prima","Matière première","Rohstoff"],
"ia.dg.k.x":["Moneda","Currency","Moeda","Devise","Währung"],
"ia.dg.k.c":["Cripto","Crypto","Cripto","Crypto","Krypto"],
"ia.dg.k.p":["País","Country","País","Pays","Land"],
"ia.dg.noDate":["Sin fecha","No date","Sem data","Sans date","Ohne Datum"],
"ia.dg.sure":["Qué tan seguro es esto","How sure is this","Quão certo é isto","Quel degré de certitude","Wie sicher ist das"],
"ia.dg.c1":["Certeza baja","Low certainty","Certeza baixa","Certitude faible","Geringe Sicherheit"],
"ia.dg.c2":["Certeza media","Medium certainty","Certeza média","Certitude moyenne","Mittlere Sicherheit"],
"ia.dg.c3":["Certeza alta","High certainty","Certeza alta","Certitude élevée","Hohe Sicherheit"],
"ia.dg.unknown":["Lo que aún no sabemos","What we don’t know yet","O que ainda não sabemos","Ce qu’on ne sait pas encore","Was wir noch nicht wissen"],
"ia.dg.src":["Fuentes","Sources","Fontes","Sources","Quellen"],
"ia.dg.read":["la IA leyó el artículo","the AI read the article","a IA leu o artigo","l’IA a lu l’article","die KI hat den Artikel gelesen"],
"ia.dg.title2":["solo título y descripción (el artículo no era accesible)","headline and description only (the article wasn’t accessible)","só título e descrição (o artigo não estava acessível)","titre et description seulement (article inaccessible)","nur Titel und Beschreibung (Artikel nicht zugänglich)"],
"ia.dg.also":["También lo cubren","Also covered by","Também cobrem","Aussi couvert par","Auch berichtet von"],
"ia.example":["Ejemplo","Example","Exemplo","Exemple","Beispiel"],
"ia.why":["Por qué importa","Why it matters","Por que importa","Pourquoi c’est important","Warum es wichtig ist"],
"ia.outlet":["el medio","the outlet","o veículo","le média","dem Medium"],
"ia.srcArt":["Resumen hecho con IA a partir del artículo de {f}. Puede tener errores: revisa la fuente.","AI summary based on the article from {f}. It may contain errors: check the source.","Resumo feito com IA a partir do artigo de {f}. Pode ter erros: confira a fonte.","Résumé fait par IA à partir de l’article de {f}. Il peut contenir des erreurs : vérifiez la source.","KI-Zusammenfassung des Artikels von {f}. Kann Fehler enthalten: prüfe die Quelle."],
"ia.srcTit":["Resumen hecho con IA a partir del título y la descripción de {f}. Puede tener errores: revisa la fuente.","AI summary based on the headline and description from {f}. It may contain errors: check the source.","Resumo feito com IA a partir do título e da descrição de {f}. Pode ter erros: confira a fonte.","Résumé fait par IA à partir du titre et de la description de {f}. Il peut contenir des erreurs : vérifiez la source.","KI-Zusammenfassung aus Titel und Beschreibung von {f}. Kann Fehler enthalten: prüfe die Quelle."],
"ia.notRel":["Ojo: esta noticia parece no tratar de la empresa (puede ser una coincidencia de nombre).","Note: this story doesn’t seem to be about the company (it may be a name coincidence).","Atenção: esta notícia parece não tratar da empresa (pode ser coincidência de nome).","Attention : cet article ne semble pas concerner l’entreprise (simple homonymie ?).","Achtung: Diese Nachricht scheint nicht das Unternehmen zu betreffen (evtl. Namensgleichheit)."],
"ia.port":["Cómo afecta a tu cartera","How it affects your portfolio","Como afeta a sua carteira","Effet sur votre portefeuille","Was es für dein Depot bedeutet"],
"ia.touch":["Esta noticia toca el {x} de tu dinero","This story touches {x} of your money","Esta notícia mexe com {x} do seu dinheiro","Cette nouvelle concerne {x} de votre argent","Diese Nachricht betrifft {x} deines Geldes"],
"ia.none":["No tienes ninguna de las empresas de esta noticia: tu dinero casi no se ve afectado.","You don’t own any of the companies in this story: your money is barely affected.","Você não tem nenhuma das empresas desta notícia: seu dinheiro quase não é afetado.","Vous n’avez aucune des entreprises de cet article : votre argent est peu concerné.","Du besitzt keines der Unternehmen aus dieser Nachricht: dein Geld ist kaum betroffen."],
"ia.noPort":["Agrega lo que tienes en Cartera para ver cuánto de tu dinero toca esta noticia.","Add what you own in Portfolio to see how much of your money this story touches.","Adicione o que você tem em Carteira para ver quanto do seu dinheiro esta notícia afeta.","Ajoutez vos placements dans Portefeuille pour voir quelle part de votre argent est concernée.","Trage deine Werte im Depot ein, um zu sehen, wie viel deines Geldes betroffen ist."],
"ia.short":["Próximos días","Next few days","Próximos dias","Prochains jours","Nächste Tage"],
"ia.long":["Meses y años","Months and years","Meses e anos","Mois et années","Monate und Jahre"],
"ia.mayDn":["podría bajar: {x}","could go down: {x}","pode cair: {x}","pourrait baisser : {x}","könnte fallen: {x}"],
"ia.mayUp":["podría subir: {x}","could go up: {x}","pode subir: {x}","pourrait monter : {x}","könnte steigen: {x}"],
"ia.mayMx":["incierto: {x}","uncertain: {x}","incerto: {x}","incertain : {x}","unklar: {x}"],
"ia.mayNe":["sin efecto claro: {x}","no clear effect: {x}","sem efeito claro: {x}","pas d’effet clair : {x}","ohne klare Wirkung: {x}"],
"ia.calm":["sin un efecto claro","no clear effect","sem efeito claro","pas d’effet clair","keine klare Wirkung"],
"ia.tUp":["Positivo","Positive","Positivo","Positif","Positiv"],
"ia.tDn":["Negativo","Negative","Negativo","Négatif","Negativ"],
"ia.tMx":["Mixto","Mixed","Misto","Mitigé","Gemischt"],
"ia.tNe":["Neutral","Neutral","Neutro","Neutre","Neutral"],
"ia.conf":["Confianza","Confidence","Confiança","Confiance","Sicherheit"],
"ia.qHi":["alta","high","alta","élevée","hoch"],
"ia.qMd":["media","medium","média","moyenne","mittel"],
"ia.qLo":["baja","low","baixa","faible","niedrig"],
"ia.ofYours":["{x} de tu dinero","{x} of your money","{x} do seu dinheiro","{x} de votre argent","{x} deines Geldes"],
"ia.notOwn":["No la tienes","You don’t own it","Você não tem","Vous ne l’avez pas","Nicht im Depot"],
"ia.alias":["Tienes {a}, que se mueve casi igual que {b}.","You own {a}, which moves almost like {b}.","Você tem {a}, que se move quase igual a {b}.","Vous avez {a}, qui évolue presque comme {b}.","Du hast {a}, das sich fast wie {b} bewegt."],
"ia.howCalc":["Se calcula en tu teléfono con lo que tienes. Son efectos posibles, no seguros. Información, no consejo de inversión.","Calculated on your phone with what you own. These are possible effects, not certain ones. Information, not investment advice.","Calculado no seu celular com o que você tem. São efeitos possíveis, não certos. Informação, não recomendação.","Calculé sur votre téléphone avec vos placements. Effets possibles, pas certains. Information, pas un conseil.","Auf deinem Handy mit deinen Werten berechnet. Mögliche, keine sicheren Effekte. Information, keine Anlageberatung."],
"ia.lockT":["Mira cómo esta noticia toca tu dinero","See how this story touches your money","Veja como esta notícia mexe com seu dinheiro","Voyez comment cette nouvelle touche votre argent","Sieh, wie diese Nachricht dein Geld betrifft"],
"ia.lockS":["Efecto en los próximos días y en meses y años, empresa por empresa.","Effect over the next few days and over months and years, company by company.","Efeito nos próximos dias e em meses e anos, empresa por empresa.","Effet sur les prochains jours et sur des mois et années, entreprise par entreprise.","Wirkung in den nächsten Tagen und über Monate und Jahre, Unternehmen für Unternehmen."],
"ia.lockB":["Ver Premium","See Premium","Ver Premium","Voir Premium","Premium ansehen"]
});
