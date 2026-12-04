"use strict";
/* Proyecto Py — permisos (lo que la gente llama "cookies") y medición de uso.
   - La app no usa cookies. Guarda tus cosas en este dispositivo (localStorage "py.*").
   - Estadísticas de uso: OPCIONALES y apagadas hasta que la persona acepta.
     Se mandan a la tabla "eventos" de Supabase (ver supabase/eventos.sql). Nunca montos, cantidades,
     correo ni nombre: solo qué pantallas y funciones se usan, idioma, tipo de aparato y zona horaria.
   - El id anónimo vive en "pya.*" (no en "py.*") para que NUNCA se sincronice con la cuenta.
   - Anuncios personalizados: solo se guarda la elección; hoy los anuncios son marcadores "67". */
const PyMedir=(()=>{
  const CFG=window.PY_CONFIG||{},VER="py-v15";
  const ls={get(k){try{return localStorage.getItem("pya."+k)}catch(e){return null}},set(k,v){try{localStorage.setItem("pya."+k,v)}catch(e){}},del(k){try{localStorage.removeItem("pya."+k)}catch(e){}}};
  const uuid=()=>crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
  const gpc=!!navigator.globalPrivacyControl;
  const consent=()=>store.get("consent",null);           // {stats:bool, ads:bool, fecha}
  const on=()=>!!(consent()?.stats&&CFG.supabaseUrl&&!SHOT_SAFE());
  function SHOT_SAFE(){try{return typeof SHOT!=="undefined"&&SHOT}catch(e){return false}}
  const sesion=uuid();let cola=[],timer=null,ultimaVista="",reciente=[];
  const disp=()=>{const w=Math.min(screen.width,screen.height);return w<600?"movil":w<1000?"tablet":"pc"};
  const instalada=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  function aid(){let a=ls.get("aid");if(!a){a=uuid();ls.set("aid",a)}return a}
  function ev(tipo,dato="",vista){if(!on())return;
    const e={anon:aid(),sesion,tipo:String(tipo).slice(0,40),vista:(vista??(typeof VIEW!=="undefined"?VIEW:"")).slice(0,40),dato:String(dato||"").slice(0,60),
      idioma:typeof LANG!=="undefined"?LANG:"",disp:disp(),instalada:instalada(),zona:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40),version:VER,creado:new Date().toISOString()};
    cola.push(e);reciente.unshift(e);reciente=reciente.slice(0,30);clearTimeout(timer);timer=setTimeout(flush,cola.length>=20?0:8000)}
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
  const ocupado=()=>[...document.querySelectorAll(".wel,#onb,.sheet-wrap,#inter,.vid-full,.tour")].some(e=>e.offsetParent!==null&&!e.hidden);
  let esperando=false;
  function quizas(){if(consent()||esperando)return;const fz=new URLSearchParams(location.search).has("consent");if(SHOT_SAFE()&&!fz)return;if(!store.get("onboarded")&&!fz)return;if(fz){aviso();$("consent").classList.add("on");return}
    esperando=true;let n=0;const t0=setInterval(()=>{if(++n>120){clearInterval(t0);esperando=false;return}if(ocupado())return;clearInterval(t0);esperando=false;if(!consent())aviso()},1000)}
  function aviso(){if($("consent"))return;const b=el("div",{class:"consent",id:"consent",role:"dialog","aria-labelledby":"consentT"});
    b.append(el("b",{id:"consentT"},t("pv.askT")),el("p",{class:"small"},t(gpc?"pv.askGpc":"pv.ask")));
    const r=el("div",{class:"row"}),si=el("button",{class:"btn sm eq",type:"button"},t("pv.yes")),no=el("button",{class:"btn sm eq",type:"button"},t("pv.no")),el2=el("button",{class:"btn sm",type:"button"},t("pv.choose"));
    const cerrar=()=>{b.classList.add("bye");setTimeout(()=>b.remove(),300)};
    si.onclick=()=>{guardar({stats:true,ads:false});cerrar();toast(t("pv.thanks"))};
    no.onclick=()=>{guardar({stats:false,ads:false});cerrar()};
    el2.onclick=()=>{cerrar();location.hash="#settings";setTimeout(()=>$("privCard")?.scrollIntoView({behavior:"smooth",block:"center"}),350)};
    r.append(si,no,el2);b.append(r,el("a",{class:"small",href:"legal.html#privacidad"},t("pv.policy")));document.body.append(b);requestAnimationFrame(()=>b.classList.add("on"))}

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
  return{ev,vista,quizas,draw,flush,consent,borrar};
})();

Object.assign(TXT,{
"pv.askT":["¿Nos ayudas a mejorar Py?","Help us improve Py?","Ajuda a melhorar o Py?","Vous nous aidez à améliorer Py ?","Hilfst du, Py zu verbessern?"],
"pv.ask":["Si aceptas, contamos de forma anónima qué pantallas y funciones se usan. Nunca tus montos, tus inversiones, tu correo ni tu nombre. Puedes cambiarlo cuando quieras en Ajustes.","If you agree, we anonymously count which screens and features are used. Never your amounts, investments, email or name. You can change it anytime in Settings.","Se aceitar, contamos de forma anônima quais telas e funções são usadas. Nunca seus valores, investimentos, e-mail ou nome. Pode mudar quando quiser em Ajustes.","Si vous acceptez, nous comptons anonymement les écrans et fonctions utilisés. Jamais vos montants, placements, e-mail ou nom. Modifiable à tout moment dans Réglages.","Wenn du zustimmst, zählen wir anonym, welche Ansichten und Funktionen genutzt werden. Nie Beträge, Anlagen, E-Mail oder Name. Jederzeit in den Einstellungen änderbar."],
"pv.askGpc":["Tu navegador pide no compartir datos (GPC), así que todo está apagado. Si igual quieres ayudar, puedes aceptar: contamos de forma anónima qué pantallas se usan, nunca tus montos ni tus datos.","Your browser asks not to share data (GPC), so everything is off. If you still want to help, you can agree: we anonymously count which screens are used, never your amounts or details.","Seu navegador pede para não compartilhar dados (GPC), então tudo está desligado. Se ainda quiser ajudar, pode aceitar: contamos de forma anônima as telas usadas, nunca seus valores.","Votre navigateur demande de ne pas partager de données (GPC) : tout est désactivé. Vous pouvez quand même accepter : comptage anonyme des écrans, jamais vos montants.","Dein Browser bittet, keine Daten zu teilen (GPC), daher ist alles aus. Du kannst trotzdem zustimmen: anonyme Zählung der Ansichten, nie deine Beträge."],
"pv.yes":["Aceptar","Accept","Aceitar","Accepter","Akzeptieren"],
"pv.no":["Rechazar","Decline","Recusar","Refuser","Ablehnen"],
"pv.choose":["Elegir","Choose","Escolher","Choisir","Auswählen"],
"pv.thanks":["¡Gracias! Nos ayuda a mejorar.","Thanks! It helps us improve.","Obrigado! Isso nos ajuda.","Merci ! Cela nous aide.","Danke! Das hilft uns."],
"pv.policy":["Política de privacidad","Privacy policy","Política de privacidade","Politique de confidentialité","Datenschutzerklärung"],
"pv.terms":["Términos de uso","Terms of use","Termos de uso","Conditions d'utilisation","Nutzungsbedingungen"],
"pv.cookiesL":["Cookies y permisos","Cookies & permissions","Cookies e permissões","Cookies et autorisations","Cookies & Berechtigungen"],
"pv.legalShort":["Términos y privacidad","Terms & privacy","Termos e privacidade","Conditions et confidentialité","AGB & Datenschutz"],
"pv.title":["Privacidad","Privacy","Privacidade","Confidentialité","Datenschutz"],
"pv.noCookies":["Py no usa cookies. Lo tuyo se guarda en este dispositivo (y en tu cuenta, si inicias sesión). Tú decides lo opcional:","Py uses no cookies. Your things are stored on this device (and in your account, if you sign in). You decide the optional parts:","O Py não usa cookies. Suas coisas ficam neste aparelho (e na sua conta, se entrar). Você decide o opcional:","Py n'utilise pas de cookies. Vos données restent sur cet appareil (et dans votre compte si vous êtes connecté). Vous choisissez l'optionnel :","Py nutzt keine Cookies. Deine Daten bleiben auf diesem Gerät (und in deinem Konto, wenn angemeldet). Optionales entscheidest du:"],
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
