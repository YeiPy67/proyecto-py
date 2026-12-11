"use strict";
/* Seed — resumen y análisis de cada noticia hechos con IA (pipeline/ia.py, una sola vez por noticia, para todos).
   Aquí solo se lee data/ia.json y se combina, EN EL TELÉFONO, el efecto por empresa con lo que tiene cada persona.
   - "Resumen" (para todos): resumen formal, por qué importa y qué vigilar.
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

  function filaEmpresa(f){const r=el("div",{class:"ia-co"});const hd=el("div",{class:"ia-cohd"});
    const p=D.precios[f.s];hd.append(el("span",{class:"st-tile "+(p?(p.cambio>=0?"up":"dn"):"")},lab(f.s).slice(0,5)),el("b",{},nm(f.s)));
    hd.append(el("span",{class:"ia-w"+(f.w>0?" own":"")},f.w>0?t("ia.ofYours",{x:(f.w<1?"<1":fix(f.w,0))+" %"}):t("ia.notOwn")));r.append(hd);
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
    filas.forEach(f=>sec.append(filaEmpresa(f)));
    sec.append(el("small",{class:"note"},t("ia.howCalc")));
    /* Enviar a un amigo (solo Premium): solo porcentajes, nunca montos (adjunto "iap", ver dev.js) */
    if(hayCartera&&window.PyMsg&&window.PyDev&&n){const sf=el("button",{class:"btn sm ia-send",type:"button"},"➤ "+t("m.sendFriend"));
      sf.onclick=()=>PyDev.sendPort(n,{tw,c:sumas(mias,"c"),l:sumas(mias,"l"),e:filas.slice(0,4).map(f=>({s:f.s,w:Math.round(f.w*10)/10,c:f.c[0],l:f.l[0]}))});sec.append(sf)}
    return sec}
  function sumas(filas,h){const o={p:0,n:0,m:0,"0":0};filas.forEach(f=>{if(f.w>0)o[f[h][0]]=(o[f[h][0]]||0)+f.w});Object.keys(o).forEach(k=>o[k]=Math.round(o[k]*10)/10);return o}

  function cajaResumen(n,a,box){box.textContent="";box.classList.add("ia-sum");
    const hd=el("div",{class:"ia-hd"});hd.append(el("span",{class:"ss-lbl"},t("st.sum")),el("span",{class:"ia-pill"},a.ej?t("ia.example"):"IA"));box.append(hd);
    box.append(el("p",{},L(a.r)));
    if(!a.rel)box.append(el("p",{class:"note"},t("ia.notRel")));
    [["ia.why",a.p],["ia.watch",a.d?null:a.w]].forEach(([k,o])=>{const x=L(o);if(!x)return;const d=el("div",{class:"ia-sub"});d.append(el("span",{class:"lbl"},t(k)),el("p",{},x));box.append(d)});
    box.append(el("small",{class:"note"},t(a.a==="art"?"ia.srcArt":"ia.srcTit",{f:n.f||t("ia.outlet")})))}

  /* ---------- Desglose completo (para todos): qué pasó, quiénes ganan y pierden, efectos en cadena, qué vigilar, certeza y fuentes ---------- */
  const FLECHA={u:["up","↑","ia.dg.x.u"],d:["dn","↓","ia.dg.x.d"],m:["mx","↔","ia.dg.x.m"],"0":["ne","•","ia.dg.x.0"]};
  const tengo=s=>!!s&&hermanos(s).some(x=>{try{return ownQty(x)>0}catch(e){return false}});
  const existe=s=>!!s&&!!(D?.precios?.[s]);
  function cerrarY(nodo,f){const x=nodo?.closest?.(".sheet")?.querySelector(".ob.x");if(x)x.click();setTimeout(f,240)}
  function plegable(tit,abierto,cls){const d=el("details",{class:"ia-dgs"+(cls?" "+cls:"")});if(abierto)d.open=true;
    const sm=el("summary",{});sm.append(el("span",{},tit));d.append(sm);return d}
  function puntos(q,max){const s=el("span",{class:"ia-dots","aria-hidden":"true"});for(let i=1;i<=(max||3);i++)s.append(el("i",{class:i<=q?"on":""}));return s}
  function filaAfectado(x){const [c,ic,k]=FLECHA[x.x]||FLECHA["0"],mia=tengo(x.s),r=el("div",{class:"ia-af "+c+(mia?" mine":"")});
    r.append(el("span",{class:"ia-arw "+c,title:t(k),"aria-label":t(k)},ic));
    const cuerpo=el("div",{class:"ia-afb"}),top=el("div",{class:"ia-aft"});
    if(existe(x.s)){const b=el("button",{type:"button",class:"ia-co-chip",title:t("ia.dg.tap")});b.append(el("b",{},lab(x.s)),document.createTextNode(" "+L(x.n)+" ›"));b.onclick=()=>cerrarY(b,()=>location.hash="#market?"+encodeURIComponent(x.s));top.append(b)}
    else top.append(el("span",{class:"ia-co-chip off"},(x.sx?x.sx+" · ":"")+L(x.n)));
    if(x.k&&x.k!=="e")top.append(el("span",{class:"ia-kind"},t("ia.dg.k."+x.k)));
    if(mia)top.append(el("span",{class:"ia-mine"},"● "+t("ia.dg.own")));
    cuerpo.append(top,el("p",{},L(x.y)));
    const meta=el("div",{class:"ia-afm"});meta.append(puntos(x.i),el("span",{},t("ia.dg.int"+(x.i||1))+" · "+t("ia.dg.h."+(x.h||"c"))));cuerpo.append(meta);
    r.append(cuerpo);return r}
  /* Otros medios que cubren lo mismo (mismo par de días y al menos 3 palabras largas en común en el título) */
  function otrasFuentes(n){const pal=w=>new Set(String(w||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(x=>x.length>3));
    const a=pal(n.t),out=[];try{Object.entries(NEWS?.temas||{}).forEach(([k,v])=>v.forEach(o=>{if(o.u===n.u||!o.f||o.f===n.f||out.some(z=>z.f===o.f))return;
      if(Math.abs(nDate(o)-nDate(n))>3*864e5)return;const b=pal(o.t);let c=0;a.forEach(w=>{if(b.has(w))c++});if(c>=3)out.push({...o,k})}))}catch(e){}return out.slice(0,4)}
  function desglose(n,a){const d=a.d,wrap=el("div",{class:"ia-dg"});
    wrap.append(el("span",{class:"ia-dgk"},t("ia.dg.title")));
    // 1) Qué pasó y por qué importa
    {const s=plegable(t("ia.dg.what"),true);if(L(d.q))s.append(el("p",{},L(d.q)));if(L(d.cx))s.append(el("span",{class:"lbl"},t("ia.dg.ctx")),el("p",{},L(d.cx)));
      const dk=(d.dk||[]).map(L).filter(Boolean);if(dk.length){const ul=el("ul",{class:"ia-keys"});dk.forEach(x=>ul.append(el("li",{},x)));s.append(el("span",{class:"lbl"},t("ia.dg.keys")),ul)}
      wrap.append(s)}
    // 2) Quiénes ganan y quiénes pierden (primero lo que tienes; luego por intensidad)
    if(d.af?.length){const s=plegable(t("ia.dg.who"),true,"ia-who");const u=d.af.filter(x=>x.x==="u").length,dn=d.af.filter(x=>x.x==="d").length,mias=d.af.filter(x=>tengo(x.s)).length;
      const res=el("p",{class:"ia-whos"});res.append(el("span",{class:"ia-arw up"},"↑"),document.createTextNode(" "+t("ia.dg.nUp",{n:u})+"   "),el("span",{class:"ia-arw dn"},"↓"),document.createTextNode(" "+t("ia.dg.nDn",{n:dn})));
      if(mias)res.append(el("b",{class:"ia-mine"}," · "+t(mias===1?"ia.dg.have1":"ia.dg.haveN",{n:mias})));s.append(res);
      const list=el("div",{class:"ia-afs"});[...d.af].sort((x,y)=>(tengo(y.s)-tengo(x.s))||(y.i-x.i)).forEach(x=>list.append(filaAfectado(x)));s.append(list);wrap.append(s)}
    // 3) Efectos en cadena
    {const so=(d.so||[]).map(L).filter(Boolean);if(so.length){const s=plegable(t("ia.dg.chain"),false);const ol=el("ol",{class:"ia-chain"});so.forEach(x=>ol.append(el("li",{},x)));s.append(ol);wrap.append(s)}}
    // 4) Qué vigilar
    {const vg=(d.vg||[]).filter(v=>L(v.y));if(vg.length||L(a.w)){const s=plegable(t("ia.dg.watch"),false);const ul=el("div",{class:"ia-watch"});
      (vg.length?vg:[{f:"",y:a.w}]).forEach(v=>{const r=el("div",{class:"ia-wr"});r.append(el("span",{class:"ia-wd"+(v.f?"":" off")},v.f?fD(v.f,{day:"numeric",month:"short"}):t("ia.dg.noDate")),el("p",{},L(v.y)));ul.append(r)});s.append(ul);wrap.append(s)}}
    // 5) Certeza y fuentes
    {const s=plegable(t("ia.dg.sure"),false,"ia-sure");const m=el("div",{class:"ia-ctm"});m.append(puntos(d.ct||1),el("b",{},t("ia.dg.c"+(d.ct||1))));s.append(m);
      if(L(d.cy))s.append(el("p",{},L(d.cy)));if(L(d.ns))s.append(el("span",{class:"lbl"},t("ia.dg.unknown")),el("p",{},L(d.ns)));
      s.append(el("span",{class:"lbl"},t("ia.dg.src")));const ul=el("ul",{class:"ia-src"});
      const li=el("li",{});if(/^https?:\/\//.test(n.u||""))li.append(el("a",{href:n.u,target:"_blank",rel:"noopener"},n.f||t("ia.outlet")));else li.append(document.createTextNode(n.f||t("ia.outlet")));
      li.append(document.createTextNode(": "+t(a.a==="art"?"ia.dg.read":"ia.dg.title2")));ul.append(li);
      const otras=otrasFuentes(n);if(otras.length){const l2=el("li",{});l2.append(document.createTextNode(t("ia.dg.also")+": "));
        otras.forEach((o,i)=>{const b=el("button",{type:"button",class:"ia-lnk"},o.f);b.onclick=()=>cerrarY(b,()=>newsSheet(o));l2.append(b);if(i<otras.length-1)l2.append(document.createTextNode(", "))});ul.append(l2)}
      s.append(ul);wrap.append(s)}
    wrap.append(el("small",{class:"note"},t("ia.dg.note")));return wrap}

  /* Lo llama newsSheet con la caja "En resumen": si hay análisis, la reemplaza y agrega la sección de cartera. */
  function montar(n,sh,box){cargar().then(()=>{const a=de(n);if(!a||!box.isConnected)return;
    cajaResumen(n,a,box);
    let tras=box;if(a.d&&a.rel){const dg=el("div",{class:"ss-box ia-dgbox"});dg.append(desglose(n,a));box.after(dg);tras=dg}
    if(a.rel&&a.e?.length){sh.querySelector(".ss-box.why")?.remove();tras.after(seccionCartera(a,n))}})}

  cargar();
  /* Vuelve a leer (al cambiar entre ejemplos y datos reales en el modo desarrollador) */
  const recargar=()=>{prom=null;datos=null;return cargar()};
  return {cargar,de,montar,recargar,ejemplo:EJ,barra,datos:()=>datos,hermanos,L};
})();
window.PyIA=PyIA; /* visible para dev.js (recargar ejemplos, barras en el chat) */

Object.assign(TXT,{
"ia.dg.title":["Desglose completo","Full breakdown","Análise completa","Analyse complète","Vollständige Analyse"],
"ia.dg.what":["Qué pasó y por qué importa","What happened and why it matters","O que aconteceu e por que importa","Ce qui s’est passé et pourquoi c’est important","Was passiert ist und warum es zählt"],
"ia.dg.ctx":["Contexto","Context","Contexto","Contexte","Hintergrund"],
"ia.dg.keys":["Datos clave","Key facts","Dados-chave","Chiffres clés","Wichtige Fakten"],
"ia.dg.who":["Quiénes ganan y quiénes pierden","Who wins and who loses","Quem ganha e quem perde","Qui gagne, qui perd","Wer gewinnt, wer verliert"],
"ia.dg.nUp":["{n} podrían ganar","{n} could gain","{n} podem ganhar","{n} pourraient gagner","{n} könnten gewinnen"],
"ia.dg.nDn":["{n} podrían perder","{n} could lose","{n} podem perder","{n} pourraient perdre","{n} könnten verlieren"],
"ia.dg.have1":["tienes 1 de ellas","you own 1 of them","você tem 1 delas","vous en avez 1","du hast 1 davon"],
"ia.dg.haveN":["tienes {n} de ellas","you own {n} of them","você tem {n} delas","vous en avez {n}","du hast {n} davon"],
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
"ia.dg.chain":["Efectos en cadena","Knock-on effects","Efeitos em cadeia","Effets en chaîne","Folgeeffekte"],
"ia.dg.watch":["Qué vigilar en los próximos días","What to watch in the coming days","O que acompanhar nos próximos dias","À surveiller ces prochains jours","Worauf du in den nächsten Tagen achten solltest"],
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
"ia.dg.note":["Son efectos posibles, no seguros, pensados para entender la noticia. Información, no consejo de inversión.","These are possible effects, not certain ones, to help you understand the story. Information, not investment advice.","São efeitos possíveis, não certos, para entender a notícia. Informação, não recomendação.","Effets possibles, pas certains, pour comprendre l’actualité. Information, pas un conseil.","Mögliche, keine sicheren Effekte, um die Nachricht zu verstehen. Information, keine Anlageberatung."],
"ia.example":["Ejemplo","Example","Exemplo","Exemple","Beispiel"],
"ia.why":["Por qué importa","Why it matters","Por que importa","Pourquoi c’est important","Warum es wichtig ist"],
"ia.watch":["Qué vigilar","What to watch","O que acompanhar","À surveiller","Worauf achten"],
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
