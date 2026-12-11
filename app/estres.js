"use strict";
/* Proyecto Py — "Tu cartera en crisis reales" y "Qué mueve tu dinero".
   No es "si baja 50 % tienes la mitad": toma lo que tienes HOY y lo pasa por crisis que sí ocurrieron,
   con los precios reales de cada inversión, para ver cuánto habría caído, cuánto tardó en volver
   y qué parte de los sustos viene de cada cosa. Solo describe el pasado; no predice ni aconseja. */
const PyEstres=(()=>{
  /* [id, desde, hasta, años para buscar la vuelta, clave de texto]. Dentro de [desde, hasta] se busca el PICO y el FONDO
     de TU cartera (no fechas fijas: en 2022 el bitcoin tocó techo en noviembre de 2021 y el S&P 500 en enero de 2022).
     Mismas ventanas que pipeline/largo.py, que deja los cierres DIARIOS de cada una en data/largo/<s>.json:
     con datos mensuales el Covid salía −20 % en vez de −34 %, porque el fondo duró unos días. */
  const CR=[["com","2000-01-01","2002-12-31",17,"es.c.com"],["08","2007-06-01","2009-06-30",8,"es.c.08"],["cov","2020-01-01","2020-06-30",4,"es.c.cov"],["22","2021-10-01","2022-12-31",5,"es.c.22"]];
  const E=(tag,a,...k)=>{const x=el(tag,a||{});k.forEach(z=>{if(z!=null&&z!=="")x.append(z)});return x};
  function values(){const by={};holdings.forEach(h=>{const p=D.precios[h.s];if(p)by[h.s]=(by[h.s]||0)+h.q*p.precio});return by}
  /* ---------- Historia larga por símbolo (data/largo/<s>.json, se baja a pedido) ---------- */
  const DIA=864e5,iso=x=>new Date(x).toISOString().slice(0,10),finMes=m=>{const[y,mo]=m.split("-").map(Number);return iso(Date.UTC(y,mo,0))};
  const LG={},LP={},fileL=s=>"data/largo/"+s.replace(/[^A-Za-z0-9.-]/g,"_")+".json";
  function prep(j){const c={};for(const k in j.c||{}){const w=CR.find(x=>x[0]===k);if(!w)continue;let t0=T(w[1]);c[k]=j.c[k].t.map((d,i)=>{t0+=d*DIA;return[iso(t0),j.c[k].v[i]]})}
    const m=(j.m||[]).map(([mm,v])=>[finMes(mm),v]);const mm=(j.m||[]).slice();mm._g=j.g;return{c,m,mm,f:j.f,p:j.p||null}}
  function cargar(syms){return Promise.all([...new Set(syms)].filter(s=>s&&!(s in LG)).map(s=>LP[s]||(LP[s]=fetch(fileL(s)).then(r=>r.ok?r.json():null).catch(()=>null)
    .then(j=>{LG[s]=j&&j.m?prep(j):null;for(const k in SR)delete SR[k]}))))}
  const listo=syms=>syms.every(s=>s in LG);
  /* Mensual largo para la máquina del tiempo (tmSerie): [["AAAA-MM", valor]], con ._g = fecha en que se armó */
  const mensual=s=>LG[s]?.mm?.length>12?LG[s].mm:null;
  /* Respaldo sin data/largo (sin conexión): la serie larga de antes (mensual antes de 5 años, semanal después) */
  const SR={};const sr=s=>SR[s]||(SR[s]=typeof tmSerie==="function"?tmSerie(s).sr:serie(s));
  /* Tramo de la crisis de un símbolo: diario si está, si no el de respaldo. null si no hay datos desde el comienzo. */
  function tramo(s,[id,a,b]){const lg=LG[s];let x=lg?lg.c[id]:null;
    if(!x&&!lg){const z=sr(s)||[];x=z.filter(p=>p[0]>=a&&p[0]<=b);const prev=z.filter(p=>p[0]<a).at(-1);if(prev&&x.length)x=[[a,prev[1]],...x]}
    if(!x||x.length<3||T(x[0][0])>T(a)+10*DIA)return null;return x}
  /* Después de la ventana: fin de cada mes, para ver cuándo volvió */
  function cola(s,[,,b],hasta){const lg=LG[s],x=lg?lg.m:(sr(s)||[]);return x.filter(p=>p[0]>b&&p[0]<=hasta)}
  /* La caída más grande de pico a fondo de "cash + Σ by[s]·P_s(d)/P_s(pico)", buscando el pico que la hace más grande */
  function peorCaida(P,by,have,cashU,n){const tot=cashU+have.reduce((a,s)=>a+by[s],0);let best=0,bi=0,bj=0;
    for(let i=0;i<n;i++){let lo=Infinity,lj=i;const k=have.map(s=>by[s]/P[s][i]);
      for(let j=i+1;j<n;j++){let v=cashU;for(let q=0;q<have.length;q++)v+=k[q]*P[have[q]][j];if(v<lo){lo=v;lj=j}}
      const dd=lo/tot-1;if(dd<best){best=dd;bi=i;bj=lj}}
    return{dd:best,i:bi,j:bj,tot}}
  /* Fechas en común (unión) y precios rellenados hacia adelante (cripto opera los fines de semana; cada bolsa tiene sus feriados) */
  function alinear(series){const ds=[...new Set(Object.values(series).flatMap(x=>x.map(p=>p[0])))].sort(),P={};
    for(const s in series){const m=new Map(series[s]);let last=series[s][0][1];P[s]=ds.map(d=>{const v=m.get(d);if(v!=null)last=v;return last})}return{ds,P}}
  /* Recorre una crisis con la cartera de hoy: cada inversión con el peso que tiene hoy en el pico, y el ahorro quieto */
  function crisis(by,cashU,cr){const[id,a,b,yrs,key]=cr,all=Object.keys(by),win={};all.forEach(s=>{const x=tramo(s,cr);if(x)win[s]=x});
    const have=all.filter(s=>win[s]),miss=all.filter(s=>!win[s]);if(!have.length)return null;
    const{ds,P}=alinear(win),r=peorCaida(P,by,have,cashU,ds.length),V0=r.tot,d0=ds[r.i],loD=ds[r.j],low=V0*(1+r.dd);
    // ¿Cuándo volvió? Desde el fondo, día a día dentro de la ventana y después mes a mes
    const val=(px,i)=>cashU+have.reduce((acc,s)=>acc+by[s]*px(s)/P[s][r.i],0);let back=null;
    if(r.dd<-.005){for(let j=r.j+1;j<ds.length;j++)if(val(s=>P[s][j])>=V0-1e-9){back=ds[j];break}
      if(!back){const hasta=iso(T(d0)+yrs*365.25*DIA),tail={};have.forEach(s=>{const x=cola(s,cr,hasta);if(x.length)tail[s]=x});
        if(Object.keys(tail).length===have.length){const al=alinear(tail);for(let j=0;j<al.ds.length;j++)if(val(s=>al.P[s][j])>=V0-1e-9){back=al.ds[j];break}}}}
    const months=back?Math.max(1,Math.round((T(back)-T(d0))/(30.44*DIA))):null;/* desde el pico hasta volver a lo que valía (no desde el fondo) */
    let voo=null;{const x=tramo("VOO",cr);if(x){const q=alinear({VOO:x});voo=peorCaida(q.P,{VOO:1},["VOO"],0,q.ds.length).dd}}
    return{id,key,d0,loD,yr:id==="com"?"2000":id==="08"?"2008":id==="cov"?"2020":"2022",dd:r.dd,low,V0,months,back,miss,have,voo,part:have.reduce((acc,s)=>acc+by[s],0)/(all.reduce((acc,s)=>acc+by[s],0)||1)}}
  /* La peor: entre las crisis en que está TODA tu cartera (si en ninguna está toda, entre las de más cobertura) */
  function peor(rs){const com=rs.filter(r=>!r.miss.length),mx=Math.max(...rs.map(r=>r.part)),pool=com.length?com:rs.filter(r=>r.part>=mx-1e-9);
    return pool.reduce((w,r)=>r.dd<w.dd?r:w,pool[0])}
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
    const syms=[...Object.keys(by),"VOO"];
    const draw=()=>{top.innerHTML="";body.innerHTML="";sumBox.innerHTML="";if(!listo(syms)){top.append(E("p",{class:"muted small"},t("es.loading")));return}
      const rs=CR.map(x=>crisis(by,cashU,x)).filter(Boolean);if(!rs.length){top.append(E("p",{class:"muted small"},t("es.noData")));return}
      const worst=Math.min(...rs.map(r=>r.dd)),W=peor(rs),wp=Math.round(W.dd*100);
      top.append(E("span",{class:"lbl"},t("es.worst",{c:t(W.key)})),E("b",{class:"lv-num dn"},wp===0?"0 %":"−"+Math.abs(wp)+" %"),
        E("p",{class:"es-txt"},t("es.fromTo",{a:money(W.V0*fxNow()),b:money(W.low*fxNow())})+" "+(W.months?t("es.back",{d:dur(W.months)}):t("es.notBack"))));
      if(W.miss.length)top.append(E("p",{class:"note"},t("es.miss",{s:W.miss.map(lab).join(", ")})));
      if(!d2.open)return;
      rs.forEach(r=>{const row=E("div",{class:"es-row"}),pct=Math.round(r.dd*100),w=Math.max(4,Math.round(Math.abs(r.dd)/Math.abs(worst||-.01)*100));
        const bar=E("div",{class:"es-bar"},E("i",{style:`width:${w}%`}));
        row.append(...[E("div",{class:"es-top"},E("b",{},t(r.key)),E("span",{class:"es-pct num"},pct===0?"0 %":"−"+Math.abs(pct)+" %")),bar,
          E("p",{class:"es-txt"},t("es.fromTo",{a:money(r.V0*fxNow()),b:money(r.low*fxNow())})+" "+(r.months?t("es.back",{d:dur(r.months)}):t("es.notBack"))),
          r.voo!=null?E("span",{class:"note"},t("es.voo",{x:"−"+Math.abs(Math.round(r.voo*100))+" %"})):null,
          r.miss.length?E("span",{class:"note"},t("es.miss",{s:r.miss.map(lab).join(", ")})):null].filter(Boolean));body.append(row)});
      const best=rs.filter(r=>r.months!=null).sort((a,b)=>b.months-a.months)[0];
      if(best)sumBox.append(E("p",{class:"es-sum"},"💡 "+t("es.lesson",{d:dur(best.months),c:t(best.key)})))};
    draw();if(!listo(syms))cargar(syms).then(()=>{if(c.isConnected)draw()});
    if(typeof HIST!=="undefined"&&!HIST&&typeof loadHist==="function")loadHist().then(h=>{if(h&&c.isConnected){for(const k in SR)delete SR[k];draw()}});
    c.append(d2);
    // Qué mueve tu dinero
    const dv=drivers(by);if(dv.length>1){c.append(d3);if(d3.open){const d=E("div",{class:"es-drv"});d.append(E("p",{class:"small muted"},t("es.drvS")));
      const lg=E("div",{class:"es-lg"},E("span",{},E("i",{class:"w"}),t("es.weight")),E("span",{},E("i",{class:"r"}),t("es.moves")));d.append(lg);
      dv.slice(0,6).forEach(r=>{const x=E("div",{class:"es-dr"});x.append(E("b",{},lab(r.s)),E("div",{class:"es-bars"},E("div",{class:"es-b w"},E("i",{style:`width:${Math.round(r.w*100)}%`}),E("span",{},Math.round(r.w*100)+" %")),E("div",{class:"es-b r"},E("i",{style:`width:${Math.round(r.risk*100)}%`}),E("span",{},Math.round(r.risk*100)+" %"))));d.append(x)});
      const tp=dv[0];if(tp.risk>tp.w*1.3)d.append(E("p",{class:"es-sum"},"💡 "+t("es.drvLesson",{s:nm(tp.s),w:Math.round(tp.w*100)+" %",r:Math.round(tp.risk*100)+" %"})));
      d3.body.append(d)}}
    return c}
  return{card,crisis,peor,CR,values,cargar,listo,mensual,limpiar:()=>{for(const k in SR)delete SR[k]}}})();
Object.assign(TXT,{
"es.k":["Simular con crisis reales","Real-crisis test","Crises reais","Crises réelles","Echte Krisen"],
"es.title":["¿Qué le habría pasado a tu dinero de hoy?","What would have happened to your money today?","O que teria acontecido com seu dinheiro?","Qu’aurait subi votre argent d’aujourd’hui ?","Was wäre mit deinem heutigen Geld passiert?"],
"es.sub":["Tomamos lo que tienes ahora y lo pasamos por crisis que sí ocurrieron, con los precios reales de cada inversión.","We take what you hold now and run it through crises that really happened, using each investment’s real prices.","Pegamos o que você tem agora e passamos por crises reais, com os preços reais de cada investimento.","Nous prenons ce que vous avez et le faisons passer par de vraies crises, avec les prix réels.","Wir nehmen dein heutiges Depot und schicken es durch echte Krisen, mit echten Kursen."],
"es.empty":["Anota lo que tienes en Cartera para ver cómo le habría ido en crisis reales.","Add your holdings in Portfolio to see how they’d have done in real crises.","Anote o que você tem na Carteira para ver.","Ajoutez vos placements dans Portefeuille pour voir.","Trage dein Depot ein, um es zu sehen."],
"es.noData":["No hay datos suficientes de tus inversiones para esas fechas.","Not enough data for your holdings in those years.","Sem dados suficientes para essas datas.","Pas assez de données pour ces dates.","Nicht genug Daten für diese Jahre."],
"es.loading":["Buscando cómo le fue a cada inversión en esas crisis…","Looking up how each holding did in those crises…","Buscando como cada investimento foi nessas crises…","Recherche de l’évolution de chaque placement pendant ces crises…","Wir suchen, wie sich jede Position in diesen Krisen entwickelt hat …"],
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
