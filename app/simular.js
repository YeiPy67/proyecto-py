/* Proyecto Py — Simulador: "¿qué pasaría con mi dinero si…?" para una empresa concreta.
   Usa cómo se movió esa empresa en el pasado (no predice nada): el peor 10 %, lo más común y el mejor 10 %
   de todos los periodos del mismo largo. Además: deslizador "si sube o baja X %" y noticias que podrían moverla.
   Se carga antes de app.js: aquí solo hay funciones y textos. */
"use strict";
Object.assign(TXT,{
"nav.what":["Simular","Simulate","Simular","Simuler","Simulieren"],
"nav.sim":["Ahorro a largo plazo","Long-term savings","Poupança de longo prazo","Épargne à long terme","Langfristiges Sparen"],
"sm.title":["Simulador","Simulator","Simulador","Simulateur","Simulator"],
"sm.sub":["¿Qué podría pasar con tu dinero en una empresa?","What could happen to your money in a company?","O que pode acontecer com seu dinheiro numa empresa?","Que pourrait devenir votre argent dans une entreprise ?","Was könnte mit deinem Geld in einem Unternehmen passieren?"],
"sm.disc":["Simulación con lo que pasó antes. No es predicción ni consejo.", "A simulation based on the past. Not a prediction or advice.", "Simulação com o passado. Não é previsão nem conselho.", "Simulation basée sur le passé. Ni prévision ni conseil.", "Simulation aus der Vergangenheit. Keine Prognose, keine Beratung."],
"sm.what":["¿Qué quieres simular?","What do you want to simulate?","O que você quer simular?","Que voulez-vous simuler ?","Was möchtest du simulieren?"],
"sm.other":["Otra empresa…","Another company…","Outra empresa…","Autre entreprise…","Anderes Unternehmen …"],
"sm.amt":["Dinero en esta empresa","Money in this company","Dinheiro nesta empresa","Argent dans cette entreprise","Geld in diesem Unternehmen"],
"sm.amtHint":["Lo que tienes hoy: {v}. Puedes cambiarlo para probar.","What you have today: {v}. Change it to try.","O que você tem hoje: {v}. Mude para testar.","Ce que vous avez : {v}. Modifiez pour tester.","Dein heutiger Bestand: {v}. Zum Testen ändern."],
"sm.amtNone":["No tienes esta empresa. Escribe cuánto pondrías.","You don’t own this one. Type how much you’d put in.","Você não tem esta. Digite quanto colocaria.","Vous ne l’avez pas. Indiquez combien vous mettriez.","Nicht im Bestand. Betrag eintragen."],
"sm.monthly":["Y además pongo cada mes","And I add every month","E ainda coloco todo mês","Et j’ajoute chaque mois","Und monatlich lege ich dazu"],
"sm.time":["En cuánto tiempo","Over how long","Em quanto tempo","Sur quelle durée","Über welchen Zeitraum"],
"sm.h1":["1 mes","1 month","1 mês","1 mois","1 Monat"],"sm.h6":["6 meses","6 months","6 meses","6 mois","6 Monate"],"sm.h12":["1 año","1 year","1 ano","1 an","1 Jahr"],"sm.h36":["3 años","3 years","3 anos","3 ans","3 Jahre"],"sm.h60":["5 años","5 years","5 anos","5 ans","5 Jahre"],
"sm.results":["Posibles resultados","Possible outcomes","Resultados possíveis","Résultats possibles","Mögliche Ergebnisse"],
"sm.bad":["Si va mal","If it goes badly","Se for mal","Si ça va mal","Wenn es schlecht läuft"],
"sm.mid":["Lo más común","Most common","O mais comum","Le plus courant","Am häufigsten"],
"sm.good":["Si va bien","If it goes well","Se for bem","Si ça va bien","Wenn es gut läuft"],
"sm.badS":["1 de cada 10 veces fue peor","1 in 10 times it was worse","1 em cada 10 vezes foi pior","1 fois sur 10, c’était pire","1 von 10 Malen war es schlechter"],
"sm.midS":["la mitad de las veces fue mejor y la mitad peor","half the time better, half worse","metade das vezes melhor, metade pior","la moitié du temps mieux, l’autre pire","halb besser, halb schlechter"],
"sm.goodS":["1 de cada 10 veces fue mejor","1 in 10 times it was better","1 em cada 10 vezes foi melhor","1 fois sur 10, c’était mieux","1 von 10 Malen war es besser"],
"sm.put":["Pondrías {v}","You’d put in {v}","Você colocaria {v}","Vous mettriez {v}","Einzahlung {v}"],
"sm.port":["Tu cartera: {a} → {b}","Your portfolio: {a} → {b}","Sua carteira: {a} → {b}","Votre portefeuille : {a} → {b}","Dein Portfolio: {a} → {b}"],
"sm.basis":["Basado en todos los periodos de {h} de {s} desde {d}.","Based on every {h} period of {s} since {d}.","Com base em todos os períodos de {h} de {s} desde {d}.","D’après toutes les périodes de {h} de {s} depuis {d}.","Basierend auf allen {h}-Zeiträumen von {s} seit {d}."],
"sm.model":["Hay poca historia de {s}, así que el rango es una estimación con su sube y baja diario.","{s} has little history, so the range is estimated from its daily ups and downs.","Há pouca história de {s}; o intervalo é estimado pela variação diária.","Peu d’historique pour {s} : la fourchette est estimée d’après ses variations quotidiennes.","Wenig Historie für {s}: Spanne aus täglichen Schwankungen geschätzt."],
"sm.noData":["Todavía no hay suficiente historia de {s} para calcular rangos. Usa «¿Y si sube o baja?».","Not enough {s} history yet to compute ranges. Use “What if it goes up or down?”.","Ainda não há história suficiente de {s}. Use “E se subir ou cair?”.","Pas assez d’historique pour {s}. Utilisez « Et si ça monte ou baisse ? ».","Noch zu wenig Historie für {s}. Nutze „Was, wenn es steigt oder fällt?“."],
"sm.slide":["¿Y si sube o baja?","What if it goes up or down?","E se subir ou cair?","Et si ça monte ou baisse ?","Was, wenn es steigt oder fällt?"],
"sm.slideS":["Mueve la barra y mira cómo quedarías.","Move the bar and see where you’d be.","Mova a barra e veja como ficaria.","Bougez la barre pour voir le résultat.","Regler bewegen und Ergebnis sehen."],
"sm.move0":["Mueve la barra o toca un botón para ver cómo quedaría tu dinero.","Move the slider or tap a button to see your money.","Mova a barra ou toque num botão para ver seu dinheiro.","Bougez le curseur ou touchez un bouton pour voir votre argent.","Bewege den Regler oder tippe auf einen Knopf."],
"sm.ifMove":["Si {s} {v} {x}, tu dinero ahí pasaría de {a} a {b}.","If {s} {v} {x}, your money there would go from {a} to {b}.","Se {s} {v} {x}, seu dinheiro ali iria de {a} para {b}.","Si {s} {v} de {x}, votre argent passerait de {a} à {b}.","Wenn {s} um {x} {v}, ginge dein Geld dort von {a} auf {b}."],
"sm.up":["sube","goes up","subir","monte","steigt"],"sm.down":["baja","goes down","cair","baisse","fällt"],
"sm.news":["Noticias que podrían moverla","News that could move it","Notícias que podem movê-la","Actualités qui pourraient la faire bouger","News, die sie bewegen könnten"],
"sm.newsS":["El tono lo detecta la app por palabras clave y puede equivocarse. Léela y decide tú.","The tone is guessed by keywords and can be wrong. Read it and decide for yourself.","O tom é detectado por palavras-chave e pode errar. Leia e decida.","Le ton est deviné par mots-clés et peut se tromper. Lisez et jugez.","Der Ton wird per Stichwort geschätzt und kann falsch sein. Selbst lesen und urteilen."],
"sm.pos":["parece buena","looks positive","parece boa","semble positive","wirkt positiv"],"sm.neg":["parece mala","looks negative","parece ruim","semble négative","wirkt negativ"],"sm.neu":["neutral","neutral","neutra","neutre","neutral"],
"sm.tryNews":["Simular","Simulate","Simular","Simuler","Simulieren"],
"sm.newsUp":["En el pasado, en una semana muy buena {s} subió hasta {x}. Si esta noticia pesara así, tu dinero ahí pasaría de {a} a {b}.","In the past, in a very good week {s} rose as much as {x}. If this news weighed that much, your money there would go from {a} to {b}.","No passado, numa semana muito boa {s} subiu até {x}. Se esta notícia pesasse assim, seu dinheiro iria de {a} para {b}.","Par le passé, lors d’une très bonne semaine, {s} a pris jusqu’à {x}. Si cette nouvelle pesait autant : de {a} à {b}.","In einer sehr guten Woche stieg {s} früher um bis zu {x}. Wöge diese Nachricht so viel: von {a} auf {b}."],
"sm.newsDn":["En el pasado, en una semana muy mala {s} bajó hasta {x}. Si esta noticia pesara así, tu dinero ahí pasaría de {a} a {b}.","In the past, in a very bad week {s} fell as much as {x}. If this news weighed that much, your money there would go from {a} to {b}.","No passado, numa semana muito ruim {s} caiu até {x}. Se esta notícia pesasse assim, seu dinheiro iria de {a} para {b}.","Par le passé, lors d’une très mauvaise semaine, {s} a perdu jusqu’à {x}. Si cette nouvelle pesait autant : de {a} à {b}.","In einer sehr schlechten Woche fiel {s} früher um bis zu {x}. Wöge diese Nachricht so viel: von {a} auf {b}."],
"sm.noNews":["No hay noticias recientes de esta empresa.","No recent news for this company.","Sem notícias recentes desta empresa.","Pas d’actualités récentes.","Keine aktuellen News."],
"sm.open":["Simular con tu dinero","Simulate with your money","Simular com seu dinheiro","Simuler avec votre argent","Mit deinem Geld simulieren"],
"sm.fromNews":["¿Cómo afectaría a mi dinero?","How would it affect my money?","Como afetaria meu dinheiro?","Quel effet sur mon argent ?","Wie wirkt sich das auf mein Geld aus?"],
"sm.today":["Hoy","Today","Hoje","Aujourd’hui","Heute"],
"lv.bad":["Ver qué podría salir mal","See what could go wrong","Ver o que pode dar errado","Voir ce qui pourrait mal tourner","Sehen, was schiefgehen könnte"],
"lv.more":["Más opciones","More options","Mais opções","Plus d’options","Mehr Optionen"]
});

const SM_H=[1,6,12,36,60];
/* Tono de un titular por palabras clave (inglés y los 5 idiomas). Puede equivocarse: se dice en pantalla. */
const TONE_POS=/\b(beats?|surg|soar|jump|rall(y|ies|ied)|record (high|profit|revenue|sales|earnings)|upgrade|raises?|boost|wins?|approv|partnership|deal|reinstat|rebound|recover|strong|profits?\b|buyback|tops?|outperform|bullish|gains?|sube|subió|récord|dispara|alza|ganancia|acuerdo|recupera|sobe|alta|hausse|steigt|rekord)/i;
const TONE_NEG=/\b(struggl|scrutiny|inquir|probed|outflows?|yet to|concerns?|threat|controvers|accus|charged|blames?|delay|slow(s|ing|down)|weak|halt|risk[- ]off|selloff|sell-off|falls?|fell|drops?|plung|slump|tumbl|sink|lawsuit|sues?|sued|probe|investigat|downgrade|cuts?|miss(es|ed)?|recall|fraud|bans?|tariff|resign|scandal|spy|warn|loss|layoffs?|crash|bearish|fine[ds]?|antitrust|baja|cae|cayó|demanda|investigaci|desplom|renuncia|multa|despidos|cai|queda|chute|baisse|fällt|klage)/i;
const toneOf=tt=>{const p=TONE_POS.test(tt),n=TONE_NEG.test(tt);return p&&!n?1:n&&!p?-1:0};

/* La serie guarda el último año día a día y lo anterior una vez por semana: no mezclar. */
function dailyOf(s){const sr=serie(s);let i=sr.length-1;while(i>0&&T(sr[i][0])-T(sr[i-1][0])<=5*864e5)i--;return sr.slice(i)}
function weeklyOf(s){const sr=serie(s),dl=dailyOf(s),old=sr.slice(0,sr.length-dl.length),w=[...old];for(let i=dl.length-1;i>=0;i-=5)w.splice(old.length,0,dl[i]);return w}
/* Rendimientos históricos de un periodo de h meses: percentiles 10, 50 y 90 */
const pct=(a,q)=>{const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
function histRange(s,h){
  const long=typeof HIST!=="undefined"&&HIST&&HIST[s]&&HIST[s].length>h+60?HIST[s]:null;
  if(h>=12&&long){const v=long.map(p=>p[1]),r=[];for(let i=0;i+h<v.length;i++)r.push(v[i+h]/v[i]-1);return{p:[pct(r,.1),pct(r,.5),pct(r,.9)],from:long[0][0].slice(0,4),kind:"hist",all:r}}
  const sr=dailyOf(s),d=Math.round(h*21),W=weeklyOf(s),dw=Math.round(h*52/12);
  if(W.length>dw+40){const r=[];for(let i=0;i+dw<W.length;i++)r.push(W[i+dw][1]/W[i][1]-1);return{p:[pct(r,.1),pct(r,.5),pct(r,.9)],from:W[0][0].slice(0,4),kind:"hist",all:r}}
  if(sr.length<5)return null;
  if(sr.length<40){/* poca historia (p. ej. recién salida a bolsa): estimación con su volatilidad, al menos ~55 % al año */
    const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const mu=lr.reduce((a,b)=>a+b,0)/lr.length;
    const sd=Math.max(.035,Math.sqrt(lr.reduce((a,b)=>a+(b-mu)**2,0)/lr.length)),sg=sd*Math.sqrt(d);
    return{p:[Math.exp(-1.2816*sg)-1,0,Math.exp(1.2816*sg)-1],from:sr[0][0].slice(0,4),kind:"short",n:sr.length}}
  const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const mu=lr.reduce((a,b)=>a+b,0)/lr.length,sd=Math.sqrt(lr.reduce((a,b)=>a+(b-mu)**2,0)/lr.length);
  const m=Math.min(mu,.0006)*d,sg=sd*Math.sqrt(d);return{p:[Math.exp(m-1.2816*sg)-1,Math.exp(m)-1,Math.exp(m+1.2816*sg)-1],from:sr[0][0].slice(0,4),kind:"model"}}
/* Semana muy buena / muy mala (percentiles 5 y 95 de 5 días) */
const CK=s=>/-USD$/.test(s)?7/5:1;
function weekMoves(s){const sr=dailyOf(s),W=Math.round(5*CK(s));if(sr.length<5)return null;
  if(sr.length<30){const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const sd=Math.max(.035,Math.sqrt(lr.reduce((a,b)=>a+b*b,0)/lr.length))*Math.sqrt(5)*1.645;return[Math.exp(-sd)-1,Math.exp(sd)-1]}const r=[];for(let i=0;i+W<sr.length;i++)r.push(sr[i+W][1]/sr[i][1]-1);return[pct(r,.05),pct(r,.95)]}
/* Valor final con lo que tienes + aportes mensuales, si el total del periodo rinde R */
function grow2(P0,C,h,R){const g=Math.pow(1+R,1/h)-1;return{end:P0*(1+R)+(Math.abs(g)<1e-9?C*h:C*(Math.pow(1+g,h)-1)/g),path:m=>P0*Math.pow(1+g,m)+(Math.abs(g)<1e-9?C*m:C*(Math.pow(1+g,m)-1)/g)}}

let SM=null;
/* Niveles plegables de Simular (divulgación progresiva): nivel 1 a la vista; 2 y 3 se abren si la persona quiere.
   Se recuerda cuáles abrió ("sim.lv") para la próxima vez. El contenido de un nivel cerrado no se construye. */
/* Íconos lineales de los desplegables (mismo trazo que Ajustes); el emoji queda solo si no hay dibujo */
const LV_IC={"⚠️":'<path d="M12 4.2 2.9 19.6h18.2z"/><path d="M12 10v4.4M12 17.1v.1"/>',
  "⚙️":'<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/>',
  "📉":'<path d="M3.5 6.5 9 12l3.5-3.5 8 8"/><path d="M20.5 11.2v4.8h-4.8"/>'};
const PyLv={is:k=>!!(store.get("sim.lv",{})||{})[k],set(k,v){const o=store.get("sim.lv",{})||{};o[k]=!!v;store.set("sim.lv",o)},
  box(k,ic,label,on){const d=el("details",{class:"card lv lv-"+k,"data-lv":k});if(PyLv.is(k))d.open=true;const s=el("summary",{class:"lv-sum"});
    const ie=el("span",{class:"lv-ic"+(LV_IC[ic]?" set-ic":""),"aria-hidden":"true"},LV_IC[ic]?null:ic);if(LV_IC[ic])ie.innerHTML='<svg viewBox="0 0 24 24" class="ico">'+LV_IC[ic]+"</svg>";s.append(ie,el("b",{},label));d.append(s);const b=el("div",{class:"lv-body"});d.append(b);d.body=b;
    d.addEventListener("toggle",()=>{if(PyLv.is(k)===d.open)return;PyLv.set(k,d.open);window.PyMedir?.ev?.("sim_nivel",k+(d.open?":1":":0"));on&&on(d.open)});return d}};
/* Cuántas veces de cada 10 terminó ganando en ese plazo */
function winOf(rg){if(rg.all)return rg.all.filter(r=>r>0).length/rg.all.length;const l=x=>Math.log(1+x),sg=(l(rg.p[2])-l(rg.p[0]))/(2*1.2816)||1;return normCdf(l(rg.p[1])/sg)}
function winDots(k,label){const d=el("div",{class:"sm-dots",role:"img","aria-label":label});for(let i=0;i<10;i++)d.append(el("i",{class:i<k?"up":"dn"}));return d}
function rWhat(soft){if(!soft){const h=$("esWhat");if(h&&typeof PyEstres!=="undefined")h.replaceChildren(PyEstres.card())}const st=SM||(SM=Object.assign({s:null,h:12,amt:null,c:null,mv:0,cmp:""},store.get("sm",{})));
  /* La empresa de la dirección (#what?NVDA) se aplica una sola vez; después mandan los botones. */
  const a=safeDec((ROUTE_ARG||"").split("&")[0]);if(a&&D.precios[a]&&a!==rWhat.arg){rWhat.arg=a;if(a!==st.s){st.s=a;st.amt=null;st.mv=0}}
  if(st.c==null){const pl=typeof planMonthly==="function"?planMonthly():0;st.c=pl||0}
  const y0=soft?scrollY:null;
  const opts=[...new Set([...ownSyms(),...mySyms()])];if(!st.s||!D.precios[st.s])st.s=opts.sort((x,y)=>ownQty(y)*D.precios[y].precio-ownQty(x)*D.precios[x].precio)[0]||"VOO";
  const s=st.s,p=D.precios[s],fx=fxNow(),own=ownQty(s)*p.precio*fx,box=$("whatBody");box.style.minHeight=box.offsetHeight+"px";box.innerHTML="";const save=()=>store.set("sm",{s:st.s,h:st.h,c:st.c,cmp:st.cmp});
  const pick=x=>{st.s=x;st.amt=null;st.mv=0;save();rWhat.arg=x;ROUTE_ARG=x;history.replaceState(null,"","#what?"+encodeURIComponent(x));rWhat(true)};
  /* Lo que pones cada mes y la comparación están en "Más opciones": solo cuentan si ese nivel está abierto (nada escondido cambia el resultado). */
  const lv2=PyLv.is("inv2"),lv3=PyLv.is("inv3");
  const P0=st.amt!=null?st.amt:own||Number((1000*fx).toPrecision(1)),C=lv3?st.c||0:0,h=st.h;
  const tot=hasAny()?totals().totalUSD*fx:0,port=v=>tot-own+v,rg=histRange(s,h);
  const sc=rg?rg.p.map(R=>grow2(P0,C,h,R)):null,inv=P0+C*h,cmp=lv3&&st.cmp&&st.cmp!==s?st.cmp:"",rgC=!rg?null:cmp==="CASH"?{p:[0,0,0]}:cmp&&D.precios[cmp]?histRange(cmp,h):null,scC=rgC?grow2(P0,C,h,rgC.p[1]):null,cmpN=cmp==="CASH"?t("sm.cmpCash"):cmp==="VOO"?"S&P 500":cmp?nm(cmp):"";
  // Nivel 1: qué, cuánto, en cuánto tiempo y la respuesta en grande
  {const c=el("section",{class:"card pad sm-pick lv1"});c.append(el("h3",{},t("sm.what")));
    const chips=el("div",{class:"chips sm-chips"});opts.forEach(x=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String(x===s)},lab(x));b.onclick=()=>{if(x!==st.s)pick(x)};chips.append(b)});
    const sel=el("select",{class:"sm-sel","aria-label":t("sm.other")});sel.append(el("option",{value:""},t("sm.other")));ALL.filter(x=>D.precios[x]&&!/^\^|=F$/.test(x)&&!opts.includes(x)).sort((x,y)=>nm(x).localeCompare(nm(y))).forEach(x=>sel.append(el("option",{value:x},`${nm(x)} · ${lab(x)}`)));
    if(!opts.includes(s))sel.value=s;sel.onchange=()=>{if(sel.value)pick(sel.value)};chips.append(sel);c.append(chips);
    const f1=el("label",{class:"field lv-big"});f1.append(el("span",{},t("sx.amt",{s:nm(s)})+" ("+CUR+")"));const i1=el("input",{id:"smAmt"});f1.append(i1);c.append(f1);
    if(!own)c.append(el("p",{class:"note sm-hint"},t("sm.amtNone")));
    const seg=el("div",{class:"seg sm-seg lv-seg",role:"group","aria-label":t("sm.time")});SM_H.forEach(x=>{const b=el("button",{type:"button","aria-pressed":String(x===h)},t("sm.h"+x));b.onclick=()=>{if(x!==st.h){st.h=x;save();rWhat(true)}};seg.append(b)});c.append(seg);
    const ans=el("div",{class:"lv-ans","aria-live":"polite"});
    if(!rg)ans.append(el("p",{class:"note"},t("sm.noData",{s:nm(s)})));
    else{const v=sc[1].end,d=v-inv,k=Math.round(winOf(rg)*10),wt=t(rg.all?"sm.win":"sm.winEst",{k,h:t("sm.h"+h)});
      ans.append(el("span",{class:"lbl"},t("sm.mid")),el("b",{class:"lv-num","data-roll":""},money(v)),el("span",{class:"chg "+(d>=0?"up":"dn")},(d>=0?"+":"−")+money(Math.abs(d))+" · "+pctf(inv>0?d/inv*100:rg.p[1]*100)),
        (()=>{const w=el("div",{class:"lv-win"});w.append(winDots(k,wt),el("p",{class:"sm-win"},wt));return w})())}
    c.append(ans);box.append(c);
    moneyInput("smAmt");i1.value=P0.toLocaleString(loc(),{maximumFractionDigits:NODEC.includes(CUR)?0:2});i1.addEventListener("change",()=>{st.amt=numVal("smAmt");rWhat(true)})}
  // Nivel 2: qué podría salir mal (rango, gráfico, peor caída y "si sube o baja")
  const d2=PyLv.box("inv2","⚠️",t("lv.bad"),()=>rWhat(true));box.append(d2);
  if(lv2){const B=d2.body;
    {const c=el("section",{class:"sm-res"});c.append(el("h3",{},t("sm.results")+" · "+nm(s)+" · "+t("sm.h"+h)));
      if(!rg)c.append(el("p",{class:"note"},t("sm.noData",{s:nm(s)})));
      else{const bx=el("div",{class:"chartbox",id:"smBox"});bx.append(sv("svg",{class:"big",id:"smChart"}),el("div",{class:"tip",id:"smTip",hidden:""}));c.append(bx);
        const tiles=el("div",{class:"sm-tiles"});[["bad","dn"],["mid",""],["good","up"]].forEach(([k,cls],i)=>{const v=sc[i].end,d=v-inv,tl=el("div",{class:"sm-tile "+k});
          tl.append(el("span",{class:"lbl"},t("sm."+k)),el("b",{"data-roll":""},money(v)),el("span",{class:"chg "+(d>=0?"up":"dn")},(d>=0?"+":"−")+money(Math.abs(d))+" · "+pctf(inv>0?d/inv*100:rg.p[i]*100)),el("span",{class:"note"},t("sm."+k+"S")));
          if(tot)tl.append(el("span",{class:"note sm-port"},t("sm.port",{a:money(tot),b:money(port(v))})));tiles.append(tl)});
        c.append(tiles,el("p",{class:"note sm-basis"},t("sm.put",{v:money(inv)})+" · "+(rg.kind==="hist"?t("sm.basis",{h:t("sm.h"+h),s:nm(s),d:rg.from}):rg.kind==="short"?t("sm.short",{s:nm(s),n:rg.n}):t("sm.model",{s:nm(s)}))));
        requestAnimationFrame(()=>{if(!$("smBox"))return;const now=END,mo=30.44*864e5,pts=k=>Array.from({length:h+1},(_,m)=>[now+m*mo,sc[k].path(m)]);
          chart("smChart","smBox","smTip",{h:200,anim:true,lines:[{name:t("sm.good"),pts:pts(2),c:"var(--up)",w:2,dash:"6 4",end:"▲"},{name:t("sm.mid"),pts:pts(1),c:"var(--fg)",w:2.6},{name:t("sm.bad"),pts:pts(0),c:"var(--red)",w:2,dash:"6 4",end:"▼"}].concat(scC?[{name:cmpN,pts:Array.from({length:h+1},(_,m)=>[now+m*mo,scC.path(m)]),c:"var(--muted)",w:1.6,dash:"2 4"}]:[]),
            refs:[{v:P0,label:t("sm.today")+" "+short(P0),c:"var(--muted)"}],yfmt:v=>short(v),xfmt:timeFmt,tipx:timeTip,tipy:(l,q)=>money(q[1])})})}
      B.append(c);if(rg)B.append(smStats(s,h,rg,true))}
    // ¿Y si sube o baja?
    {const c=el("section",{class:"sm-slide"});c.append(el("h3",{},t("sm.slide")),el("p",{class:"note"},t("sm.slideS")));
      const out=el("p",{class:"sm-out"}),r=el("input",{type:"range",min:"-60",max:"100",step:"1",value:String(st.mv||0),"aria-label":t("sm.slide")}),val=el("b",{class:"sm-mv"});
      const draw=()=>{const x=+r.value;st.mv=x;val.textContent=(x>0?"+":"")+x+" %";val.className="sm-mv "+(x>0?"up":x<0?"dn":"");const b=P0*(1+x/100);out.innerHTML="";
        out.append(document.createTextNode(!x?t("sm.move0"):t("sm.ifMove",{s:nm(s),v:t(x>=0?"sm.up":"sm.down"),x:Math.abs(x)+" %",a:money(P0),b:money(b)})));
        if(tot)out.append(el("span",{class:"note sm-port"},t("sm.port",{a:money(tot),b:money(port(b))})));
        /* Lo que no es obvio: subir y bajar no se compensan, y cuánto tardó en volver cuando cayó así */
        draw.as?.remove();draw.as=null;if(x){const as=el("ul",{class:"sx-facts sm-asym"});
          if(x<0){as.append(el("li",{},t("sm.needUp",{a:money(P0),x:"+"+fix((1/(1+x/100)-1)*100,0)+" %"})));const hh=ddEpisodes(s,-x/100);
            if(hh)as.append(el("li",{},hh.n?t("sm.histDD",{s:nm(s),x:"−"+Math.abs(x)+" %",n:hh.n,d:hh.med!=null?durM(hh.med):"—"})+(hh.open?" "+t("sm.histNo"):""):t("sm.histDD0",{s:nm(s),d:hh.from})))}
          else as.append(el("li",{},t("sm.thenDn",{x:x+" %",y:x+" %",b:money(P0*(1+x/100)*(1-x/100))})));out.after(as);draw.as=as}};
      r.oninput=draw;const q=el("div",{class:"sm-quick"});[-30,-10,10,30].forEach(x=>{const b=el("button",{type:"button",class:"btn sm"},(x>0?"+":"−")+Math.abs(x)+" %");b.onclick=()=>{r.value=x;draw()};q.append(b)});
      const top=el("div",{class:"sm-rt"});top.append(r,val);c.append(top,q,out);B.append(c);draw()}}
  // Nivel 3: más opciones (aporte mensual, comparar y noticias)
  const d3=PyLv.box("inv3","⚙️",t("lv.more"),()=>rWhat(true));box.append(d3);
  if(lv3){const B=d3.body;
    {const c=el("section",{class:"sm-more"});
      const f2=el("label",{class:"field"});f2.append(el("span",{},t("sm.monthly")+" ("+CUR+")"));const i2=el("input",{id:"smC"});f2.append(i2);c.append(f2);
      c.append(el("span",{class:"lbl"},t("sm.cmp")));const cs=el("div",{class:"chips sm-cmp"});[["",t("sm.cmpNo")],["VOO","S&P 500"],["CASH",t("sm.cmpCash")],["BTC-USD","Bitcoin"]].filter(([k])=>k!==s).forEach(([k,l])=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String((st.cmp||"")===k)},l);b.onclick=()=>{st.cmp=k;save();rWhat(true)};cs.append(b)});c.append(cs);
      if(scC&&sc){const q=el("p",{class:"sm-cmpline"}),dd=sc[1].end-scC.end;q.append(el("span",{class:"lbl"},t("sm.vs",{c:cmpN})),el("b",{},money(scC.end)),el("span",{class:"chg "+(dd>=0?"up":"dn")},t(dd>=0?"sm.cmpMore":"sm.cmpLess",{v:money(Math.abs(dd)),s:nm(s)})));c.append(q)}
      if(own)c.append(el("p",{class:"note sm-hint"},t("sm.amtHint",{v:money(own)})));
      B.append(c);moneyInput("smC");i2.value=st.c?Math.round(st.c).toLocaleString(loc()):"";i2.addEventListener("change",()=>{st.c=numVal("smC")||0;save();rWhat(true)})}
    // Noticias que podrían moverla: cada una es una isla y "Simular" abre su propia ventana
    {const c=el("section",{class:"sm-news"});c.append(el("h3",{},t("sm.news")),el("p",{class:"note sm-newsS"},t("sm.newsS")));
      const ns=newsOf(s).slice(0,4);if(!ns.length)c.append(el("p",{class:"note"},t("sm.noNews")));
      const g=el("div",{class:"sm-nlist"});ns.forEach(n=>{const w=el("div",{class:"sm-n2"}),b=el("button",{type:"button",class:"btn sm"},t("sx.title"));b.onclick=()=>simSheet(s,{n});w.append(storyCard(n,false),b);g.append(w)});
      c.append(g);B.append(c)}}
  box.append(el("p",{class:"sm-disc"},"⚠ "+t("sm.disc")));
  if(!HIST&&st.h>=12)loadHist().then(x=>x&&VIEW==="what"&&rWhat(true));
  box.style.minHeight="";if(soft)scrollTo(0,y0);else rollIn(box)}

Object.assign(TXT,{
"sm.short":["{s} tiene muy poca historia ({n} días en bolsa): es una estimación aproximada con lo poco que se ha movido. Tómala con mucha cautela.","{s} has very little history ({n} trading days): this is a rough estimate from how little it has moved. Take it with great caution.","{s} tem pouquíssima história ({n} dias na bolsa): é uma estimativa aproximada. Use com muita cautela.","{s} a très peu d'historique ({n} jours de cotation) : estimation approximative. À prendre avec beaucoup de prudence.","{s} hat sehr wenig Historie ({n} Handelstage): grobe Schätzung. Mit großer Vorsicht betrachten."]
});

/* ---------- Ventana "Simular esta noticia": aparte del simulador completo ---------- */
/* Movimientos típicos de una empresa: [bajada, subida] para un día normal, un día fuerte, una semana y un mes fuertes. */
function movesOf(s){const sr=dailyOf(s),win=d=>{const r=[];for(let i=0;i+d<sr.length;i++)r.push(sr[i+d][1]/sr[i][1]-1);return r};
  if(sr.length<10)return{day:[-.015,.015],strong:[-.05,.05],week:[-.1,.1],month:[-.2,.2],w:{}};
  const k=CK(s),r1=win(1),a1=r1.map(Math.abs),w={1:r1,5:win(Math.round(5*k)),21:sr.length>60?win(Math.round(21*k)):null};
  const wk=weekMoves(s)||[-.1,.1],mo=w[21]?[pct(w[21],.05),pct(w[21],.95)]:[wk[0]*2,wk[1]*2];
  const md=pct(a1,.5),st=pct(a1,.9);return{day:[-md,md],strong:[-st,st],week:wk,month:mo,w}}
const SX_H={day:1,strong:1,week:5,month:21,custom:5};
function simSheet(s,o){o=o||{};const p=D.precios[s];if(!p)return;PyMedir.ev("sim_hoja",s);
  const fx=fxNow(),own=ownQty(s)*p.precio*fx,tot=hasAny()?totals().totalUSD*fx:0,M=movesOf(s),MV=s!=="VOO"&&D.precios.VOO?movesOf("VOO"):null,tn=o.n?toneOf(o.n.t):0;
  const nice=v=>Number(Number(v).toPrecision(2));
  const st={dir:o.move!=null?(o.move<0?-1:1):tn?tn:(p.cambio<0?-1:1),sc:o.move!=null?"custom":"week",x:o.move!=null?o.move:null,amt:own?Math.round(own*100)/100:nice(100*fx),act:"keep",extra:nice(50*fx)};
  sheet((sh,close)=>{sh.classList.add("sim-sheet");
    const hd=el("div",{class:"ss-hd"});hd.append(el("span",{class:"st-tile "+(p.cambio>=0?"up":"dn")},lab(s).slice(0,4)));
    const who=el("div",{class:"stack0"});who.append(el("span",{class:"lbl"},t(o.n?"sx.title":"sx.title2")),el("b",{},nm(s)));hd.append(who,el("span",{class:"ss-chg "+(p.cambio>=0?"up":"dn")},(p.cambio>=0?"▲ ":"▼ ")+fix(Math.abs(p.cambio),1)+" %"));sh.append(hd);
    if(o.n){const q=el("div",{class:"sx-news"});q.append(el("i",{class:"st-dot "+toneTxt(tn)}),el("span",{},nT(o.n)));sh.append(q)}
    // 1) ¿Sube o baja?
    const dirSeg=el("div",{class:"seg sx-dir"});[[1,"▲ "+t("sx.up")],[-1,"▼ "+t("sx.dn")]].forEach(([d,l])=>{const b=el("button",{type:"button","aria-pressed":String(st.dir===d)},l);
      b.onclick=()=>{st.dir=d;if(st.sc==="custom"&&st.x!=null)st.x=Math.abs(st.x)*d;draw()};dirSeg.append(b)});
    sh.append(el("span",{class:"lbl sx-l"},t("sx.dir")),dirSeg);
    // 2) ¿Cuánto se mueve?
    const scG=el("div",{class:"sx-sc"}),rng=el("input",{type:"range",min:"0",max:"60",step:"0.5","aria-label":t("sx.custom")}),rv=el("b",{class:"sm-mv"});
    ["day","strong","week","month"].forEach(k=>{const b=el("button",{type:"button",class:"sx-opt","data-k":k});b.append(el("span",{},t("sx."+k)),el("b",{}));b.onclick=()=>{st.sc=k;st.x=null;draw()};scG.append(b)});
    if(Math.abs(p.cambio)>=1){const b=el("button",{type:"button",class:"sx-opt sx-today"});b.append(el("span",{},t("sx.today")),el("b",{},pctf(p.cambio)));
      b.onclick=()=>{st.sc="custom";st.dir=p.cambio<0?-1:1;st.x=p.cambio/100;draw()};scG.prepend(b)}
    rng.oninput=()=>{st.sc="custom";st.x=st.dir*(+rng.value)/100;draw()};
    const rr=el("div",{class:"sm-rt sx-rng"});rr.append(el("span",{class:"note"},t("sx.custom")),rng,rv);
    sh.append(el("span",{class:"lbl sx-l"},t("sx.how")),scG,rr);
    // 3) ¿Qué harías?
    const actSeg=el("div",{class:"seg wrap sx-act"});["keep","buy","half","all"].forEach(k=>{const b=el("button",{type:"button","data-k":k},t("sx."+k));b.onclick=()=>{st.act=k;draw()};actSeg.append(b)});
    const amtF=el("label",{class:"field"});amtF.append(el("span",{},t("sx.amt",{s:nm(s)})));const ia=el("input",{type:"text",inputmode:"decimal",id:"sxAmt"});amtF.append(ia);
    const exF=el("label",{class:"field"});exF.append(el("span",{},t("sx.extra")));const ie=el("input",{type:"text",inputmode:"decimal",id:"sxEx"});exF.append(ie);
    const flds=el("div",{class:"sm-fields"});flds.append(amtF,exF);
    sh.append(el("span",{class:"lbl sx-l"},t("sx.actQ")),actSeg,flds);
    const fmtN=v=>v.toLocaleString(loc(),{maximumFractionDigits:2});ia.value=fmtN(st.amt);ie.value=fmtN(st.extra);
    ia.onchange=()=>{st.amt=Math.max(0,numVal("sxAmt"));draw()};ie.onchange=()=>{st.extra=Math.max(0,numVal("sxEx"));draw()};
    // 4) Resultado
    const out=el("div",{class:"sx-res",id:"sxRes","aria-live":"polite"});sh.append(out);
    const act=el("div",{class:"ss-act"}),full=el("button",{class:"btn pri",type:"button"},t("sx.full")+" ›");full.onclick=()=>{close();setTimeout(()=>location.hash="#what?"+encodeURIComponent(s),220)};act.append(full);
    if(o.n&&/^https?:\/\//.test(o.n.u))act.append(el("a",{class:"btn",href:o.n.u,target:"_blank",rel:"noopener"},t("st.read")+" ↗"));
    sh.append(act,el("p",{class:"sm-disc"},t("sx.disc")));
    const sgn=(v,f)=>(v>=0?"+":"−")+f(Math.abs(v));
    function draw(){dirSeg.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String((i?-1:1)===st.dir)));
      {const td=scG.querySelector(".sx-today");if(td)td.setAttribute("aria-pressed",String(st.sc==="custom"&&st.x!=null&&Math.abs(st.x-p.cambio/100)<1e-9))}scG.querySelectorAll(".sx-opt[data-k]").forEach(b=>{const k=b.dataset.k,v=M[k][st.dir>0?1:0];b.querySelector("b").textContent=sgn(v*100,x=>fix(x,1)+" %");b.setAttribute("aria-pressed",String(st.sc===k))});
      const x=st.sc==="custom"?(st.x==null?st.dir*Math.abs(M.week[st.dir>0?1:0]):st.x):M[st.sc][st.dir>0?1:0];
      rng.value=String(Math.abs(x)*100);rv.textContent=sgn(x*100,v=>fix(v,1)+" %");rv.className="sm-mv "+(x>=0?"up":"dn");
      actSeg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===st.act)));exF.hidden=st.act!=="buy";
      const inv=st.act==="buy"?st.amt+st.extra:st.act==="half"?st.amt/2:st.act==="all"?0:st.amt,after=inv*(1+x),diff=after-inv,keepD=st.amt*x;
      out.innerHTML="";const big=el("div",{class:"sx-big"});big.append(el("span",{class:"lbl"},t("sx.res")),el("b",{class:diff>=0?"up":"dn"},sgn(diff,money)));
      big.append(el("span",{class:"note"},t("sx.from",{a:money(inv),b:money(after)})));out.append(big);
      // barras antes / después
      const mx=Math.max(inv,after,1),bars=el("div",{class:"sx-bars"});[[t("sx.before"),inv,""],[t("sx.after"),after,diff>=0?"up":"dn"]].forEach(([l,v,c])=>{const r=el("div",{class:"sx-bar"});
        const tr=el("span",{class:"sx-tr"}),fl=el("i",{class:c});fl.style.width=Math.max(2,v/mx*100)+"%";tr.append(fl);r.append(el("span",{class:"note"},l),tr,el("b",{},money(v)));bars.append(r)});out.append(bars);
      const facts=el("ul",{class:"sx-facts"}),fact=(txt,cls)=>facts.append(el("li",{class:cls||""},txt));
      if(st.act!=="keep")fact(t("sx.ifKeep",{v:sgn(keepD,money)}));
      if(tot){const before=tot+(st.act==="buy"?st.extra:0);fact(t("sx.port",{a:money(before),b:money(before+diff),x:sgn(before?diff/before*100:0,v=>fix(v,1)+" %")}))}
      const h=SX_H[st.sc],ws=M.w[h];if(ws&&ws.length>20){const n=ws.filter(r=>x>=0?r>=x:r<=x).length,pc=n/ws.length*100;
        fact(pc<1?t("sx.rare",{u:t("sx.uu"+h)}):t("sx.freq",{n:fix(pc,pc<10&&Math.abs(pc-Math.round(pc))>=.05?1:0),u:t("sx.u"+h)}))}
      if(MV&&st.sc!=="custom"){const vx=MV[st.sc][st.dir>0?1:0];fact(t("sx.voo",{v:sgn(st.amt*vx,money),x:sgn(vx*100,v=>fix(v,1)+" %")}),"muted")}
      out.append(facts)}
    draw()})}
Object.assign(TXT,{
"sx.title":["Simular esta noticia","Simulate this news","Simular esta notícia","Simuler cette actualité","Diese Nachricht simulieren"],
"sx.title2":["Simular","Simulate","Simular","Simuler","Simulieren"],
"sx.dir":["Si por esto…","If because of this…","Se por isso…","Si à cause de ça…","Wenn deshalb…"],
"sx.up":["sube","it rises","sobe","ça monte","steigt"],"sx.dn":["baja","it falls","cai","ça baisse","fällt"],
"sx.how":["¿Cuánto se mueve?","How much does it move?","Quanto se move?","De combien ?","Wie stark?"],
"sx.today":["Lo de hoy","Today's move","O de hoje","Celui d'aujourd'hui","Heutige Bewegung"],
"sx.day":["Un día normal","A normal day","Um dia normal","Un jour normal","Ein normaler Tag"],
"sx.strong":["Un día fuerte","A big day","Um dia forte","Une grosse journée","Ein starker Tag"],
"sx.week":["Una semana fuerte","A big week","Uma semana forte","Une grosse semaine","Eine starke Woche"],
"sx.month":["Un mes fuerte","A big month","Um mês forte","Un gros mois","Ein starker Monat"],
"sx.custom":["Tú eliges","Your pick","Você escolhe","À vous","Selbst wählen"],
"sx.actQ":["¿Y tú qué harías?","And what would you do?","E você, o que faria?","Et vous, que feriez-vous ?","Und was würdest du tun?"],
"sx.keep":["Nada","Nothing","Nada","Rien","Nichts"],"sx.buy":["Comprar más","Buy more","Comprar mais","Acheter plus","Nachkaufen"],"sx.half":["Vender la mitad","Sell half","Vender metade","Vendre la moitié","Hälfte verkaufen"],"sx.all":["Vender todo","Sell all","Vender tudo","Tout vendre","Alles verkaufen"],
"sx.amt":["Tu dinero en {s}","Your money in {s}","Seu dinheiro em {s}","Votre argent dans {s}","Dein Geld in {s}"],
"sx.extra":["Cuánto más pondrías","How much more","Quanto a mais","Combien en plus","Wie viel mehr"],
"sx.res":["Ganarías o perderías","You'd gain or lose","Ganharia ou perderia","Gain ou perte","Gewinn oder Verlust"],
"sx.from":["Lo que tendrías ahí: {a} → {b}","What you'd have there: {a} → {b}","O que teria ali: {a} → {b}","Ce que vous auriez : {a} → {b}","Dein Bestand dort: {a} → {b}"],
"sx.before":["Antes","Before","Antes","Avant","Vorher"],"sx.after":["Después","After","Depois","Après","Nachher"],
"sx.ifKeep":["Si no hicieras nada: {v}.","If you did nothing: {v}.","Se não fizesse nada: {v}.","Sans rien faire : {v}.","Ohne etwas zu tun: {v}."],
"sx.port":["Todo tu dinero: {a} → {b} ({x}).","All your money: {a} → {b} ({x}).","Todo o seu dinheiro: {a} → {b} ({x}).","Tout votre argent : {a} → {b} ({x}).","Dein gesamtes Geld: {a} → {b} ({x})."],
"sx.freq":["Un movimiento así o mayor: {n} de cada 100 {u}.","A move this size or bigger: {n} out of 100 {u}.","Um movimento assim ou maior: {n} em cada 100 {u}.","Un mouvement de cette taille ou plus : {n} sur 100 {u}.","Eine solche Bewegung oder größer: {n} von 100 {u}."],
"sx.rare":["Casi nunca se ha movido tanto en {u}: sería algo muy raro.","It has almost never moved this much in {u}: it would be very rare.","Quase nunca se moveu tanto em {u}: seria muito raro.","Elle n'a presque jamais bougé autant en {u} : ce serait très rare.","So stark hat sie sich in {u} fast nie bewegt: das wäre sehr selten."],
"sx.u1":["días","days","dias","jours","Tagen"],"sx.u5":["semanas","weeks","semanas","semaines","Wochen"],"sx.u21":["meses","months","meses","mois","Monaten"],"sx.uu1":["un día","a day","um dia","une journée","einem Tag"],"sx.uu5":["una semana","a week","uma semana","une semaine","einer Woche"],"sx.uu21":["un mes","a month","um mês","un mois","einem Monat"],
"sx.voo":["Para comparar: en el S&P 500 sería {v} ({x}).","To compare: in the S&P 500 it'd be {v} ({x}).","Para comparar: no S&P 500 seria {v} ({x}).","Pour comparer : dans le S&P 500, {v} ({x}).","Zum Vergleich: im S&P 500 wären es {v} ({x})."],
"sx.full":["Simulador completo","Full simulator","Simulador completo","Simulateur complet","Ganzer Simulator"],
"sx.disc":["Es un ejercicio con lo que ya pasó, no una predicción. Comprar o vender lo decides tú.","An exercise with what already happened, not a prediction. Buying or selling is your call.","Um exercício com o que já aconteceu, não uma previsão. Comprar ou vender é com você.","Un exercice sur le passé, pas une prévision. Acheter ou vendre, c'est vous qui décidez.","Eine Übung mit der Vergangenheit, keine Prognose. Kaufen oder verkaufen entscheidest du."]
});

/* Episodios en que cayó al menos "thr" desde un máximo: cuántos y cuánto tardó en volver al máximo (meses, mediana) */
function ddEpisodes(s,thr){const L=typeof HIST!=="undefined"&&HIST&&HIST[s]&&HIST[s].length>24&&typeof tmSerie==="function"?tmSerie(s).sr:serie(s);if(!L||L.length<10)return null;
  let pk=L[0],hit=null;const eps=[];
  for(const q of L){if(q[1]>=pk[1]){if(hit){eps.push(Math.max(1,Math.round((T(q[0])-T(pk[0]))/(30.44*864e5))));hit=null}pk=q}/* desde el máximo anterior, no desde que cruzó el umbral */else if(!hit&&q[1]/pk[1]-1<=-thr)hit=q}
  const open=!!hit,sd=eps.slice().sort((a,b)=>a-b);return{n:eps.length+(open?1:0),med:sd.length?sd[Math.floor((sd.length-1)/2)]:null,open,from:L[0][0].slice(0,4)}}
const durM=m=>m<12?t(m===1?"u.m1":"u.mN",{n:m}):(()=>{const y=Math.floor(m/12),r=m%12;return t(y===1?"u.y1":"u.yN",{n:y})+(r?" "+t("u.and")+" "+t(r===1?"u.m1":"u.mN",{n:r}):"")})();
/* Qué tan probable: cuántas veces terminó ganando, su peor caída y cuánto se mueve al día; con todos los resultados en barras. */
const normCdf=z=>{const t2=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t2*(.3193815+t2*(-.3565638+t2*(1.781478+t2*(-1.821256+t2*1.330274))));return z>0?1-p:p};
function smStats(s,h,rg,inLv){const c=el("section",{class:(inLv?"":"card pad ")+"sm-stats"});if(!inLv)c.append(el("h3",{},t("sm.prob")));if(!rg)return c;
  /* En el nivel 2 los puntos y la frase ya están arriba, en la respuesta del nivel 1 */
  if(!inLv){const k=Math.round(winOf(rg)*10),wt=t(rg.all?"sm.win":"sm.winEst",{k,h:t("sm.h"+h)});c.append(winDots(k,wt),el("p",{class:"sm-win"},wt))}
  // todos los resultados en barras
  if(rg.all&&rg.all.length>30){const lo=pct(rg.all,.02),hi=pct(rg.all,.98),N=16,bins=Array(N).fill(0),w=(hi-lo)/N||1;rg.all.forEach(r=>{const i=Math.min(N-1,Math.max(0,Math.floor((r-lo)/w)));bins[i]++});
    const mx=Math.max(...bins),hg=el("div",{class:"sm-hist",role:"img","aria-label":t("sm.histS")});bins.forEach((n,i)=>{const mid=lo+w*(i+.5),b=el("i",{class:mid>=0?"up":"dn",title:pctf(mid*100)});b.style.height=Math.max(3,n/mx*100)+"%";hg.append(b)});
    const ax=el("div",{class:"sm-hax note"});const z0=(0-lo)/(hi-lo)*100,z=el("span",{class:"sm-h0"},"0 %");z.style.left=z0+"%";ax.append(el("span",{},pctf(lo*100)));if(z0>22&&z0<78)ax.append(z);ax.append(el("span",{},pctf(hi*100)));c.append(el("span",{class:"lbl"},t("sm.histT")),hg,ax)}
  // peor caída y movimiento diario
  const L2=typeof HIST!=="undefined"&&HIST&&HIST[s]&&HIST[s].length>serie(s).length/21?HIST[s]:serie(s);let pk=L2[0],dd=0,a0=null,b0=null,rec=null;
  L2.forEach(q=>{if(q[1]>pk[1])pk=q;const d=q[1]/pk[1]-1;if(d<dd){dd=d;a0=pk;b0=q}});
  if(b0){const i=L2.indexOf(b0),back=L2.slice(i).find(q=>q[1]>=a0[1]);rec=back?Math.round((T(back[0])-T(b0[0]))/(30.44*864e5)):null}
  const ul=el("ul",{class:"sx-facts"});
  if(dd<-.02)ul.append(el("li",{},t("sm.dd",{x:pctf(dd*100),a:fD(a0[0],{month:"short",year:"numeric"}),b:fD(b0[0],{month:"short",year:"numeric"})})+" "+(rec!=null?t("sm.rec",{n:Math.max(1,rec)}):t("sm.noRec"))));
  const sr=dailyOf(s);if(sr.length>10){let a=0;for(let i=1;i<sr.length;i++)a+=Math.abs(sr[i][1]/sr[i-1][1]-1);ul.append(el("li",{},t("sm.daily",{x:fix(a/(sr.length-1)*100,1)})))}
  c.append(ul);return c}
Object.assign(TXT,{
"sm.cmp":["Comparar con","Compare with","Comparar com","Comparer avec","Vergleichen mit"],
"sm.cmpNo":["Nada","Nothing","Nada","Rien","Nichts"],
"sm.cmpCash":["Solo guardado","Savings only","Só guardado","Juste épargné","Nur gespart"],
"sm.vs":["Con {c}, lo más común:","With {c}, most common:","Com {c}, o mais comum:","Avec {c}, le plus courant :","Mit {c}, am häufigsten:"],
"sm.cmpMore":["{s} quedaría {v} arriba","{s} would end {v} ahead","{s} ficaria {v} acima","{s} finirait {v} devant","{s} läge {v} vorne"],
"sm.cmpLess":["{s} quedaría {v} abajo","{s} would end {v} behind","{s} ficaria {v} abaixo","{s} finirait {v} derrière","{s} läge {v} hinten"],
"sm.prob":["¿Qué tan probable?","How likely?","Qual a chance?","Quelle probabilité ?","Wie wahrscheinlich?"],
"sm.win":["Terminó ganando {k} de cada 10 veces en {h}.","It was up {k} out of 10 times after {h}.","Terminou ganhando {k} de cada 10 vezes em {h}.","Gagnant {k} fois sur 10 sur {h}.","In {k} von 10 Fällen über {h} im Plus."],
"sm.winEst":["Estimado: terminaría ganando unas {k} de cada 10 veces en {h}.","Estimated: up about {k} out of 10 times after {h}.","Estimado: ganharia cerca de {k} de cada 10 vezes em {h}.","Estimation : gagnant environ {k} fois sur 10 sur {h}.","Geschätzt: etwa {k} von 10 Fällen über {h} im Plus."],
"sm.histT":["Todos los resultados que hubo","Every outcome there was","Todos os resultados","Tous les résultats","Alle bisherigen Ergebnisse"],
"sm.histS":["Cuántas veces dio cada resultado","How often each outcome happened","Quantas vezes deu cada resultado","Fréquence de chaque résultat","Wie oft welches Ergebnis"],
"sm.dd":["Su peor caída: {x} (de {a} a {b}).","Its worst drop: {x} ({a} to {b}).","Sua pior queda: {x} (de {a} a {b}).","Sa pire chute : {x} ({a} à {b}).","Größter Einbruch: {x} ({a} bis {b})."],
"sm.rec":["Tardó {n} meses en volver a ese precio.","It took {n} months to get back.","Levou {n} meses para voltar.","Il a fallu {n} mois pour revenir.","Nach {n} Monaten wieder erreicht."],
"sm.noRec":["Todavía no ha vuelto a ese precio.","It hasn't come back yet.","Ainda não voltou a esse preço.","Pas encore revenu à ce prix.","Noch nicht wieder erreicht."],
"sm.daily":["En un día cualquiera se mueve en promedio {x} %.","On a typical day it moves about {x}%.","Num dia qualquer se move em média {x} %.","Un jour normal, elle bouge d'environ {x} %.","An einem normalen Tag bewegt sie sich um etwa {x} %."],
"sm.needUp":["Para volver a {a} después tendría que subir {x}: bajar y subir lo mismo no te deja igual.","To get back to {a} it would then need to rise {x}: falling and rising the same doesn’t leave you even.","Para voltar a {a} depois teria que subir {x}: cair e subir o mesmo não te deixa igual.","Pour revenir à {a}, il faudrait ensuite monter de {x} : baisser puis monter d’autant ne vous ramène pas au départ.","Um wieder auf {a} zu kommen, müsste es danach um {x} steigen: gleich viel fallen und steigen gleicht sich nicht aus."],
"sm.thenDn":["Si sube {x} y después baja {y}, no quedas igual: quedas en {b}.","If it rises {x} and then falls {y}, you don’t end up even: you end at {b}.","Se subir {x} e depois cair {y}, você não fica igual: fica em {b}.","Si elle monte de {x} puis baisse de {y}, vous ne revenez pas au départ : vous êtes à {b}.","Steigt es um {x} und fällt dann um {y}, bist du nicht wieder am Start: Du landest bei {b}."],
"sm.histDD":["Veces que {s} cayó {x} o más desde un máximo: {n}. La vuelta típica a ese máximo tardó {d}.","Times {s} fell {x} or more from a peak: {n}. The typical way back to that peak took {d}.","Vezes que {s} caiu {x} ou mais desde um máximo: {n}. A volta típica levou {d}.","Nombre de fois où {s} a baissé de {x} ou plus depuis un sommet : {n}. Le retour typique a pris {d}.","So oft fiel {s} um {x} oder mehr vom Hoch: {n}. Der typische Weg zurück dauerte {d}."],
"sm.histDD0":["Desde {d}, {s} nunca cayó tanto desde un máximo.","Since {d}, {s} never fell that much from a peak.","Desde {d}, {s} nunca caiu tanto desde um máximo.","Depuis {d}, {s} n’a jamais autant baissé depuis un sommet.","Seit {d} fiel {s} nie so stark von einem Hoch."],
"sm.histNo":["La última vez todavía no ha vuelto.","The latest one hasn’t recovered yet.","A última ainda não voltou.","La dernière n’est pas encore rattrapée.","Die letzte ist noch nicht aufgeholt."],
});
