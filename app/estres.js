"use strict";
/* Proyecto Py — "Tu cartera en crisis reales" y "Qué mueve tu dinero".
   No es "si baja 50 % tienes la mitad": toma lo que tienes HOY y lo pasa por crisis que sí ocurrieron,
   con los precios reales de cada inversión, para ver cuánto habría caído, cuánto tardó en volver
   y qué parte de los sustos viene de cada cosa. Solo describe el pasado; no predice ni aconseja. */
const PyEstres=(()=>{
  // [inicio (pico antes de la caída), clave de texto, años máximos para buscar la vuelta]
  const CR=[["2000-03-01","es.c.com",17,"2002-12-31"],["2007-10-01","es.c.08",7,"2009-06-30"],["2020-02-01","es.c.cov",3,"2020-06-30"],["2022-01-01","es.c.22",4,"2022-12-31"]];
  const E=(tag,a,...k)=>{const x=el(tag,a||{});k.forEach(z=>{if(z!=null&&z!=="")x.append(z)});return x};
  function values(){const by={};holdings.forEach(h=>{const p=D.precios[h.s];if(p)by[h.s]=(by[h.s]||0)+h.q*p.precio});return by}
  /* Serie larga (mensual antes, semanal después) de cada inversión */
  const SR={};const sr=s=>SR[s]||(SR[s]=typeof tmSerie==="function"?tmSerie(s).sr:serie(s));
  const at=(s,d)=>{const x=sr(s);if(!x?.length||T(d)<T(x[0][0]))return null;return valAt(x,d)};
  /* Recorre una crisis con la cartera de hoy */
  function crisis(by,cashU,[d0,key,yrs,bEnd]){const have=Object.keys(by).filter(s=>at(s,d0)),miss=Object.keys(by).filter(s=>!at(s,d0));
    if(!have.length)return null;const V0=have.reduce((a,s)=>a+by[s],0)+cashU,end=new Date(T(d0)+yrs*365.25*864e5).toISOString().slice(0,10);
    // fechas: las de la serie más larga entre d0 y el final
    const ref=sr(have.reduce((a,s)=>sr(s).length>sr(a).length?s:a,have[0])).map(p=>p[0]).filter(d=>d>=d0&&d<=end);if(ref.length<3)return null;
    const val=d=>cashU+have.reduce((a,s)=>a+by[s]*(at(s,d)/at(s,d0)),0);let lo=V0,loD=d0,back=null;
    for(const d of ref){if(d>bEnd)break;const v=val(d);if(v<lo){lo=v;loD=d}}
    if(lo<V0*.995)for(const d of ref){if(d>loD&&val(d)>=V0){back=d;break}}
    const voo=at("VOO",d0)?(()=>{let l=1;for(const d of ref){if(d>bEnd)break;const v=at("VOO",d)/at("VOO",d0);if(v<l)l=v}return l-1})():null;
    const months=back?Math.max(1,Math.round((T(back)-T(d0))/(30.44*864e5))):null;/* desde que empezó la caída hasta volver a lo que valía (no desde el fondo) */
    return{key,d0,dd:lo/V0-1,low:lo,V0,months,back,miss,voo,part:have.reduce((a,s)=>a+by[s],0)/(V0-cashU||1)}}
  /* ¿Qué parte de los movimientos viene de cada inversión? (peso × cuánto se mueve, último año) */
  function drivers(by){const tot=Object.values(by).reduce((a,b)=>a+b,0);if(!tot)return[];
    const vol=s=>{const x=serie(s).slice(-53);if(x.length<10)return null;const r=[];for(let i=1;i<x.length;i++)r.push(Math.log(x[i][1]/x[i-1][1]));const m=r.reduce((a,b)=>a+b,0)/r.length;return Math.sqrt(r.reduce((a,b)=>a+(b-m)**2,0)/r.length)};
    const rows=Object.entries(by).map(([s,v])=>({s,w:v/tot,vol:vol(s)})).filter(r=>r.vol!=null);const sum=rows.reduce((a,r)=>a+r.w*r.vol,0)||1;
    rows.forEach(r=>r.risk=r.w*r.vol/sum);return rows.sort((a,b)=>b.risk-a.risk)}
  const dur=m=>m==null?null:m<12?t(m===1?"u.m1":"u.mN",{n:m}):(()=>{const y=Math.floor(m/12),r=m%12;return t(y===1?"u.y1":"u.yN",{n:y})+(r>=3?" "+t("es.and")+" "+t(r===1?"u.m1":"u.mN",{n:r}):"")})();
  /* Nivel 1: la peor crisis en grande. Nivel 2: cada crisis con su detalle. Nivel 3: qué mueve tu dinero. */
  function card(){const by=values(),cashU=cash.reduce((a,c)=>a+cashUSD(c),0),c=E("section",{class:"card pad es-card lv1",id:"esCard"});
    c.append(E("div",{class:"es-hd"},E("h2",{},t("es.title"))));
    if(!Object.keys(by).length){c.append(E("p",{class:"muted"},t("es.empty")));return c}
    const again=()=>{if(c.isConnected)c.replaceWith(card())};
    const top=E("div",{class:"lv-ans es-top1","aria-live":"polite"});c.append(top);
    const d2=PyLv.box("cr2","📉",t("es.lv2"),again),d3=PyLv.box("cr3","⚙️",t("es.drvT"),again);
    const body=E("div",{class:"es-list"}),sumBox=E("div");
    if(d2.open)d2.body.append(E("p",{class:"small muted"},t("es.sub")),body,sumBox,E("p",{class:"note"},t("es.disc")));
    const draw=()=>{top.innerHTML="";body.innerHTML="";sumBox.innerHTML="";const rs=CR.map(x=>crisis(by,cashU,x)).filter(Boolean);if(!rs.length){top.append(E("p",{class:"muted small"},t("es.noData")));return}
      const worst=Math.min(...rs.map(r=>r.dd)),W=rs.find(r=>r.dd===worst),wp=Math.round(W.dd*100);
      top.append(E("span",{class:"lbl"},t("es.worst",{c:t(W.key)})),E("b",{class:"lv-num dn"},wp===0?"0 %":"−"+Math.abs(wp)+" %"),
        E("p",{class:"es-txt"},t("es.fromTo",{a:money(W.V0*fxNow()),b:money(W.low*fxNow())})+" "+(W.months?t("es.back",{d:dur(W.months)}):t("es.notBack"))));
      if(!d2.open)return;
      rs.forEach(r=>{const row=E("div",{class:"es-row"}),pct=Math.round(r.dd*100),w=Math.max(4,Math.round(Math.abs(r.dd)/Math.abs(worst||-.01)*100));
        const bar=E("div",{class:"es-bar"},E("i",{style:`width:${w}%`}));
        row.append(...[E("div",{class:"es-top"},E("b",{},t(r.key)),E("span",{class:"es-pct num"},pct===0?"0 %":"−"+Math.abs(pct)+" %")),bar,
          E("p",{class:"es-txt"},t("es.fromTo",{a:money(r.V0*fxNow()),b:money(r.low*fxNow())})+" "+(r.months?t("es.back",{d:dur(r.months)}):t("es.notBack"))),
          r.voo!=null?E("span",{class:"note"},t("es.voo",{x:"−"+Math.abs(Math.round(r.voo*100))+" %"})):null,
          r.miss.length?E("span",{class:"note"},t("es.miss",{s:r.miss.map(lab).join(", ")})):null].filter(Boolean));body.append(row)});
      const best=rs.filter(r=>r.months!=null).sort((a,b)=>b.months-a.months)[0];
      if(best)sumBox.append(E("p",{class:"es-sum"},"💡 "+t("es.lesson",{d:dur(best.months),c:t(best.key)})))};
    draw();if(typeof HIST!=="undefined"&&!HIST&&typeof loadHist==="function")loadHist().then(h=>{if(h&&c.isConnected){for(const k in SR)delete SR[k];draw()}});
    c.append(d2);
    // Qué mueve tu dinero
    const dv=drivers(by);if(dv.length>1){c.append(d3);if(d3.open){const d=E("div",{class:"es-drv"});d.append(E("p",{class:"small muted"},t("es.drvS")));
      const lg=E("div",{class:"es-lg"},E("span",{},E("i",{class:"w"}),t("es.weight")),E("span",{},E("i",{class:"r"}),t("es.moves")));d.append(lg);
      dv.slice(0,6).forEach(r=>{const x=E("div",{class:"es-dr"});x.append(E("b",{},lab(r.s)),E("div",{class:"es-bars"},E("div",{class:"es-b w"},E("i",{style:`width:${Math.round(r.w*100)}%`}),E("span",{},Math.round(r.w*100)+" %")),E("div",{class:"es-b r"},E("i",{style:`width:${Math.round(r.risk*100)}%`}),E("span",{},Math.round(r.risk*100)+" %"))));d.append(x)});
      const tp=dv[0];if(tp.risk>tp.w*1.3)d.append(E("p",{class:"es-sum"},"💡 "+t("es.drvLesson",{s:nm(tp.s),w:Math.round(tp.w*100)+" %",r:Math.round(tp.risk*100)+" %"})));
      d3.body.append(d)}}
    return c}
  return{card,crisis,CR,values,limpiar:()=>{for(const k in SR)delete SR[k]}}})();
Object.assign(TXT,{
"es.k":["Simular con crisis reales","Real-crisis test","Crises reais","Crises réelles","Echte Krisen"],
"es.title":["¿Qué le habría pasado a tu dinero de hoy?","What would have happened to your money today?","O que teria acontecido com seu dinheiro?","Qu’aurait subi votre argent d’aujourd’hui ?","Was wäre mit deinem heutigen Geld passiert?"],
"es.sub":["Tomamos lo que tienes ahora y lo pasamos por crisis que sí ocurrieron, con los precios reales de cada inversión.","We take what you hold now and run it through crises that really happened, using each investment’s real prices.","Pegamos o que você tem agora e passamos por crises reais, com os preços reais de cada investimento.","Nous prenons ce que vous avez et le faisons passer par de vraies crises, avec les prix réels.","Wir nehmen dein heutiges Depot und schicken es durch echte Krisen, mit echten Kursen."],
"es.empty":["Anota lo que tienes en Cartera para ver cómo le habría ido en crisis reales.","Add your holdings in Portfolio to see how they’d have done in real crises.","Anote o que você tem na Carteira para ver.","Ajoutez vos placements dans Portefeuille pour voir.","Trage dein Depot ein, um es zu sehen."],
"es.noData":["No hay datos suficientes de tus inversiones para esas fechas.","Not enough data for your holdings in those years.","Sem dados suficientes para essas datas.","Pas assez de données pour ces dates.","Nicht genug Daten für diese Jahre."],
"es.c.com":["Burbuja de internet (2000)","Dot-com bubble (2000)","Bolha da internet (2000)","Bulle internet (2000)","Dotcom-Blase (2000)"],
"es.c.08":["Crisis financiera (2008)","Financial crisis (2008)","Crise financeira (2008)","Crise financière (2008)","Finanzkrise (2008)"],
"es.c.cov":["Covid (2020)","Covid (2020)","Covid (2020)","Covid (2020)","Covid (2020)"],
"es.c.22":["Inflación y tasas altas (2022)","Inflation and high rates (2022)","Inflação e juros altos (2022)","Inflation et taux élevés (2022)","Inflation und hohe Zinsen (2022)"],
"es.fromTo":["Tus {a} habrían bajado hasta {b}.","Your {a} would have fallen to {b}.","Seus {a} teriam caído até {b}.","Vos {a} seraient tombés à {b}.","Deine {a} wären auf {b} gefallen."],
"es.back":["Tardó {d} en volver a lo que valía antes de la caída.", "It took {d} to get back to its pre-crisis value.", "Levou {d} para voltar ao valor de antes da queda.", "Il a fallu {d} pour retrouver la valeur d’avant la chute.", "Es dauerte {d}, bis der Wert von vor dem Einbruch wieder erreicht war."],

"es.notBack":["En esos años no alcanzó a volver.","It didn’t recover within those years.","Não voltou nesses anos.","Pas de retour sur la période.","In diesen Jahren keine Erholung."],
"es.voo":["Solo el S&P 500 cayó {x}.","The S&P 500 alone fell {x}.","Só o S&P 500 caiu {x}.","Le S&P 500 seul a chuté de {x}.","Der S&P 500 allein fiel {x}."],
"es.miss":["No hay datos de {s} para esa época: no se cuenta.", "No data for {s} back then: not counted.", "Não há dados de {s} para essa época: não conta.", "Pas de données pour {s} à cette époque : non compté.", "Keine Daten zu {s} für diese Zeit: nicht gezählt."],

"es.lesson":["En la {c}, volver a lo que valía tomó {d}. Si vas a necesitar ese dinero antes de {d}, tenlo en cuenta.", "In the {c}, getting back to the earlier value took {d}. If you’ll need that money within {d}, keep it in mind.", "Na {c}, voltar ao valor anterior levou {d}. Se você vai precisar desse dinheiro antes de {d}, leve isso em conta.", "Lors de la {c}, retrouver la valeur d’avant a pris {d}. Si vous avez besoin de cet argent avant {d}, gardez-le en tête.", "In der {c} dauerte es {d}, bis der frühere Wert wieder erreicht war. Wenn du das Geld vor Ablauf von {d} brauchst, behalte das im Hinterkopf."],

"es.and":["y","and","e","et","und"],
"es.worst":["En la peor: {c}","In the worst one: {c}","Na pior: {c}","Dans la pire : {c}","In der schlimmsten: {c}"],
"es.lv2":["Ver cada crisis","See each crisis","Ver cada crise","Voir chaque crise","Jede Krise ansehen"],
"es.drvT":["¿Qué mueve tu dinero?","What moves your money?","O que move seu dinheiro?","Qu’est-ce qui fait bouger votre argent ?","Was bewegt dein Geld?"],
"es.drvS":["Cuánto pesa cada inversión y qué parte de las subidas y bajadas viene de ella (último año).","How much each holding weighs vs. how much of the ups and downs it causes (last year).","Quanto cada investimento pesa e quanto das altas e baixas vem dele (último ano).","Poids de chaque placement et part des hausses et baisses qu’il cause (dernière année).","Gewicht jeder Position und ihr Anteil an den Schwankungen (letztes Jahr)."],
"es.weight":["De tu dinero","Of your money","Do seu dinheiro","De votre argent","Deines Geldes"],
"es.moves":["De los sustos","Of the swings","Das oscilações","Des secousses","Der Schwankungen"],
"es.drvLesson":["{s} es el {w} de tu dinero pero causa el {r} de los movimientos. Por eso tu total se mueve tanto cuando ella se mueve.","{s} is {w} of your money but causes {r} of the swings. That’s why your total moves so much when it does.","{s} é {w} do seu dinheiro mas causa {r} das oscilações.","{s} représente {w} de votre argent mais cause {r} des secousses.","{s} ist {w} deines Geldes, verursacht aber {r} der Schwankungen."],
"es.disc":["Es lo que pasó, no lo que va a pasar. No es una recomendación.","This is what happened, not what will happen. Not a recommendation.","É o que aconteceu, não o que vai acontecer. Não é recomendação.","C’est le passé, pas l’avenir. Pas une recommandation.","Vergangenheit, keine Prognose. Keine Empfehlung."],
});
