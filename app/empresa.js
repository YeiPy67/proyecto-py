/* Proyecto Py — página de cada empresa, Buscar, filas de empresa para Inicio y "Comprobar" una noticia.
   Se carga antes de app.js: aquí solo hay funciones y textos; usan lo de app.js cuando la app ya arrancó. */
"use strict";
Object.assign(TXT,{
"nav.search":["Buscar","Search","Buscar","Chercher","Suchen"],
"srch.sub":["Encuentra una empresa y síguela para ver sus noticias.","Find a company and follow it to see its news.","Encontre uma empresa e siga para ver as notícias dela.","Trouvez une entreprise et suivez-la pour voir ses actualités.","Finde ein Unternehmen und folge ihm, um seine News zu sehen."],
"srch.ph":["Nvidia, Apple, Bitcoin…","Nvidia, Apple, Bitcoin…","Nvidia, Apple, Bitcoin…","Nvidia, Apple, Bitcoin…","Nvidia, Apple, Bitcoin…"],
"srch.following":["Sigues","You follow","Você segue","Vous suivez","Du folgst"],
"srch.none":["No encontré esa empresa. Por ahora hay {n} para elegir.","I couldn’t find that company. For now there are {n} to choose from.","Não encontrei essa empresa. Por enquanto há {n} para escolher.","Entreprise introuvable. Pour l’instant, {n} au choix.","Nicht gefunden. Derzeit gibt es {n} zur Auswahl."],
"co.back":["Atrás","Back","Voltar","Retour","Zurück"],
"co.follow":["Seguir","Follow","Seguir","Suivre","Folgen"],
"co.following":["Siguiendo","Following","Seguindo","Suivi","Folgst du"],
"co.followed":["Ahora sigues {s}. Verás sus noticias.","You now follow {s}. You’ll see its news.","Agora você segue {s}. Verá as notícias.","Vous suivez {s}. Vous verrez ses actualités.","Du folgst jetzt {s} und siehst seine News."],
"co.unfollowed":["Dejaste de seguir {s}.","You unfollowed {s}.","Você deixou de seguir {s}.","Vous ne suivez plus {s}.","Du folgst {s} nicht mehr."],
"co.yours":["Lo que tienes","What you own","O que você tem","Ce que vous avez","Dein Bestand"],
"co.qty":["Cantidad","Quantity","Quantidade","Quantité","Menge"],
"co.value":["Vale hoy","Worth today","Vale hoje","Vaut aujourd’hui","Heute wert"],
"co.gain":["Ganas o pierdes","Gain or loss","Ganho ou perda","Gain ou perte","Gewinn/Verlust"],
"co.noCost":["Anota a qué precio compraste para ver cuánto ganas.","Add the price you paid to see your gain.","Anote o preço de compra para ver seu ganho.","Indiquez votre prix d’achat pour voir votre gain.","Kaufpreis eintragen, um den Gewinn zu sehen."],
"co.log":["Anotar compra","Log purchase","Anotar compra","Noter un achat","Kauf eintragen"],
"co.news":["Noticias","News","Notícias","Actualités","News"],
"co.newsAll":["Ver todas las noticias de {s}","See all {s} news","Ver todas as notícias de {s}","Toutes les actualités de {s}","Alle News zu {s}"],
"co.noNews":["No hay noticias recientes de esta empresa. Prueba en los enlaces de abajo.","No recent news for this company. Try the links below.","Sem notícias recentes desta empresa. Tente os links abaixo.","Pas d’actualités récentes. Essayez les liens ci-dessous.","Keine aktuellen News. Probier die Links unten."],
"co.dates":["Fechas que vienen","Coming up","Próximas datas","À venir","Demnächst"],
"co.whatIf":["¿Y si hubieras invertido?","What if you had invested?","E se você tivesse investido?","Et si vous aviez investi ?","Was wäre, wenn …?"],
"co.whatIfSub":["{m} puestos una sola vez, ¿cuánto serían hoy?","{m} invested once: what would it be worth today?","{m} investidos uma vez, quanto seriam hoje?","{m} investis une fois : combien aujourd’hui ?","{m} einmal investiert: wie viel wäre es heute?"],
"co.ago":["Hace {n} {u}","{n} {u} ago","Há {n} {u}","Il y a {n} {u}","Vor {n} {u}"],
"co.yr1":["año","year","ano","an","Jahr"],"co.yrs":["años","years","anos","ans","Jahren"],
"co.whatIfNote":["Datos reales, con dividendos. El pasado no garantiza el futuro.","Real data, dividends included. Past results don’t guarantee future ones.","Com o que aconteceu de verdade, dividendos incluídos. O passado não garante o futuro.","D’après ce qui s’est vraiment passé, dividendes inclus. Le passé ne garantit pas l’avenir.","Nach dem tatsächlichen Verlauf, inkl. Dividenden. Vergangenheit garantiert nichts."],
"co.tryOther":["Probar otra cantidad","Try another amount","Testar outro valor","Essayer un autre montant","Anderen Betrag testen"],
"co.check":["Para comprobar","Check it yourself","Para conferir","Pour vérifier","Selbst prüfen"],
"co.inPort":["En tu cartera","In your portfolio","Na sua carteira","Dans votre portefeuille","Im Portfolio"],
"co.whatIs":["Qué es","What it is","O que é","Ce que c’est","Was es ist"],
"home.own":["Tus inversiones","Your investments","Seus investimentos","Vos placements","Deine Anlagen"],
"home.watch":["Empresas que sigues","Companies you follow","Empresas que você segue","Entreprises suivies","Unternehmen, denen du folgst"],
"home.tapHint":["Toca una para ver su precio y sus noticias","Tap one to see its price and news","Toque em uma para ver preço e notícias","Touchez-en une pour son prix et ses actualités","Antippen für Kurs und News"],
"home.addMore":["Seguir empresa","Follow company","Seguir empresa","Suivre","Folgen"],
"home.cash":["Efectivo", "Cash", "Dinheiro", "Liquidités", "Bargeld"],
"home.detail":["Ver detalle","See details","Ver detalhes","Voir le détail","Details"],
"home.noNews":["Sin noticias nuevas","No new stories","Sem notícias novas","Pas de nouvelles","Keine neuen News"],
"more.money":["Tu dinero","Your money","Seu dinheiro","Votre argent","Dein Geld"],
"more.learn":["Entender el mercado","Understand the market","Entender o mercado","Comprendre le marché","Den Markt verstehen"],
"more.app":["La app","The app","O app","L’app","Die App"],
"more.portfolio":["Todo lo que tienes, repartido y con dividendos","Everything you own, split up, with dividends","Tudo o que você tem, dividido e com dividendos","Tout ce que vous avez, réparti, avec dividendes","Alles, was du besitzt, aufgeteilt und mit Dividenden"],
"more.sim":["Cuánto podrías tener en unos años","How much you could have in a few years","Quanto você poderia ter em alguns anos","Combien vous pourriez avoir dans quelques années","Wie viel du in ein paar Jahren haben könntest"],
"more.steps":["Tu lista para empezar","Your getting-started list","Sua lista para começar","Votre liste pour démarrer","Deine Start-Checkliste"],
"more.dates":["Resultados, festivos y anuncios","Earnings, holidays and announcements","Resultados, feriados e anúncios","Résultats, jours fériés, annonces","Zahlen, Feiertage, Termine"],
"more.analysis":["Lo importante de tus empresas, explicado","What matters in your companies, explained","O importante das suas empresas, explicado","L'essentiel de vos entreprises, expliqué","Das Wichtige zu deinen Unternehmen, erklärt"],
"more.searchS":["Encuentra y sigue empresas","Find and follow companies","Encontre e siga empresas","Trouvez et suivez des entreprises","Unternehmen finden und folgen"],
"more.learnS":["Lecciones cortas y el video de las 5 personas","Short lessons and the 5-people video","Lições curtas e o vídeo das 5 pessoas","Leçons courtes et la vidéo des 5 personnes","Kurze Lektionen und das 5-Personen-Video"],
"more.tour":["Ver el recorrido otra vez","Replay the tour","Ver o tour de novo","Revoir la visite","Rundgang wiederholen"],
"more.tourS":["Te muestra para qué sirve cada parte","Shows you what each part does","Mostra para que serve cada parte","Montre à quoi sert chaque partie","Zeigt, wofür jeder Teil da ist"],
"more.premium":["Sin anuncios y con alertas","No ads, with alerts","Sem anúncios e com alertas","Sans pub, avec alertes","Ohne Werbung, mit Alarmen"],
"more.settings":["Idioma, moneda, tema y cuenta","Language, currency, theme, account","Idioma, moeda, tema e conta","Langue, devise, thème, compte","Sprache, Währung, Design, Konto"],
"news.mine":["Mis empresas","My companies","Minhas empresas","Mes entreprises","Meine Firmen"],
"news.pick":["Elegir","Choose","Escolher","Choisir","Auswählen"],
"news.pickT":["¿De qué empresas quieres noticias?","Which companies do you want news about?","De quais empresas você quer notícias?","De quelles entreprises voulez-vous des actualités ?","Zu welchen Firmen möchtest du News?"],
"news.pickSub":["Las que tienes salen siempre. Marca las demás que quieras seguir.","The ones you own always show. Tick any others you want to follow.","As que você tem aparecem sempre. Marque as outras que quer seguir.","Celles que vous avez s’affichent toujours. Cochez les autres.","Deine eigenen erscheinen immer. Markiere weitere."],
"news.done":["Listo","Done","Pronto","Terminé","Fertig"],
"ver.title":["¿Es cierto? Compruébalo","Is it true? Check it","É verdade? Confira","Est-ce vrai ? Vérifiez","Stimmt das? Prüf es nach"],
"ver.tip":["Una noticia es más confiable si la cuentan varios medios serios. Si solo aparece en un sitio, desconfía.","A story is more reliable if several serious outlets report it. If only one site has it, be careful.","Uma notícia é mais confiável se vários veículos sérios a publicam. Se só um site tem, desconfie.","Une info est plus fiable si plusieurs médias sérieux la rapportent. Si un seul site l’a, méfiez-vous.","Eine Meldung ist glaubwürdiger, wenn mehrere seriöse Medien berichten. Steht sie nur auf einer Seite, Vorsicht."],
"ver.others":["La misma noticia en otros medios","The same story in other outlets","A mesma notícia em outros veículos","La même info dans d’autres médias","Dieselbe Meldung in anderen Medien"],
"ver.agency":["En agencias de noticias (Reuters, AP)","In news agencies (Reuters, AP)","Em agências (Reuters, AP)","Dans les agences (Reuters, AP)","Bei Nachrichtenagenturen (Reuters, AP)"],
"ver.company":["Lo que la empresa informó oficialmente","What the company officially reported","O que a empresa informou oficialmente","Ce que l’entreprise a publié officiellement","Was das Unternehmen offiziell meldete"],
"ver.price":["Cómo se movió su precio","How its price moved","Como o preço se moveu","Comment son cours a bougé","Wie sich der Kurs bewegte"]
});

/* Noticias de una empresa: en tu idioma o en inglés, las más nuevas primero */
const nDate=n=>n.d?Date.UTC(+n.d.slice(0,4),+n.d.slice(4,6)-1,+n.d.slice(6,8),+n.d.slice(9,11)||0,+n.d.slice(11,13)||0):0;
/* Idioma de cada titular: se muestra traducido al idioma de la app si el bot lo tradujo. */
const LCODE={Spanish:"es",English:"en",Portuguese:"pt",French:"fr",German:"de"};
const nSrc=n=>LCODE[n.l]||"";
/* Traducción del bot que salió rota: empieza con un signo suelto ("– ndices clave"), en minúscula cuando el original
   no, con el carácter de reemplazo, o deja palabras comunes del inglés sin traducir ("Face rate Decisión… Six Falls").
   En esos casos se muestra el titular original. */
const TR_EN=/\b(the|and|with|after|before|amid|over|face|faces|falls|rises|says|could|will|six|stocks|shares)\b/gi;
function trOk(o,x){if(!x||/\uFFFD/.test(x))return false;x=x.trim();o=String(o||"").trim();
  if(/^[^\p{L}\p{N}"'“¿¡(]/u.test(x)&&!/^[^\p{L}\p{N}]/u.test(o))return false;
  if(/^\p{Ll}/u.test(x)&&/^\p{Lu}/u.test(o))return false;
  if(LANG!=="en"){const m=(x.match(TR_EN)||[]).filter(w=>new RegExp("\\b"+w+"\\b","i").test(o));if(m.length>=2||m.some(w=>/^\p{Lu}/u.test(w)&&x.indexOf(w)>0))return false}
  return true}
const nTr=n=>nSrc(n)!==LANG&&trOk(n.t,n.tr?.[LANG]);
/* Quita la "firma" del medio al final del titular: "… – NewsRadio 740 KTRH – KTRH Noticias locales…" */
const cleanT=(tx,f)=>{if(!tx)return tx;const words=String(f||"").toLowerCase().split(/[.\-]/).filter(w=>w.length>=3&&!/^(www|com|net|org|news|html)$/.test(w));
  let parts=tx.split(/\s[–—|-]\s/);{const m=tx.match(/,\s*([^,]{2,30})$/);if(m&&words.some(w=>m[1].toLowerCase().includes(w)))return cleanT(tx.slice(0,m.index),f)}while(parts.length>1){const last=parts.at(-1).toLowerCase();const raw=parts.at(-1).trim().split(/\s+/);if(words.some(w=>last.includes(w))||raw.length<=4&&!/\d/.test(last)&&raw.every(x=>!/^\p{L}/u.test(x)||/^\p{Lu}/u.test(x))&&parts.slice(0,-1).join(" ").split(/\s+/).length>=6)parts.pop();else break}
  return parts.join(" – ")};
const nT=n=>cleanT(nTr(n)?n.tr[LANG]:n.t,n.f);
const nOk=n=>nSrc(n)===LANG||nTr(n)||nSrc(n)==="en";/* sin traducción buena (el bot descarta las rotas) se muestra el original en inglés */
function newsOf(s){return(NEWS.temas[s]||[]).map(n=>({...n,k:s})).filter(n=>/^https?:\/\//.test(n.u)&&nOk(n)).sort((a,b)=>nDate(b)-nDate(a))}
function ago(n){const ms=Date.now()-nDate(n),rt=new Intl.RelativeTimeFormat(loc(),{numeric:"auto",style:"short"});
  if(ms<36e5)return rt.format(-Math.max(1,Math.round(ms/6e4)),"minute");if(ms<864e5)return rt.format(-Math.round(ms/36e5),"hour");if(ms<7*864e5)return rt.format(-Math.round(ms/864e5),"day");
  return fT(nDate(n),{day:"numeric",month:"short"})}
function newsRow(n){return storyCard(n,false)}
function newsRowOld(n){const a=el("button",{class:"ni",type:"button"}),tx=el("div",{class:"ni-tx"});
  tx.append(el("span",{class:"tt"},nT(n)),el("span",{class:"mt"},`${n.f} · ${ago(n)}`+(nTr(n)?" · "+t("tr.short"):"")));
  const tag=n.k==="MERCADO"?"WALL ST":n.k==="MUNDO"?"ECON":lab(n.k);a.append(el("span",{class:"tg"},tag),tx,el("span",{class:"chev"},"›"));a.onclick=()=>newsSheet(n);return a}

/* "Comprobar": dónde ir a confirmar una noticia */
function verifyBox(n){const q=encodeURIComponent(n.t.replace(/\s+-\s+.*$/,"").slice(0,110)),hl={es:"es-419",en:"en-US",pt:"pt-BR",fr:"fr",de:"de"}[LANG];
  const k=n.k==="MERCADO"||n.k==="MUNDO"?null:n.k,b=el("div",{class:"verify"});b.append(el("h3",{},"✓ "+t("ver.title")),el("p",{class:"note"},t("ver.tip")));
  const L=[["ver.others",`https://news.google.com/search?q=${q}&hl=${hl}`,"Google News"],["ver.agency",`https://www.reuters.com/site-search/?query=${q}`,"Reuters"],["ver.agency",`https://apnews.com/search?q=${q}`,"AP"]];
  if(k&&!/USD$|^\^|=F$/.test(k))L.push(["ver.company",`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${encodeURIComponent(k)}&type=8-K&owner=include&count=20`,"SEC"]);
  const ul=el("div",{class:"ver-list"});L.forEach(([k2,u,src])=>{const a=el("a",{class:"ver-i",href:u,target:"_blank",rel:"noopener"});a.append(el("span",{},t(k2)),el("b",{},src+" ↗"));ul.append(a)});
  if(k&&D.precios[k]){const w=el("a",{class:"btn big-btn sm-from-news",href:"#what?"+encodeURIComponent(k)},t("sm.fromNews"));w.onclick=()=>document.querySelector(".sheet-wrap .ob.x")?.click();b.prepend(w)}
  if(k&&D.precios[k]){const a=el("a",{class:"ver-i",href:"#market?"+encodeURIComponent(k)});a.append(el("span",{},t("ver.price")),el("b",{},lab(k)+" ›"));a.onclick=()=>document.querySelector(".sheet-wrap .ob.x")?.click();ul.append(a)}
  b.append(ul);return b}

/* Fila de empresa (Inicio y Buscar) */
const ownQty=s=>holdings.filter(h=>h.s===s).reduce((a,h)=>a+h.q,0);
function coRow(s,o={}){const p=D.precios[s],r=el("div",{class:"co-row"+(o.own?" own":"")}),b=el("button",{class:"co-main",type:"button"});
  const tx=el("span",{class:"co-tx"});tx.append(el("b",{},nm(s)));
  if(o.headline){const n=newsOf(s)[0];tx.append(el("span",{class:"co-nw"},n?nT(n):t("home.noNews")))}else tx.append(el("span",{class:"note"},lab(s)+" · "+t("cat."+(INFO[s]?.[1]||"funds"))));
  const rt=el("span",{class:"co-rt"});
  if(o.own){const v=ownQty(s)*p.precio*fxNow();rt.append(el("b",{"data-roll":""},money(v)))}else rt.append(unitOf(s)==="USD"?el("b",{"data-live":s,"data-kind":"usd"},usd(p.precio)):el("b",{"data-live":s},fmtPx(s,p.precio)));
  const c=chg(p.cambio);c.dataset.live=s;c.dataset.kind="chg";rt.append(c);
  b.append(el("span",{class:"sym-tile co-tl tick "+(p.cambio>=0?"up":"dn")},lab(s).slice(0,4)),tx,rt);b.onclick=()=>location.hash="#market?"+encodeURIComponent(s);r.append(b);
  if(o.toggle){const f=el("button",{class:"co-fl"+(isWatched(s)?" on":""),type:"button","aria-label":t(isWatched(s)?"co.following":"co.follow")+" "+nm(s)},isWatched(s)?"✓":"＋");
    f.onclick=e=>{e.stopPropagation();toggleWatch(s);o.after?.()};r.append(f)}
  return r}

/* Página de una empresa: cabecera, lo tuyo, noticias, fechas, ¿y si…?, para comprobar */
function coRender(s){const p=D.precios[s],own=ownQty(s);
  $("coTile").textContent=lab(s).slice(0,4);$("coTile").className="sym-tile co-tile tick "+(p.cambio>=0?"up":"dn");
  $("coName").textContent=nm(s);$("coSub").textContent=lab(s)+" · "+t("cat."+(INFO[s]?.[1]||"funds"));
  const fb=$("coFollow");fb.className="btn sm co-follow"+(own||isWatched(s)?" on":"");fb.disabled=!!own;
  fb.textContent=own?"✓ "+t("co.inPort"):isWatched(s)?"✓ "+t("co.following"):"＋ "+t("co.follow");fb.onclick=()=>{toggleWatch(s);coRender(s)};
  {let sh=$("coShare");if(!sh){sh=el("button",{class:"btn sm",id:"coShare",type:"button"});fb.before(sh)}sh.textContent="➤ "+t("m.sendFriend");sh.onclick=()=>window.PyMsg?.share({t:"asset",s},{title:nm(s),url:location.origin+location.pathname+"#market?"+encodeURIComponent(s)})}
  {let fr=$("coFriends");if(!fr){fr=el("div",{class:"co-friends",id:"coFriends"});document.querySelector("#v-market .co-head")?.after(fr)}fr.innerHTML="";const tok=coRender.tok=(coRender.tok||0)+1;
    if(own){const b=el("button",{class:"co-fr-btn",type:"button"},"⚡ "+t("m.tellComm"));b.onclick=()=>PySocial.create(()=>{});fr.append(b)}
    if(typeof PySocial!=="undefined")PySocial.holders(s).then(ps=>{if(tok!==coRender.tok||!ps.length)return;const a=el("a",{class:"co-fr",href:"#u?"+encodeURIComponent(ps[0].usuario)}),st=el("span",{class:"co-fr-av"});
      ps.slice(0,3).forEach(p=>st.append(PySocial.ava(p,"sm")));a.append(st,el("span",{},ps.length===1?t("m.fr1",{n:ps[0].nombre||"@"+ps[0].usuario,s:lab(s)}):t(ps.length===2?"m.fr2":"m.frN",{n:ps[0].nombre||"@"+ps[0].usuario,k:ps.length-1,s:lab(s)})),el("span",{"aria-hidden":"true"},"›"));fr.prepend(a)}).catch(()=>{})}
  $("coBack").onclick=()=>{if(history.length>1&&coRender.from)history.back();else location.hash="#search"};
  $("coLeft")?.querySelectorAll("[data-moved]").forEach(x=>x.remove());const body=$("coBody");body.innerHTML="";
  // Lo que tienes
  if(own){const c=el("section",{class:"card pad co-yours"}),g=el("div",{class:"co-kpis"}),hs=holdings.filter(h=>h.s===s),v=own*p.precio;
    const k=(l,val,cls)=>{const d=el("div");d.append(el("span",{class:"lbl"},l),el("b",{class:cls||"","data-roll":""},val));g.append(d)};
    k(t("co.qty"),own.toLocaleString(loc(),{maximumFractionDigits:4}));k(t("co.value"),money(v*fxNow()));
    const known=hs.filter(h=>h.px),cost=known.reduce((a,h)=>a+h.q*h.px,0),vk=known.reduce((a,h)=>a+h.q,0)*p.precio;
    if(known.length){const G=gainLocal(known),gn=G.g;k(t("port.cost"),money(G.c));k(t("co.gain"),(gn>=0?"+":"−")+money(Math.abs(gn))+" · "+pctf(G.pc),gn>=0?"up":"dn")}/* misma cuenta que Cartera (en tu moneda) */
    c.append(el("h2",{class:"h3"},t("co.yours")),g);if(!known.length)c.append(el("p",{class:"note"},t("co.noCost")));
    const br=el("div",{class:"row hold-btns"});[["buy","＋ ","hold.buy"],["sell","− ","hold.sell"],["edit","✎ ","hold.edit"]].forEach(([m,ic,l])=>{const b=el("button",{class:"btn sm"+(m==="buy"?" pri":""),type:"button"},ic+t(l));b.onclick=()=>holdSheet(s,m);br.append(b)});
    c.append(br);body.append(c)}
  else{const c=el("section",{class:"card pad co-yours none"}),b=el("button",{class:"btn sm",type:"button"},"＋ "+t("co.haveIt"));b.onclick=()=>holdSheet(s,"buy");
    const w=el("button",{class:"btn sm",type:"button"},t("co.where")+" ↗");w.onclick=()=>openBrokers();const r=el("div",{class:"row"});r.append(b,w);c.append(el("p",{class:"small muted"},t("co.notOwn")),r);body.append(c)}
  // Noticias
  {const c=el("section",{class:"card co-news"}),ns=newsOf(s);c.append(el("h2",{class:"h3 pad-h"},t("co.news")));
    const br=brOf(s);if(br){const b=el("div",{class:"ai-brief in"});b.append(el("span",{class:"lbl"},"✦ "+t("news.ai")),el("p",{class:"small"},br));c.append(b)}
    if(ns.length){ns.slice(0,5).forEach(n=>c.append(newsRow(n)));if(ns.length>5){const a=el("a",{class:"more-link",href:"#news?"+encodeURIComponent(s)},t("co.newsAll",{s:nm(s)})+" ›");c.append(a)}}
    else c.append(el("p",{class:"note pad-h"},t("co.noNews")));body.append(c)}
  // Fechas de esta empresa
  {const w=nm(s).split(" ")[0].toLowerCase(),today=new Date(new Date().toDateString()),evs=EV.filter(e=>new Date(e.f+"T12:00")>=today&&(e.t.es+" "+e.t.en).toLowerCase().includes(w)).slice(0,3);
    if(evs.length){const c=el("section",{class:"card pad co-dates"});c.append(el("h2",{class:"h3"},t("co.dates")));
      evs.forEach(e=>{const n=Math.floor((new Date(e.f+"T12:00")-today)/864e5),b=el("button",{class:"ev-row",type:"button"});b.append(el("span",{class:"sym-tile"},"◷"),el("span",{class:"stack0"}));
        b.lastChild.append(el("b",{},e.t[LANG]),el("span",{class:"note"},fD(e.f,{day:"numeric",month:"long"})+" · "+inDays(n)));b.onclick=()=>eventSheet(e,n);c.append(b)});body.append(c)}}
  // ¿Y si hubieras invertido?
  {const c=el("section",{class:"card pad co-whatif"});body.append(c);
    const draw=()=>{c.innerHTML="";const {sr}=tmSerie(s),now=sr.at(-1)[1],amt=Number((100*fxNow()).toPrecision(1)),first=T(sr[0][0]);
      c.append(el("h2",{class:"h3"},t("co.whatIf")),el("p",{class:"note"},t("co.whatIfSub",{m:money(amt)})));const ul=el("div",{class:"wi-list"});
      [1,5,10,20].forEach(y=>{const d=END-y*365.25*864e5;if(d<first)return;const v=amt*now/valAt(sr,d),gn=(v/amt-1)*100,row=el("div",{class:"wi-r"});
        row.append(el("span",{},t("co.ago",{n:y,u:t(y===1?"co.yr1":"co.yrs")})),el("b",{"data-roll":""},money(v)),el("span",{class:"chg "+(gn>=0?"up":"dn")},pctf(gn)));ul.append(row)});
      if(!ul.children.length)return c.remove();c.append(ul,el("p",{class:"note"},t("co.whatIfNote")));
      const a=el("a",{class:"btn sm pri",href:"#what?"+encodeURIComponent(s)},t("sm.open")+" ›");c.append(a);rollIn(c);coBalance()};
    draw();if(!HIST)loadHist().then(h=>h&&VIEW==="market"&&sel===s&&draw())}
  // Para comprobar
  {const c=el("section",{class:"card pad co-links"});c.append(el("h2",{class:"h3"},t("co.check")));const L=el("div",{class:"links"});linksFor(s).forEach(([tx,u])=>L.append(el("a",{class:"pill",href:u,target:"_blank",rel:"noopener"},tx+" ↗")));c.append(L);body.append(c)}
  rollIn(body);coBalance()}
/* En computador: pasa las últimas tarjetas debajo del gráfico hasta que las dos columnas queden parejas. */
function coBalance(){const L=$("coLeft"),B=$("coBody");if(!L||!B)return;L.querySelectorAll("[data-moved]").forEach(x=>{x.removeAttribute("data-moved");B.append(x)});
  if(!matchMedia("(min-width:900px)").matches)return;const anchor=L.querySelector(".chartcard");
  for(let i=0;i<6;i++){const last=B.lastElementChild;if(!last||B.children.length<2)break;const h=last.offsetHeight+16;if(B.offsetHeight-h<L.offsetHeight+h*.3)break;
    last.dataset.moved="1";anchor.after(last)}}
addEventListener("resize",()=>{clearTimeout(coBalance.t);coBalance.t=setTimeout(()=>{if(VIEW==="market")coBalance()},200)});
addEventListener("hashchange",e=>{coRender.from=/#(home|search|news|portfolio)/.test(e.oldURL)});

/* Buscar: escribe un nombre o mira las listas; ＋ para seguir */
function rSearch(){const box=$("srBody"),q=$("sq").value.trim().toLowerCase();box.innerHTML="";const redo=()=>rSearch();
  if(!rSearch.init){rSearch.init=true;$("sq").addEventListener("input",redo)}
  /* Busca en todo el universo (S&P 500, Nasdaq-100, ETFs, Latinoamérica, cripto): mercado.js */
  if(q){const hits=PyMkt.buscar(q,41);
    const c=el("section",{class:"card co-list"});hits.slice(0,40).forEach(s=>c.append(coRow(s,{toggle:1,after:redo})));if(!hits.length)c.append(el("p",{class:"note pad-h"},t("srch.none",{n:PyMkt.total()})));if(hits.length>40)c.append(el("p",{class:"note pad-h"},t("srch.more")));box.append(c);return}
  box.append(el("p",{class:"note pad-h srch-hint"},t("srch.hint",{n:PyMkt.total()})));
  const sec=(title,syms)=>{const sy=syms.filter(s=>D.precios[s]);if(!sy.length)return;box.append(el("h3",{class:"sec-h"},title));const c=el("section",{class:"card co-list"});sy.forEach(s=>c.append(coRow(s,{toggle:1,after:redo})));box.append(c)};
  sec(t("srch.following"),watch);PRESETS.filter(p=>p.id!=="mine").forEach(p=>sec(t(p.k),p.syms()));rollIn(box)}

/* Inicio: tus inversiones y lo que sigues, cada una con su último titular */
function homeCompanies(){const f=document.createDocumentFragment(),own=ownSyms(),w=watch.filter(s=>D.precios[s]&&!own.includes(s));
  if(own.length||cash.length){const c=el("section",{class:"card co-list a-list",id:"homeOwn"}),h=el("div",{class:"co-h"});h.append(el("h3",{},t("home.own")));c.append(h);
    own.sort((a,b)=>ownQty(b)*D.precios[b].precio-ownQty(a)*D.precios[a].precio).forEach(s=>c.append(coRow(s,{own:1})));
    if(cash.length){const tot=cash.reduce((a,x)=>a+cashUSD(x),0),r=el("a",{class:"co-row cash-row",href:"#portfolio"}),m=el("span",{class:"co-main"});
      const tx=el("span",{class:"co-tx"});tx.append(el("b",{},t("home.cash")),el("span",{class:"note"},cash.map(x=>x.acct||x.name).join(" · ")));
      m.append(el("span",{class:"sym-tile co-tl"},"$"),tx,el("span",{class:"co-rt"},money(tot*fxNow())));r.append(m);c.append(r)}
    f.append(c)}
  if(w.length){const c=el("section",{class:"card co-list a-list",id:"homeWatch"}),h=el("div",{class:"co-h"});h.append(el("h3",{},t("home.watch")));c.append(h);
    w.forEach(s=>c.append(coRow(s,{})));f.append(c)}
  const r=el("div",{class:"row home-actions"}),a=el("a",{class:"btn",href:"#search",id:"homeAdd"},"＋ "+t("home.addMore")),b=el("button",{class:"btn",type:"button"},"＋ "+t("co.log"));b.onclick=()=>PyImport.open("menu");r.append(b,a);f.append(r);
  return f}

/* Noticias: elegir de qué empresas */
function pickCompanies(after){sheet((s,close)=>{s.append(el("h2",{},t("news.pickT")),el("p",{class:"note"},t("news.pickSub")));const own=ownSyms(),box=el("div",{class:"pick-grid"});
  [...new Set([...watch,...ALL])].filter(x=>NEWS.temas[x]?.length&&D.precios[x]).forEach(x=>{const b=el("button",{type:"button",class:"pick"+(own.includes(x)||isWatched(x)?" on":""),"aria-pressed":String(own.includes(x)||isWatched(x))});
    b.append(el("b",{},lab(x)),el("span",{},nm(x)));if(own.includes(x))b.disabled=true;b.onclick=()=>{const on=!isWatched(x);watch=watch.filter(y=>y!==x);if(on)watch.push(x);store.set("watch",watch);b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))};box.append(b)});
  const ok=el("button",{class:"btn pri big-btn",type:"button"},t("news.done"));ok.onclick=()=>{close();after?.()};s.append(box,ok)})}
/* Los resúmenes escritos a mano solo se muestran si tienen 3 días o menos: uno viejo confunde más de lo que ayuda */
const brOf=s=>{const d=BR?.fecha_iso;if(!d||(Date.now()-T(d))/864e5>3)return null;return BR.activos?.[s]?.[LANG]||null};
Object.assign(TXT,{
"wel.pick":["¿Qué empresas te interesan?","Which companies interest you?","Quais empresas te interessam?","Quelles entreprises vous intéressent ?","Welche Unternehmen interessieren dich?"],
"wel.pickSub":["Seed junta en un solo lugar tu dinero invertido, sus noticias y sus fechas, y te lo explica fácil. No compra ni vende por ti. Elige empresas para ver su precio y sus noticias en Inicio; puedes cambiarlas cuando quieras.","Seed puts your invested money, its news and key dates in one place, and explains it simply. It doesn’t buy or sell for you. Pick companies to see their price and news on Home; you can change them anytime.","O Seed junta num só lugar seu dinheiro investido, as notícias e as datas, e explica de um jeito fácil. Não compra nem vende por você. Escolha empresas para ver preço e notícias no Início; pode mudar quando quiser.","Seed réunit au même endroit votre argent investi, ses actualités et ses dates, et vous l’explique simplement. Il n’achète ni ne vend pour vous. Choisissez des entreprises pour voir leur cours et leurs actualités sur l’accueil ; modifiable à tout moment.","Seed bündelt dein angelegtes Geld, News und wichtige Termine an einem Ort und erklärt alles einfach. Es kauft und verkauft nichts für dich. Wähle Unternehmen, um Kurs und News auf Start zu sehen; jederzeit änderbar."],
"wel.startLearn":["Seguir","Continue","Continuar","Continuer","Weiter"],
"wel.vidSub":["Un minuto. Cinco amigos, veinte años y una lección que vale oro.","One minute. Five friends, twenty years and a golden lesson.","Um minuto. Cinco amigos, vinte anos e uma lição de ouro.","Une minute. Cinq amis, vingt ans et une leçon en or.","Eine Minute. Fünf Freunde, zwanzig Jahre und eine goldene Lektion."],
"vid.card":["Cinco amigos, veinte años","Five friends, twenty years","Cinco amigos, vinte anos","Cinq amis, vingt ans","Fünf Freunde, zwanzig Jahre"],
"vid.cardSub":["El mismo dinero, cinco formas de invertirlo. ¿Quién gana? Video de 1 minuto.","Same money, five ways to invest it. Who wins? 1-minute video.","O mesmo dinheiro, cinco jeitos de investir. Quem ganha? Vídeo de 1 minuto.","Le même argent, cinq façons de l’investir. Qui gagne ? Vidéo d’une minute.","Dasselbe Geld, fünf Wege es anzulegen. Wer gewinnt? 1-Minuten-Video."]
});
const inDays=n=>new Intl.RelativeTimeFormat(loc(),{numeric:"auto"}).format(Math.max(0,n),"day");
Object.assign(TXT,{
"imp.total":["Detecté {v} en total.","I found {v} in total.","Detectei {v} no total.","J’ai détecté {v} au total.","Erkannt: {v} insgesamt."],
"imp.totalHint":["Si tu app dice otra cifra, falta algo: agrégalo con «＋ Agregar fila».","If your app shows a different amount, something is missing: add it with “＋ Add row”.","Se o seu app mostra outro valor, falta algo: adicione com “＋ Adicionar linha”.","Si votre app affiche un autre montant, il manque quelque chose : ajoutez-le avec « ＋ Ajouter une ligne ».","Zeigt deine App einen anderen Betrag, fehlt etwas: mit „＋ Zeile hinzufügen“ ergänzen."]
});

Object.assign(TXT,{
"tr.short":["traducida","translated","traduzida","traduit","übersetzt"],
"tr.note":["Traducción automática · ver el título original","Machine translation · see original headline","Tradução automática · ver o título original","Traduction automatique · voir le titre original","Maschinelle Übersetzung · Originaltitel anzeigen"]
});
