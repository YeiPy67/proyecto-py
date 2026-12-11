"use strict";
/* Proyecto Py — permisos (lo que la gente llama "cookies") y medición de uso.
   - La app no usa cookies. Guarda tus cosas en este dispositivo (localStorage "py.*").
   - Estadísticas de uso: OPCIONALES y apagadas hasta que la persona acepta.
     Se mandan a la tabla "eventos" de Supabase (ver supabase/eventos.sql). Nunca montos, cantidades,
     correo ni nombre: solo qué pantallas y funciones se usan, idioma, tipo de aparato y zona horaria.
   - El id anónimo vive en "pya.*" (no en "py.*") para que NUNCA se sincronice con la cuenta.
   - Anuncios personalizados: solo se guarda la elección; hoy los anuncios son promos propias de Py. */
const PyMedir=(()=>{
  const CFG=window.PY_CONFIG||{},VER="py-v15";
  const ls={get(k){try{return localStorage.getItem("pya."+k)}catch(e){return null}},set(k,v){try{localStorage.setItem("pya."+k,v)}catch(e){}},del(k){try{localStorage.removeItem("pya."+k)}catch(e){}}};
  const uuid=()=>crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
  const gpc=!!navigator.globalPrivacyControl;
  const consent=()=>store.get("consent",null);           // {stats:bool, ads:bool, fecha}
  const on=()=>!!(consent()?.stats&&CFG.supabaseUrl&&!SHOT_SAFE());
  function SHOT_SAFE(){return typeof IS_SHOT!=="undefined"&&IS_SHOT}
  const sesion=uuid();let cola=[],timer=null,ultimaVista="",reciente=[];
  const disp=()=>{const w=Math.min(screen.width,screen.height);return w<600?"movil":w<1000?"tablet":"pc"};
  const instalada=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  function aid(){let a=ls.get("aid");if(!a){a=uuid();ls.set("aid",a)}return a}
  function ev(tipo,dato="",vista){if(!on())return;
    const e={anon:aid(),sesion,tipo:String(tipo).slice(0,40),vista:(vista??(typeof VIEW!=="undefined"?VIEW:"")).slice(0,40),dato:String(dato||"").slice(0,60),
      idioma:typeof LANG!=="undefined"?LANG:"",disp:disp(),instalada:instalada(),zona:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40),version:VER,creado:new Date().toISOString()};
    cola.push(e);reciente.unshift(e);reciente=reciente.slice(0,30);clearTimeout(timer);timer=setTimeout(flush,cola.length>=20?0:8000)}
  /* Un conteo suelto para acciones que la persona pide a propósito (p. ej. «Avísame cuando abra Premium»).
     Con estadísticas aceptadas va por ev(). Sin ellas se manda UNA fila sin identificador: anon y sesión son
     aleatorios y no se guardan, sin zona horaria ni aparato instalado. No se puede unir con nada más. */
  function contar(tipo,dato=""){if(on())return ev(tipo,dato);if(!CFG.supabaseUrl||SHOT_SAFE())return;
    const e={anon:uuid(),sesion:uuid(),tipo:String(tipo).slice(0,40),vista:(typeof VIEW!=="undefined"?VIEW:"").slice(0,40),dato:String(dato||"").slice(0,60),idioma:typeof LANG!=="undefined"?LANG:"",version:VER};
    fetch(CFG.supabaseUrl+"/rest/v1/eventos",{method:"POST",keepalive:true,headers:{apikey:CFG.supabaseKey,Authorization:"Bearer "+CFG.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify([e])}).catch(()=>{})}
  function flush(keep){if(!cola.length||!on())return;const lote=cola.splice(0,50);
    fetch(CFG.supabaseUrl+"/rest/v1/eventos",{method:"POST",keepalive:!!keep,headers:{apikey:CFG.supabaseKey,Authorization:"Bearer "+CFG.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(lote.map(({creado,...x})=>x))})
      .catch(()=>{})}
  addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush(true)});
  let abierto=false;
  function vista(v,arg){if(!on())return;if(!abierto){abierto=true;ev("abrir",document.documentElement.dataset.theme||"",v)}
    const k=v+"?"+arg;if(k===ultimaVista)return;ultimaVista=k;ev("vista",/^[A-Z0-9^=.\-]{1,12}$/.test(arg)?arg:"",v)}
  function guardar(c){store.set("consent",Object.assign({},c,{fecha:new Date().toISOString().slice(0,10),v:1}));
    if(!c.stats){cola=[];ls.del("aid")}else{abierto=false;ultimaVista="";vista(typeof VIEW!=="undefined"?VIEW:"home","")}
    window.PyAnuncios?.cambio?.(c.ads)}
  async function borrar(){const a=ls.get("aid");cola=[];reciente=[];if(!a||!CFG.supabaseUrl){ls.del("aid");return true}
    try{const r=await fetch(CFG.supabaseUrl+"/rest/v1/rpc/borrar_mis_eventos",{method:"POST",headers:{apikey:CFG.supabaseKey,Authorization:"Bearer "+CFG.supabaseKey,"Content-Type":"application/json"},body:JSON.stringify({p_anon:a})});
      if(!r.ok)return false;ls.del("aid");return true}catch(e){return false}}

  /* ---- Aviso la primera vez (después de la bienvenida y del recorrido) ---- */
  const ocupado=()=>[...document.querySelectorAll(".wel,#onb,.sheet-wrap,#inter,.vid-full,.tour,#acctWall,#impModal")].some(e=>e.getClientRects().length&&!e.hidden);
  let esperando=false;
  /* Se pregunta DESPUÉS del primer valor: cuando la persona ya vio su dinero un rato (o en una visita posterior).
     Antes salía en la primera pantalla, encima del muro y del recorrido (prueba con 5 personas). */
  let valorT=0;
  function listo(){if(store.get("visits",0)>=1)return true;const tiene=(typeof holdings!=="undefined"&&holdings.length)||(typeof cash!=="undefined"&&cash.length);
    let at=store.get("valorAt",0);if(!at&&tiene&&/^(home|portfolio)$/.test(typeof VIEW!=="undefined"?VIEW:"")){at=Date.now();store.set("valorAt",at)}
    if(!at)return false;const falta=at+25000-Date.now();if(falta<=0)return true;clearTimeout(valorT);valorT=setTimeout(quizas,falta+200);return false}
  function quizas(){if(consent()||esperando)return;const fz=new URLSearchParams(location.search).has("consent");if(SHOT_SAFE()&&!fz)return;if(!store.get("onboarded")&&!fz)return;if(fz){aviso();$("consent").classList.add("on");return}
    if(!listo())return;
    esperando=true;let n=0;const t0=setInterval(()=>{if(++n>120){clearInterval(t0);esperando=false;return}if(ocupado())return;clearInterval(t0);esperando=false;if(!consent())aviso()},1000)}
  /* Franja discreta abajo (prueba de usabilidad 2: la tarjeta flotante tapaba la cifra de «Tu dinero hoy»).
     No es modal: ocupa su propio espacio al final de la pantalla y el contenido se corre hacia arriba. */
  function aviso(){if($("consent"))return;const b=el("div",{class:"consent",id:"consent",role:"region","aria-labelledby":"consentT"});
    const conAds=!!CFG.adsense?.client,tx=el("p",{class:"consent-tx"});tx.append(el("b",{id:"consentT"},t("pv.askT"))," ",t(gpc?"pv.askGpc":conAds?"pv.askAds":"pv.askShort")," ",el("a",{href:"legal.html#privacidad"},t("pv.policy")));
    const r=el("div",{class:"consent-acts"}),si=el("button",{class:"btn sm",type:"button"},t("pv.yes")),no=el("button",{class:"btn sm",type:"button"},t("pv.no")),el2=el("button",{class:"btn sm ghost",type:"button"},t("pv.choose"));
    const alto=()=>document.documentElement.style.setProperty("--consentH",b.offsetHeight+"px");
    const cerrar=()=>{b.classList.add("bye");document.documentElement.classList.remove("consent-on");removeEventListener("resize",alto);setTimeout(()=>b.remove(),300)};
    si.onclick=()=>{guardar({stats:true,ads:conAds});cerrar();toast(t("pv.thanks"))};
    no.onclick=()=>{guardar({stats:false,ads:false});cerrar()};
    el2.onclick=()=>{cerrar();location.hash="#settings";setTimeout(()=>$("privCard")?.scrollIntoView({behavior:"smooth",block:"center"}),350)};
    r.append(si,no,el2);b.append(tx,r);document.body.append(b);alto();addEventListener("resize",alto);document.documentElement.classList.add("consent-on");requestAnimationFrame(()=>b.classList.add("on"))}

  /* ---- Tarjeta en Ajustes ---- */
  function draw(){const c=$("privCard");if(!c)return;c.innerHTML="";const cs=consent()||{stats:false,ads:false};
    c.append(el("span",{class:"lbl"},t("pv.title")),el("p",{class:"small muted"},t("pv.noCookies")));
    const fila=(clave,tit,sub,fijo)=>{const l=el("label",{class:"pv-row"}),i=el("input",{type:"checkbox"});i.checked=fijo?true:!!cs[clave];i.disabled=!!fijo;
      if(!fijo)i.onchange=()=>{const n=Object.assign({},consent()||{stats:false,ads:false});n[clave]=i.checked;guardar(n);draw();toast(t("t.saved"))};
      const tx=el("span",{});tx.append(el("b",{},tit),el("small",{class:"muted"},sub));l.append(i,tx);return l};
    c.append(fila("need",t("pv.need"),t("pv.needS"),true),fila("stats",t("pv.stats"),t("pv.statsS")),fila("ads",t("pv.ads"),t("pv.adsS")));
    if(gpc)c.append(el("p",{class:"note"},t("pv.gpc")));
    const r=el("div",{class:"row"}),ver=el("button",{class:"btn sm",type:"button"},t("pv.see")),bor=el("button",{class:"btn sm danger",type:"button"},t("pv.del"));
    ver.onclick=()=>sheet(s=>{s.append(el("h2",{},t("pv.see")),el("p",{class:"small muted"},t("pv.seeS")));
      const pre=el("pre",{class:"pv-pre"});pre.textContent=reciente.length?JSON.stringify(reciente.map(({anon,sesion,...x})=>x),null,1):t("pv.none");s.append(pre)});
    bor.onclick=async()=>{bor.disabled=true;const ok=await borrar();bor.disabled=false;toast(ok?t("pv.deleted"):t("pv.delErr"))};
    r.append(ver,bor);c.append(r);
    const lk=el("div",{class:"row small"});lk.append(el("a",{href:"legal.html#privacidad"},t("pv.policy")),el("a",{href:"legal.html#terminos"},t("pv.terms")),el("a",{href:"legal.html#cookies"},t("pv.cookiesL")));c.append(lk)}
  return{ev,contar,vista,quizas,draw,flush,consent,borrar};
})();

Object.assign(TXT,{
"acc.badMail":["Revisa el correo: parece incompleto (ejemplo: nombre@gmail.com).","Check the email: it looks incomplete (e.g. name@gmail.com).","Confira o e-mail: parece incompleto (ex.: nome@gmail.com).","Vérifiez l'e-mail : il semble incomplet (ex. : nom@gmail.com).","Prüfe die E-Mail: sie wirkt unvollständig (z. B. name@gmail.com)."],
"pv.askT":["¿Nos ayudas a mejorar Seed?","Help us improve Seed?","Ajuda a melhorar o Seed?","Vous nous aidez à améliorer Seed ?","Hilfst du, Seed zu verbessern?"],
"pv.ask":["Si aceptas, contamos de forma anónima qué pantallas y funciones se usan. Nunca tus montos, tus inversiones, tu correo ni tu nombre. Puedes cambiarlo cuando quieras en Ajustes.","If you agree, we anonymously count which screens and features are used. Never your amounts, investments, email or name. You can change it anytime in Settings.","Se aceitar, contamos de forma anônima quais telas e funções são usadas. Nunca seus valores, investimentos, e-mail ou nome. Pode mudar quando quiser em Ajustes.","Si vous acceptez, nous comptons anonymement les écrans et fonctions utilisés. Jamais vos montants, placements, e-mail ou nom. Modifiable à tout moment dans Réglages.","Wenn du zustimmst, zählen wir anonym, welche Ansichten und Funktionen genutzt werden. Nie Beträge, Anlagen, E-Mail oder Name. Jederzeit in den Einstellungen änderbar."],
"pv.askAds":["Si aceptas, contamos de forma anónima qué pantallas se usan y los anuncios que ves (que mantienen Seed gratis) se eligen según tus intereses. Nunca tus montos, inversiones, correo ni nombre. Si rechazas, igual ves anuncios, pero genéricos. Cámbialo cuando quieras en Ajustes.","If you agree, we anonymously count which screens are used and the ads you see (which keep Seed free) are chosen by your interests. Never your amounts, investments, email or name. If you decline, you still see ads, but generic ones. Change it anytime in Settings.","Se aceitar, contamos de forma anônima as telas usadas e os anúncios que você vê (que mantêm o Seed grátis) são escolhidos pelos seus interesses. Nunca seus valores, investimentos, e-mail ou nome. Se recusar, ainda verá anúncios, mas genéricos. Mude quando quiser em Ajustes.","Si vous acceptez, nous comptons anonymement les écrans utilisés et les publicités (qui gardent Seed gratuit) sont choisies selon vos intérêts. Jamais vos montants, placements, e-mail ou nom. Si vous refusez, vous verrez des publicités génériques. Modifiable dans Réglages.","Wenn du zustimmst, zählen wir anonym die genutzten Ansichten und die Werbung (die Seed kostenlos hält) wird nach deinen Interessen gewählt. Nie Beträge, Anlagen, E-Mail oder Name. Lehnst du ab, siehst du allgemeine Werbung. Jederzeit in den Einstellungen änderbar."],
"pv.askGpc":["Tu navegador pide no compartir datos (GPC), así que todo está apagado. Si igual quieres ayudar, puedes aceptar: contamos de forma anónima qué pantallas se usan, nunca tus montos ni tus datos.","Your browser asks not to share data (GPC), so everything is off. If you still want to help, you can agree: we anonymously count which screens are used, never your amounts or details.","Seu navegador pede para não compartilhar dados (GPC), então tudo está desligado. Se ainda quiser ajudar, pode aceitar: contamos de forma anônima as telas usadas, nunca seus valores.","Votre navigateur demande de ne pas partager de données (GPC) : tout est désactivé. Vous pouvez quand même accepter : comptage anonyme des écrans, jamais vos montants.","Dein Browser bittet, keine Daten zu teilen (GPC), daher ist alles aus. Du kannst trotzdem zustimmen: anonyme Zählung der Ansichten, nie deine Beträge."],
"pv.askShort":["Contamos de forma anónima qué pantallas se usan, nunca tu dinero, tu correo ni tu nombre.","We anonymously count which screens are used, never your money, email or name.","Contamos de forma anônima quais telas são usadas, nunca seu dinheiro, e-mail ou nome.","Nous comptons anonymement les écrans utilisés, jamais votre argent, votre e-mail ni votre nom.","Wir zählen anonym, welche Bildschirme genutzt werden, nie dein Geld, deine E-Mail oder deinen Namen."],
"pv.yes":["Aceptar","Accept","Aceitar","Accepter","Akzeptieren"],
"pv.no":["Rechazar","Decline","Recusar","Refuser","Ablehnen"],
"pv.choose":["Elegir","Choose","Escolher","Choisir","Auswählen"],
"pv.thanks":["¡Gracias! Nos ayuda a mejorar.","Thanks! It helps us improve.","Obrigado! Isso nos ajuda.","Merci ! Cela nous aide.","Danke! Das hilft uns."],
"pv.policy":["Política de privacidad","Privacy policy","Política de privacidade","Politique de confidentialité","Datenschutzerklärung"],
"pv.terms":["Términos de uso","Terms of use","Termos de uso","Conditions d'utilisation","Nutzungsbedingungen"],
"pv.cookiesL":["Cookies y permisos","Cookies & permissions","Cookies e permissões","Cookies et autorisations","Cookies & Berechtigungen"],
"pv.legalShort":["Términos y privacidad","Terms & privacy","Termos e privacidade","Conditions et confidentialité","AGB & Datenschutz"],
"acc.auth1":["Al crear tu cuenta confirmas que tienes 18 años o más, aceptas los","By creating an account you confirm you are 18 or older, accept the","Ao criar sua conta você confirma ter 18 anos ou mais, aceita os","En créant un compte, vous confirmez avoir 18 ans ou plus, acceptez les","Mit dem Konto bestätigst du, mindestens 18 zu sein, akzeptierst die"],
"acc.auth2":["y autorizas el tratamiento de tus datos como explica la","and authorize the processing of your data as described in the","e autoriza o tratamento dos seus dados conforme a","et autorisez le traitement de vos données selon la","und erlaubst die Verarbeitung deiner Daten gemäß der"],
"imp.dupT":["Ya tenías anotado: {s}","You already had: {s}","Você já tinha: {s}","Vous aviez déjà : {s}","Bereits eingetragen: {s}"],
"imp.dupR":["Reemplazar con lo de la captura","Replace with the screenshot","Substituir pelo da captura","Remplacer par la capture","Durch Screenshot ersetzen"],
"imp.dupRs":["Lo normal: la captura muestra lo que tienes hoy en total.","Usual choice: the screenshot shows your total today.","O normal: a captura mostra seu total hoje.","Le plus courant : la capture montre votre total actuel.","Üblich: Der Screenshot zeigt deinen heutigen Gesamtbestand."],
"imp.dupAs2":["Compraste más: se suma a lo que ya tenías.","You bought more: it's added to what you had.","Você comprou mais: soma ao que já tinha.","Vous avez acheté plus : cela s'ajoute à ce que vous aviez.","Du hast nachgekauft: wird zum Bestand addiert."],
"imp.dupR2":["Reemplazar lo que tenía","Replace what I had","Substituir o que eu tinha","Remplacer ce que j'avais","Bisherigen Bestand ersetzen"],
"imp.dupRs2":["Solo si lo que escribiste es todo lo que tienes hoy.","Only if what you wrote is everything you own today.","Só se o que escreveu é tudo o que você tem hoje.","Seulement si ce que vous avez écrit est tout ce que vous possédez.","Nur wenn das Geschriebene dein ganzer heutiger Bestand ist."],
"imp.sellHint":["Las ventas se anotan en la empresa: tócala y usa «Vendí».","Sales go on the company page: open it and tap “I sold”.","Vendas se anotam na empresa: abra-a e toque em «Vendi».","Les ventes se notent sur la page de l'entreprise : « J'ai vendu ».","Verkäufe trägst du auf der Unternehmensseite ein: „Verkauft“."],
"imp.cashHint":["El efectivo anótalo en Cartera › Ahorro y efectivo (ahí eliges la moneda).","Add cash in Portfolio › Savings and cash (you pick the currency there).","Anote o dinheiro em Carteira › Poupança e saldo (lá você escolhe a moeda).","Notez les liquidités dans Portefeuille › Épargne (vous y choisissez la devise).","Bargeld trägst du unter Portfolio › Ersparnisse ein (dort wählst du die Währung)."],
"imp.dupA":["Sumar como compra nueva","Add as a new purchase","Somar como nova compra","Ajouter comme nouvel achat","Als neuen Kauf hinzufügen"],
"imp.dupAs":["Solo si compraste más y la captura muestra solo esa compra.","Only if you bought more and the screenshot shows just that purchase.","Só se comprou mais e a captura mostra só essa compra.","Seulement si la capture ne montre que ce nouvel achat.","Nur wenn der Screenshot nur diesen Zukauf zeigt."],
"pv.title":["Privacidad","Privacy","Privacidade","Confidentialité","Datenschutz"],
"pv.noCookies":["Seed no usa cookies. Lo tuyo se guarda en este aparato (y en tu cuenta, si inicias sesión). Tú decides lo opcional:","Seed doesn’t use cookies. Your data is stored on this device (and in your account, if you sign in). You decide the optional parts:","O Seed não usa cookies. Suas coisas ficam neste aparelho (e na sua conta, se entrar). Você decide o opcional:","Seed n'utilise pas de cookies. Vos données restent sur cet appareil (et dans votre compte si vous êtes connecté). Vous choisissez l'optionnel :","Seed nutzt keine Cookies. Deine Daten bleiben auf diesem Gerät (und in deinem Konto, wenn angemeldet). Optionales entscheidest du:"],
"pv.need":["Necesario","Necessary","Necessário","Nécessaire","Notwendig"],
"pv.needS":["Tus compras, ajustes y sesión. Sin esto la app no funciona.","Your purchases, settings and session. The app can't work without it.","Suas compras, ajustes e sessão. Sem isso o app não funciona.","Vos achats, réglages et session. Indispensable au fonctionnement.","Deine Käufe, Einstellungen und Sitzung. Ohne geht die App nicht."],
"pv.stats":["Estadísticas de uso (anónimas)","Usage statistics (anonymous)","Estatísticas de uso (anônimas)","Statistiques d'utilisation (anonymes)","Nutzungsstatistik (anonym)"],
"pv.statsS":["Qué pantallas y funciones se usan, idioma, tipo de aparato y zona horaria. Nunca montos ni datos personales.","Which screens and features are used, language, device type and time zone. Never amounts or personal data.","Quais telas e funções são usadas, idioma, tipo de aparelho e fuso. Nunca valores nem dados pessoais.","Écrans et fonctions utilisés, langue, type d'appareil et fuseau horaire. Jamais de montants ni de données personnelles.","Genutzte Ansichten und Funktionen, Sprache, Gerätetyp und Zeitzone. Nie Beträge oder persönliche Daten."],
"pv.ads":["Anuncios personalizados","Personalized ads","Anúncios personalizados","Publicités personnalisées","Personalisierte Werbung"],
"pv.adsS":["Hoy no hay anuncios reales. Si los hay en el futuro, solo serán personalizados si esto está encendido.","There are no real ads today. If there are in the future, they will only be personalized if this is on.","Hoje não há anúncios reais. Se houver no futuro, só serão personalizados com isto ligado.","Aucune vraie publicité aujourd'hui. À l'avenir, elles ne seront personnalisées que si ceci est activé.","Heute gibt es keine echte Werbung. Künftig nur personalisiert, wenn dies an ist."],
"pv.gpc":["Tu navegador tiene activado «No compartir» (GPC). Lo respetamos: lo opcional empieza apagado.","Your browser has \"Do not share\" (GPC) on. We respect it: optional parts start off.","Seu navegador tem «Não compartilhar» (GPC) ativo. Respeitamos: o opcional começa desligado.","Votre navigateur a « Ne pas partager » (GPC) activé. Nous le respectons : l'optionnel est désactivé.","Dein Browser hat „Nicht teilen“ (GPC) aktiv. Wir respektieren das: Optionales ist aus."],
"pv.see":["Ver qué se envía","See what is sent","Ver o que é enviado","Voir ce qui est envoyé","Ansehen, was gesendet wird"],
"pv.seeS":["Lo último que esta app contó en esta visita, tal cual se envía (sin el id anónimo).","The latest things this app counted on this visit, exactly as sent (without the anonymous id).","O que o app contou nesta visita, como é enviado (sem o id anônimo).","Ce que l'app a compté pendant cette visite, tel qu'envoyé (sans l'identifiant anonyme).","Was die App bei diesem Besuch gezählt hat, wie gesendet (ohne anonyme ID)."],
"pv.none":["Nada todavía (o las estadísticas están apagadas).","Nothing yet (or statistics are off).","Nada ainda (ou as estatísticas estão desligadas).","Rien pour l'instant (ou statistiques désactivées).","Noch nichts (oder Statistik ist aus)."],
"pv.del":["Borrar mis datos de uso","Delete my usage data","Apagar meus dados de uso","Supprimer mes données d'utilisation","Meine Nutzungsdaten löschen"],
"pv.deleted":["Listo: se borraron.","Done: deleted.","Pronto: apagados.","C'est fait : supprimées.","Erledigt: gelöscht."],
"pv.delErr":["No se pudo borrar ahora. Inténtalo con internet.","Couldn't delete now. Try again online.","Não foi possível apagar agora. Tente com internet.","Suppression impossible. Réessayez en ligne.","Löschen fehlgeschlagen. Versuche es online erneut."]
});

/* ---- Contacto sin correo: los mensajes llegan a la tabla "mensajes" (se leen con pipeline/estadisticas.py) ---- */
function openContact(){sheet((s,close)=>{s.append(el("h2",{},t("ct.title")),el("p",{class:"small muted"},t("ct.sub")));
  const tp=el("select",{"aria-label":t("ct.type")});["soporte","privacidad","idea","otro"].forEach(k=>tp.append(el("option",{value:k},t("ct.t."+k))));
  const em=el("input",{type:"email",placeholder:t("ct.mail"),autocomplete:"email",maxlength:"120"});const u=window.PyCuenta?.user?.();if(u?.email)em.value=u.email;
  const tx=el("textarea",{rows:"5",maxlength:"3000",placeholder:t("ct.text")});const go=el("button",{class:"btn pri",type:"button"},t("ct.send")),st=el("p",{class:"small muted"});
  /* Número de radicado con fecha y hora (art. 50 lit. g de la Ley 1480, modificado por la Ley 2439 de 2024): va al inicio del
     texto guardado, así se encuentra en la tabla "mensajes", y se le muestra a la persona para que haga seguimiento. */
  go.onclick=async()=>{const txt=tx.value.trim();if(txt.length<3){tx.focus();return}go.disabled=true;const C=window.PY_CONFIG||{};
    const ah=new Date(),p2=n=>String(n).padStart(2,"0"),rad="S"+ah.getFullYear()+p2(ah.getMonth()+1)+p2(ah.getDate())+"-"+p2(ah.getHours())+p2(ah.getMinutes())+p2(ah.getSeconds())+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
    try{const r=await fetch(C.supabaseUrl+"/rest/v1/mensajes",{method:"POST",headers:{apikey:C.supabaseKey,Authorization:"Bearer "+C.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},
      body:JSON.stringify({tipo:tp.value,correo:em.value.trim()||null,texto:("["+rad+"] "+txt).slice(0,3000),idioma:LANG})});if(!r.ok)throw 0;
      f.replaceChildren(el("p",{},t("ct.okRad",{r:rad,f:ah.toLocaleString(loc(),{dateStyle:"medium",timeStyle:"short"})})));
      const ok=el("button",{class:"btn pri",type:"button"},"OK");ok.onclick=close;f.append(ok);toast(t("ct.ok"))}
    catch(e){st.textContent=t("ct.err");go.disabled=false}};
  const f=el("div",{class:"stack"});f.append(tp,em,tx,go,st,el("p",{class:"note"},t("ct.priv")));s.append(f)})}
Object.assign(TXT,{
"acc.mkt":["Quiero recibir novedades por correo","Send me news by email","Quero receber novidades por e-mail","Je veux recevoir les nouveautés par e-mail","Neuigkeiten per E-Mail erhalten"],
"acc.mktS":["Funciones nuevas, resúmenes y ofertas de Seed. Puedes darte de baja cuando quieras.","New features, summaries and Seed offers. Unsubscribe anytime.","Novas funções, resumos e ofertas do Seed. Cancele quando quiser.","Nouvelles fonctions, résumés et offres de Seed. Désinscription à tout moment.","Neue Funktionen, Zusammenfassungen und Angebote von Seed. Jederzeit abbestellbar."],
"acc.orMail":["o con tu correo","or with your email","ou com seu e-mail","ou avec votre e-mail","oder mit deiner E-Mail"],
"aw.title":["Crea tu cuenta gratis","Create your free account","Crie sua conta grátis","Créez votre compte gratuit","Erstelle dein kostenloses Konto"],
"aw.sub":["Así no pierdes nada si cambias de dispositivo y ves lo mismo en todos. Entra con Google en un toque, sin contraseña.","So you never lose anything if you switch devices, and you see the same on all of them. Sign in with Google in one tap, no password.","Assim você não perde nada ao trocar de dispositivo e vê o mesmo em todos. Entre com o Google em um toque, sem senha.","Vous ne perdez rien en changeant d’appareil et retrouvez tout partout. Connexion avec Google en un geste, sans mot de passe.","So verlierst du nichts beim Gerätewechsel und siehst überall dasselbe. Mit Google in einem Tipp, ohne Passwort."],
"ct.title":["Escríbenos","Contact us","Fale conosco","Nous écrire","Schreib uns"],
"ct.sub":["Dudas, ideas, problemas o solicitudes sobre tus datos. Te respondemos al correo que pongas.","Questions, ideas, problems or requests about your data. We reply to the email you enter.","Dúvidas, ideias, problemas ou pedidos sobre seus dados. Respondemos no e-mail informado.","Questions, idées, problèmes ou demandes sur vos données. Réponse à l'e-mail indiqué.","Fragen, Ideen, Probleme oder Anfragen zu deinen Daten. Wir antworten an die angegebene E-Mail."],
"ct.type":["Tipo","Type","Tipo","Type","Art"],
"ct.t.soporte":["Ayuda con la app","Help with the app","Ajuda com o app","Aide avec l'app","Hilfe zur App"],
"ct.t.privacidad":["Mis datos (ver, corregir o borrar)","My data (access, fix or delete)","Meus dados (ver, corrigir ou apagar)","Mes données (accès, rectification, suppression)","Meine Daten (Auskunft, Korrektur, Löschung)"],
"ct.t.idea":["Idea o sugerencia","Idea or suggestion","Ideia ou sugestão","Idée ou suggestion","Idee oder Vorschlag"],
"ct.t.otro":["Otra cosa","Something else","Outra coisa","Autre chose","Sonstiges"],
"ct.mail":["Tu correo (para responderte)","Your email (so we can reply)","Seu e-mail (para responder)","Votre e-mail (pour vous répondre)","Deine E-Mail (für die Antwort)"],
"ct.text":["Escribe tu mensaje…","Write your message…","Escreva sua mensagem…","Votre message…","Deine Nachricht…"],
"ct.send":["Enviar","Send","Enviar","Envoyer","Senden"],
"ct.ok":["Mensaje enviado. ¡Gracias!","Message sent. Thanks!","Mensagem enviada. Obrigado!","Message envoyé. Merci !","Nachricht gesendet. Danke!"],
"ct.err":["No se pudo enviar. Revisa tu internet e inténtalo de nuevo.","Couldn't send. Check your connection and try again.","Não foi possível enviar. Verifique a internet.","Envoi impossible. Vérifiez votre connexion.","Senden fehlgeschlagen. Prüfe deine Verbindung."],
"ct.priv":["Usamos tu correo solo para responder este mensaje.","We use your email only to reply to this message.","Usamos seu e-mail só para responder esta mensagem.","Votre e-mail sert uniquement à vous répondre.","Wir nutzen deine E-Mail nur für die Antwort."],
"ct.card":["Contacto","Contact","Contato","Contact","Kontakt"],
"ct.cardS":["¿Algo no funciona o quieres pedir algo sobre tus datos?","Something not working, or a request about your data?","Algo não funciona ou quer pedir algo sobre seus dados?","Un souci ou une demande sur vos données ?","Funktioniert etwas nicht oder hast du eine Datenanfrage?"],
"ct.form":["formulario de contacto","contact form","formulário de contato","formulaire de contact","Kontaktformular"]
});
window.PyMedir=PyMedir; /* visible como window.PyMedir para los demás módulos */
