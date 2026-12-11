"use strict";
/* Seed — pantalla #premium y tarjeta de avisos del Inicio.
   Reglas: solo se promete lo que el código hace hoy (ver .agents/product-marketing.md). Los precios salen de
   PRICES en app.js (fillPrices). Todavía no hay pasarela: el botón abre «Avísame cuando abra» y deja un evento
   anónimo (premium_cta) para medir interés. Nada de testimonios, cifras de usuarios ni urgencia falsa. */
const PyPremium=(()=>{
  const E=(tag,at,...k)=>{const x=el(tag,at||{});k.forEach(y=>{if(y!=null&&y!=="")x.append(y)});return x};

  /* Lo que Premium abriría con la cartera de esta persona (números reales, nada inventado) */
  function personal(){const out=[];if(!holdings.length)return out;
    try{const n=window.PyInforme?.nHall?.()||0;if(n>1)out.push({k:"pm.p.inf",v:{n},go:"#informe"})}catch(e){}
    try{const n=typeof anInsights==="function"?Math.min(4,anInsights().length):0;/* igual que la tarjeta del Inicio */if(n>1)out.push({k:"pm.p.an",v:{n},go:"#home"})}catch(e){}
    try{const c=window.PySemana?.calc?.();if(c&&isFinite(c.pct))out.push({k:"pm.p.sem",v:{x:pctf(c.pct)},go:"#semana",cls:c.pct>=0?"up":"dn"})}catch(e){}
    try{const n=ownSyms().length;if(n)out.push({k:n===1?"pm.p.al1":"pm.p.al",v:{n}})}catch(e){}
    return out}

  const FILAS=[["pm.r.money",1,1],["pm.r.news",1,1],["pm.r.daily",1,1],["pm.r.sim",1,1],
    ["pm.r.inf","pm.v.inf0","pm.v.inf1"],["pm.r.an","pm.v.an0","pm.v.an1"],["pm.r.sem","pm.v.sem0","pm.v.sem1"],
    ["pm.r.ia","pm.v.ia0","pm.v.ia1"],["pm.r.alert",0,1],["pm.r.cmp",0,1],["pm.r.ads","pm.v.ads0","pm.v.ads1"]];
  function celda(v,tag){const c=E(tag||"td",{});if(v===1)c.append(E("span",{class:"pm-ok","aria-label":t("pm.yes")},"✓"));else if(v===0)c.append(E("span",{class:"pm-no","aria-label":t("pm.no")},"—"));else c.textContent=t(v);return c}
  function tabla(){const tb=E("table",{class:"pm-cmp"}),th=E("thead",{}),hr=E("tr",{});
    hr.append(E("th",{scope:"col"},E("span",{class:"sr-only"},t("pm.what"))),E("th",{scope:"col"},t("pr.free")),E("th",{scope:"col",class:"pm-pcol"},"Premium"));th.append(hr);tb.append(th);
    const bd=E("tbody",{});FILAS.forEach(([k,a,b])=>{const r=E("tr",{});r.append(E("th",{scope:"row"},t(k)),celda(a),celda(b));r.lastChild.classList.add("pm-pcol");bd.append(r)});tb.append(bd);return tb}

  function plan(id,lbl,hi){const c=E("div",{class:"pm-plan"+(hi?" hi":"")});
    const b=E("button",{class:"btn "+(hi?"pri":""),type:"button","data-plan":id,"aria-haspopup":"dialog"},t("pm.cta"));b.onclick=()=>avisame(id);
    c.append(E("span",{class:"lbl"},t(lbl)),E("div",{class:"price",id:id==="m"?"prM":"prY"}),b);return c}

  function page(){const box=$("prBody");if(!box)return;box.innerHTML="";
    const hero=E("div",{class:"card pr-hero pm-hero"});
    hero.append(E("span",{class:"pm-eye"},"Seed Premium"),E("h1",{},t("pm.h1")),E("p",{},t("pm.sub")));box.append(hero);

    if(premium){const s=E("section",{class:"card pad pm-on"});s.append(E("h2",{class:"h3"},"★ "+t("pr.active")),E("p",{class:"note"},t("pm.onS")));
      const r=E("div",{class:"pm-links"});[["#informe","inf.title"],["#semana","sem.title"],["#analysis","an.title"]].forEach(([h,k])=>r.append(E("a",{class:"btn sm",href:h},t(k)+" ›")));s.append(r);box.append(s)}
    else{const P=personal(),s=E("section",{class:"card pad pm-you"});
      if(P.length){s.append(E("h2",{class:"h3"},t("pm.youT")));const ul=E("ul",{class:"pm-ylist"});
        P.forEach(p=>{const li=E("li",{}),tx=t(p.k,p.v);
          if(p.v.x){const i=tx.indexOf(p.v.x);li.append(tx.slice(0,i),E("b",{class:"num "+(p.cls||"")},p.v.x),tx.slice(i+p.v.x.length))}
          else if(p.v.n!=null){const n=String(p.v.n),i=tx.indexOf(n);li.append(tx.slice(0,i),E("b",{class:"num"},n),tx.slice(i+n.length))}else li.append(tx);
          ul.append(li)});
        s.append(ul,E("p",{class:"note"},t("pm.youN")))}
      else{s.append(E("h2",{class:"h3"},t("pm.emptyT")),E("p",{class:"note"},t("pm.emptyS")),E("a",{class:"btn sm",href:"#portfolio"},t("home.addMore")))}
      box.append(s)}

    {const s=E("section",{class:"card pad pm-tab"});s.append(E("h2",{class:"h3"},t("pm.cmpT")),tabla());box.append(s)}

    if(!premium){const s=E("section",{class:"card pad pm-plans"});s.append(E("h2",{class:"h3"},t("pm.planT")));
      const g=E("div",{class:"pm-pgrid"});g.append(plan("m","pr.monthly",false),plan("y","pr.yearly",true));
      s.append(g,E("p",{class:"note pm-pay"},t("pm.payNote")),E("a",{class:"pm-free",href:"#home"},t("pm.keepFree")));box.append(s)}

    {const s=E("section",{class:"card pad pm-faq"});s.append(E("h2",{class:"h3"},t("pm.faqT")));
      ["buy","free","broker","pay","pred"].forEach(k=>{const d=E("details",{});d.append(E("summary",{},t("pm.q."+k)),E("p",{},t("pm.a."+k)));s.append(d)});box.append(s)}

    {const s=E("section",{class:"card pad pr-soc"});s.append(E("h2",{class:"h3"},t("s2.prSocT")));const ul=E("ul",{class:"feat"});["s2.prS1","s2.prS2","s2.prS3","s2.prS4","s2.prS5"].forEach(k=>ul.append(E("li",{},t(k))));s.append(ul);box.append(s)}
    box.append(E("p",{class:"note center pm-disc"},t("pm.disc")))}

  /* «Quiero Premium» todavía no cobra: en vez de un «Pronto» sin salida, se ofrece «Avísame cuando abra».
     Se guarda en este dispositivo (py.premAviso, viaja con la cuenta si la hay) y, con sesión, en la tabla
     premium_interes (supabase/premium-interes.sql). Si la tabla aún no existe, queda lo local y el evento anónimo. */
  const aviso=()=>store.get("premAviso",null);
  async function nube(on,plan){const c=window.PyCuenta?.cliente?.();if(!c?.sb||!c?.user)return false;
    try{const q=c.sb.from("premium_interes");const {error}=on?await q.upsert({user_id:c.user.id,plan,idioma:LANG,moneda:CUR}):await q.delete().eq("user_id",c.user.id);return !error}catch(e){return false}}
  /* Sin cuenta (prueba de usabilidad 2, Lucas): antes el interés quedaba solo en el dispositivo y Seed no se enteraba.
     Ahora: 1) se cuenta un evento anónimo «premium_avisame» (PyMedir.contar: sin id, sin correo, sin montos);
     2) se ofrece crear la cuenta para el aviso o, si no quiere cuenta, dejar SOLO un correo, opcional y con casilla de
     consentimiento explícito (tabla premium_interes_correo, supabase/premium-interes.sql: anónimos solo pueden insertar). */
  async function correoNube(correo,plan){const C=window.PY_CONFIG||{};if(!C.supabaseUrl)return false;
    try{const r=await fetch(C.supabaseUrl+"/rest/v1/premium_interes_correo",{method:"POST",headers:{apikey:C.supabaseKey,Authorization:"Bearer "+C.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},
      body:JSON.stringify({correo,plan,idioma:LANG,moneda:CUR,acepta:true})});return r.ok||r.status===409}catch(e){return false}}
  const contar=(d)=>{try{(PyMedir.contar||PyMedir.ev)("premium_avisame",d)}catch(e){}};
  const hoy=()=>new Date().toISOString().slice(0,10);
  function avisame(plan){sheet((S,close)=>{S.classList.add("pm-av");const s=E("div",{class:"stack pm-av-in","aria-live":"polite"});S.append(s);
    const cuenta=!!window.PyCuenta?.hay?.(),puede=!!window.PyCuenta?.ready?.();
    const pinta=()=>{s.innerHTML="";const ya=aviso();
      s.append(E("h2",{},t(ya?"pm.avOkT":"pm.avT")));if(!ya)s.append(E("p",{},t("pm.avP")));
      if(ya){s.append(E("p",{class:"note",role:"status"},t(cuenta?"pm.avOkCta":ya.correo?"pm.avOkMail":"pm.avOkLoc")));
        const r=E("div",{class:"row pm-av-acts"}),ok=E("button",{class:"btn pri",type:"button"},t("ad.close")),no=E("button",{class:"btn ghost",type:"button"},t("pm.avNo"));
        ok.onclick=close;no.onclick=async()=>{store.del("premAviso");nube(false);try{PyMedir.ev("premium_avisame","no")}catch(e){}pinta()};r.append(ok,no);s.append(r);setTimeout(()=>ok.focus(),60)}
      else if(cuenta||!puede){const r=E("div",{class:"row pm-av-acts"}),go=E("button",{class:"btn pri",type:"button"},t("pm.avBtn")),no=E("button",{class:"btn ghost",type:"button"},t("pm.avLater"));
        go.onclick=async()=>{go.disabled=true;store.set("premAviso",{plan,fecha:hoy()});if(cuenta)try{PyMedir.ev("premium_avisame",plan)}catch(e){}else contar(plan+" local");await nube(true,plan);pinta()};
        no.onclick=close;r.append(go,no);s.append(r,E("p",{class:"note"},t(cuenta?"pm.avCta":"pm.avLoc")))}
      else{/* Sin cuenta: la cuenta es la vía principal; el correo suelto es opcional y va plegado */
        const r=E("div",{class:"row pm-av-acts"}),go=E("button",{class:"btn pri",type:"button"},t("pm.avAcc")),loc=E("button",{class:"btn ghost",type:"button"},t("pm.avLocBtn"));
        go.onclick=()=>{store.set("premAviso",{plan,fecha:hoy()});contar(plan+" cuenta");close();setTimeout(()=>window.PyCuenta?.muro(true),260)};
        loc.onclick=()=>{store.set("premAviso",{plan,fecha:hoy()});contar(plan+" local");pinta()};
        r.append(go);s.append(r,E("p",{class:"note"},t("pm.avAccS")));
        const d=E("details",{class:"pm-av-mail"}),f=E("form",{class:"stack pm-av-form",novalidate:""});d.append(E("summary",{},t("pm.avMailT")),f);
        const em=E("input",{type:"email",name:"email",id:"pmAvMail",autocomplete:"email",spellcheck:"false",autocapitalize:"off",placeholder:"nombre@correo.com"}),
          ck=E("input",{type:"checkbox",id:"pmAvOk"}),msg=E("p",{class:"small pm-av-msg",role:"alert"}),send=E("button",{class:"btn",type:"submit"},t("pm.avMailBtn"));
        const lab=E("label",{for:"pmAvMail",class:"small"},t("acc.email")),ok=E("label",{class:"pv-row pm-av-ok",for:"pmAvOk"});ok.append(ck,E("span",{class:"small"},t("pm.avMailOk")));
        f.append(lab,em,ok,send,msg);
        f.onsubmit=async e=>{e.preventDefault();const v=em.value.trim();msg.textContent="";
          if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)||v.length>254){msg.textContent=t("acc.badMail");em.focus();return}
          if(!ck.checked){msg.textContent=t("pm.avMailNeed");ck.focus();return}
          send.disabled=true;const okN=await correoNube(v,plan);send.disabled=false;
          if(!okN){msg.textContent=t("pm.avMailErr");return}
          store.set("premAviso",{plan,fecha:hoy(),correo:true});contar(plan+" correo");pinta()};
        s.append(d,E("div",{class:"row pm-av-acts"},loc),E("p",{class:"note"},t("pm.avCount")))}};
    pinta()})}
  /* Quien pidió el aviso sin cuenta y luego la crea: se anota también en la tabla de su cuenta */
  function alEntrar(){const a=aviso();if(!a||a.nube||!window.PyCuenta?.hay?.())return;nube(true,a.plan).then(ok=>{if(ok)store.set("premAviso",Object.assign({},a,{nube:true}))})}
  setTimeout(alEntrar,4000);addEventListener("hashchange",()=>{if(typeof VIEW!=="undefined"&&VIEW==="premium")alEntrar()});

  /* Interés en pagar (anónimo, sin datos personales): se mide aunque todavía no haya pasarela */
  document.addEventListener("click",e=>{const b=e.target.closest?.("[data-plan]");if(b)try{PyMedir.ev("premium_cta",b.dataset.plan)}catch(x){}},true);

  /* ---------- Retención: invitación a los avisos diarios (gratis) en el Inicio ----------
     Solo desde la 2.ª visita, con algo anotado, si el navegador puede, sin avisos activos y sin cuenta de invitado.
     "Ahora no" la esconde 21 días; al activarla desaparece. */
  function avisosHome(){try{if(IS_SHOT&&!new URLSearchParams(location.search).has("avisos"))return null;
      if(!holdings.length||window.PyInvitado?.es()||!window.PyAvisos?.soporta?.()||PyAvisos.activo())return null;
      if(!IS_SHOT&&(store.get("visits",0)<2||Date.now()<store.get("pmAvisoNo",0)))return null}catch(e){return null}
    const c=E("section",{class:"card pad pm-push a-side",id:"homePush"}),r=E("div",{class:"pm-pacts"});
    const si=E("button",{class:"btn pri sm",type:"button"},t("pm.pushOn")),no=E("button",{class:"btn sm ghost",type:"button"},t("pm.pushNo"));
    si.onclick=async()=>{si.disabled=true;const res=await PyAvisos.activar();toast(t({ok:"push.ok",ios:"push.ios",denied:"push.denied",no:"push.no",err:"push.err"}[res]||"push.err"));if(res==="ok")c.remove();else si.disabled=false};
    no.onclick=()=>{store.set("pmAvisoNo",Date.now()+21*864e5);PyMedir.ev("avisos","home_no");c.remove()};
    r.append(si,no);c.append(E("h2",{class:"h3"},t("pm.pushT")),E("p",{class:"note"},t("pm.pushS")),r);return c}

  /* Si la app ya pintó #premium antes de que cargara este archivo, pintarla ahora */
  setTimeout(()=>{try{if(VIEW==="premium"&&!$("prBody")?.childElementCount&&typeof D!=="undefined"&&D){page();fillPrices()}}catch(e){}},0);
  return{page,avisosHome}})();

Object.assign(TXT,{
"pm.h1":["Lo que la pantalla de tu bróker no te explica","What your broker’s screen doesn’t explain","O que a tela da sua corretora não explica","Ce que l’écran de votre courtier n’explique pas","Was dir die Broker-App nicht erklärt"],
"pm.sub":["Tu informe completo, el porqué de tu semana y alertas de precio, calculados con lo que tú tienes. Sin anuncios.","Your full report, the why behind your week and price alerts, worked out from what you own. No ads.","Seu relatório completo, o porquê da sua semana e alertas de preço, calculados com o que você tem. Sem anúncios.","Votre rapport complet, le pourquoi de votre semaine et des alertes de prix, calculés sur ce que vous avez. Sans pub.","Dein ganzer Bericht, das Warum deiner Woche und Kursalarme, berechnet mit dem, was du hast. Ohne Werbung."],
"pm.youT":["Con tu cartera de hoy, Premium te mostraría","With your portfolio today, Premium would show you","Com sua carteira de hoje, o Premium mostraria","Avec votre portefeuille du jour, Premium vous montrerait","Mit deinem Depot von heute zeigt dir Premium"],
"pm.p.inf":["{n} hallazgos en «Lo que la pantalla no muestra». Hoy ves el primero.","{n} findings in “What the screen doesn’t show”. Today you see the first.","{n} descobertas em «O que a tela não mostra». Hoje você vê a primeira.","{n} constats dans « Ce que l’écran ne montre pas ». Vous voyez le premier.","{n} Erkenntnisse in „Was der Bildschirm nicht zeigt“. Heute siehst du die erste."],
"pm.p.an":["{n} puntos de análisis sobre tu dinero. Hoy ves el primero.","{n} analysis points about your money. Today you see the first.","{n} pontos de análise sobre seu dinheiro. Hoje você vê o primeiro.","{n} points d’analyse sur votre argent. Vous voyez le premier.","{n} Analysepunkte zu deinem Geld. Heute siehst du den ersten."],
"pm.p.sem":["Esta semana tu dinero invertido cambió {x}: por qué, qué empresa pesó más y qué viene.","This week your invested money changed {x}: why, which company weighed most and what’s next.","Nesta semana seu dinheiro investido mudou {x}: por quê, qual empresa pesou mais e o que vem.","Cette semaine, votre argent investi a varié de {x} : pourquoi, quelle entreprise a pesé et la suite.","Diese Woche hat sich dein angelegtes Geld um {x} verändert: warum, welche Firma am meisten zählte und was kommt."],
"pm.p.al":["Alertas cuando {n} de tus empresas lleguen al precio que tú pongas.","Alerts when your {n} companies hit the price you set.","Alertas quando suas {n} empresas chegarem ao preço que você definir.","Alertes quand vos {n} entreprises atteignent le prix que vous fixez.","Alarme, wenn deine {n} Firmen deinen Preis erreichen."],
"pm.p.al1":["Una alerta cuando tu empresa llegue al precio que tú pongas.","An alert when your company hits the price you set.","Um alerta quando sua empresa chegar ao preço que você definir.","Une alerte quand votre entreprise atteint le prix que vous fixez.","Ein Alarm, wenn deine Firma deinen Preis erreicht."],
"pm.youN":["Son tus números de hoy; cambian cada día con el mercado.","These are your numbers today; they change daily with the market.","São seus números de hoje; mudam todo dia com o mercado.","Ce sont vos chiffres du jour ; ils changent chaque jour.","Das sind deine Zahlen von heute; sie ändern sich täglich."],
"pm.emptyT":["Anota lo que tienes para ver qué te mostraría","Log what you own to see what it would show you","Anote o que você tem para ver o que ele mostraria","Notez ce que vous avez pour voir ce qu’il montrerait","Trag ein, was du hast, um zu sehen, was es zeigt"],
"pm.emptyS":["Premium trabaja sobre tu propia cartera. Lo gratis ya te dice cuánto cambió hoy y por qué.","Premium works on your own portfolio. The free part already tells you how much it changed today and why.","O Premium trabalha sobre sua carteira. O grátis já diz quanto mudou hoje e por quê.","Premium travaille sur votre portefeuille. La version gratuite dit déjà combien il a varié et pourquoi.","Premium arbeitet mit deinem Depot. Gratis siehst du schon, wie viel es sich heute bewegt hat und warum."],
"pm.onS":["Entra directo a lo tuyo:","Go straight to yours:","Vá direto ao que é seu:","Accédez directement au vôtre :","Direkt zu deinen Inhalten:"],
"pm.cmpT":["Gratis y Premium, lado a lado","Free and Premium, side by side","Grátis e Premium, lado a lado","Gratuit et Premium, côte à côte","Gratis und Premium im Vergleich"],
"pm.what":["Qué incluye","What’s included","O que inclui","Ce qui est inclus","Was enthalten ist"],
"pm.yes":["Incluido","Included","Incluído","Inclus","Enthalten"],"pm.no":["No incluido","Not included","Não incluído","Non inclus","Nicht enthalten"],
"pm.r.money":["Tu dinero hoy, tu cartera y su curva","Your money today, your portfolio and its chart","Seu dinheiro hoje, carteira e curva","Votre argent du jour, portefeuille et courbe","Dein Geld heute, Depot und Verlauf"],
"pm.r.news":["Noticias y fechas de tus empresas","News and dates for your companies","Notícias e datas das suas empresas","Actualités et dates de vos entreprises","News und Termine deiner Firmen"],
"pm.r.daily":["Resumen diario en tu dispositivo","Daily summary on your device","Resumo diário no seu dispositivo","Résumé quotidien sur votre appareil","Tägliche Übersicht auf dein Gerät"],
"pm.r.sim":["Simular, mercado y lecciones","Simulate, market and lessons","Simular, mercado e lições","Simuler, marché et leçons","Simulieren, Markt und Lektionen"],
"pm.r.inf":["Informe «Lo que la pantalla no muestra»","“What the screen doesn’t show” report","Relatório «O que a tela não mostra»","Rapport « Ce que l’écran ne montre pas »","Bericht „Was der Bildschirm nicht zeigt“"],
"pm.r.an":["Análisis de tu cartera","Analysis of your portfolio","Análise da sua carteira","Analyse de votre portefeuille","Analyse deines Depots"],
"pm.r.sem":["Tu semana","Your week","Sua semana","Votre semaine","Deine Woche"],
"pm.r.ia":["Cómo una noticia toca tu dinero","How a story touches your money","Como uma notícia mexe com seu dinheiro","Comment une nouvelle touche votre argent","Wie eine Nachricht dein Geld betrifft"],
"pm.r.alert":["Alertas con el precio que tú pones","Alerts at the price you set","Alertas no preço que você define","Alertes au prix que vous fixez","Alarme zu deinem Wunschpreis"],
"pm.r.cmp":["Comparar tu cartera con un amigo","Compare your portfolio with a friend","Comparar sua carteira com um amigo","Comparer votre portefeuille avec un ami","Dein Depot mit einem Freund vergleichen"],
"pm.r.ads":["Anuncios","Ads","Anúncios","Publicité","Werbung"],
"pm.v.inf0":["El primer hallazgo","The first finding","A primeira descoberta","Le premier constat","Die erste Erkenntnis"],"pm.v.inf1":["Completo","Full","Completo","Complet","Vollständig"],
"pm.v.an0":["El primer punto","The first point","O primeiro ponto","Le premier point","Der erste Punkt"],"pm.v.an1":["Todos los puntos","Every point","Todos os pontos","Tous les points","Alle Punkte"],
"pm.v.sem0":["Cuánto cambió","How much it changed","Quanto mudou","Combien elle a varié","Wie viel sich änderte"],"pm.v.sem1":["Por qué y qué viene","Why, and what’s next","Por quê e o que vem","Pourquoi et la suite","Warum und was kommt"],
"pm.v.ia0":["Qué parte toca","How much it touches","Quanto ela toca","Quelle part elle touche","Welchen Anteil sie betrifft"],"pm.v.ia1":["Efecto en días y en años","Effect in days and years","Efeito em dias e anos","Effet en jours et en années","Wirkung in Tagen und Jahren"],
"pm.v.ads0":["Sí","Yes","Sim","Oui","Ja"],"pm.v.ads1":["Ninguno","None","Nenhum","Aucune","Keine"],
"pm.planT":["Precio","Price","Preço","Prix","Preis"],
"pm.cta":["Quiero Premium","I want Premium","Quero o Premium","Je veux Premium","Ich will Premium"],
"pm.avT":["Todavía no se puede pagar","You can’t pay yet","Ainda não dá para pagar","Le paiement n’est pas encore ouvert","Bezahlen geht noch nicht"],
"pm.avOkT":["Listo, te avisamos","Done, we’ll let you know","Pronto, vamos te avisar","C’est noté, on vous préviendra","Erledigt, wir sagen dir Bescheid"],
"pm.avP":["Seed Premium aún no se cobra: hoy no te pedimos tarjeta ni dinero. Si quieres, te avisamos cuando se abran los pagos, con el precio en tu moneda.","Seed Premium isn’t charged yet: we won’t ask for a card or money today. If you like, we’ll tell you when payments open, with the price in your currency.","O Seed Premium ainda não é cobrado: hoje não pedimos cartão nem dinheiro. Se quiser, avisamos quando os pagamentos abrirem, com o preço na sua moeda.","Seed Premium n’est pas encore facturé : aucune carte ni argent demandé aujourd’hui. Si vous voulez, on vous prévient à l’ouverture des paiements, avec le prix dans votre devise.","Seed Premium kostet noch nichts: Heute fragen wir weder nach Karte noch nach Geld. Wenn du willst, sagen wir dir Bescheid, sobald Bezahlen möglich ist, mit dem Preis in deiner Währung."],
"pm.avBtn":["Avísame cuando abra","Tell me when it opens","Me avise quando abrir","Prévenez-moi à l’ouverture","Sag mir Bescheid"],
"pm.avLater":["Ahora no","Not now","Agora não","Pas maintenant","Jetzt nicht"],
"pm.avAcc":["Crear cuenta y avisarme","Create account and notify me","Criar conta e me avisar","Créer un compte et me prévenir","Konto erstellen und Bescheid bekommen"],
"pm.avAccS":["Gratis, con Google o tu correo. Te escribimos una sola vez cuando abra.","Free, with Google or your email. We’ll write once when it opens.","Grátis, com Google ou seu e-mail. Escrevemos uma só vez quando abrir.","Gratuit, avec Google ou votre e-mail. On vous écrit une seule fois à l’ouverture.","Kostenlos, mit Google oder deiner E-Mail. Wir schreiben dir einmal, sobald es so weit ist."],
"pm.avMailT":["Prefiero dejar solo mi correo","I’d rather just leave my email","Prefiro deixar só meu e-mail","Je préfère laisser seulement mon e-mail","Lieber nur meine E-Mail angeben"],
"pm.avMailOk":["Acepto que Seed use este correo solo para avisarme una vez cuando abra Premium. Después se borra.","I agree that Seed uses this email only to tell me once when Premium opens. Then it’s deleted.","Aceito que o Seed use este e-mail só para me avisar uma vez quando o Premium abrir. Depois ele é apagado.","J’accepte que Seed utilise cet e-mail uniquement pour me prévenir une fois à l’ouverture de Premium. Ensuite, il est supprimé.","Ich bin einverstanden, dass Seed diese E-Mail nur nutzt, um mir einmal Bescheid zu geben, wenn Premium startet. Danach wird sie gelöscht."],
"pm.avMailBtn":["Avisarme a este correo","Notify this email","Avisar neste e-mail","Prévenir cette adresse","An diese E-Mail schicken"],
"pm.avMailNeed":["Marca la casilla para que podamos escribirte.","Tick the box so we can write to you.","Marque a caixa para podermos escrever para você.","Cochez la case pour qu’on puisse vous écrire.","Setz das Häkchen, damit wir dir schreiben dürfen."],
"pm.avMailErr":["No se pudo guardar ahora. Intenta de nuevo en un rato.","It couldn’t be saved right now. Try again in a while.","Não deu para salvar agora. Tente de novo daqui a pouco.","Impossible d’enregistrer pour l’instant. Réessayez plus tard.","Konnte gerade nicht gespeichert werden. Versuch es später noch mal."],
"pm.avLocBtn":["Guardarlo solo en este dispositivo","Just save it on this device","Salvar só neste dispositivo","L’enregistrer seulement sur cet appareil","Nur auf diesem Gerät speichern"],
"pm.avCount":["Seed cuenta que alguien pidió el aviso, sin guardar nada tuyo.","Seed counts that someone asked to be notified, without keeping anything about you.","O Seed conta que alguém pediu o aviso, sem guardar nada seu.","Seed compte qu’une personne a demandé l’alerte, sans rien garder sur vous.","Seed zählt, dass jemand Bescheid haben will, ohne etwas über dich zu speichern."],
"pm.avOkMail":["Te escribiremos una sola vez a ese correo cuando se abran los pagos y después lo borramos. No se cobra nada hasta que tú decidas pagar.","We’ll email that address once when payments open, then delete it. Nothing is charged until you decide to pay.","Vamos escrever uma única vez para esse e-mail quando os pagamentos abrirem e depois apagamos. Nada é cobrado até você decidir pagar.","On écrira une seule fois à cette adresse à l’ouverture des paiements, puis on la supprime. Rien n’est facturé tant que vous ne décidez pas de payer.","Wir schreiben einmal an diese Adresse, sobald Bezahlen möglich ist, und löschen sie dann. Es wird nichts berechnet, bis du dich dafür entscheidest."],
"pm.avNo":["Ya no quiero el aviso","Cancel the alert","Não quero mais o aviso","Annuler l’alerte","Hinweis abbestellen"],
"pm.avCta":["Queda guardado en tu cuenta. Te escribimos al correo con el que entraste, una sola vez, cuando abra.","It’s saved to your account. We’ll email the address you signed in with, once, when it opens.","Fica salvo na sua conta. Escrevemos para o e-mail com que você entrou, uma só vez, quando abrir.","C’est enregistré dans votre compte. On écrira une seule fois à l’adresse de connexion, à l’ouverture.","Es wird in deinem Konto gespeichert. Wir schreiben dir einmal an deine Login-Adresse, sobald es so weit ist."],
"pm.avLoc":["Sin cuenta se guarda solo en este dispositivo: lo verás aquí, en Seed, cuando abra.","Without an account it’s saved only on this device: you’ll see it here in Seed when it opens.","Sem conta fica salvo só neste dispositivo: você verá aqui, no Seed, quando abrir.","Sans compte, c’est enregistré uniquement sur cet appareil : vous le verrez ici, dans Seed, à l’ouverture.","Ohne Konto wird es nur auf diesem Gerät gespeichert: Du siehst es hier in Seed, sobald es so weit ist."],
"pm.avOkCta":["Te escribiremos una sola vez al correo de tu cuenta cuando se abran los pagos. No se cobra nada hasta que tú decidas pagar.","We’ll email your account address once when payments open. Nothing is charged until you decide to pay.","Vamos escrever uma única vez para o e-mail da sua conta quando os pagamentos abrirem. Nada é cobrado até você decidir pagar.","On écrira une seule fois à l’adresse de votre compte à l’ouverture des paiements. Rien n’est facturé tant que vous ne décidez pas de payer.","Wir schreiben dir einmal an deine Konto-Adresse, sobald Bezahlen möglich ist. Es wird nichts berechnet, bis du dich dafür entscheidest."],
"pm.avOkLoc":["Quedó guardado en este dispositivo. Cuando se abran los pagos lo verás aquí. No se cobra nada hasta que tú decidas pagar.","Saved on this device. When payments open you’ll see it here. Nothing is charged until you decide to pay.","Ficou salvo neste dispositivo. Quando os pagamentos abrirem você verá aqui. Nada é cobrado até você decidir pagar.","Enregistré sur cet appareil. À l’ouverture des paiements, vous le verrez ici. Rien n’est facturé tant que vous ne décidez pas de payer.","Auf diesem Gerät gespeichert. Sobald Bezahlen möglich ist, siehst du es hier. Es wird nichts berechnet, bis du dich dafür entscheidest."],
"pm.payNote":["Todavía no se puede pagar: los pagos se abren en el lanzamiento. Hasta entonces no se cobra nada.","You can’t pay yet: payments open at launch. Until then nothing is charged.","Ainda não dá para pagar: os pagamentos abrem no lançamento. Até lá nada é cobrado.","Le paiement n’est pas encore ouvert : il ouvrira au lancement. D’ici là, rien n’est facturé.","Bezahlen geht noch nicht: Zahlungen starten zum Launch. Bis dahin wird nichts berechnet."],
"pm.keepFree":["Seguir con lo gratis","Keep using the free version","Continuar no grátis","Continuer en gratuit","Gratis weiternutzen"],
"pm.faqT":["Preguntas","Questions","Perguntas","Questions","Fragen"],
"pm.q.buy":["¿Seed me dice qué comprar o vender?","Does Seed tell me what to buy or sell?","O Seed me diz o que comprar ou vender?","Seed me dit-il quoi acheter ou vendre ?","Sagt mir Seed, was ich kaufen oder verkaufen soll?"],
"pm.a.buy":["No, ni gratis ni con Premium. Te explica qué pasó con tu dinero y qué viene; la decisión es tuya.","No, neither free nor Premium. It explains what happened to your money and what’s coming; the decision is yours.","Não, nem grátis nem no Premium. Explica o que aconteceu com seu dinheiro e o que vem; a decisão é sua.","Non, ni en gratuit ni avec Premium. Il explique ce qui est arrivé à votre argent et la suite ; la décision vous appartient.","Nein, weder gratis noch mit Premium. Es erklärt, was mit deinem Geld passiert ist und was kommt; entscheiden tust du."],
"pm.q.free":["¿Necesito Premium para ver mi dinero?","Do I need Premium to see my money?","Preciso do Premium para ver meu dinheiro?","Faut-il Premium pour voir mon argent ?","Brauche ich Premium, um mein Geld zu sehen?"],
"pm.a.free":["No. Tu dinero, tu cartera, las noticias, las fechas y el resumen diario son gratis.","No. Your money, your portfolio, the news, the dates and the daily summary are free.","Não. Seu dinheiro, sua carteira, as notícias, as datas e o resumo diário são grátis.","Non. Votre argent, votre portefeuille, les actualités, les dates et le résumé quotidien sont gratuits.","Nein. Dein Geld, dein Depot, die News, die Termine und die tägliche Übersicht sind gratis."],
"pm.q.broker":["¿Seed entra a mi cuenta del bróker?","Does Seed access my broker account?","O Seed entra na minha conta da corretora?","Seed accède-t-il à mon compte courtier ?","Greift Seed auf mein Broker-Konto zu?"],
"pm.a.broker":["No. Tú anotas lo que tienes, a mano o con una foto. Seed nunca te pide la clave de tu bróker ni mueve tu dinero.","No. You log what you own, by hand or with a photo. Seed never asks for your broker password or moves your money.","Não. Você anota o que tem, à mão ou com uma foto. O Seed nunca pede a senha da corretora nem move seu dinheiro.","Non. Vous notez ce que vous avez, à la main ou avec une photo. Seed ne demande jamais votre mot de passe et ne déplace pas votre argent.","Nein. Du trägst ein, was du hast, per Hand oder Foto. Seed fragt nie nach deinem Broker-Passwort und bewegt kein Geld."],
"pm.q.pay":["¿Cómo se paga?","How do I pay?","Como se paga?","Comment payer ?","Wie bezahle ich?"],
"pm.a.pay":["Todavía no se puede. Cuando se abran los pagos, lo verás en esta pantalla con el precio en tu moneda.","Not yet. When payments open, you’ll see it on this screen with the price in your currency.","Ainda não dá. Quando os pagamentos abrirem, você verá nesta tela com o preço na sua moeda.","Pas encore. À l’ouverture des paiements, vous le verrez ici avec le prix dans votre devise.","Noch nicht. Wenn Zahlungen starten, siehst du es hier mit dem Preis in deiner Währung."],
"pm.q.pred":["¿Los escenarios son una predicción?","Are the scenarios a prediction?","Os cenários são uma previsão?","Les scénarios sont-ils une prédiction ?","Sind die Szenarien eine Vorhersage?"],
"pm.a.pred":["No. Muestran cómo quedaría tu cartera si se repitiera algo que ya pasó. Sirven para entender el riesgo, no para adivinar.","No. They show where your portfolio would be if something that already happened came back. They help you understand risk, not guess.","Não. Mostram como ficaria sua carteira se algo que já aconteceu se repetisse. Servem para entender o risco, não para adivinhar.","Non. Ils montrent votre portefeuille si un épisode passé se répétait. Pour comprendre le risque, pas pour deviner.","Nein. Sie zeigen dein Depot, falls sich etwas Vergangenes wiederholt. Zum Verstehen des Risikos, nicht zum Raten."],
"pm.disc":["Premium no cambia lo que Seed es: no es un bróker y no da consejos de inversión.","Premium doesn’t change what Seed is: not a broker, and no investment advice.","O Premium não muda o que o Seed é: não é corretora e não dá conselho de investimento.","Premium ne change pas ce qu’est Seed : ni courtier, ni conseil en investissement.","Premium ändert nicht, was Seed ist: kein Broker und keine Anlageberatung."],
"pm.pushT":["¿Te aviso cada tarde cómo les fue a tus empresas?","Want a note each evening on how your companies did?","Quer um aviso toda tarde de como foram suas empresas?","Un mot chaque soir sur vos entreprises ?","Jeden Abend kurz, wie es deinen Firmen ging?"],
"pm.pushS":["Un solo resumen al día, después del cierre. Es gratis y lo apagas en Ajustes cuando quieras.","One summary a day, after the close. It’s free and you can turn it off in Settings anytime.","Um só resumo por dia, após o fechamento. É grátis e você desliga em Ajustes quando quiser.","Un seul résumé par jour, après la clôture. Gratuit, désactivable dans Réglages.","Eine Übersicht pro Tag, nach Börsenschluss. Gratis, in den Einstellungen abschaltbar."],
"pm.pushOn":["Sí, avísame","Yes, notify me","Sim, me avise","Oui, prévenez-moi","Ja, gern"],
"pm.pushNo":["Ahora no","Not now","Agora não","Pas maintenant","Nicht jetzt"]
});

/* Textos que ya existían y prometían de más o de menos (p. ej. "listas ilimitadas", que no tienen límite, o el
   resumen diario, que es gratis). Este archivo carga después de i18n*, textos-cortos, empresa y anuncios: aquí manda. */
Object.assign(TXT,{
"pr.sub":["Tu informe completo, tu semana explicada y alertas de precio. Sin anuncios.","Your full report, your week explained and price alerts. No ads.","Seu relatório completo, sua semana explicada e alertas de preço. Sem anúncios.","Votre rapport complet, votre semaine expliquée et des alertes de prix. Sans pub.","Dein ganzer Bericht, deine Woche erklärt und Kursalarme. Ohne Werbung."],
"more.premium":["Tu informe completo y sin anuncios","Your full report, no ads","Seu relatório completo, sem anúncios","Votre rapport complet, sans pub","Dein ganzer Bericht, ohne Werbung"],
"ad.c.premS":["Tu informe completo y el porqué de tu semana, sin anuncios.","Your full report and the why behind your week, with no ads.","Seu relatório completo e o porquê da sua semana, sem anúncios.","Votre rapport complet et le pourquoi de votre semaine, sans pub.","Dein ganzer Bericht und das Warum deiner Woche, ohne Werbung."],
"ad.c.premB":["Ver qué incluye","See what’s included","Ver o que inclui","Voir le contenu","Inhalt ansehen"],
"home.startTxt":["Anota lo que tienes, con una foto de tu bróker o escribiéndolo, y verás cuánto cambió hoy tu dinero y por qué.","Log what you own, with a photo of your broker app or by typing it, and you’ll see how much your money changed today and why.","Anote o que você tem, com uma foto da corretora ou digitando, e verá quanto seu dinheiro mudou hoje e por quê.","Notez ce que vous avez, avec une photo de votre courtier ou en l’écrivant, et voyez combien votre argent a bougé aujourd’hui et pourquoi.","Trag ein, was du hast, per Foto deiner Broker-App oder getippt, und sieh, wie viel sich dein Geld heute bewegt hat und warum."],
"onb.howS":["Con eso verás enseguida cuánto cambió hoy tu dinero y qué lo movió. Seed nunca pide la clave de tu bróker.","Then you’ll see right away how much your money changed today and what moved it. Seed never asks for your broker password.","Assim você vê na hora quanto seu dinheiro mudou hoje e o que o moveu. O Seed nunca pede a senha da corretora.","Vous verrez aussitôt combien votre argent a bougé aujourd’hui et pourquoi. Seed ne demande jamais votre mot de passe de courtier.","Dann siehst du sofort, wie viel sich dein Geld heute bewegt hat und warum. Seed fragt nie nach deinem Broker-Passwort."]
});
window.PyPremium=PyPremium;
