"use strict";
/* Seed — modo invitado ("Probar sin cuenta").
   Sin cuenta se puede: anotar la cartera en este teléfono, ver las noticias de lo que tienes y usar Simular.
   La Comunidad se puede mirar, pero no publicar, reaccionar, comentar, seguir ni enviar mensajes.
   No hay Premium, análisis, avisos ni copia en la nube.
   - Se entra desde el muro de cuenta (cuenta.js): primero una ventana que recomienda la cuenta y explica todo esto.
   - Cada acción bloqueada abre un aviso amable "Crea tu cuenta para…" con botón de crear cuenta (pedir()).
   - Banda discreta "Estás sin cuenta · Crear cuenta" arriba de las pantallas.
   - Al crear la cuenta después, la cartera de este teléfono se conserva (cuenta.js llama a local()/mezclar()).
   - En ?shot=1, &guest=1 simula el modo invitado sin guardar nada. */
const PyInvitado=(()=>{
  const QG=/[?&]guest=/.test(location.search);
  function es(){if(window.PyCuenta?.user?.())return false;return !!store.get("invitado",false)||(typeof IS_SHOT!=="undefined"&&IS_SHOT&&QG)}
  const MOT={comunidad:"inv.r.com",mensajes:"inv.r.msg",premium:"inv.r.prem",an:"inv.r.an",sem:"inv.r.sem",avisos:"inv.r.av",nube:"inv.r.nube"};
  const crear=()=>window.PyCuenta?.muro(true);

  /* Aviso amable (no es un error): explica por qué y ofrece crear la cuenta */
  function pedir(m){if(!es())return false;aviso(m);return true}
  function aviso(m){if(document.querySelector(".inv-sheet"))return;PyMedir.ev("invitado_aviso",m||"");
    sheet((s,close)=>{s.classList.add("inv-sheet");
      s.append(el("span",{class:"inv-ic","aria-hidden":"true"},m==="comunidad"||m==="mensajes"?"👋":m==="avisos"?"🔔":"🌱"),
        el("h2",{},t("inv.askT",{x:t(MOT[m]||"inv.r.nube")})),el("p",{},t(m==="comunidad"?"inv.askCom":"inv.askS")));
      const r=el("div",{class:"inv-acts"}),go=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn")),no=el("button",{class:"btn ghost",type:"button"},t("inv.notNow"));
      go.onclick=()=>{close();setTimeout(crear,260)};no.onclick=close;r.append(go,no);s.append(r,el("p",{class:"note"},t("inv.keep")))})}

  /* Ventana antes de entrar sin cuenta (dentro del muro): recomienda la cuenta y explica qué se puede y qué no */
  function explicar(box,entrarFn){const prev=[...box.childNodes];box.innerHTML="";box.classList.add("inv-exp");
    const li=(ul,k,ic)=>{const x=el("li",{});x.append(el("span",{class:"inv-li","aria-hidden":"true"},ic),el("span",{},t(k)));ul.append(x)};
    box.append(el("h2",{},t("inv.expT")),el("p",{class:"inv-rec"},t("inv.expRec")));
    const a=el("ul",{class:"inv-list ok"});["inv.can1","inv.can2","inv.can3"].forEach(k=>li(a,k,"✓"));
    const b=el("ul",{class:"inv-list no"});["inv.cant1","inv.cant2","inv.cant3","inv.cant4"].forEach(k=>li(b,k,"✕"));
    box.append(el("b",{class:"inv-h"},t("inv.canT")),a,el("b",{class:"inv-h"},t("inv.cantT")),b);
    const mk=el("button",{class:"btn pri",type:"button"},t("inv.create")),go=el("button",{class:"btn ghost",type:"button"},t("inv.go"));
    mk.onclick=()=>{box.innerHTML="";box.classList.remove("inv-exp");box.append(...prev);box.querySelector("button")?.focus()};
    go.onclick=()=>{PyMedir.ev("invitado","entrar");entrarFn()};box.append(mk,go);box.scrollTop=0;box.closest(".acct-wall")?.scrollTo?.(0,0);mk.focus()}
  function entrar(){store.set("invitado",true);banda();if(typeof route==="function")route();setTimeout(()=>toast(t("inv.inToast")),300)}
  function salir(){if(store.get("invitado",false))store.del("invitado");document.querySelector(".inv-band")?.remove()}

  /* Banda discreta arriba de las pantallas */
  function banda(){const old=document.querySelector(".inv-band");if(!es()){old?.remove();return}if(old){old.querySelector("span").textContent=t("inv.band");old.querySelector("button").textContent=t("inv.bandBtn");return}
    const v=$("views");if(!v)return;const b=el("div",{class:"inv-band",role:"note"}),bt=el("button",{type:"button",class:"inv-bbtn"},t("inv.bandBtn"));
    bt.onclick=crear;b.append(el("span",{},t("inv.band")),el("i",{"aria-hidden":"true"},"·"),bt);v.before(b)}

  /* Tarjeta con candado (análisis) que lleva a crear cuenta, no a comprar */
  function candado(k){const c=el("section",{class:"card inv-lock",id:k==="an"?"homeAn":"invLock-"+k});
    const hd=el("div",{class:"inv-lh"});hd.append(el("span",{class:"inv-lk","aria-hidden":"true"},"🔒"),el("div",{class:"stack0"},));hd.lastChild.append(el("h2",{},t("inv.anT")),el("span",{class:"note"},t("inv.anS")));
    const b=el("button",{class:"btn pri sm",type:"button"},t("inv.anBtn"));b.onclick=crear;c.append(hd,b);return c}
  /* Convierte una tarjeta bloqueada de Premium (p. ej. "Tu semana") en una que pide cuenta */
  function aCuenta(card,k){card.querySelectorAll('a[href="#premium"]').forEach(a=>{a.setAttribute("href","#");a.addEventListener("click",e=>{e.preventDefault();aviso(k)});
    const b=a.querySelector(".btn");if(b)b.textContent=t("inv.bandBtn")});card.querySelectorAll(".pill-pr").forEach(p=>p.remove())}

  /* Pantallas que no existen sin cuenta: se vuelve atrás y sale el aviso */
  const VISTAS={premium:"premium",analysis:"an",semana:"sem"};
  function guardia(view,last){if(!VISTAS[view]||!es())return false;const back=last&&!VISTAS[String(last).split("?")[0]]?last:"home";
    history.replaceState(history.state,"","#"+back);route();setTimeout(()=>aviso(VISTAS[view]),60);return true}
  /* Enlaces a esas pantallas: se ataja el toque antes de navegar */
  document.addEventListener("click",e=>{if(!es())return;const a=e.target.closest?.('a[href^="#premium"],a[href^="#analysis"],a[href^="#semana"]');if(!a)return;
    const v=a.getAttribute("href").slice(1).split("?")[0];if(!VISTAS[v])return;e.preventDefault();e.stopPropagation();aviso(VISTAS[v])},true);

  /* Mensajes: estado vacío con invitación */
  function vacioMensajes(v){v.innerHTML="";const c=el("section",{class:"card inv-empty"});
    c.append(el("span",{class:"inv-ic","aria-hidden":"true"},"💬"),el("h2",{},t("inv.msgT")),el("p",{class:"muted"},t("inv.msgS")));
    const b=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn"));b.onclick=crear;const see=el("a",{class:"btn ghost",href:"#social"},t("inv.msgSee"));
    const r=el("div",{class:"inv-acts"});r.append(b,see);c.append(r);v.append(c)}

  /* Lo que se conserva al crear la cuenta: la cartera y lo que sigues de este teléfono */
  const KEEP=["py.holdings","py.cash","py.watch","py.moves"];
  function local(){if(!store.get("invitado",false))return null;const o={};KEEP.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)o[k]=v});return Object.keys(o).length?o:null}
  function mezclar(o){const J=x=>{try{return JSON.parse(x)}catch(e){return null}};
    KEEP.forEach(k=>{if(o[k]==null)return;const a=J(localStorage.getItem(k)),b=J(o[k]);
      if(!Array.isArray(b)){return}if(!Array.isArray(a)){localStorage.setItem(k,o[k]);return}
      const key=x=>x&&typeof x==="object"?(x.id||JSON.stringify(x)):String(x),seen=new Set(a.map(key));
      localStorage.setItem(k,JSON.stringify([...a,...b.filter(x=>!seen.has(key(x)))]))})}

  addEventListener("hashchange",()=>{if(es())banda()});
  return{es,pedir,aviso,explicar,entrar,salir,banda,candado,aCuenta,guardia,vacioMensajes,local,mezclar};
})();
window.PyInvitado=PyInvitado;
Object.assign(TXT,{
"inv.try":["Probar sin cuenta","Try without an account","Testar sem conta","Essayer sans compte","Ohne Konto ausprobieren"],
"inv.expT":["¿Entrar sin cuenta?","Continue without an account?","Entrar sem conta?","Continuer sans compte ?","Ohne Konto weiter?"],
"inv.expRec":["Te recomendamos crear tu cuenta: es gratis, entras con Google en un toque y no pierdes nada si cambias de teléfono.","We recommend creating your account: it's free, you sign in with Google in one tap and you won't lose anything if you change phones.","Recomendamos criar sua conta: é grátis, você entra com Google em um toque e não perde nada se trocar de celular.","Nous vous conseillons de créer votre compte : c’est gratuit, connexion Google en un geste, et rien n’est perdu si vous changez de téléphone.","Wir empfehlen dir ein Konto: kostenlos, Anmeldung mit Google in einem Tipp, und du verlierst nichts, wenn du das Handy wechselst."],
"inv.canT":["Sin cuenta puedes:","Without an account you can:","Sem conta você pode:","Sans compte, vous pouvez :","Ohne Konto kannst du:"],
"inv.can1":["Anotar tu cartera en este teléfono","Track your portfolio on this phone","Anotar sua carteira neste celular","Noter votre portefeuille sur ce téléphone","Dein Depot auf diesem Handy eintragen"],
"inv.can2":["Ver las noticias de lo que tienes","See news about what you own","Ver as notícias do que você tem","Voir les actualités de ce que vous avez","News zu deinen Anlagen sehen"],
"inv.can3":["Usar Simular","Use Simulate","Usar Simular","Utiliser Simuler","Simulieren nutzen"],
"inv.cantT":["Sin cuenta no tienes:","Without an account you don't get:","Sem conta você não tem:","Sans compte, vous n’avez pas :","Ohne Konto hast du nicht:"],
"inv.cant1":["Comunidad: puedes mirarla, pero no publicar, reaccionar, comentar, seguir ni enviar mensajes","Community: you can look, but not post, react, comment, follow or send messages","Comunidade: dá para olhar, mas não publicar, reagir, comentar, seguir nem enviar mensagens","Communauté : vous pouvez regarder, mais pas publier, réagir, commenter, suivre ni envoyer de messages","Community: ansehen ja, aber nicht posten, reagieren, kommentieren, folgen oder Nachrichten senden"],
"inv.cant2":["Premium ni tu análisis personal","Premium or your personal analysis","Premium nem sua análise pessoal","Premium ni votre analyse personnelle","Premium und deine persönliche Analyse"],
"inv.cant3":["Avisos en tu teléfono","Alerts on your phone","Avisos no seu celular","Alertes sur votre téléphone","Benachrichtigungen auf dem Handy"],
"inv.cant4":["Copia en la nube: si borras la app o cambias de teléfono, pierdes lo anotado","Cloud backup: if you delete the app or change phones, you lose what you entered","Cópia na nuvem: se apagar o app ou trocar de celular, perde o que anotou","Sauvegarde dans le cloud : si vous supprimez l’app ou changez de téléphone, vous perdez vos données","Cloud-Kopie: Wenn du die App löschst oder das Handy wechselst, ist alles weg"],
"inv.create":["Crear mi cuenta (recomendado)","Create my account (recommended)","Criar minha conta (recomendado)","Créer mon compte (conseillé)","Mein Konto erstellen (empfohlen)"],
"inv.go":["Entrar sin cuenta","Continue without an account","Entrar sem conta","Continuer sans compte","Ohne Konto weiter"],
"inv.inToast":["Estás sin cuenta. Puedes crearla cuando quieras.","You're using Seed without an account. You can create one anytime.","Você está sem conta. Pode criar quando quiser.","Vous êtes sans compte. Vous pouvez en créer un quand vous voulez.","Du bist ohne Konto unterwegs. Du kannst jederzeit eins erstellen."],
"inv.band":["Estás sin cuenta","You're not signed in","Você está sem conta","Vous êtes sans compte","Du bist ohne Konto"],
"inv.bandBtn":["Crear cuenta","Create account","Criar conta","Créer un compte","Konto erstellen"],
"inv.later":["Seguir sin cuenta","Keep going without an account","Continuar sem conta","Continuer sans compte","Ohne Konto weitermachen"],
"inv.keep":["Lo que anotaste en este teléfono se queda en tu cuenta.","What you entered on this phone stays in your account.","O que você anotou neste celular fica na sua conta.","Ce que vous avez noté sur ce téléphone reste dans votre compte.","Was du auf diesem Handy eingetragen hast, bleibt in deinem Konto."],
"inv.askT":["Crea tu cuenta para {x}","Create your account to {x}","Crie sua conta para {x}","Créez votre compte pour {x}","Erstelle dein Konto, um {x}"],
"inv.r.com":["participar en la Comunidad","join in the Community","participar da Comunidade","participer à la Communauté","in der Community mitzumachen"],
"inv.r.msg":["enviar mensajes","send messages","enviar mensagens","envoyer des messages","Nachrichten zu senden"],
"inv.r.prem":["usar Premium","use Premium","usar o Premium","utiliser Premium","Premium zu nutzen"],
"inv.r.an":["ver tu análisis personal","see your personal analysis","ver sua análise pessoal","voir votre analyse personnelle","deine persönliche Analyse zu sehen"],
"inv.r.sem":["ver Tu semana","see Your week","ver Sua semana","voir Votre semaine","Deine Woche zu sehen"],
"inv.r.av":["recibir avisos","get alerts","receber avisos","recevoir des alertes","Benachrichtigungen zu bekommen"],
"inv.r.nube":["guardar una copia en la nube","keep a cloud backup","guardar uma cópia na nuvem","garder une copie dans le cloud","eine Cloud-Kopie zu speichern"],
"inv.askS":["Es gratis y toma un minuto. Lo que anotaste en este teléfono se conserva.","It's free and takes a minute. What you entered on this phone is kept.","É grátis e leva um minuto. O que você anotou neste celular é mantido.","C’est gratuit et prend une minute. Ce que vous avez noté sur ce téléphone est conservé.","Kostenlos und in einer Minute erledigt. Was du auf diesem Handy eingetragen hast, bleibt erhalten."],
"inv.askCom":["Sin cuenta puedes mirar la Comunidad. Para publicar, reaccionar, comentar, seguir o escribir a alguien necesitas tu cuenta gratis.","Without an account you can look around the Community. To post, react, comment, follow or message someone you need your free account.","Sem conta você pode olhar a Comunidade. Para publicar, reagir, comentar, seguir ou escrever para alguém, precisa da sua conta grátis.","Sans compte, vous pouvez parcourir la Communauté. Pour publier, réagir, commenter, suivre ou écrire, il vous faut votre compte gratuit.","Ohne Konto kannst du dich in der Community umsehen. Zum Posten, Reagieren, Kommentieren, Folgen oder Schreiben brauchst du dein kostenloses Konto."],
"inv.notNow":["Ahora no","Not now","Agora não","Pas maintenant","Jetzt nicht"],
"inv.msgT":["Tus mensajes","Your messages","Suas mensagens","Vos messages","Deine Nachrichten"],
"inv.msgS":["Aquí vas a hablar con tus amigos de Seed. Para enviar y recibir mensajes necesitas una cuenta gratis.","This is where you'll chat with your Seed friends. To send and receive messages you need a free account.","Aqui você vai conversar com seus amigos do Seed. Para enviar e receber mensagens precisa de uma conta grátis.","C’est ici que vous discuterez avec vos amis Seed. Pour envoyer et recevoir des messages, il faut un compte gratuit.","Hier chattest du mit deinen Seed-Freunden. Zum Senden und Empfangen brauchst du ein kostenloses Konto."],
"inv.msgSee":["Mirar la Comunidad","Look around the Community","Olhar a Comunidade","Parcourir la Communauté","Community ansehen"],
"inv.anT":["Tu análisis personal","Your personal analysis","Sua análise pessoal","Votre analyse personnelle","Deine persönliche Analyse"],
"inv.anS":["Qué está pasando con tu dinero, explicado en simple. Crea tu cuenta gratis para verlo.","What's happening with your money, explained simply. Create your free account to see it.","O que está acontecendo com seu dinheiro, explicado de forma simples. Crie sua conta grátis para ver.","Ce qui se passe avec votre argent, expliqué simplement. Créez votre compte gratuit pour le voir.","Was mit deinem Geld passiert, einfach erklärt. Erstelle dein kostenloses Konto, um es zu sehen."],
"inv.anBtn":["Crear cuenta gratis","Create free account","Criar conta grátis","Créer un compte gratuit","Kostenloses Konto erstellen"],
"inv.avNote":["Los avisos llegan a tu cuenta: créala gratis para recibirlos.","Alerts are tied to your account: create it for free to get them.","Os avisos chegam pela sua conta: crie grátis para recebê-los.","Les alertes sont liées à votre compte : créez-le gratuitement pour les recevoir.","Benachrichtigungen hängen an deinem Konto: Erstelle es kostenlos, um sie zu bekommen."]
});
