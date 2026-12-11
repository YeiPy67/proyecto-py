"use strict";
/* Seed — adelanto de Premium (pedido del dueño, v77): sin Premium se ve DE QUÉ trata algo (títulos de las secciones,
   activos implicados, cuántos puntos), nunca el contenido. Una sola caja por pantalla, con un solo botón a #premium.
   Lo usan: análisis (Inicio y página), Tu semana, informe, fechas (por qué te importa) y el resumen de cada noticia.
   caja({t, s, partes:[{l, n}], syms:[...], extra:[nodos], mini, id, cls})
     t: título (lo que ganas), s: nota corta, partes: secciones (n = cuántos puntos, opcional),
     syms: activos implicados ("Afecta a NVDA y VOO"), extra: datos reales que sí son gratis (p. ej. "toca el 12 % de tu dinero"). */
const PyAdelanto=(()=>{
  const lista=a=>{a=a.filter(Boolean);if(a.length<2)return a[0]||"";return a.slice(0,-1).join(", ")+" "+t("inf.and")+" "+a.at(-1)};
  /* "NVDA, META y GOOGL" (con "y N más" si son muchos) */
  function activos(syms,max=4){const u=[...new Set(syms)].filter(Boolean);if(!u.length)return"";const v=u.slice(0,max).map(lab);
    if(u.length>max)return v.join(", ")+" "+t("adl.more",{n:u.length-max});return lista(v)}
  function caja(o){const c=el("section",{class:"card adl"+(o.mini?" adl-mini":"")+(o.cls?" "+o.cls:""),...(o.id?{id:o.id}:{}),"aria-label":o.t});
    c.append(el("h3",{class:"adl-t"},o.t));
    (o.extra||[]).filter(Boolean).forEach(x=>c.append(x));
    const ps=(o.partes||[]).filter(p=>p&&p.l);if(ps.length){const ol=el("ul",{class:"adl-ps"});
      ps.forEach(p=>{const li=el("li",{});li.append(el("span",{class:"adl-pl"},p.l));if(p.n||p.r)li.append(el("span",{class:"adl-pn num"},p.r||t(p.n===1?"adl.pt1":"adl.pts",{n:p.n})));
        ol.append(li)});c.append(ol)}
    if(o.syms?.length){const p=el("p",{class:"adl-af"});p.append(el("span",{class:"lbl"},t("adl.aff")),document.createTextNode(" "+activos(o.syms,o.max||5)));c.append(p)}
    const f=el("div",{class:"adl-f"}),b=el("a",{class:"btn pri sm",href:"#premium"});b.append(el("span",{class:"lk","aria-hidden":"true"}),document.createTextNode(t("adl.btn")));
    b.onclick=()=>{try{PyMedir.ev("adelanto",o.id||o.cls||"")}catch(e){}};f.append(b);if(o.s)f.append(el("span",{class:"note"},o.s));c.append(f);return c}
  const n=(k,x)=>t(x===1&&TXT[k+"1"]?k+"1":k,{n:x});
  return{caja,activos,lista,n}})();
window.PyAdelanto=PyAdelanto;

Object.assign(TXT,{
"adl.btn":["Desbloquear con Premium","Unlock with Premium","Desbloquear com Premium","Débloquer avec Premium","Mit Premium freischalten"],
"adl.aff":["Afecta a","Affects","Afeta","Concerne","Betrifft"],
"adl.more":["y {n} más","and {n} more","e mais {n}","et {n} de plus","und {n} weitere"],
"adl.pts":["{n} puntos","{n} points","{n} pontos","{n} points","{n} Punkte"],
"adl.nDates":["{n} fechas","{n} dates","{n} datas","{n} dates","{n} Termine"],
"adl.nAssets":["{n} activos","{n} holdings","{n} ativos","{n} placements","{n} Werte"],
"adl.nSecs":["{n} secciones","{n} sections","{n} seções","{n} sections","{n} Abschnitte"],
"adl.nScen":["{n} escenarios","{n} scenarios","{n} cenários","{n} scénarios","{n} Szenarien"],
"adl.nNews":["{n} noticias","{n} stories","{n} notícias","{n} actualités","{n} Nachrichten"],
"adl.nNews1":["1 noticia","1 story","1 notícia","1 actualité","1 Nachricht"],
"adl.nDates1":["1 fecha","1 date","1 data","1 date","1 Termin"],
"adl.nAssets1":["1 activo","1 holding","1 ativo","1 placement","1 Wert"],
"adl.nScen1":["1 escenario","1 scenario","1 cenário","1 scénario","1 Szenario"],
"adl.nSecs1":["1 sección","1 section","1 seção","1 section","1 Abschnitt"],
"adl.pt1":["1 punto","1 point","1 ponto","1 point","1 Punkt"],
});
