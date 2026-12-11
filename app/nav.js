"use strict";
/* Seed — navegación simplificada, Ajustes en grupos y la franja "Esta semana" del Inicio.
   Textos en 5 idiomas: es, en, pt, fr, de. */
Object.assign(TXT,{
"dv.t":["{s}: fecha ex-dividendo","{s}: ex-dividend date","{s}: data ex-dividendo","{s} : date de détachement du dividende","{s}: Ex-Dividenden-Tag"],
"dv.tag":["Dividendo","Dividend","Dividendo","Dividende","Dividende"],
"dv.estTag":["Estimada","Estimated","Estimada","Estimée","Geschätzt"],
"dv.real":["Es el día en que {s} separa el dividendo del precio de la acción.","This is the day {s} separates the dividend from the share price.","É o dia em que {s} separa o dividendo do preço da ação.","C’est le jour où {s} détache le dividende du cours de l’action.","An diesem Tag trennt {s} die Dividende vom Aktienkurs."],
"dv.est":["Fecha estimada según los pagos anteriores de {s}: todavía no está confirmada.","Estimated from {s}’s past payments: not confirmed yet.","Data estimada pelos pagamentos anteriores de {s}: ainda não confirmada.","Date estimée d’après les versements passés de {s} : pas encore confirmée.","Geschätzt nach den bisherigen Zahlungen von {s}: noch nicht bestätigt."],
"dv.m":["Pago: {m} por acción.","Payment: {m} per share.","Pagamento: {m} por ação.","Versement : {m} par action.","Zahlung: {m} je Aktie."],
"dv.mEst":["El último pago normal fue de {m} por acción.","The last regular payment was {m} per share.","O último pagamento normal foi de {m} por ação.","Le dernier versement habituel était de {m} par action.","Die letzte reguläre Zahlung war {m} je Aktie."],
"dv.fr.m":["Paga cada mes.","It pays monthly.","Paga todo mês.","Versé chaque mois.","Zahlt monatlich."],
"dv.fr.q":["Paga cada tres meses.","It pays every three months.","Paga a cada três meses.","Versé tous les trois mois.","Zahlt alle drei Monate."],
"dv.fr.s":["Paga dos veces al año.","It pays twice a year.","Paga duas vezes por ano.","Versé deux fois par an.","Zahlt zweimal im Jahr."],
"dv.fr.a":["Paga una vez al año.","It pays once a year.","Paga uma vez por ano.","Versé une fois par an.","Zahlt einmal im Jahr."],
"dv.how":["Lo recibe quien ya tenía la acción el día anterior; el dinero llega unos días o semanas después.","You get it if you already held the share the day before; the money arrives days or weeks later.","Recebe quem já tinha a ação no dia anterior; o dinheiro chega dias ou semanas depois.","Il revient à qui détenait l’action la veille ; l’argent arrive quelques jours ou semaines plus tard.","Sie bekommt, wer die Aktie schon am Vortag hatte; das Geld kommt Tage oder Wochen später."],
"set.gAccount":["Cuenta","Account","Conta","Compte","Konto"],
"set.gLook":["Apariencia","Appearance","Aparência","Apparence","Darstellung"],
"set.gMoney":["Moneda e idioma","Currency and language","Moeda e idioma","Devise et langue","Währung und Sprache"],
"set.gAlerts":["Avisos","Alerts","Avisos","Alertes","Hinweise"],
"set.gPriv":["Privacidad","Privacy","Privacidade","Confidentialité","Datenschutz"],
"set.gPremium":["Premium","Premium","Premium","Premium","Premium"],
"set.gHelp":["Ayuda y legal","Help and legal","Ajuda e termos","Aide et mentions légales","Hilfe und Rechtliches"],
"set.themeS":["Claro, oscuro o igual que tu aparato","Light, dark or the same as your device","Claro, escuro ou igual ao seu aparelho","Clair, sombre ou comme votre appareil","Hell, dunkel oder wie dein Gerät"],
"set.hideS":["Para abrir la app en público sin mostrar cifras","To open the app in public without showing figures","Para abrir o app em público sem mostrar valores","Pour ouvrir l’app en public sans montrer les chiffres","Um die App öffentlich ohne Beträge zu öffnen"],
"set.pie":["Reparto en el Inicio","Split on Home","Divisão no Início","Répartition sur l’accueil","Aufteilung auf Start"],
"set.pieS":["Muestra cómo está repartido tu dinero","Shows how your money is split","Mostra como seu dinheiro está dividido","Montre comment votre argent est réparti","Zeigt, wie dein Geld verteilt ist"],
"set.langS":["Cambia todos los textos de la app","Changes every text in the app","Muda todos os textos do app","Change tous les textes de l’app","Ändert alle Texte der App"],
"set.curS":["Todos los montos se muestran en esta moneda","All amounts are shown in this currency","Todos os valores aparecem nesta moeda","Tous les montants s’affichent dans cette devise","Alle Beträge werden in dieser Währung gezeigt"],
"set.prem":["Seed Premium","Seed Premium","Seed Premium","Seed Premium","Seed Premium"],
"set.premOn":["Activo: sin anuncios y con alertas","Active: no ads, with alerts","Ativo: sem anúncios e com alertas","Actif : sans pubs, avec alertes","Aktiv: ohne Werbung, mit Alarmen"],
"set.demoS":["Solo para probar cómo se ve","Only to try how it looks","Só para testar como fica","Juste pour voir le rendu","Nur zum Ausprobieren"],
"set.welcomeS":["Vuelve a elegir idioma y empresas","Pick your language and companies again","Escolha de novo idioma e empresas","Rechoisir la langue et les entreprises","Sprache und Firmen neu wählen"],
"set.installGo":["Instalar","Install","Instalar","Installer","Installieren"],
"set.brandS":["Logo, colores y letras de Seed","Seed logo, colors and type","Logo, cores e letras do Seed","Logo, couleurs et typo de Seed","Logo, Farben und Schrift von Seed"],
"nav.people":["Personas","People","Pessoas","Personnes","Leute"],
"nav.commN":["{n} novedades en Comunidad","{n} new in Community","{n} novidades na Comunidade","{n} nouveautés dans la Communauté","{n} Neuigkeiten in der Community"],
"set.gStart":["Para empezar","Getting started","Para começar","Pour commencer","Erste Schritte"],
"set.what":["Qué es Seed","What is Seed","O que é o Seed","Qu’est-ce que Seed","Was ist Seed"],
"set.whatS":["Lo que hace, en una página","What it does, on one page","O que ele faz, em uma página","Ce qu’il fait, en une page","Was es kann, auf einer Seite"],
"set.guides":["Guías para invertir","Investing guides (in Spanish)","Guias de investimento (em espanhol)","Guides pour investir (en espagnol)","Anleitungen zum Investieren (auf Spanisch)"],
"set.guidesS":["ETF, S&P 500, CDT o acciones y más","What an ETF is, the S&P 500 and more","O que é um ETF, o S&P 500 e mais","Ce qu’est un ETF, le S&P 500 et plus","Was ein ETF ist, der S&P 500 und mehr"],
"wk.title":["Esta semana","This week","Esta semana","Cette semaine","Diese Woche"],
"wk.next":["Lo próximo","Coming up","Em breve","À venir","Demnächst"],
"wk.all":["Todas las fechas","All dates","Todas as datas","Toutes les dates","Alle Termine"],
"wk.today":["Hoy","Today","Hoje","Aujourd’hui","Heute"],
"wk.tomorrow":["Mañana","Tomorrow","Amanhã","Demain","Morgen"],
"wk.mine":["Tuya","Yours","Sua","À vous","Deins"],
"nav.moved":["Aprende ya no es una sección aparte: toca las palabras subrayadas para ver qué significan.","Learn is no longer a separate section: tap underlined words to see what they mean.","Aprenda não é mais uma seção: toque nas palavras sublinhadas para ver o que significam.","Apprendre n’est plus une section : touchez les mots soulignés pour voir leur sens.","Lernen ist kein eigener Bereich mehr: Tippe auf unterstrichene Wörter, um sie erklärt zu bekommen."],
"tour.wk":["Lo importante de la semana: la Fed, resultados y fechas de tus empresas. Toca una para verla o pasarla a tu calendario.","What matters this week: the Fed, earnings and dates for your companies. Tap one to see it or add it to your calendar.","O importante da semana: o Fed, resultados e datas das suas empresas. Toque para ver ou pôr no calendário.","L’essentiel de la semaine : la Fed, les résultats et les dates de vos entreprises. Touchez pour voir ou ajouter à l’agenda.","Das Wichtige der Woche: die Fed, Zahlen und Termine deiner Firmen. Tippe zum Ansehen oder für den Kalender."]
});

/* Franja "Esta semana" del Inicio: fechas que importan (Fed, resultados, dividendos, festivos) de los próximos 7 días.
   Si no hay nada esta semana, muestra lo próximo (máx. 3). Cada fecha abre su ventana con "agregar al calendario". */
function homeWeek(){if(typeof evSync==="function")evSync();if(!Array.isArray(EV)||!EV.length)return null;
  const today=new Date(new Date().toDateString()),my=new Set(mySyms());
  const up=EV.map(e=>({e,n:Math.floor((new Date(e.f+"T12:00")-today)/864e5)})).filter(x=>x.n>=0&&(x.e.tipo!=="co"||!x.e.sym||my.has(x.e.sym)));
  if(!up.length)return null;
  /* Qué toca tu dinero (fechas.js): con más de 3 fechas en la semana, van primero las que tocan más de lo tuyo */
  up.forEach(x=>{x.fl=window.PyFechas?.linea(x.e)||null});
  const week=up.filter(x=>x.n<=7),pool=week.length?week:up,score=x=>(x.fl?x.fl.im.tw:0)+(x.e.imp?30:0)-(pool===up?x.n:0);
  const list=(pool.length>3?[...pool].sort((a,b)=>score(b)-score(a)).slice(0,3).sort((a,b)=>a.n-b.n):pool.slice(0,3));
  const c=el("section",{class:"card hw",id:"homeWeek"}),hd=el("div",{class:"hw-h"});
  hd.append(el("h2",{class:"h3"},t(week.length?"wk.title":"wk.next")),el("a",{class:"more-link",href:"#dates"},t("wk.all")+" ›"));c.append(hd);
  const ul=el("div",{class:"hw-list"});
  list.forEach(x=>{const {e,n}=x;const b=el("button",{type:"button",class:"hw-i"+(e.imp?" imp":"")}),d=el("span",{class:"hw-d"});
    d.append(el("small",{},n===0?t("wk.today"):n===1?t("wk.tomorrow"):fD(e.f,{weekday:"short"}).replace(".","")),el("b",{},String(+e.f.slice(8))));
    const tx=el("span",{class:"hw-t"});tx.append(el("span",{class:"hw-tt"},e.t[LANG]||e.t.en));
    const meta=[e.h?e.h+" NY":"",e.sym&&my.has(e.sym)?lab(e.sym)+" · "+t("wk.mine"):"",e.div?.est?t("dv.estTag"):"",e.imp?t("dt.imp"):""].filter(Boolean).join(" · ");if(meta)tx.append(el("span",{class:"hw-m"},meta));
    /* A quién afecta y cuánto de tu dinero (gratis: es un dato tuyo); el porqué corto, con Premium */
    if(x.fl){tx.append(el("span",{class:"hw-fx"},x.fl.txt));if(premium)tx.append(el("span",{class:"hw-why"},x.fl.im.corto))}
    b.append(d,tx,el("span",{class:"hw-chev","aria-hidden":"true"},"›"));b.onclick=()=>eventSheet(e,n);
    /* "Enviar a un amigo" al lado de cada fecha (adjunto "date" del chat, ver dev.js) */
    if(window.PyMsg&&window.PyDev){const row=el("div",{class:"hw-row"}),sf=el("button",{type:"button",class:"hw-send","aria-label":t("m.sendFriend")+": "+(e.t[LANG]||e.t.en),title:t("m.sendFriend")});
      sf.innerHTML='<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5z"/></svg>';sf.onclick=ev=>{ev.stopPropagation();PyDev.sendDate(e)};row.append(b,sf);ul.append(row)}
    else ul.append(b)});
  c.append(ul);return c}
window.homeWeek=homeWeek;
