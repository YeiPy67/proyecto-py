/* Proyecto Py — textos acortados (ronda de diseño). Se carga al final para mandar sobre los demás. Orden: es, en, pt, fr, de */
Object.assign(window.TXT,{
"port.sub":["Todo tu dinero, junto y en tu moneda.","All your money, together, in your currency.","Todo o seu dinheiro, junto e na sua moeda.","Tout votre argent, réuni, dans votre monnaie.","Dein ganzes Geld, zusammen, in deiner Währung."],
"sm.sub":["¿Qué podría pasar con tu dinero?","What could happen to your money?","O que pode acontecer com seu dinheiro?","Que pourrait devenir votre argent ?","Was könnte mit deinem Geld passieren?"],
"sm.disc":["Basado en el pasado. No es predicción ni consejo.","Based on the past. Not a prediction or advice.","Baseado no passado. Não é previsão nem conselho.","Basé sur le passé. Ni prévision ni conseil.","Basiert auf der Vergangenheit. Keine Prognose, keine Beratung."],
"an.disc":["Hecho con precios, noticias y fechas. No es consejo.","Built from prices, news and dates. Not advice.","Feito com preços, notícias e datas. Não é conselho.","Basé sur cours, actualités et dates. Pas un conseil.","Aus Kursen, News und Terminen. Keine Beratung."],
"cash.sub":["Ahorros, depósitos y efectivo.","Savings, deposits and cash.","Poupança, depósitos e dinheiro.","Épargne, dépôts et liquidités.","Ersparnisse, Festgeld und Bargeld."],
"div.sub":["Lo que te pagarían en un año, según los últimos 12 meses.","What you'd get in a year, based on the last 12 months.","O que você receberia em um ano, pelos últimos 12 meses.","Ce que vous toucheriez en un an, d'après les 12 derniers mois.","Was du in einem Jahr bekämst, laut den letzten 12 Monaten."],
"port.alertsSub":["Aviso al celular con noticias grandes o tu precio.","A phone alert for big news or your target price.","Aviso no celular com notícias grandes ou seu preço.","Une alerte pour les grosses nouvelles ou votre prix.","Hinweis bei großen News oder deinem Zielkurs."],
"more.analysis":["Tus empresas, explicadas","Your companies, explained","Suas empresas, explicadas","Vos entreprises, expliquées","Deine Unternehmen, erklärt"],
"more.learnS":["Lecciones cortas y un video","Short lessons and a video","Lições curtas e um vídeo","Leçons courtes et une vidéo","Kurze Lektionen und ein Video"],
"more.tourS":["Para qué sirve cada parte","What each part does","Para que serve cada parte","À quoi sert chaque partie","Wofür jeder Teil da ist"],
"st.maybe":["Puede no ser la única razón.","It may not be the only reason.","Pode não ser a única razão.","Ce n'est peut-être pas la seule raison.","Vielleicht nicht der einzige Grund."],
"pr.sub":["Alertas al celular y sin anuncios.","Phone alerts, no ads.","Alertas no celular e sem anúncios.","Alertes sur mobile, sans pubs.","Handy-Alarme, keine Werbung."],
"acc.why":["Lo mismo en el celular y el computador, sin perder nada.","The same on phone and computer, nothing lost.","O mesmo no celular e no computador, sem perder nada.","Pareil sur mobile et ordinateur, sans rien perdre.","Gleich auf Handy und Computer, nichts geht verloren."],
"dt.subTxt":["Suscríbete una vez; las fechas nuevas llegan solas.","Subscribe once; new dates arrive on their own.","Assine uma vez; as novas datas chegam sozinhas.","Abonnez-vous une fois ; les nouvelles dates arrivent seules.","Einmal abonnieren; neue Termine kommen automatisch."],
"co.whatIfNote":["Datos reales, con dividendos. El pasado no garantiza el futuro.","Real data, dividends included. Past results don’t guarantee future ones.","Dados reais, com dividendos. O passado não garante o futuro.","Données réelles, dividendes inclus. Le passé ne garantit rien.","Echte Daten, inkl. Dividenden. Vergangenheit garantiert nichts."]
});
/* Etiquetas para lectores de pantalla que vienen fijas en español en index.html: se traducen al aplicar el idioma. */
Object.assign(window.TXT,{
"a11y.menu":["Menú","Menu","Menu","Menu","Menü"],
"a11y.period":["Período","Time period","Período","Période","Zeitraum"],
"a11y.chart":["Gráfico","Chart","Gráfico","Graphique","Diagramm"],
/* Mención de la fuente "frankfurter" (pipeline/proveedores.py la manda en español) */
"src.ecb":["Banco Central Europeo (Frankfurter)","European Central Bank (Frankfurter)","Banco Central Europeu (Frankfurter)","Banque centrale européenne (Frankfurter)","Europäische Zentralbank (Frankfurter)"]
});
(()=>{const ETQ=[[".side","a11y.menu"],["#tabs","a11y.menu"],["#period","a11y.period"],["#big","a11y.chart"],["#cCur","onb.curAuto"],["#themeBtn","set.theme",1]];
  const poner=()=>{try{ETQ.forEach(([q,k,ti])=>document.querySelectorAll(q).forEach(e=>{e.setAttribute("aria-label",t(k));if(ti)e.title=t(k)}))}catch(e){}};
  if(typeof applyI18n==="function"){const orig=applyI18n;applyI18n=function(){orig.apply(this,arguments);poner()}}
  poner()})();
