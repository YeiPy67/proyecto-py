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
      const top=el("div",{class:"ia-ctop"});top.append(el("span",{class:"lbl"},t(k)),chip(f[h][0]));c.append(top,el("p",{},L(f[h][1])));g.append(c)});
    r.append(g,conf(f.q));return r}

  function seccionCartera(a,n){const sec=el("div",{class:"ss-box ia-port"});const hd=el("div",{class:"ia-hd"});
    hd.append(el("span",{class:"ss-lbl"},t("ia.port")),el("span",{class:"pill-pr"},"★ Premium"));sec.append(hd);
    if(!premium){// Vista borrosa con candado (como el análisis del Inicio)
      const lk=el("div",{class:"locked ia-lock"}),bl=el("div",{class:"blur","aria-hidden":"true"});
      bl.append(el("p",{class:"ia-big"},t("ia.touch",{x:"18 %"})));["c","l"].forEach(h=>bl.append(barra([{w:12,c:["n"],l:["0"]},{w:6,c:["p"],l:["p"]}],h)));
      bl.append(el("p",{},"██████ ████ ███████ ██ ████ ██████ ███ ██████."));lk.append(bl);
      const ov=el("a",{class:"over",href:"#premium"});ov.append(el("b",{},"🔒 "+t("ia.lockT")),el("span",{class:"note"},t("ia.lockS")),el("span",{class:"btn pri sm"},t("ia.lockB")));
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
    [["ia.why",a.p],["ia.watch",a.w]].forEach(([k,o])=>{const x=L(o);if(!x)return;const d=el("div",{class:"ia-sub"});d.append(el("span",{class:"lbl"},t(k)),el("p",{},x));box.append(d)});
    box.append(el("small",{class:"note"},t(a.a==="art"?"ia.srcArt":"ia.srcTit",{f:n.f||t("ia.outlet")})))}

  /* Lo llama newsSheet con la caja "En resumen": si hay análisis, la reemplaza y agrega la sección de cartera. */
  function montar(n,sh,box){cargar().then(()=>{const a=de(n);if(!a||!box.isConnected)return;
    cajaResumen(n,a,box);
    if(a.rel&&a.e?.length){sh.querySelector(".ss-box.why")?.remove();box.after(seccionCartera(a,n))}})}

  cargar();
  /* Vuelve a leer (al cambiar entre ejemplos y datos reales en el modo desarrollador) */
  const recargar=()=>{prom=null;datos=null;return cargar()};
  return {cargar,de,montar,recargar,ejemplo:EJ,barra};
})();
window.PyIA=PyIA; /* visible para dev.js (recargar ejemplos, barras en el chat) */

Object.assign(TXT,{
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
