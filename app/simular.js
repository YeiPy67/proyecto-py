/* Proyecto Py — Simulador: "¿qué pasaría con mi dinero si…?" para una empresa concreta.
   Usa cómo se movió esa empresa en el pasado (no predice nada): el peor 10 %, lo más común y el mejor 10 %
   de todos los periodos del mismo largo. Además: deslizador "si sube o baja X %" y noticias que podrían moverla.
   Se carga antes de app.js: aquí solo hay funciones y textos. */
"use strict";
Object.assign(TXT,{
"nav.what":["Simular","Simulate","Simular","Simuler","Simulieren"],
"nav.sim":["Ahorro a largo plazo","Long-term savings","Poupança de longo prazo","Épargne à long terme","Langfristiges Sparen"],
"sm.title":["Simulador","Simulator","Simulador","Simulateur","Simulator"],
"sm.sub":["¿Qué podría pasar con tu dinero en una empresa?","What could happen to your money in a company?","O que pode acontecer com seu dinheiro numa empresa?","Que pourrait devenir votre argent dans une entreprise ?","Was könnte mit Ihrem Geld in einem Unternehmen passieren?"],
"sm.disc":["Son simulaciones con lo que pasó en el pasado. No son predicciones ni consejos de inversión: cada quien interpreta los resultados.","These are simulations based on the past. Not predictions or investment advice: interpret the results yourself.","São simulações com o que aconteceu no passado. Não são previsões nem recomendações: cada um interpreta os resultados.","Ce sont des simulations fondées sur le passé. Ni prévisions ni conseils : à chacun d’interpréter.","Simulationen auf Basis der Vergangenheit. Keine Prognose, keine Anlageberatung: Ergebnisse selbst deuten."],
"sm.what":["¿Qué quieres simular?","What do you want to simulate?","O que você quer simular?","Que voulez-vous simuler ?","Was möchten Sie simulieren?"],
"sm.other":["Otra empresa…","Another company…","Outra empresa…","Autre entreprise…","Anderes Unternehmen …"],
"sm.amt":["Dinero en esta empresa","Money in this company","Dinheiro nesta empresa","Argent dans cette entreprise","Geld in diesem Unternehmen"],
"sm.amtHint":["Lo que tienes hoy: {v}. Puedes cambiarlo para probar.","What you have today: {v}. Change it to try.","O que você tem hoje: {v}. Mude para testar.","Ce que vous avez : {v}. Modifiez pour tester.","Ihr heutiger Bestand: {v}. Zum Testen ändern."],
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
"sm.port":["Tu cartera: {a} → {b}","Your portfolio: {a} → {b}","Sua carteira: {a} → {b}","Votre portefeuille : {a} → {b}","Ihr Portfolio: {a} → {b}"],
"sm.basis":["Basado en todos los periodos de {h} de {s} desde {d}.","Based on every {h} period of {s} since {d}.","Com base em todos os períodos de {h} de {s} desde {d}.","D’après toutes les périodes de {h} de {s} depuis {d}.","Basierend auf allen {h}-Zeiträumen von {s} seit {d}."],
"sm.model":["Hay poca historia de {s}, así que el rango es una estimación con su sube y baja diario.","{s} has little history, so the range is estimated from its daily ups and downs.","Há pouca história de {s}; o intervalo é estimado pela variação diária.","Peu d’historique pour {s} : la fourchette est estimée d’après ses variations quotidiennes.","Wenig Historie für {s}: Spanne aus täglichen Schwankungen geschätzt."],
"sm.noData":["Todavía no hay suficiente historia de {s} para calcular rangos. Usa «¿Y si sube o baja?».","Not enough {s} history yet to compute ranges. Use “What if it goes up or down?”.","Ainda não há história suficiente de {s}. Use “E se subir ou cair?”.","Pas assez d’historique pour {s}. Utilisez « Et si ça monte ou baisse ? ».","Noch zu wenig Historie für {s}. Nutzen Sie „Was, wenn es steigt oder fällt?“."],
"sm.slide":["¿Y si sube o baja?","What if it goes up or down?","E se subir ou cair?","Et si ça monte ou baisse ?","Was, wenn es steigt oder fällt?"],
"sm.slideS":["Mueve la barra y mira cómo quedarías.","Move the bar and see where you’d be.","Mova a barra e veja como ficaria.","Bougez la barre pour voir le résultat.","Regler bewegen und Ergebnis sehen."],
"sm.ifMove":["Si {s} {v} {x}, tu dinero ahí pasaría de {a} a {b}.","If {s} {v} {x}, your money there would go from {a} to {b}.","Se {s} {v} {x}, seu dinheiro ali iria de {a} para {b}.","Si {s} {v} de {x}, votre argent passerait de {a} à {b}.","Wenn {s} um {x} {v}, ginge Ihr Geld dort von {a} auf {b}."],
"sm.up":["sube","goes up","subir","monte","steigt"],"sm.down":["baja","goes down","cair","baisse","fällt"],
"sm.news":["Noticias que podrían moverla","News that could move it","Notícias que podem movê-la","Actualités qui pourraient la faire bouger","News, die sie bewegen könnten"],
"sm.newsS":["El tono lo detecta la app por palabras clave y puede equivocarse. Léela y decide tú.","The tone is guessed by keywords and can be wrong. Read it and decide for yourself.","O tom é detectado por palavras-chave e pode errar. Leia e decida.","Le ton est deviné par mots-clés et peut se tromper. Lisez et jugez.","Der Ton wird per Stichwort geschätzt und kann falsch sein. Selbst lesen und urteilen."],
"sm.pos":["parece buena","looks positive","parece boa","semble positive","wirkt positiv"],"sm.neg":["parece mala","looks negative","parece ruim","semble négative","wirkt negativ"],"sm.neu":["neutral","neutral","neutra","neutre","neutral"],
"sm.tryNews":["Simular","Simulate","Simular","Simuler","Simulieren"],
"sm.newsUp":["En el pasado, en una semana muy buena {s} subió hasta {x}. Si esta noticia pesara así, tu dinero ahí pasaría de {a} a {b}.","In the past, in a very good week {s} rose up to {x}. If this news weighed that much, your money there would go from {a} to {b}.","No passado, numa semana muito boa {s} subiu até {x}. Se esta notícia pesasse assim, seu dinheiro iria de {a} para {b}.","Par le passé, lors d’une très bonne semaine, {s} a pris jusqu’à {x}. Si cette nouvelle pesait autant : de {a} à {b}.","In einer sehr guten Woche stieg {s} früher um bis zu {x}. Wöge diese Nachricht so viel: von {a} auf {b}."],
"sm.newsDn":["En el pasado, en una semana muy mala {s} bajó hasta {x}. Si esta noticia pesara así, tu dinero ahí pasaría de {a} a {b}.","In the past, in a very bad week {s} fell up to {x}. If this news weighed that much, your money there would go from {a} to {b}.","No passado, numa semana muito ruim {s} caiu até {x}. Se esta notícia pesasse assim, seu dinheiro iria de {a} para {b}.","Par le passé, lors d’une très mauvaise semaine, {s} a perdu jusqu’à {x}. Si cette nouvelle pesait autant : de {a} à {b}.","In einer sehr schlechten Woche fiel {s} früher um bis zu {x}. Wöge diese Nachricht so viel: von {a} auf {b}."],
"sm.noNews":["No hay noticias recientes de esta empresa.","No recent news for this company.","Sem notícias recentes desta empresa.","Pas d’actualités récentes.","Keine aktuellen News."],
"sm.open":["Simular con tu dinero","Simulate with your money","Simular com seu dinheiro","Simuler avec votre argent","Mit Ihrem Geld simulieren"],
"sm.fromNews":["¿Cómo afectaría a mi dinero?","How would it affect my money?","Como afetaria meu dinheiro?","Quel effet sur mon argent ?","Wie wirkt sich das auf mein Geld aus?"],
"sm.today":["Hoy","Today","Hoje","Aujourd’hui","Heute"]
});

const SM_H=[1,6,12,36,60];
/* Tono de un titular por palabras clave (inglés y los 5 idiomas). Puede equivocarse: se dice en pantalla. */
const TONE_POS=/\b(beats?|surg|soar|jump|rall(y|ies|ied)|record|upgrade|raises?|boost|wins?|approv|partnership|deal|reinstat|rebound|recover|strong|profit|buyback|tops?|outperform|bullish|gains?|sube|subió|récord|dispara|alza|ganancia|acuerdo|recupera|sobe|alta|hausse|steigt|rekord)/i;
const TONE_NEG=/\b(struggl|scrutiny|inquir|probed|outflows?|yet to|concerns?|threat|controvers|accus|charged|blames?|delay|slow(s|ing|down)|weak|halt|risk[- ]off|selloff|sell-off|falls?|fell|drops?|plung|slump|tumbl|sink|lawsuit|sues?|sued|probe|investigat|downgrade|cuts?|miss(es|ed)?|recall|fraud|bans?|tariff|resign|scandal|spy|warn|loss|layoffs?|crash|bearish|fine[ds]?|antitrust|baja|cae|cayó|demanda|investigaci|desplom|renuncia|multa|despidos|cai|queda|chute|baisse|fällt|klage)/i;
const toneOf=tt=>{const p=TONE_POS.test(tt),n=TONE_NEG.test(tt);return p&&!n?1:n&&!p?-1:0};

/* Rendimientos históricos de un periodo de h meses: percentiles 10, 50 y 90 */
const pct=(a,q)=>{const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
function histRange(s,h){
  const long=typeof HIST!=="undefined"&&HIST&&HIST[s]&&HIST[s].length>h+60?HIST[s]:null;
  if(h>=12&&long){const v=long.map(p=>p[1]),r=[];for(let i=0;i+h<v.length;i++)r.push(v[i+h]/v[i]-1);return{p:[pct(r,.1),pct(r,.5),pct(r,.9)],from:long[0][0].slice(0,4),kind:"hist"}}
  const sr=serie(s),d=Math.round(h*21);
  if(sr.length>d+120){const r=[];for(let i=0;i+d<sr.length;i++)r.push(sr[i+d][1]/sr[i][1]-1);return{p:[pct(r,.1),pct(r,.5),pct(r,.9)],from:sr[0][0].slice(0,4),kind:"hist"}}
  if(sr.length<5)return null;
  if(sr.length<40){/* poca historia (p. ej. recién salida a bolsa): estimación con su volatilidad, al menos ~55 % al año */
    const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const mu=lr.reduce((a,b)=>a+b,0)/lr.length;
    const sd=Math.max(.035,Math.sqrt(lr.reduce((a,b)=>a+(b-mu)**2,0)/lr.length)),sg=sd*Math.sqrt(d);
    return{p:[Math.exp(-1.2816*sg)-1,0,Math.exp(1.2816*sg)-1],from:sr[0][0].slice(0,4),kind:"short",n:sr.length}}
  const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const mu=lr.reduce((a,b)=>a+b,0)/lr.length,sd=Math.sqrt(lr.reduce((a,b)=>a+(b-mu)**2,0)/lr.length);
  const m=Math.min(mu,.0006)*d,sg=sd*Math.sqrt(d);return{p:[Math.exp(m-1.2816*sg)-1,Math.exp(m)-1,Math.exp(m+1.2816*sg)-1],from:sr[0][0].slice(0,4),kind:"model"}}
/* Semana muy buena / muy mala (percentiles 5 y 95 de 5 días) */
function weekMoves(s){const sr=serie(s);if(sr.length<5)return null;
  if(sr.length<30){const lr=[];for(let i=1;i<sr.length;i++)lr.push(Math.log(sr[i][1]/sr[i-1][1]));const sd=Math.max(.035,Math.sqrt(lr.reduce((a,b)=>a+b*b,0)/lr.length))*Math.sqrt(5)*1.645;return[Math.exp(-sd)-1,Math.exp(sd)-1]}const r=[];for(let i=0;i+5<sr.length;i++)r.push(sr[i+5][1]/sr[i][1]-1);return[pct(r,.05),pct(r,.95)]}
/* Valor final con lo que tienes + aportes mensuales, si el total del periodo rinde R */
function grow2(P0,C,h,R){const g=Math.pow(1+R,1/h)-1;return{end:P0*(1+R)+(Math.abs(g)<1e-9?C*h:C*(Math.pow(1+g,h)-1)/g),path:m=>P0*Math.pow(1+g,m)+(Math.abs(g)<1e-9?C*m:C*(Math.pow(1+g,m)-1)/g)}}

let SM=null;
function rWhat(soft){const st=SM||(SM=Object.assign({s:null,h:12,amt:null,c:null,mv:0},store.get("sm",{})));
  /* La empresa de la dirección (#what?NVDA) se aplica una sola vez; después mandan los botones. */
  const a=decodeURIComponent((ROUTE_ARG||"").split("&")[0]||"");if(a&&D.precios[a]&&a!==rWhat.arg){rWhat.arg=a;if(a!==st.s){st.s=a;st.amt=null;st.mv=0}}
  if(st.c==null){const pl=typeof planMonthly==="function"?planMonthly():0;st.c=pl||0}
  const y0=soft?scrollY:null;
  const opts=[...new Set([...ownSyms(),...mySyms()])];if(!st.s||!D.precios[st.s])st.s=opts.sort((x,y)=>ownQty(y)*D.precios[y].precio-ownQty(x)*D.precios[x].precio)[0]||"VOO";
  const s=st.s,p=D.precios[s],fx=fxNow(),own=ownQty(s)*p.precio*fx,box=$("whatBody");box.style.minHeight=box.offsetHeight+"px";box.innerHTML="";const save=()=>store.set("sm",{s:st.s,h:st.h,c:st.c});
  const pick=x=>{st.s=x;st.amt=null;st.mv=0;save();rWhat.arg=x;ROUTE_ARG=x;history.replaceState(null,"","#what?"+encodeURIComponent(x));rWhat(true)};
  const P0=st.amt!=null?st.amt:own||Number((1000*fx).toPrecision(1)),C=st.c||0,h=st.h;
  // 1) Qué simular
  {const c=el("section",{class:"card pad sm-pick"});c.append(el("h3",{},t("sm.what")));
    const chips=el("div",{class:"chips sm-chips"});opts.forEach(x=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String(x===s)},lab(x));b.onclick=()=>{if(x!==st.s)pick(x)};chips.append(b)});
    const sel=el("select",{class:"sm-sel","aria-label":t("sm.other")});sel.append(el("option",{value:""},t("sm.other")));ALL.filter(x=>D.precios[x]&&!/^\^|=F$/.test(x)&&!opts.includes(x)).sort((x,y)=>nm(x).localeCompare(nm(y))).forEach(x=>sel.append(el("option",{value:x},`${nm(x)} · ${lab(x)}`)));
    if(!opts.includes(s))sel.value=s;sel.onchange=()=>{if(sel.value)pick(sel.value)};chips.append(sel);c.append(chips);
    const f1=el("label",{class:"field"});f1.append(el("span",{},t("sm.amt")));const i1=el("input",{id:"smAmt"});f1.append(i1);
    const f2=el("label",{class:"field"});f2.append(el("span",{},t("sm.monthly")));const i2=el("input",{id:"smC"});f2.append(i2);
    const g=el("div",{class:"sm-fields"});g.append(f1,f2);c.append(g,el("p",{class:"note sm-hint"},own?t("sm.amtHint",{v:money(own)}):t("sm.amtNone")));
    c.append(el("span",{class:"lbl"},t("sm.time")));const seg=el("div",{class:"seg sm-seg"});SM_H.forEach(x=>{const b=el("button",{type:"button","aria-pressed":String(x===h)},t("sm.h"+x));b.onclick=()=>{if(x!==st.h){st.h=x;save();rWhat(true)}};seg.append(b)});c.append(seg);box.append(c);
    requestAnimationFrame(()=>{moneyInput("smAmt");moneyInput("smC");i1.value=Math.round(P0).toLocaleString(loc());i2.value=C?Math.round(C).toLocaleString(loc()):"";
      i1.addEventListener("change",()=>{st.amt=numVal("smAmt");rWhat(true)});i2.addEventListener("change",()=>{st.c=numVal("smC")||0;save();rWhat(true)})})}
  // 2) Posibles resultados
  const tot=hasAny()?totals().totalUSD*fx:0,port=v=>tot-own+v;
  {const c=el("section",{class:"card pad sm-res"});c.append(el("h3",{},t("sm.results")+" · "+nm(s)+" · "+t("sm.h"+h)));const rg=histRange(s,h);
    if(!rg)c.append(el("p",{class:"note"},t("sm.noData",{s:nm(s)})));
    else{const sc=rg.p.map(R=>grow2(P0,C,h,R)),inv=P0+C*h;
      const bx=el("div",{class:"chartbox",id:"smBox"});bx.append(sv("svg",{class:"big",id:"smChart"}),el("div",{class:"tip",id:"smTip",hidden:""}));c.append(bx);
      const tiles=el("div",{class:"sm-tiles"});[["bad","dn"],["mid",""],["good","up"]].forEach(([k,cls],i)=>{const v=sc[i].end,d=v-inv,tl=el("div",{class:"sm-tile "+k});
        tl.append(el("span",{class:"lbl"},t("sm."+k)),el("b",{"data-roll":""},money(v)),el("span",{class:"chg "+(d>=0?"up":"dn")},(d>=0?"+":"−")+money(Math.abs(d))+" · "+pctf(rg.p[i]*100)),el("span",{class:"note"},t("sm."+k+"S")));
        if(tot)tl.append(el("span",{class:"note sm-port"},t("sm.port",{a:short(tot),b:short(port(v))})));tiles.append(tl)});
      c.append(tiles,el("p",{class:"note sm-basis"},t("sm.put",{v:money(inv)})+" · "+(rg.kind==="hist"?t("sm.basis",{h:t("sm.h"+h),s:nm(s),d:rg.from}):rg.kind==="short"?t("sm.short",{s:nm(s),n:rg.n}):t("sm.model",{s:nm(s)}))));
      requestAnimationFrame(()=>{const now=END,mo=30.44*864e5,pts=k=>Array.from({length:h+1},(_,m)=>[now+m*mo,sc[k].path(m)]);
        chart("smChart","smBox","smTip",{h:200,anim:true,lines:[{name:t("sm.good"),pts:pts(2),c:"var(--up)",w:2,dash:"6 4",end:"▲"},{name:t("sm.mid"),pts:pts(1),c:"var(--fg)",w:2.6},{name:t("sm.bad"),pts:pts(0),c:"var(--red)",w:2,dash:"6 4",end:"▼"}],
          refs:[{v:P0,label:t("sm.today")+" "+short(P0),c:"var(--muted)"}],yfmt:v=>short(v),xfmt:timeFmt,tipx:timeTip,tipy:(l,q)=>money(q[1])})})}
    box.append(c)}
  // 3) ¿Y si sube o baja?
  {const c=el("section",{class:"card pad sm-slide"});c.append(el("h3",{},t("sm.slide")),el("p",{class:"note"},t("sm.slideS")));
    const out=el("p",{class:"sm-out"}),r=el("input",{type:"range",min:"-60",max:"100",step:"1",value:String(st.mv||0),"aria-label":t("sm.slide")}),val=el("b",{class:"sm-mv"});
    const draw=()=>{const x=+r.value;st.mv=x;val.textContent=(x>0?"+":"")+x+" %";val.className="sm-mv "+(x>0?"up":x<0?"dn":"");const b=P0*(1+x/100);out.innerHTML="";
      out.append(document.createTextNode(t("sm.ifMove",{s:nm(s),v:t(x>=0?"sm.up":"sm.down"),x:Math.abs(x)+" %",a:money(P0),b:money(b)})));
      if(tot)out.append(el("span",{class:"note sm-port"},t("sm.port",{a:money(tot),b:money(port(b))})))};
    r.oninput=draw;const q=el("div",{class:"sm-quick"});[-30,-10,10,30].forEach(x=>{const b=el("button",{type:"button",class:"btn sm"},(x>0?"+":"−")+Math.abs(x)+" %");b.onclick=()=>{r.value=x;draw()};q.append(b)});
    const top=el("div",{class:"sm-rt"});top.append(r,val);c.append(top,q,out);draw();box.append(c)}
  // 4) Noticias que podrían moverla
  {const c=el("section",{class:"card sm-news"});c.append(el("h3",{class:"pad-h"},t("sm.news")),el("p",{class:"note pad-h sm-newsS"},t("sm.newsS")));
    const ns=newsOf(s).slice(0,5),wm=weekMoves(s),res=el("p",{class:"sm-out pad-h",hidden:""});
    if(!ns.length)c.append(el("p",{class:"note pad-h"},t("sm.noNews")));
    ns.forEach((n,i)=>{const tn=toneOf(n.t),row=el("div",{class:"sm-n"}),tx=el("button",{type:"button",class:"sm-nt"});
      tx.append(el("span",{class:"sm-tone "+(tn>0?"up":tn<0?"dn":"")},tn>0?"▲ "+t("sm.pos"):tn<0?"▼ "+t("sm.neg"):"• "+t("sm.neu")),el("span",{class:"tt"},nT(n)),el("span",{class:"mt"},n.f+" · "+ago(n)+(nTr(n)?" · "+t("tr.short"):"")));tx.onclick=()=>newsSheet(n);row.append(tx);
      if(tn&&wm){const b=el("button",{type:"button",class:"btn sm"},t("sm.tryNews"));b.onclick=()=>{const x=tn>0?wm[1]:wm[0],v=P0*(1+x);res.hidden=false;res.innerHTML="";
          res.append(document.createTextNode(t(tn>0?"sm.newsUp":"sm.newsDn",{s:nm(s),x:pctf(x*100),a:money(P0),b:money(v)})));if(tot)res.append(el("span",{class:"note sm-port"},t("sm.port",{a:money(tot),b:money(port(v))})));
          c.querySelectorAll(".sm-n").forEach(e=>e.classList.toggle("on",e===row));res.scrollIntoView({block:"nearest",behavior:"smooth"})};row.append(b)}
      c.append(row)});
    c.append(res);box.append(c)}
  box.append(el("p",{class:"sm-disc"},"⚠ "+t("sm.disc")));
  if(!HIST&&st.h>=12)loadHist().then(x=>x&&VIEW==="what"&&rWhat(true));
  box.style.minHeight="";if(soft)scrollTo(0,y0);else rollIn(box)}

Object.assign(TXT,{
"sm.short":["{s} tiene muy poca historia ({n} días en bolsa): es una estimación aproximada con lo poco que se ha movido. Tómala con mucha cautela.","{s} has very little history ({n} trading days): this is a rough estimate from how little it has moved. Take it with great caution.","{s} tem pouquíssima história ({n} dias na bolsa): é uma estimativa aproximada. Use com muita cautela.","{s} a très peu d'historique ({n} jours de cotation) : estimation approximative. À prendre avec beaucoup de prudence.","{s} hat sehr wenig Historie ({n} Handelstage): grobe Schätzung. Mit großer Vorsicht betrachten."]
});
