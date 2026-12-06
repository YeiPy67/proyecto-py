/* Proyecto Py — recorrido guiado. La primera vez que entras a cada pestaña: fondo borroso, un hueco sobre
   el botón del que se habla, una flechita y un texto corto. 2 a 4 pasos por pestaña, nunca todo de una vez. */
"use strict";
Object.assign(TXT,{
"tour.next":["Siguiente","Next","Próximo","Suivant","Weiter"],
"tour.skip":["Saltar","Skip","Pular","Passer","Überspringen"],
"tour.ok":["Entendido","Got it","Entendi","Compris","Verstanden"],
"tour.h1":["Esto es todo tu dinero: lo invertido y lo que tienes guardado. Tócalo para ver el detalle.","This is all your money: invested and saved. Tap it for details.","Este é todo o seu dinheiro: investido e guardado. Toque para ver detalhes.","Voici tout votre argent : investi et épargné. Touchez pour le détail.","Das ist Ihr ganzes Geld: angelegt und gespart. Antippen für Details."],
"tour.h2":["Cada fila es una empresa que tienes o sigues, con su última noticia. Tócala para ver su precio y sus noticias.","Each row is a company you own or follow, with its latest headline. Tap it for its price and news.","Cada linha é uma empresa que você tem ou segue, com a última notícia. Toque para ver preço e notícias.","Chaque ligne est une entreprise que vous avez ou suivez, avec son dernier titre. Touchez pour son cours et ses actualités.","Jede Zeile ist ein Unternehmen, das Sie besitzen oder dem Sie folgen, mit der neuesten Schlagzeile. Antippen für Kurs und News."],
"tour.h3":["Aquí están las noticias, solo de tus empresas.","Here’s the news — only about your companies.","Aqui estão as notícias, só das suas empresas.","Ici, les actualités — seulement de vos entreprises.","Hier sind die News – nur zu Ihren Firmen."],
"tour.h4":["¿Una palabra que no entiendes? Aquí quedan las que ya salieron, explicadas en simple.","A word you don’t get? The ones you’ve seen are here, explained simply.","Uma palavra que você não entende? As que já apareceram ficam aqui, explicadas.","Un mot incompris ? Ceux déjà vus sont ici, expliqués simplement.","Ein Wort unklar? Die bisher gesehenen stehen hier, einfach erklärt."],
"tour.n1":["Elige de qué empresa ver noticias. «Mis empresas» las junta todas.","Pick which company’s news to see. “My companies” mixes them all.","Escolha de qual empresa ver notícias. “Minhas empresas” junta todas.","Choisissez l’entreprise. « Mes entreprises » les réunit toutes.","Wählen Sie die Firma. „Meine Firmen“ zeigt alle zusammen."],
"tour.n2":["Aquí decides qué empresas seguir.","Choose which companies to follow here.","Aqui você decide quais empresas seguir.","Choisissez ici les entreprises à suivre.","Hier wählen Sie, welchen Firmen Sie folgen."],
"tour.n3":["Toca una noticia para leerla y ver cómo comprobar si es cierta.","Tap a story to read it and see how to check if it’s true.","Toque numa notícia para ler e ver como conferir se é verdade.","Touchez une actualité pour la lire et vérifier si elle est vraie.","Tippen Sie auf eine Meldung, um sie zu lesen und zu prüfen."],
"tour.c1":["Cambia el periodo del gráfico: una semana, un año, cinco años…","Change the chart period: a week, a year, five years…","Mude o período do gráfico: uma semana, um ano, cinco anos…","Changez la période : une semaine, un an, cinq ans…","Zeitraum ändern: eine Woche, ein Jahr, fünf Jahre …"],
"tour.c2":["Síguela para tener sus noticias en Inicio y en Noticias.","Follow it to get its news on Home and in News.","Siga para ver as notícias dela no Início e em Notícias.","Suivez-la pour voir ses actualités sur l’accueil.","Folgen Sie, um die News auf Start und unter News zu sehen."],
"tour.c3":["Sus noticias. Más abajo: tus números, sus fechas y «¿y si hubieras invertido?».","Its news. Further down: your numbers, its dates and “what if you had invested?”.","As notícias. Mais abaixo: seus números, as datas e “e se você tivesse investido?”.","Ses actualités. Plus bas : vos chiffres, ses dates et « et si vous aviez investi ? ».","Die News. Weiter unten: Ihre Zahlen, Termine und „Was wäre, wenn …?“."],
"tour.s1":["Escribe el nombre de una empresa.","Type a company name.","Digite o nome de uma empresa.","Tapez le nom d’une entreprise.","Geben Sie einen Firmennamen ein."],
"tour.s2":["Con ＋ la sigues; con ✓ ya la estás siguiendo.","＋ follows it; ✓ means you already do.","Com ＋ você segue; com ✓ já está seguindo.","＋ pour suivre ; ✓ : déjà suivie.","＋ folgt; ✓ heißt, Sie folgen schon."],
"tour.w1":["Elige la empresa. Abajo pones cuánto dinero y en cuánto tiempo.","Pick the company. Below, set the amount and time.","Escolha a empresa. Abaixo, o valor e o prazo.","Choisissez l’entreprise. En dessous : montant et durée.","Unternehmen wählen. Darunter Betrag und Zeitraum."],
"tour.w2":["Tres resultados posibles según cómo se movió en el pasado: si va mal, lo común y si va bien. No es una predicción.","Three possible outcomes based on how it moved in the past: bad, typical, good. Not a prediction.","Três resultados possíveis conforme o passado: ruim, comum e bom. Não é previsão.","Trois résultats possibles selon le passé : mauvais, courant, bon. Pas une prévision.","Drei mögliche Ergebnisse nach der Vergangenheit: schlecht, üblich, gut. Keine Prognose."],
"tour.w3":["Prueba tú: si sube o baja tanto, ¿cómo quedaría tu dinero?","Try it: if it rose or fell this much, where would your money be?","Teste: se subir ou cair tanto, como ficaria seu dinheiro?","Essayez : si ça montait ou baissait autant, que deviendrait votre argent ?","Probieren Sie: Wenn es so stark steigt oder fällt, wo stünde Ihr Geld?"],
"tour.w4":["Noticias de esa empresa. Toca «Simular» para ver qué pasaría si pesara como una semana muy buena o muy mala.","News about it. Tap “Simulate” to see what would happen if it weighed like a very good or very bad week.","Notícias dela. Toque em “Simular” para ver o efeito de uma semana muito boa ou muito ruim.","Ses actualités. Touchez « Simuler » pour l’effet d’une très bonne ou très mauvaise semaine.","News dazu. „Simulieren“ zeigt die Wirkung einer sehr guten oder sehr schlechten Woche."],
"tour.m1":["Lo demás está aquí, en tres grupos: tu dinero, entender el mercado y la app.","Everything else is here, in three groups: your money, the market, and the app.","O resto está aqui, em três grupos: seu dinheiro, o mercado e o app.","Le reste est ici, en trois groupes : votre argent, le marché, l’app.","Alles Weitere hier, in drei Gruppen: Ihr Geld, der Markt, die App."]
});

const PyTour=(()=>{
  const M=(m,d)=>matchMedia("(min-width:900px)").matches?d:m;
  const STEPS={
    home:[["#homeMoney","tour.h1"],["#homeOwn .co-row,#homeWatch .co-row","tour.h2"],[()=>M('#tabs a[data-v="news"]','#sidenav a[data-v="news"]'),"tour.h3"],[".glos-btn:not([hidden])","tour.h4"]],
    news:[["#ntabs","tour.n1"],["#newsPick","tour.n2"],["#newsList .ni","tour.n3"]],
    market:[["#rangeSeg","tour.c1"],["#coFollow","tour.c2"],["#coBody .co-news","tour.c3"]],
    search:[[".srch","tour.s1"],["#srBody .co-fl","tour.s2"]],
    what:[[".sm-chips","tour.w1"],[".sm-tiles","tour.w2"],[".sm-slide .sm-rt","tour.w3"],[".sm-news .sm-n","tour.w4"]],
    more:[["#moreGrid","tour.m1"]]};
  const done=()=>store.get("tourDone",{});
  let o=null,steps=[],i=0,view="",retry=0;
  const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
  const find=sel=>{const q=typeof sel==="function"?sel():sel;return[...document.querySelectorAll(q)].find(vis)};
  const blocked=()=>[...document.querySelectorAll(".wel,#onb,.sheet-wrap,#inter,.vid-full,#consent,#acctWall,#impModal")].some(e=>vis(e)&&!e.hidden);
  function maybe(v){clearTimeout(retry);if(o||done()[v]||!STEPS[v])return;const Q=new URLSearchParams(location.search);if(Q.has("shot")&&!Q.has("tour"))return;
    retry=setTimeout(()=>{if(VIEW!==v)return;if(blocked())return maybe(v);start(v)},Q.has("shot")?50:700)}
  function start(v){view=v;steps=STEPS[v].map(([s,k])=>({e:find(s),k})).filter(x=>x.e);if(!steps.length)return;i=0;
    o=el("div",{class:"tour",role:"dialog","aria-modal":"true"});
    o.innerHTML='<div class="tour-blur"></div><div class="tour-ring"></div><div class="tour-pop"><i class="tour-arr"></i><p class="tour-tx"></p><div class="tour-ft"><span class="tour-n"></span><button type="button" class="btn sm tour-skip"></button><button type="button" class="btn sm pri tour-next"></button></div></div>';
    document.body.append(o);o.querySelector(".tour-skip").onclick=e=>{e.stopPropagation();end()};o.querySelector(".tour-next").onclick=e=>{e.stopPropagation();next()};
    o.addEventListener("click",next);addEventListener("keydown",key);addEventListener("resize",place);addEventListener("scroll",place,{passive:true});
    show();requestAnimationFrame(()=>o.classList.add("on"))}
  const key=e=>{if(e.key==="Escape")end();else if(e.key==="Enter"||e.key==="ArrowRight"){e.preventDefault();next()}};
  function show(){const s=steps[i];s.e.scrollIntoView({block:"center",behavior:"instant"});
    o.querySelector(".tour-tx").textContent=t(s.k);o.querySelector(".tour-n").textContent=steps.length>1?`${i+1}/${steps.length}`:"";
    const last=i===steps.length-1;o.querySelector(".tour-next").textContent=t(last?"tour.ok":"tour.next");const sk=o.querySelector(".tour-skip");sk.textContent=t("tour.skip");sk.hidden=last;
    const p=o.querySelector(".tour-pop");p.classList.remove("in");void p.offsetWidth;p.classList.add("in");place();[250,600].forEach(ms=>setTimeout(place,ms));setTimeout(()=>o?.querySelector(".tour-next").focus(),50)}
  function place(){if(!o)return;const s=steps[i],r=s.e.getBoundingClientRect(),W=innerWidth,H=innerHeight,pd=8;
    const x=Math.max(4,r.left-pd),y=Math.max(4,r.top-pd),w=Math.min(W-8,r.width+pd*2),h=Math.min(H-8,r.height+pd*2),rad=Math.min(18,h/2);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z M${x+rad} ${y}H${x+w-rad}A${rad} ${rad} 0 0 1 ${x+w} ${y+rad}V${y+h-rad}A${rad} ${rad} 0 0 1 ${x+w-rad} ${y+h}H${x+rad}A${rad} ${rad} 0 0 1 ${x} ${y+h-rad}V${y+rad}A${rad} ${rad} 0 0 1 ${x+rad} ${y}Z"/></svg>`;
    const b=o.querySelector(".tour-blur"),u=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;b.style.maskImage=b.style.webkitMaskImage=u;
    Object.assign(o.querySelector(".tour-ring").style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px",borderRadius:rad+"px"});
    const p=o.querySelector(".tour-pop"),pw=Math.min(340,W-24);p.style.width=pw+"px";const ph=p.offsetHeight,below=y+h+14+ph<H-8||y<ph+24;
    const px=Math.min(W-pw-12,Math.max(12,x+w/2-pw/2));p.style.left=px+"px";p.style.top=(below?y+h+14:y-ph-14)+"px";p.classList.toggle("up",!below);
    o.querySelector(".tour-arr").style.left=Math.min(pw-22,Math.max(14,x+w/2-px-8))+"px"}
  function next(){if(!o)return;if(i<steps.length-1){i++;show()}else end()}
  function end(){if(!o)return;PyMedir.ev("recorrido",view+" "+(i+1)+"/"+steps.length);const d=done();d[view]=true;store.set("tourDone",d);const x=o;o=null;x.classList.remove("on");setTimeout(()=>x.remove(),300);
    removeEventListener("keydown",key);removeEventListener("resize",place);removeEventListener("scroll",place)}
  function reset(){store.del("tourDone");if(VIEW==="home")maybe("home")}
  return{maybe,reset,start}})();
window.PyTour=PyTour; /* visible como window.PyTour para los demás módulos */
