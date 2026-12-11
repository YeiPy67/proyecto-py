"use strict";
/* Proyecto Py — notificaciones push (gratis, estándar Web Push).
   - Android: funcionan desde el navegador o con la app instalada.
   - iPhone/iPad: solo con la app instalada en la pantalla de inicio (iOS 16.4 o más).
   La suscripción (sin datos personales: un enlace del navegador + idioma + empresas seguidas + alertas de precio)
   se guarda en la tabla "push" de Supabase con la función guardar_push. El bot (pipeline/avisos.py) envía:
   alertas de precio, un resumen diario de tus empresas y, con cuenta, el recordatorio de la racha con un amigo
   (supabase/ideas.sql: se apaga aparte con push_racha). */
const PyAvisos=(()=>{
  const CFG=window.PY_CONFIG||{},KEY=CFG.vapidPublic||"";
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const inst=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  const soporta=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window&&!!KEY&&!!CFG.supabaseUrl;
  const st=()=>store.get("push",{on:false,resumen:true});
  const u8=b=>{const p="=".repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
  /* Con sesión iniciada se manda el token de la persona: así la suscripción queda unida a su cuenta (para borrarla al
     eliminar la cuenta y para el resumen semanal del dueño). Sin sesión, la clave pública como siempre. */
  async function token(){try{const c=window.PyCuenta?.cliente?.();if(c?.sb&&c.user){const {data}=await c.sb.auth.getSession();return data?.session?.access_token||null}}catch(e){}return null}
  const rpc=async(f,body)=>{const tk=await token();return fetch(CFG.supabaseUrl+"/rest/v1/rpc/"+f,{method:"POST",headers:{apikey:CFG.supabaseKey,Authorization:"Bearer "+(tk||CFG.supabaseKey),"Content-Type":"application/json"},body:JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error("push "+r.status)})};
  async function sub(){if(!soporta())return null;const reg=await navigator.serviceWorker.ready;return reg.pushManager.getSubscription()}
  async function enviar(s){s=s||await sub();if(!s)return;const j=s.toJSON(),al={};
    Object.entries(typeof alerts!=="undefined"?alerts:{}).forEach(([k,v])=>{if(v&&D?.precios?.[k])al[k]={precio:+v,desde:D.precios[k].precio}});
    await rpc("guardar_push",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_idioma:LANG,p_zona:Intl.DateTimeFormat().resolvedOptions().timeZone||"",
      p_alertas:al,p_resumen:st().resumen!==false,p_seguidas:mySyms().slice(0,40)});
    if(st().racha===false)await rpc("push_racha",{p_endpoint:j.endpoint,p_on:false}).catch(()=>{})}
  /* Recordatorio de la racha: el interruptor se guarda en la suscripción (la fila nueva viene prendida) */
  async function racha(on){store.set("push",Object.assign(st(),{racha:on}));try{const s=await sub();if(s)await rpc("push_racha",{p_endpoint:s.endpoint,p_on:on})}catch(e){}}
  async function activar(){const fallo=(c,d)=>{PyMedir.ev("avisos_err",(c+" "+(d||"")).slice(0,60));return c};
    try{if(ios&&!inst())return fallo("ios");if(!soporta())return fallo("no",["sw"in navigator,"PushManager"in window,"Notification"in window].join("/"));
      const p=await Notification.requestPermission();if(p!=="granted")return fallo("denied",p);
      const reg=await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();
      if(!s)try{s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(KEY)})}catch(e){return fallo("err","sub "+(e.name||"")+" "+(e.message||""))}
      try{await enviar(s)}catch(e){return fallo("err","guardar "+(e.message||""))}
      store.set("push",Object.assign(st(),{on:true}));PyMedir.ev("avisos","on");return"ok"}
    catch(e){return fallo("err",(e.name||"")+" "+(e.message||""))}}
  async function desactivar(){try{const s=await sub();if(s){await rpc("borrar_push",{p_endpoint:s.endpoint}).catch(()=>{});await s.unsubscribe()}}catch(e){}
    store.set("push",Object.assign(st(),{on:false}));PyMedir.ev("avisos","off")}
  let t0;function cambio(){if(!st().on)return;clearTimeout(t0);t0=setTimeout(()=>enviar().catch(()=>{}),2500)}
  const msg=r=>toast(t({ok:"push.ok",ios:"push.ios",denied:"push.denied",no:"push.no",err:"push.err"}[r]));
  /* Tarjeta en Ajustes */
  function draw(){const c=$("pushCard");if(!c)return;c.innerHTML="";const s=st();
    c.append(el("span",{class:"lbl"},t("push.title")),el("p",{class:"small muted"},t("push.sub")));
    if(window.PyInvitado?.es()){const b=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn"));b.onclick=()=>PyInvitado.pedir("avisos");c.append(el("p",{class:"note"},t("inv.avNote")),b);return}
    if(ios&&!inst()){c.append(el("p",{class:"note"},t("push.ios")));return}
    if(!soporta()){c.append(el("p",{class:"note"},t(KEY?"push.no":"push.soon")));return}
    const on=s.on&&Notification.permission==="granted";
    if(s.on&&!on)c.append(el("p",{class:"note"},t("push.lost")));
    const b=el("button",{class:"btn "+(on?"":"pri"),type:"button"},on?t("push.off"):t("push.on"));
    b.onclick=async()=>{b.disabled=true;if(on)await desactivar();else msg(await activar());b.disabled=false;draw()};
    c.append(b);
    if(on){const l=el("label",{class:"pv-row"}),i=el("input",{type:"checkbox"});i.checked=s.resumen!==false;i.onchange=()=>{store.set("push",Object.assign(st(),{resumen:i.checked}));cambio()};
      const tx=el("span",{});tx.append(el("b",{},t("push.daily")),el("small",{class:"muted"},t("push.dailyS")));l.append(i,tx);c.append(l);
      if(window.PyCuenta?.hay?.()){const l2=el("label",{class:"pv-row"}),i2=el("input",{type:"checkbox"});i2.checked=s.racha!==false;i2.onchange=()=>racha(i2.checked);
        const t2=el("span",{});t2.append(el("b",{},t("push.racha")),el("small",{class:"muted"},t("push.rachaS")));l2.append(i2,t2);c.append(l2)}
      c.append(el("p",{class:"note"},t("push.alertsHint")))}}
  /* Al guardar una alerta de precio: ofrecer activar */
  function trasAlerta(){if(st().on)cambio();else if(soporta())setTimeout(()=>toast(t("push.offer")),900)}
  /* Una vez al día, con sesión y avisos activos: volver a guardar la suscripción para unirla a la cuenta */
  setTimeout(async()=>{try{if(!st().on||!soporta()||Notification.permission!=="granted"||!window.PyCuenta?.hay?.())return;const hoy=new Date().toISOString().slice(0,10);
    if(store.get("pushUnida","")===hoy)return;await enviar();store.set("pushUnida",hoy)}catch(e){}},9000);
  return{soporta,activar,desactivar,cambio,draw,trasAlerta,activo:()=>st().on};
})();
Object.assign(TXT,{
"push.title":["Notificaciones","Notifications","Notificações","Notifications","Benachrichtigungen"],
"push.sub":["Te avisamos en este dispositivo aunque la app esté cerrada: alertas de precio y un resumen diario de tus empresas.","We notify this device even when the app is closed: price alerts and a daily summary of your companies.","Avisamos neste dispositivo mesmo com o app fechado: alertas de preço e um resumo diário das suas empresas.","Nous prévenons cet appareil même app fermée : alertes de prix et résumé quotidien de vos entreprises.","Wir benachrichtigen dieses Gerät auch bei geschlossener App: Kursalarme und eine tägliche Übersicht."],
"push.on":["Activar notificaciones","Turn on notifications","Ativar notificações","Activer les notifications","Benachrichtigungen aktivieren"],
"push.off":["Apagar notificaciones","Turn off notifications","Desligar notificações","Désactiver les notifications","Benachrichtigungen ausschalten"],
"push.ok":["Listo: te llegarán las notificaciones.","Done: notifications are on.","Pronto: as notificações estão ativas.","C'est fait : notifications activées.","Erledigt: Benachrichtigungen sind an."],
"push.ios":["En iPhone, primero instala la app: botón Compartir → «Agregar a inicio». Ábrela desde ahí y activa las notificaciones.","On iPhone, install the app first: Share → \"Add to Home Screen\". Open it from there and turn notifications on.","No iPhone, instale o app primeiro: Compartilhar → «Adicionar à Tela de Início». Abra por lá e ative.","Sur iPhone, installez d'abord l'app : Partager → « Sur l'écran d'accueil ». Ouvrez-la puis activez.","Auf dem iPhone zuerst installieren: Teilen → „Zum Home-Bildschirm“. Dann dort öffnen und aktivieren."],
"push.denied":["El navegador bloqueó las notificaciones. Permítelas en los ajustes del sitio.","The browser blocked notifications. Allow them in the site settings.","O navegador bloqueou as notificações. Permita nas configurações do site.","Le navigateur a bloqué les notifications. Autorisez-les dans les réglages du site.","Der Browser hat Benachrichtigungen blockiert. Erlaube sie in den Website-Einstellungen."],
"push.no":["Este navegador no permite notificaciones.","This browser doesn't support notifications.","Este navegador não permite notificações.","Ce navigateur ne gère pas les notifications.","Dieser Browser unterstützt keine Benachrichtigungen."],
"push.soon":["Muy pronto.","Coming soon.","Em breve.","Bientôt.","Demnächst."],
"push.err":["No se pudo activar ahora. Inténtalo más tarde.","Couldn't turn on now. Try later.","Não foi possível ativar agora. Tente mais tarde.","Activation impossible pour l'instant. Réessayez plus tard.","Gerade nicht möglich. Später erneut versuchen."],
"push.lost":["Las notificaciones se desactivaron en el navegador. Vuelve a activarlas.","Notifications were turned off in the browser. Turn them on again.","As notificações foram desativadas no navegador. Ative de novo.","Les notifications ont été désactivées dans le navigateur. Réactivez-les.","Benachrichtigungen wurden im Browser deaktiviert. Bitte erneut aktivieren."],
"push.daily":["Resumen diario","Daily summary","Resumo diário","Résumé quotidien","Tägliche Übersicht"],
"push.dailyS":["Una vez al día, después del cierre: cómo les fue a tus empresas.","Once a day, after the close: how your companies did.","Uma vez por dia, após o fechamento: como foram suas empresas.","Une fois par jour, après la clôture : comment vont vos entreprises.","Einmal täglich nach Börsenschluss: wie es deinen Unternehmen ging."],
"push.racha":["Racha con un amigo","Streak with a friend","Sequência com um amigo","Série avec un ami","Serie mit einem Freund"],
"push.rachaS":["A mitad de mes, si a alguno de los dos le falta la compra del mes. Una vez al mes como máximo.","Mid-month, if either of you hasn't logged this month's buy. At most once a month.","No meio do mês, se faltar a compra do mês a um de vocês. No máximo uma vez por mês.","En milieu de mois, s’il manque l’achat du mois à l’un de vous deux. Une fois par mois au plus.","Zur Monatsmitte, wenn einem von euch der Kauf des Monats fehlt. Höchstens einmal im Monat."],
"push.alertsHint":["Las alertas de precio se ponen en la página de cada empresa.","Price alerts are set on each company's page.","Os alertas de preço ficam na página de cada empresa.","Les alertes de prix se règlent sur la page de chaque entreprise.","Kursalarme stellst du auf der Seite jedes Unternehmens ein."],
"push.offer":["Para que la alerta te llegue con la app cerrada, activa las notificaciones en Ajustes.","To get the alert with the app closed, turn on notifications in Settings.","Para receber o alerta com o app fechado, ative as notificações em Ajustes.","Pour recevoir l'alerte app fermée, activez les notifications dans Réglages.","Damit der Alarm auch bei geschlossener App kommt, aktiviere Benachrichtigungen in den Einstellungen."]
});
window.PyAvisos=PyAvisos; /* visible como window.PyAvisos para los demás módulos */
