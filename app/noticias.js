"use strict";
/* Proyecto Py — noticias como "islas": tarjetas grandes con poco texto. Al tocar una se abre la historia:
   resumen, por qué se movió, cómo te afecta a ti y, plegado, los datos y cómo comprobarla.
   El resumen ("x") es la descripción que el propio medio publica; el bot la baja y la traduce. */
const nX=n=>nSrc(n)===LANG?n.x:(n.trx?.[LANG]||(nSrc(n)==="en"&&LANG==="en"?n.x:null));
const nKey=n=>n.k==="MERCADO"?"VOO":n.k==="MUNDO"?null:n.k;
const toneTxt=v=>v>0?"up":v<0?"dn":"";

/* Tarjeta-isla. big=true para el Inicio (titular más grande). */
function storyCard(n,big){const s=nKey(n),p=s&&D.precios[s],tn=toneOf(n.t);
  const b=el("button",{type:"button",class:"ni isla"+(big?" big":"")});
  const top=el("div",{class:"st-top"}),tile=el("span",{class:"st-tile "+(p?(p.cambio>=0?"up":"dn"):"")},n.k==="MERCADO"?"WS":n.k==="MUNDO"?"🌐":lab(s).slice(0,5));
  const who=el("span",{class:"st-who"},n.k==="MERCADO"?t("st.market"):n.k==="MUNDO"?t("st.world"):nm(s));
  top.append(tile,who);if(p)top.append(el("span",{class:"st-chg "+(p.cambio>=0?"up":"dn"),"data-live":s,"data-kind":"arrow"},(p.cambio>=0?"▲ ":"▼ ")+fix(Math.abs(p.cambio),1)+" %"));
  b.append(top,el("span",{class:"st-h"},nT(n)));
  const ft=el("span",{class:"st-ft"});/* el tono solo si es positivo o negativo: "Neutral" en casi todas no decía nada */
  if(tn)ft.append(el("i",{class:"st-dot "+(tn>0?"up":"neg")}),document.createTextNode(t(tn>0?"st.good":"st.bad")+" · "));ft.append(document.createTextNode(ago(n)));b.append(ft);
  b.onclick=()=>newsSheet(n);return b}

/* Inicio: las noticias más importantes de lo tuyo, una por empresa, primero lo que tienes. */
function homeStories(){const own=ownSyms(),mine=[...new Set([...own,...mySyms()])];if(!NEWS?.temas)return null;
  const pick=[];mine.forEach(s=>{newsOf(s).slice(0,2).forEach(n=>{if(n&&Date.now()-nDate(n)<4*864e5)pick.push(n)})});
  if(pick.length<6)["MERCADO","MUNDO"].forEach(k=>newsOf(k).slice(0,3).forEach(z=>{if(pick.length<6&&Date.now()-nDate(z)<4*864e5&&!pick.some(q=>q.u===z.u))pick.push(z)}));
  pick.sort((a,b)=>(own.includes(nKey(b))-own.includes(nKey(a)))||Math.abs(D.precios[nKey(b)]?.cambio||0)-Math.abs(D.precios[nKey(a)]?.cambio||0));
  if(!pick.length)return null;const c=el("section",{class:"st-home",id:"homeStories"});
  const hd=el("div",{class:"st-hd"});hd.append(el("h2",{},t("st.today")),el("a",{class:"more-link",href:"#news"},t("st.all")+" ›"));c.append(hd);
  const list=el("div",{class:"st-list"});/* en el Inicio, pocas: el resto está en Noticias */pick.slice(0,typeof WIDE!=="undefined"&&WIDE.matches?4:3).forEach(n=>list.append(storyCard(n,true)));c.append(list);return c}

/* "Cómo te afecta": lo que tienes, lo de hoy, cuánto pesa y una semana muy buena / muy mala. */
function youBox(s,o){o=o||{};const p=D.precios[s],fx=fxNow(),c=el("div",{class:"ss-box you"});c.append(el("span",{class:"ss-lbl"},t("st.you")));const q=ownQty(s);
  if(q>0){const v=q*p.precio,day=diaDe(s,q),tot=totals().totalUSD,sh2=tot?v/tot*100:0;
    const g=el("div",{class:"ss-kpis"});const k=(l,val,cls)=>{const d=el("div");d.append(el("span",{class:"lbl"},l),el("b",{class:cls||""},val));g.append(d)};
    if(!o.scenOnly){k(t("st.youHave"),money(v*fx));k(t("st.youToday"),(day>=0?"+":"−")+money(Math.abs(day)*fx),day>=0?"up":"dn");k(t("st.youShare"),fix(sh2,0)+" %");c.append(g);}else c.querySelector(".ss-lbl").textContent=t("ns.ifCont");
    const wm=weekMoves(s);if(wm){const r=el("div",{class:"ss-scen"});[[wm[1],"st.ifGood","up"],[wm[0],"st.ifBad","dn"]].forEach(([m,l,cls])=>{const d=el("div",{class:"ss-sc "+cls});
        d.append(el("span",{},t(l)),el("b",{},(m>=0?"+":"−")+money(Math.abs(v*m)*fx)),el("small",{class:"note"},t("st.yourTotal",{v:money((tot+v*m)*fx)})));r.append(d)});c.append(r)}}
  else{c.append(el("p",{},t("st.notOwn",{s:nm(s)})));const r=el("div",{class:"row"});
    const f=el("button",{class:"btn sm",type:"button"},isWatched(s)?"✓ "+t("co.following"):"＋ "+t("co.follow"));f.onclick=()=>{toggleWatch(s);f.textContent=isWatched(s)?"✓ "+t("co.following"):"＋ "+t("co.follow")};r.append(f);c.append(r)}
  return c}

/* Isla de una empresa: cuánto se movió y sus titulares más nuevos (cada uno se abre). */
function coNewsIsla(s,n){const p=D.precios[s],ns=newsOf(s).slice(0,n||3);if(!p||!ns.length)return null;
  const c=el("div",{class:"cn-isla"}),hd=el("button",{type:"button",class:"cn-hd"});
  hd.append(el("span",{class:"st-tile "+(p.cambio>=0?"up":"dn")},lab(s).slice(0,5)),el("b",{class:"cn-who"},nm(s)),el("span",{class:"st-chg "+(p.cambio>=0?"up":"dn"),"data-live":s,"data-kind":"arrow"},(p.cambio>=0?"▲ ":"▼ ")+fix(Math.abs(p.cambio),1)+" %"));
  hd.onclick=()=>location.hash="#market?"+encodeURIComponent(s);c.append(hd);
  ns.forEach(x=>{const tn=toneOf(x.t),b=el("button",{type:"button",class:"cn-n"});b.append(el("i",{class:"st-dot "+toneTxt(tn)}),el("span",{class:"cn-t"},nT(x)),el("small",{class:"note"},ago(x)));b.onclick=()=>newsSheet(x);c.append(b)});
  return c}
/* Inicio (computador): noticias por empresa para llenar la columna derecha. */
function homeByCo(){if(!NEWS?.temas)return null;const own=ownSyms(),mine=[...new Set([...own,...mySyms()])];
  const items=mine.map(s=>coNewsIsla(s,2)).filter(Boolean).slice(0,6);if(!items.length)return null;
  const c=el("section",{class:"cn-home desk-only",id:"homeByCo"}),hd=el("div",{class:"st-hd"});hd.append(el("h2",{},t("st.byCo")),el("a",{class:"more-link",href:"#news"},t("st.all")+" ›"));
  const g=el("div",{class:"cn-grid"});items.forEach(x=>g.append(x));c.append(hd,g);return c}

/* La historia completa (reemplaza la hoja anterior de noticia). */
function newsSheet(n){PyMedir.ev("noticia",n.k+" "+(n.f||""));const s=nKey(n),p=s&&D.precios[s],tn=toneOf(n.t),fx=fxNow();
  sheet((sh,close)=>{sh.classList.add("story-sheet","ns2");
    // Cabecera: quién y de dónde (el número va una sola vez, abajo)
    const hd=el("div",{class:"ss-hd"});hd.append(el("span",{class:"st-tile "+(p?(p.cambio>=0?"up":"dn"):"")},n.k==="MERCADO"?"WS":n.k==="MUNDO"?"🌐":lab(s).slice(0,5)));
    const who=el("div",{class:"stack0"});who.append(el("b",{},n.k==="MERCADO"?t("st.market"):n.k==="MUNDO"?t("st.world"):nm(s)),el("span",{class:"note"},(n.f||"")+" · "+ago(n)));hd.append(who);
    const h2=el("h2",{class:"ss-h"},nT(n));sh.append(hd,h2);
    /* Titular traducido por el bot: se dice y se puede ver el original */
    if(nTr(n)){const orig=cleanT(n.t,n.f),tr=nT(n),ln=el("p",{class:"note ns-tr"}),b=el("button",{type:"button"},t("st.seeOrig"));let ver=false;
      b.onclick=()=>{ver=!ver;h2.textContent=ver?orig:tr;h2.lang=ver?nSrc(n):LANG;b.textContent=t(ver?"st.seeTr":"st.seeOrig")};ln.append(document.createTextNode(t("st.trAuto")+" · "),b);sh.append(ln)}
    // Lo importante en una franja: cuánto se movió y cuánto te toca a ti
    if(p){const im=el("div",{class:"ns-imp"}),a=el("div",{class:"ns-k"});a.append(el("span",{class:"lbl"},t("ns.today",{s:n.k==="MERCADO"?"S&P 500":lab(s)})),el("b",{class:"num "+(p.cambio>=0?"up":"dn")},pctf(p.cambio)));im.append(a);
      const q=ownQty(s);if(q>0){const v=q*p.precio,day=diaDe(s,q),tot=totals().totalUSD,k=el("div",{class:"ns-k"});
        k.append(el("span",{class:"lbl"},t("ns.yours")),el("b",{class:"num "+(day>=0?"up":"dn")},(day>=0?"+":"−")+money(Math.abs(day)*fx)),el("span",{class:"note"},t("ns.share",{x:fix(tot?v/tot*100:0,0)+" %"})));im.append(k)}
      sh.append(im)}
    // Tres acciones claras
    {const r=el("div",{class:"ns-acts"});const B=(ic,l,f,cls)=>{const b=el("button",{type:"button",class:"ns-a"+(cls?" "+cls:"")});b.append(el("span",{class:"ns-ai","aria-hidden":"true"},ic),el("span",{},l));b.onclick=f;r.append(b)};
      /* Sin cuenta no se puede comentar: la acción principal pasa a «Leer» y Comunidad queda como «Ver qué dicen» */
      const inv=!!window.PyInvitado?.es?.(),web=/^https?:\/\//.test(n.u);
      B("💬",t(inv?"ns.see":"ns.comm"),()=>{close();goSoc("#tema?"+encodeURIComponent(s||"")+"|"+encodeURIComponent(n.u||""))},inv&&web?"":"pri");
      B("➤",t("ns.send"),()=>window.PyMsg?.share({t:"news",h:String(nT(n)).slice(0,200),f:n.f||"",u:n.u||"",k:n.k},n.u?{title:nT(n),url:n.u}:null));
      if(web)B("↗",t("ns.read"),()=>open(n.u,"_blank","noopener"),inv?"pri":"");if(inv&&web)r.prepend(r.lastChild);sh.append(r)}
    // 1) En resumen
    {const x=nX(n),c=el("div",{class:"ss-box ns-sum"});c.append(el("span",{class:"ss-lbl"},t("st.sum")));
      c.append(el("p",{},x||t("st.noSum")));if(x&&nSrc(n)!==LANG)c.append(el("small",{class:"note"},t("st.autoTr")));sh.append(c);
      typeof PyIA!=="undefined"&&PyIA.montar(n,sh,c)}// si hay análisis con IA (ia.js), reemplaza este resumen y agrega "Cómo afecta a tu cartera"
    // 2) ¿Qué significa? (sin repetir el porcentaje)
    if(p){const c=el("div",{class:"ss-box why "+toneTxt(tn)});c.append(el("span",{class:"ss-lbl"},t("ns.mean")));
      const same=newsOf(s).filter(o=>o.u!==n.u&&Date.now()-nDate(o)<2*864e5),pos=same.filter(o=>toneOf(o.t)>0).length,neg=same.filter(o=>toneOf(o.t)<0).length;
      const agree=(tn>0&&p.cambio>0)||(tn<0&&p.cambio<0);
      if(tn)c.append(el("p",{},t(tn>0?"st.toneGood":"st.toneBad")+" "+t(agree?"st.fits":"st.notFits")));
      if(Date.now()-nDate(n)>30*36e5)c.append(el("p",{class:"ss-old"},t("st.old",{a:ago(n)})));
      if(same.length)c.append(el("p",{class:"note"},t("st.others",{n:same.length,p:pos,q:neg})));
      c.append(el("small",{class:"note"},t("st.maybe")));sh.append(c)}
    // 3) Si sigue así (solo si la tienes)
    if(s&&ownQty(s)>0){const yb=youBox(s,{scenOnly:true});yb.classList.add("ns-you");sh.append(yb)}
    // Lo que opina la comunidad de esta empresa (ideas.js): cuántas personas y 2-3 publicaciones destacadas
    if(s&&window.PyIdeas)sh.append(PyIdeas.opina(s,n,close))
    // 4) Más (secundario)
    if(s){const r=el("div",{class:"ns-more"});const sim=el("button",{class:"btn sm",type:"button"},t("st.sim"));sim.onclick=()=>simSheet(s,{n});
      const co=el("button",{class:"btn sm",type:"button"},t("st.company"));co.onclick=()=>{close();setTimeout(()=>location.hash="#market?"+encodeURIComponent(s),220)};r.append(sim,co);sh.append(r)}
    {const d=el("details",{class:"ss-more"});d.append(el("summary",{},t("st.moreData")));
      if(nTr(n)){const o=el("p",{class:"small"});o.append(el("b",{},t("st.orig")+": "),document.createTextNode(n.t));d.append(o)}
      d.append(verifyBox(n));
      const rel=(NEWS.temas[n.k]||[]).filter(o=>o.u!==n.u&&nOk(o)).slice(0,3);if(rel.length){const rr=el("div",{class:"related"});rr.append(el("span",{class:"lbl"},t("news.related")));
        rel.forEach(o=>{const b=el("button",{type:"button"},nT(o));b.onclick=()=>{close();setTimeout(()=>newsSheet({...o,k:n.k}),200)};rr.append(b)});d.append(rr)}
      sh.append(d)}
    sh.append(el("p",{class:"sm-disc"},t("st.disc")))})}

Object.assign(TXT,{
"ns.today":["{s} hoy","{s} today","{s} hoje","{s} aujourd’hui","{s} heute"],
"ns.yours":["Lo tuyo hoy","Yours today","O seu hoje","Le vôtre aujourd’hui","Deins heute"],
"ns.share":["es el {x} de tu dinero","is {x} of your money","é {x} do seu dinheiro","représente {x} de votre argent","sind {x} deines Geldes"],
"ns.see":["Ver qué dicen","See what people say","Ver o que dizem","Voir les avis","Meinungen ansehen"],
"ns.comm":["Comentar","Comment","Comentar","Commenter","Kommentieren"],
"ns.send":["Enviar","Send","Enviar","Envoyer","Senden"],
"ns.read":["Leer","Read","Ler","Lire","Lesen"],
"ns.ifCont":["Si esta semana sigue así","If this week keeps going","Se esta semana continuar","Si la semaine continue","Wenn die Woche so weitergeht"],
"ns.mean":["¿Qué significa?","What does it mean?","O que significa?","Qu’est-ce que ça veut dire ?","Was bedeutet das?"],
"st.today":["Lo último de lo tuyo", "Latest on your companies", "O mais recente do que é seu", "Le plus récent chez vous", "Neuestes zu deinen Werten"],
"st.byCo":["Noticias de tus empresas","News on your companies","Notícias das suas empresas","Actualités de vos entreprises","News zu deinen Unternehmen"],
"st.all":["Todas","All","Todas","Toutes","Alle"],
"st.market":["Wall Street","Wall Street","Wall Street","Wall Street","Wall Street"],
"st.world":["Economía mundial","World economy","Economia mundial","Économie mondiale","Weltwirtschaft"],
"st.good":["Tono positivo","Positive tone","Tom positivo","Ton positif","Positiver Ton"],
"st.bad":["Tono negativo","Negative tone","Tom negativo","Ton négatif","Negativer Ton"],
"st.neutral":["Neutral","Neutral","Neutra","Neutre","Neutral"],
"st.sum":["En resumen","In short","Em resumo","En bref","Kurz gesagt"],
"st.noSum":["El medio no publicó un resumen. Toca «Leer la noticia» para verla completa.","The outlet didn't publish a summary. Tap “Read the story” to see it in full.","O veículo não publicou resumo. Toque em «Ler a notícia» para ver completa.","Le média n'a pas publié de résumé. Touchez « Lire l'article ».","Das Medium hat keine Zusammenfassung. Tippe auf „Artikel lesen“."],
"st.trAuto":["Titular traducido automáticamente","Headline machine-translated","Título traduzido automaticamente","Titre traduit automatiquement","Überschrift maschinell übersetzt"],
"st.seeOrig":["Ver original","See original","Ver original","Voir l’original","Original zeigen"],
"st.seeTr":["Ver traducción","See translation","Ver tradução","Voir la traduction","Übersetzung zeigen"],
"st.autoTr":["Resumen del medio, traducido automáticamente.","Outlet's own summary, machine-translated.","Resumo do veículo, traduzido automaticamente.","Résumé du média, traduit automatiquement.","Zusammenfassung des Mediums, maschinell übersetzt."],
"st.why":["¿Por qué se movió?","Why did it move?","Por que se moveu?","Pourquoi a-t-elle bougé ?","Warum hat sie sich bewegt?"],
"st.wentUp":["Hoy {s} sube {x}.","{s} is up {x} today.","Hoje {s} sobe {x}.","{s} monte de {x} aujourd'hui.","{s} steigt heute um {x}."],
"st.wentDn":["Hoy {s} baja {x}.","{s} is down {x} today.","Hoje {s} cai {x}.","{s} baisse de {x} aujourd'hui.","{s} fällt heute um {x}."],
"st.flat":["Hoy {s} casi no se mueve.","{s} is barely moving today.","Hoje {s} quase não se move.","{s} bouge à peine aujourd'hui.","{s} bewegt sich heute kaum."],
"st.toneGood":["Esta noticia suena buena para la empresa.","This news sounds good for the company.","Esta notícia parece boa para a empresa.","Cette nouvelle semble bonne pour l'entreprise.","Diese Nachricht klingt gut für das Unternehmen."],
"st.toneBad":["Esta noticia suena mala para la empresa.","This news sounds bad for the company.","Esta notícia parece ruim para a empresa.","Cette nouvelle semble mauvaise pour l'entreprise.","Diese Nachricht klingt schlecht für das Unternehmen."],
"st.toneNeu":["Esta noticia no suena ni buena ni mala.","This news sounds neither good nor bad.","Esta notícia não parece boa nem ruim.","Cette nouvelle n'est ni bonne ni mauvaise.","Diese Nachricht klingt weder gut noch schlecht."],
"st.fits":["Encaja con el movimiento de hoy.","It fits today's move.","Combina com o movimento de hoje.","Cela colle au mouvement du jour.","Passt zur heutigen Bewegung."],
"st.notFits":["Pero hoy se movió al revés: pesan otras cosas.","But today it moved the other way: other things weigh more.","Mas hoje se moveu ao contrário: outras coisas pesam mais.","Mais elle a bougé dans l'autre sens : d'autres choses pèsent.","Aber sie bewegte sich heute andersherum: Anderes wiegt schwerer."],
"st.others":["Hay {n} noticias más de estos días (buenas: {p}, malas: {q}).","There are {n} more news items these days (good: {p}, bad: {q}).","Há mais {n} notícias destes dias (boas: {p}, ruins: {q}).","{n} autres actualités ces jours-ci (bonnes : {p}, mauvaises : {q}).","{n} weitere News dieser Tage (gut: {p}, schlecht: {q})."],
"st.old":["Ojo: esta noticia es de {a}. El movimiento de hoy puede venir de otra cosa.","Note: this story is from {a}. Today's move may come from something else.","Atenção: esta notícia é de {a}. O movimento de hoje pode vir de outra coisa.","Attention : cet article date de {a}. Le mouvement du jour peut venir d'autre chose.","Achtung: Diese Nachricht ist von {a}. Die heutige Bewegung kann andere Gründe haben."],
"st.maybe":["Puede ser una de las razones, no necesariamente la única.","It may be one of the reasons, not necessarily the only one.","Pode ser uma das razões, não necessariamente a única.","C'est peut-être une des raisons, pas forcément la seule.","Das kann ein Grund sein, nicht unbedingt der einzige."],
"st.you":["Cómo te afecta","How it affects you","Como te afeta","Ce que ça change pour vous","Was es für dich bedeutet"],
"st.youHave":["Tienes","You have","Você tem","Vous avez","Du hast"],
"st.youToday":["Hoy","Today","Hoje","Aujourd'hui","Heute"],
"st.youShare":["De tu dinero","Of your money","Do seu dinheiro","De votre argent","Deines Geldes"],
"st.ifGood":["Si sigue como una semana muy buena","If it goes like a very good week","Se seguir como uma semana muito boa","Si c'est une très bonne semaine","Bei einer sehr guten Woche"],
"st.ifBad":["Si sigue como una semana muy mala","If it goes like a very bad week","Se seguir como uma semana muito ruim","Si c'est une très mauvaise semaine","Bei einer sehr schlechten Woche"],
"st.yourTotal":["tu dinero total: {v}","your total: {v}","seu total: {v}","votre total : {v}","dein Gesamtwert: {v}"],
"st.notOwn":["No tienes {s}. Puedes seguirla para ver sus noticias en el inicio.","You don't own {s}. Follow it to see its news on Home.","Você não tem {s}. Siga para ver as notícias no início.","Vous n'avez pas {s}. Suivez-la pour voir ses actualités.","Du hast {s} nicht. Folge ihr, um die News auf Start zu sehen."],
"st.read":["Leer la noticia","Read the story","Ler a notícia","Lire l'article","Artikel lesen"],
"st.sim":["Simular","Simulate","Simular","Simuler","Simulieren"],
"st.company":["Ver empresa","See company","Ver empresa","Voir l'entreprise","Unternehmen"],
"st.moreData":["Más datos y cómo comprobarla","More data and how to verify it","Mais dados e como verificar","Plus de données et vérification","Mehr Daten und Prüfen"],
"st.orig":["Título original","Original headline","Título original","Titre original","Originaltitel"],
"st.disc":["Información, no consejo de inversión. Tú decides.","Information, not investment advice. You decide.","Informação, não recomendação. Você decide.","Information, pas un conseil. Vous décidez.","Information, keine Anlageberatung. Du entscheidest."]
});
