"use strict";
/* Proyecto Py — cartera: reparto en el Inicio (se puede ocultar) y editar lo que tienes de cada empresa
   (compré más, vendí, corregir). Usa los globales de app.js en tiempo de ejecución. */

/* ---------- Reparto (torta) ---------- */
function splitData(){const tt=totals(),by={};holdings.forEach(h=>{const p=D.precios[h.s];if(p)by[h.s]=(by[h.s]||0)+h.q*p.precio});if(tt.cashUSD)by.__cash=tt.cashUSD;
  return{ent:Object.entries(by).sort((a,b)=>b[1]-a[1]),tot:tt.totalUSD}}
/* cols: colores de cada porción (PyColor.lista, los mismos de la leyenda) */
function donutSvg(ent,tot,size=150,cols){const R=size*.39,cx=size/2,cy=size/2,C=2*Math.PI*R,sw=size*.13,svg=sv("svg",{viewBox:`0 0 ${size} ${size}`,class:"hp-donut","aria-hidden":"true"});let off=0;
  cols=cols||PyColor.lista(ent.map(x=>x[0]));svg.append(sv("circle",{cx,cy,r:R,fill:"none",stroke:"var(--sunk)","stroke-width":sw}));
  ent.forEach(([s,v],i)=>{const len=C*v/tot;svg.append(sv("circle",{cx,cy,r:R,fill:"none",stroke:cols[i],"stroke-width":sw,"stroke-dasharray":`${Math.max(0,len-1.5)} ${C}`,"stroke-dashoffset":String(-off),transform:`rotate(-90 ${cx} ${cy})`}));off+=len});return svg}
function homePie(){if(!store.get("homePie",true)||!hasAny())return null;const {ent,tot}=splitData();if(!ent.length||!tot)return null;
  const c=el("section",{class:"card hp-card",id:"homePie"}),hd=el("div",{class:"hp-h"}),x=el("button",{type:"button",class:"hp-x","aria-label":t("hp.hide"),title:t("hp.hide")},"✕");
  x.onclick=()=>{store.set("homePie",false);c.remove();toast(t("hp.hidden"))};hd.append(el("span",{class:"lbl"},t("hp.title")),x);c.append(hd);
  const row=el("div",{class:"hp-row"}),lg=el("div",{class:"hp-legend"});
  const top6=ent.slice(0,6),restV=ent.slice(6).reduce((a,x)=>a+x[1],0),pc=pct100([...top6.map(x=>x[1]),restV]);
  /* la torta agrupa "el resto" en una sola porción para que coincida con la leyenda */
  const parts=ent.length>6?[...top6,["__rest",restV]]:top6,cols=PyColor.lista(parts.map(x=>x[0]));
  top6.forEach(([s,v],i)=>{const it=el(s==="__cash"?"span":"a",{class:"hp-it",...(s==="__cash"?{}:{href:"#market?"+encodeURIComponent(s)})});
    it.append(el("i",{style:`background:${cols[i]}`}),el("span",{class:"hp-n"},s==="__cash"?t("port.cashL"):lab(s)),el("b",{},pc[i]+" %"));lg.append(it)});
  if(ent.length>6){const it=el("span",{class:"hp-it"});it.append(el("i",{style:`background:${cols[6]}`}),el("span",{class:"hp-n"},t("hp.rest",{n:ent.length-6})),el("b",{},pc[6]+" %"));lg.append(it)}
  row.append(donutSvg(parts,tot,150,cols),lg);c.append(row);const a=el("a",{class:"more-link",href:"#portfolio"},t("home.detail")+" ›");c.append(a);return c}

/* ---------- Editar lo que tienes ---------- */
const accts=()=>[...new Set([...holdings.map(h=>h.acct),...cash.map(c=>c.acct||c.name)].filter(Boolean))];
const toCashCur=(usd,c)=>c.cur&&c.cur!=="USD"&&D.fx?.[c.cur]?usd*D.fx[c.cur].precio:usd;
function cashOf(acct){return cash.find(c=>(c.acct||c.name)===acct)}
function holdSheet(s,mode){const p=D.precios[s],fx=fxNow(),today=todayISO();
  sheet((sh,close)=>{sh.classList.add("hold-sheet");
    const tabs=el("div",{class:"seg"}),body=el("div",{class:"stack"});
    const M=[["buy",ownQty(s)?"hold.buy":"hold.first"],["sell","hold.sell"],["edit","hold.edit"]];
    sh.append(el("h2",{},nm(s)),el("p",{class:"small muted"},t("hold.now",{p:money(p.precio*fx),q:ownQty(s).toLocaleString(loc(),{maximumFractionDigits:6})})),tabs,body);
    const draw=m=>{mode=m;tabs.innerHTML="";M.forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(k===m)},t(l));b.onclick=()=>draw(k);if(k!=="buy"&&!ownQty(s))b.disabled=true;tabs.append(b)});body.innerHTML="";
      if(m==="edit")return drawEdit();
      const amt=el("input",{type:"text",inputmode:"decimal",placeholder:"0",id:"hAmt"}),px=el("input",{type:"text",inputmode:"decimal",placeholder:money(p.precio*fx),id:"hPx"});
      const f1=el("label",{class:"field"});f1.append(el("span",{},t(m==="buy"?"hold.amtBuy":"hold.amtSell",{c:CUR})),amt);
      const f2=el("label",{class:"field"});f2.append(el("span",{},t("hold.px",{c:CUR})),px);
      /* Compra: cuánto pusiste (en tu moneda) + unidades opcionales. Con los dos, el costo por unidad sale exacto. */
      const un=el("input",{type:"text",inputmode:"decimal",placeholder:t("hold.unitsPh"),id:"hUnits",autocomplete:"off"}),fU=el("label",{class:"field"});fU.append(el("span",{},t("hold.units")),un);
      const dt=el("input",{type:"date",max:today,min:p.serie?.[0]?.[0]||"",value:today}),fD=el("label",{class:"field"});fD.append(el("span",{},t("hold.date")),dt);
      const day=()=>m==="buy"&&dt.value&&dt.value<today?dt.value:today,fxD=()=>day()===today?fx:fxAt(day()),pxD=()=>day()===today?p.precio*fxD():valAt(p.serie,day())*fxD();
      dt.oninput=()=>{if(dt.value>today)dt.value=today;px.placeholder=money(pxD());calc()};
      /* Bróker: se escribe o se elige de la lista (tus cuentas + apps conocidas); ya no abre la ventanita del navegador */
      const list=accts(),def=holdings.find(h=>h.s===s)?.acct||list[0]||"",dl=$("impApps");if(dl)list.forEach(a=>{if(![...dl.options].some(o=>o.value===a))dl.append(el("option",{value:a}))});
      const ac=el("input",{type:"text",list:"impApps",autocomplete:"off",placeholder:"Hapi, GBM, Bitso…",id:"hAcct"});ac.value=def;
      const f3=el("label",{class:"field"});f3.append(el("span",{},t("hold.acct")),ac);
      const useCash=el("input",{type:"checkbox"}),lc=el("label",{class:"check"});lc.append(useCash,el("span",{},t(m==="buy"?"hold.fromCash":"hold.toCash")));
      const syncCash=()=>{const c=cashOf(ac.value);lc.hidden=m!=="sell"&&!c;useCash.checked=m==="sell"||!!c};ac.oninput=syncCash;syncCash();
      const all=el("button",{type:"button",class:"btn sm"},t("hold.all"));all.onclick=()=>{amt.value=Math.round(ownQty(s)*p.precio*fx*100)/100};
      const info=el("p",{class:"note"}),go=el("button",{class:"btn pri",type:"button"},t(m==="buy"?"hold.saveBuy":"hold.saveSell"));
      const num=v=>PyParse?.num?PyParse.num(v):+String(v).replace(/[^\d.,-]/g,"").replace(",",".");
      const calc=()=>{let a=num(amt.value),pr=num(px.value);const u=m==="buy"?num(un.value):null;info.classList.remove("err");
        if(u>0){a=a>0?a:u*(pr>0?pr:pxD());pr=a/u;info.textContent=t("hold.equalsU",{q:u.toLocaleString(loc(),{maximumFractionDigits:6}),s:lab(s),p:money(pr),a:money(a)});return{a,pr,q:u}}
        pr=pr>0?pr:pxD();if(!(a>0)){info.textContent="";return null}const q=a/pr;info.textContent=t("hold.equals",{q:q.toLocaleString(loc(),{maximumFractionDigits:6}),s:lab(s)});return{a,pr,q}};
      amt.oninput=px.oninput=un.oninput=calc;
      go.onclick=()=>{if(go.disabled)return;const r=calc();if(!r||!(r.a<1e13)||!(r.q>0)){info.textContent=t("hold.need");info.classList.add("err");amt.focus();return}
        if(m==="sell"&&r.q>ownQty(s)*1.005){info.textContent=t("hold.tooMuch",{q:ownQty(s).toLocaleString(loc(),{maximumFractionDigits:6}),v:money(ownQty(s)*p.precio*fx)});info.classList.add("err");amt.focus();return}const acct=ac.value.trim(),usdAmt=r.a/fxD(),pxUSD=r.pr/fxD();
        if(m==="buy"){holdings.push({id:Math.random().toString(36).slice(2,9),s,q:r.q,px:pxUSD,d:day(),acct,fx:fxD(),cur:CUR,pxo:r.pr,mo:CUR});
          if(useCash.checked&&!lc.hidden){const c=cashOf(acct);c.amt=Math.max(0,c.amt-toCashCur(usdAmt,c))}}
        else{let left=Math.min(r.q,ownQty(s));const lots=holdings.filter(h=>h.s===s).sort((a,b)=>(a.acct===acct?-1:1)-(b.acct===acct?-1:1)||(a.d||"").localeCompare(b.d||""));
          for(const h of lots){if(left<=1e-12)break;const take=Math.min(h.q,left);h.q-=take;left-=take}holdings=holdings.filter(h=>h.q>1e-9);
          if(useCash.checked){let c=cashOf(acct);if(!c){c={id:Math.random().toString(36).slice(2,9),name:acct||t("port.cashL"),amt:0,cur:CUR,rate:0,acct};cash.push(c)}c.amt+=toCashCur(usdAmt,c)}}
        go.disabled=true;logMove({k:m,s,q:r.q,v:usdAmt,acct});saveHoldings();PyMedir.ev(m==="buy"?"compra":"venta",s);close();toast(t(m==="buy"?"hold.savedBuy":"hold.savedSell"));route();if(m==="buy")window.PyIdeas?.compra([s])};
      const g=el("div",{class:"sm-fields"});if(m==="buy")g.append(f1,fU);else g.append(f1,f2);body.append(g);if(m==="buy")body.append(f2,fD);if(m==="sell")body.append(all);body.append(f3,lc,info,go,el("p",{class:"note"},t("hold.note")))};
    const drawEdit=()=>{const lots=holdings.filter(h=>h.s===s);if(!lots.length){body.append(el("p",{class:"note"},t("hold.none")));return}
      lots.forEach(h=>{const r=el("div",{class:"hold-lot"}),q=el("input",{type:"text",inputmode:"decimal",value:h.q.toLocaleString(loc(),{maximumFractionDigits:8,useGrouping:false})}),pxL=h.px?costLocal(h)/h.q:0,pr=el("input",{type:"text",inputmode:"decimal",value:pxL?(Math.round(pxL*100)/100).toLocaleString(loc(),{useGrouping:false}):"",placeholder:t("port.noCost")}),
        ac=el("input",{type:"text",value:h.acct||"",placeholder:t("hold.acct")}),del=el("button",{type:"button",class:"btn sm danger"},t("mkt.del"));
        const lab2=(k,i)=>{const l=el("label",{class:"field"});l.append(el("span",{},k),i);return l};
        r.append(el("span",{class:"note"},h.d?new Date(h.d+"T12:00").toLocaleDateString(loc(),{day:"numeric",month:"short",year:"numeric"}):""),lab2(t("co.qty"),q),lab2(t("hold.pxLocal",{c:CUR}),pr),lab2(t("hold.acct"),ac),del);
        const N=v=>PyParse.num(v);
        /* Si el campo no se tocó se usa el valor guardado: releer "1,125"/"1.125" lo volvía 1125 y el precio redondeado a 2 decimales perdía el costo de monedas baratas */
        let q0=q.value,p0=pr.value;
        const upd=()=>{const nq=q.value===q0?h.q:N(q.value),chP=pr.value!==p0,np=!chP?null:pr.value.trim()?N(pr.value):0;if(!(nq>0)||chP&&(np==null||np<0||Number.isNaN(np))){toast(t("hold.badNum"));q.value=q0=h.q.toLocaleString(loc(),{maximumFractionDigits:8,useGrouping:false});return}h.q=nq;
          /* el precio se corrige en tu moneda: se guarda tal cual (pxo/mo) y en US$ con el dólar del día de compra */
          if(np!=null){if(np>0){const f=h.cur===CUR&&h.fx?h.fx:fxAt(h.d||todayISO());h.pxo=np;h.mo=CUR;h.px=np/f;h.fx=f;h.cur=CUR}else{h.px=null;delete h.pxo;delete h.mo}}h.acct=ac.value.trim();q0=q.value;p0=pr.value;saveHoldings();toast(t("t.saved"))};q.onchange=pr.onchange=ac.onchange=upd;
        del.onclick=()=>{if(!confirm(t("hold.delQ")))return;holdings=holdings.filter(o=>o.id!==h.id);saveHoldings();body.innerHTML="";drawEdit();route()};body.append(r)});
      const ok=el("button",{class:"btn pri",type:"button"},t("hold.done"));ok.onclick=()=>{close();route()};body.append(ok)};
    draw(mode||"buy")})}

Object.assign(TXT,{
"hp.title":["Cómo está repartido tu dinero","How your money is split","Como seu dinheiro está dividido","Répartition de votre argent","So ist dein Geld verteilt"],
"hp.hide":["Ocultar del inicio","Hide from home","Ocultar do início","Masquer de l'accueil","Auf Start ausblenden"],
"hp.hidden":["Oculto. Puedes volver a mostrarlo en Ajustes.","Hidden. You can show it again in Settings.","Oculto. Você pode mostrar de novo em Ajustes.","Masqué. Réaffichable dans Réglages.","Ausgeblendet. In den Einstellungen wieder einblendbar."],
"hp.show":["Mostrar el reparto de tu dinero en el inicio","Show your money split on home","Mostrar a divisão do dinheiro no início","Afficher la répartition sur l'accueil","Verteilung auf Start anzeigen"],
"hp.rest":["{n} más","{n} more","mais {n}","{n} autres","{n} weitere"],
"hold.buy":["Compré más","I bought more","Comprei mais","J’en ai racheté","Nachgekauft"],
"hold.first":["Lo que tengo","What I own","O que eu tenho","Ce que j'ai","Was ich habe"],
"hold.units":["Unidades (opcional)","Units (optional)","Unidades (opcional)","Unités (facultatif)","Stück (optional)"],
"hold.unitsPh":["Ej.: 10 acciones o 50 gramos","E.g. 10 shares or 50 grams","Ex.: 10 ações ou 50 gramas","Ex. : 10 actions ou 50 grammes","Z. B. 10 Aktien oder 50 Gramm"],
"hold.equalsU":["{q} unidades de {s} a {p} cada una: pagaste {a} en total.","{q} units of {s} at {p} each: you paid {a} in total.","{q} unidades de {s} a {p} cada: você pagou {a} no total.","{q} unités de {s} à {p} l'une : {a} payés au total.","{q} Stück {s} zu je {p}: insgesamt {a} bezahlt."],
"hold.need":["Escribe cuánto dinero pusiste o cuántas unidades tienes.","Enter how much you put in or how many units you own.","Digite quanto você colocou ou quantas unidades tem.","Indiquez combien vous avez mis ou combien d'unités vous avez.","Gib an, wie viel du investiert hast oder wie viele Stück du hast."],
"hold.sell":["Vendí","I sold","Vendi","J'ai vendu","Verkauft"],
"hold.edit":["Corregir","Fix","Corrigir","Corriger","Korrigieren"],
"hold.now":["Precio hoy {p} · tienes {q}","Price today {p} · you have {q}","Preço hoje {p} · você tem {q}","Prix {p} · vous avez {q}","Kurs heute {p} · du hast {q}"],
"hold.amtBuy":["¿Cuánto dinero pusiste? ({c})","How much did you put in? ({c})","Quanto você colocou? ({c})","Combien avez-vous mis ? ({c})","Wie viel hast du investiert? ({c})"],
"hold.amtSell":["¿Por cuánto vendiste? ({c})","How much did you sell it for? ({c})","Quanto você vendeu? ({c})","Pour combien avez-vous vendu ? ({c})","Für wie viel verkauft? ({c})"],
"hold.date":["Fecha de la compra","Purchase date","Data da compra","Date d’achat","Kaufdatum"],
"hold.px":["Precio por unidad ({c}, opcional)","Price per unit ({c}, optional)","Preço por unidade ({c}, opcional)","Prix unitaire ({c}, facultatif)","Preis pro Stück ({c}, optional)"],
"hold.pxUSD":["Precio de compra (US$)","Purchase price (US$)","Preço de compra (US$)","Prix d'achat ($US)","Kaufpreis (US$)"],
"hold.acct":["¿En qué app o bróker?","Which app or broker?","Em qual app ou corretora?","Quelle app ou quel courtier ?","Welche App / welcher Broker?"],
"hold.newAcct":["Otra app…","Other app…","Outro app…","Autre app…","Andere App…"],
"hold.newAcctPh":["Ej.: Nu, Bancolombia","E.g. Revolut, Fidelity","Ex.: Nubank, XP","Ex. : Boursorama, Trade Republic","z. B. Trade Republic, Scalable"],
"hold.fromCash":["Descontarlo de mi efectivo en esa app","Take it from my cash in that app","Descontar do meu saldo nesse app","Le déduire de mes liquidités dans cette app","Von meinem Guthaben in der App abziehen"],
"hold.toCash":["Sumarlo a mi efectivo en esa app","Add it to my cash in that app","Somar ao meu saldo nesse app","L'ajouter à mes liquidités dans cette app","Zu meinem Guthaben in der App hinzufügen"],
"hold.all":["Vendí todo","I sold everything","Vendi tudo","Tout vendu","Alles verkauft"],
"hold.tooMuch":["Solo tienes {q} unidades (unos {v}). Escribe un monto menor o toca «Vendí todo».","You only have {q} units (about {v}). Enter a smaller amount or tap “I sold everything”.","Você só tem {q} unidades (cerca de {v}). Digite um valor menor ou toque em «Vendi tudo».","Vous n'avez que {q} unités (environ {v}). Saisissez un montant plus petit ou touchez « Tout vendu ».","Du hast nur {q} Einheiten (etwa {v}). Gib einen kleineren Betrag ein oder tippe auf „Alles verkauft“."],
"hold.badNum":["Ese número no se entiende; no se guardó. Ejemplo: 0,5","That number isn't valid; nothing was saved. Example: 0.5","Esse número não é válido; nada foi salvo. Exemplo: 0,5","Ce nombre n'est pas valide ; rien n'a été enregistré. Exemple : 0,5","Diese Zahl ist ungültig; nichts gespeichert. Beispiel: 0,5"],
"hold.equals":["Son unas {q} unidades de {s}.","That's about {q} units of {s}.","São cerca de {q} unidades de {s}.","Environ {q} unités de {s}.","Etwa {q} Anteile von {s}."],
"hold.saveBuy":["Guardar compra","Save purchase","Salvar compra","Enregistrer l'achat","Kauf speichern"],
"hold.saveSell":["Guardar venta","Save sale","Salvar venda","Enregistrer la vente","Verkauf speichern"],
"hold.savedBuy":["Compra anotada.","Purchase saved.","Compra anotada.","Achat enregistré.","Kauf gespeichert."],
"hold.savedSell":["Venta anotada.","Sale saved.","Venda anotada.","Vente enregistrée.","Verkauf gespeichert."],
"hold.note":["Solo se anota aquí: Seed no compra ni vende nada en tu bróker.","This only records it here: Seed doesn't buy or sell anything at your broker.","Só anota aqui: o Seed não compra nem vende nada na sua corretora.","Simple note : Seed n'achète ni ne vend rien chez votre courtier.","Nur eine Notiz: Seed kauft oder verkauft nichts bei deinem Broker."],
"hold.none":["No tienes esta empresa anotada.","You don't have this company recorded.","Você não tem esta empresa anotada.","Cette entreprise n'est pas enregistrée.","Dieses Unternehmen ist nicht eingetragen."],
"hold.delQ":["¿Borrar esta compra?","Delete this purchase?","Apagar esta compra?","Supprimer cet achat ?","Diesen Kauf löschen?"],
"hold.done":["Listo","Done","Pronto","Terminé","Fertig"],
"port.noBroker":["Sin bróker","No broker","Sem corretora","Sans courtier","Ohne Broker"],
"div.wait":["Buscando los dividendos de lo que anotaste…","Looking up dividends for what you added…","Buscando os dividendos do que você anotou…","Recherche des dividendes de ce que vous avez ajouté…","Dividenden für deine Einträge werden gesucht…"],
"hold.pxLocal":["Precio de compra por unidad ({c})","Purchase price per unit ({c})","Preço de compra por unidade ({c})","Prix d'achat unitaire ({c})","Kaufpreis pro Stück ({c})"],
"co.haveIt":["Ya tengo de esta","I already own this","Já tenho desta","J'en possède déjà","Habe ich schon"],
"co.notOwn":["No la tienes anotada en tu cartera.","Not in your portfolio yet.","Não está na sua carteira.","Pas encore dans votre portefeuille.","Noch nicht in deinem Depot."],
"hold.btn":["Compré · Vendí · Corregir","Bought · Sold · Fix","Comprei · Vendi · Corrigir","Achat · Vente · Corriger","Kauf · Verkauf · Korrektur"]
});

/* ---------- Dónde invertir (brókers por perfil, con enlaces de afiliado declarados) ----------
   Los enlaces salen de PY_CONFIG.afiliados; si están vacíos se usa la web oficial sin comisión.
   "patrocinado: true" en config marca un bróker como pagado (se muestra la etiqueta). */
const BROKERS=[
  {id:"hapi",n:"Hapi",web:"https://hapi.trade",perfil:"start",tags:["br.t.frac","br.t.latam","br.t.noMin"]},
  {id:"ibkr",n:"Interactive Brokers",web:"https://www.interactivebrokers.com",perfil:"more",tags:["br.t.cheap","br.t.world","br.t.pro"]},
  {id:"etoro",n:"eToro",web:"https://www.etoro.com",perfil:"more",tags:["br.t.frac","br.t.easy","br.t.copy"]},
  {id:"binance",n:"Binance",web:"https://www.binance.com",perfil:"crypto",tags:["br.t.crypto","br.t.big"]}];
function openBrokers(){PyMedir.ev("brokers","abrir");const A=(window.PY_CONFIG||{}).afiliados||{};
  sheet((s,close)=>{s.append(el("h2",{},t("br.title")),el("p",{class:"sm-disc first"},t("br.disc")," ",el("a",{href:"https://www.superfinanciera.gov.co/",target:"_blank",rel:"noopener"},t("br.sfc"))));
    const amt=totals().totalUSD,plan=anPlan(),pm=planMonthly()/fxNow();
    const mine=amt>5000||pm>300?"more":"start";
    [["start","br.p.start","br.p.startS"],["more","br.p.more","br.p.moreS"],["crypto","br.p.crypto","br.p.cryptoS"]].forEach(([k,h,sub])=>{
      const c=el("div",{class:"an-block"});const hd=el("h3",{},t(h));c.append(hd,el("p",{class:"small muted"},t(sub)));
      BROKERS.filter(b=>b.perfil===k).forEach(b=>{const cfg=A[b.id]||{},url=typeof cfg==="string"?cfg:cfg.url,aff=!!url,spon=!!cfg.patrocinado;
        const card=el("div",{class:"br-card"}),top=el("div",{class:"br-top"});top.append(el("b",{},b.n));
        const lb=el("span",{class:"br-labels"});if(spon)lb.append(el("span",{class:"br-lab spon"},t("br.spon")));if(aff)lb.append(el("span",{class:"br-lab"},t("br.aff")));top.append(lb);
        card.append(top,el("p",{class:"small"},t("br.d."+b.id)));const tg=el("div",{class:"br-tags"});b.tags.forEach(x=>tg.append(el("span",{},t(x))));card.append(tg);
        const go=el("a",{class:"btn sm",href:url||b.web,target:"_blank",rel:"noopener sponsored"},t("br.open",{n:b.n})+" ↗");go.onclick=()=>PyMedir.ev("broker_clic",b.id);card.append(go);c.append(card)});
      s.append(c)});
    s.append(el("p",{class:"sm-disc"},t("br.disc2")))})}
Object.assign(TXT,{
"br.title":["Dónde invertir","Where to invest","Onde investir","Où investir","Wo investieren"],
"br.menu":["Apps y brókers, comparados", "Apps and brokers, compared", "Apps e corretoras, comparadas", "Apps et courtiers, comparés", "Apps und Broker im Vergleich"],
"br.sfc":["Verifica en la Superfinanciera ↗","Check the regulator ↗","Verifique no regulador ↗","Vérifiez auprès du régulateur ↗","Beim Regulator prüfen ↗"],
"br.disc":["Info general, no consejo. Algunos enlaces nos dan comisión. Revisa que el bróker esté autorizado en tu país.", "General info, not advice. Some links earn us a commission. Check the broker is authorized in your country.", "Info geral, não conselho. Alguns links nos dão comissão. Verifique se a corretora é autorizada no seu país.", "Info générale, pas un conseil. Certains liens nous rapportent une commission. Vérifiez l'agrément du courtier.", "Allgemeine Info, keine Beratung. Manche Links bringen uns Provision. Prüfe die Zulassung des Brokers."],
"br.disc2":["Las condiciones (costos, mínimos, promociones) cambian: confírmalas en la web de cada bróker. Invertir tiene riesgos.","Conditions (fees, minimums, promotions) change: confirm them on each broker's site. Investing involves risk.","As condições mudam: confirme no site de cada corretora. Investir tem riscos.","Les conditions changent : vérifiez-les sur le site de chaque courtier. Investir comporte des risques.","Konditionen ändern sich: auf der Website des Brokers prüfen. Geldanlage ist riskant."],
"br.forYou":["más simple", "simplest", "mais simples", "plus simple", "am einfachsten"],
"br.spon":["Patrocinado","Sponsored","Patrocinado","Sponsorisé","Gesponsert"],
"br.aff":["Enlace de afiliado","Affiliate link","Link de afiliado","Lien affilié","Affiliate-Link"],
"br.open":["Ir a {n}","Go to {n}","Ir para {n}","Aller sur {n}","Zu {n}"],
"br.p.start":["Empiezo con poco","Starting small","Começando com pouco","Je commence petit","Ich fange klein an"],
"br.p.startS":["Montos pequeños, de vez en cuando, desde el celular.","Small amounts, now and then, from your phone.","Valores pequenos, de vez em quando, pelo celular.","Petits montants, de temps en temps, depuis le mobile.","Kleine Beträge ab und zu, per Handy."],
"br.p.more":["Invierto más y más seguido","Investing more, more often","Invisto mais e com frequência","J'investis plus et plus souvent","Ich investiere mehr und öfter"],
"br.p.moreS":["Montos más grandes o muchas operaciones: importan los costos y la variedad de mercados.","Bigger amounts or many trades: costs and market range matter.","Valores maiores ou muitas operações: custos e variedade de mercados importam.","Montants plus élevés ou nombreuses opérations : coûts et choix de marchés comptent.","Größere Beträge oder viele Trades: Kosten und Marktauswahl zählen."],
"br.p.crypto":["Solo cripto","Crypto only","Só cripto","Crypto uniquement","Nur Krypto"],
"br.p.cryptoS":["Para comprar Bitcoin y otras criptomonedas. Se mueven mucho más que las acciones.","To buy Bitcoin and other cryptos. They move much more than stocks.","Para comprar Bitcoin e outras criptos. Oscilam muito mais que ações.","Pour acheter du Bitcoin et d'autres cryptos. Bien plus volatiles que les actions.","Für Bitcoin und andere Kryptos. Schwanken viel stärker als Aktien."],
"br.d.hapi":["App latinoamericana para comprar acciones y fondos de EE. UU. por fracciones, desde montos muy pequeños.","Latin American app to buy fractional US stocks and funds from very small amounts.","App latino-americano para comprar frações de ações e fundos dos EUA com valores bem pequenos.","App latino-américaine pour acheter des fractions d'actions et fonds US dès de petits montants.","Lateinamerikanische App für US-Aktien und -Fonds in Bruchteilen ab sehr kleinen Beträgen."],
"br.d.ibkr":["Bróker internacional grande, con costos bajos y acceso a muchas bolsas del mundo. Pensado para quien invierte más.","Large international broker with low costs and access to many world exchanges. Suited to bigger investors.","Grande corretora internacional, custos baixos e acesso a muitas bolsas. Para quem investe mais.","Grand courtier international, frais bas et accès à de nombreuses bourses. Pour investisseurs plus importants.","Großer internationaler Broker, niedrige Kosten, viele Börsen weltweit. Für größere Anleger."],
"br.d.etoro":["Plataforma internacional fácil de usar, con acciones por fracciones y la opción de ver lo que hacen otros inversores.","Easy international platform with fractional shares and the option to see what other investors do.","Plataforma internacional fácil, com frações de ações e a opção de ver outros investidores.","Plateforme internationale simple, actions fractionnées et possibilité de voir d'autres investisseurs.","Einfache internationale Plattform mit Bruchteilsaktien und Einblick in andere Anleger."],
"br.d.binance":["La plataforma de cripto más grande del mundo. Muchas monedas y costos bajos; revisa si está habilitada en tu país.","World's largest crypto exchange. Many coins and low fees; check it is available in your country.","A maior plataforma de cripto do mundo. Muitas moedas e taxas baixas; verifique se está disponível no seu país.","Plus grande plateforme crypto au monde. Nombreuses cryptos, frais bas ; vérifiez sa disponibilité.","Größte Krypto-Börse der Welt. Viele Coins, niedrige Gebühren; Verfügbarkeit im Land prüfen."],
"br.t.frac":["Fracciones","Fractions","Frações","Fractions","Bruchteile"],
"br.t.latam":["Para Latinoamérica","For Latin America","Para a América Latina","Pour l'Amérique latine","Für Lateinamerika"],
"br.t.noMin":["Sin mínimo alto","No high minimum","Sem mínimo alto","Pas de minimum élevé","Kein hohes Minimum"],
"br.t.cheap":["Costos bajos","Low costs","Custos baixos","Frais bas","Niedrige Kosten"],
"br.t.world":["Muchos mercados","Many markets","Muitos mercados","Nombreux marchés","Viele Märkte"],
"br.t.pro":["Más completo","More complete","Mais completo","Plus complet","Umfangreicher"],
"br.t.easy":["Fácil","Easy","Fácil","Simple","Einfach"],
"br.t.copy":["Ver a otros inversores","See other investors","Ver outros investidores","Voir d'autres investisseurs","Andere Anleger sehen"],
"br.t.crypto":["Cripto","Crypto","Cripto","Crypto","Krypto"],
"br.t.big":["Muy grande","Very large","Muito grande","Très grand","Sehr groß"],
"co.where":["¿Dónde comprarla?","Where to buy it?","Onde comprar?","Où l'acheter ?","Wo kaufen?"]
});
