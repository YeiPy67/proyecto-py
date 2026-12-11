"use strict";
/* Seed — modo invitado ("Probar sin cuenta").
   Sin cuenta se puede: anotar la cartera en este dispositivo, ver las noticias de lo que tienes y usar Simular.
   La Comunidad se puede mirar, pero no publicar, reaccionar, comentar, seguir ni enviar mensajes.
   No hay Premium, análisis, avisos ni copia en la nube.
   - Se entra desde el muro de cuenta (cuenta.js) con "Probar sin cuenta"; debajo, una línea dice qué queda fuera.
   - Cada acción bloqueada abre un aviso amable "Crea tu cuenta para…" con botón de crear cuenta (pedir()).
   - Banda discreta "Estás sin cuenta · Crear cuenta" arriba de las pantallas.
   - Al crear la cuenta después, la cartera de este dispositivo se conserva (cuenta.js llama a local()/mezclar()).
   - En ?shot=1, &guest=1 simula el modo invitado sin guardar nada. */
const PyInvitado=(()=>{
  const QG=/[?&]guest=/.test(location.search);
  /* Primera sesión sin muro (prueba de usabilidad 2: el muro salía ~3 s después de Guardar, encima del primer resultado).
     Quien llega por primera vez usa Seed como invitado durante toda esa sesión, sin que nada se lo pregunte. El muro
     solo sale si toca algo que pide cuenta (pedir()/aviso()) o en la 2.ª visita, cuando sessionStorage ya se borró. */
  const S1="py.s1",CF=window.PY_CONFIG||{};
  try{if(!/[?&]shot=/.test(location.search)&&CF.cuentaObligatoria&&CF.supabaseUrl&&localStorage.getItem("py.onboarded")==null&&localStorage.getItem("py.invitado")==null)sessionStorage.setItem(S1,"1")}catch(e){}
  const primera=()=>{try{return sessionStorage.getItem(S1)==="1"}catch(e){return false}};
  function es(){if(window.PyCuenta?.user?.())return false;return !!store.get("invitado",false)||primera()||(typeof IS_SHOT!=="undefined"&&IS_SHOT&&QG)}
  const MOT={grupos:"inv.r.grp",comunidad:"inv.r.com",mensajes:"inv.r.msg",premium:"inv.r.prem",an:"inv.r.an",sem:"inv.r.sem",avisos:"inv.r.av",nube:"inv.r.nube"};
  const crear=()=>window.PyCuenta?.muro(true);

  /* Aviso amable (no es un error): explica por qué y ofrece crear la cuenta */
  function pedir(m){if(!es())return false;aviso(m);return true}
  function aviso(m){if(document.querySelector(".inv-sheet"))return;PyMedir.ev("invitado_aviso",m||"");
    sheet((s,close)=>{s.classList.add("inv-sheet");
      s.append(el("span",{class:"inv-ic","aria-hidden":"true"},m==="comunidad"||m==="mensajes"||m==="grupos"?"👋":m==="avisos"?"🔔":"🌱"),
        el("h2",{},t("inv.askT",{x:t(MOT[m]||"inv.r.nube")})),el("p",{},t(m==="comunidad"?"inv.askCom":"inv.askS")));
      const r=el("div",{class:"inv-acts"}),go=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn")),no=el("button",{class:"btn ghost",type:"button"},t("inv.notNow"));
      go.onclick=()=>{close();setTimeout(crear,260)};no.onclick=close;r.append(go,no);s.append(r,el("p",{class:"note"},t("inv.keep")))})}

  /* "Probar sin cuenta" entra directo: lo que se pierde sin cuenta va en una línea debajo del botón, en el mismo muro
     (antes era otra pantalla, "¿Entrar sin cuenta?", y sumaba una interrupción más antes de ver el primer valor). */
  function entrar(){PyMedir.ev("invitado","entrar");store.set("invitado",true);banda();if(typeof route==="function")route()}
  function salir(){if(store.get("invitado",false))store.del("invitado");try{sessionStorage.removeItem(S1)}catch(e){}document.querySelector(".inv-band")?.remove()}

  /* Banda discreta arriba de las pantallas */
  function banda(){document.documentElement.classList.toggle("sin-cuenta",es());const old=document.querySelector(".inv-band");if(!es()){old?.remove();return}if(old){old.querySelector("span").textContent=t("inv.band");old.querySelector("button").textContent=t("inv.bandBtn");return}
    const v=$("views");if(!v)return;const b=el("div",{class:"inv-band",role:"note"}),bt=el("button",{type:"button",class:"inv-bbtn"},t("inv.bandBtn"));
    bt.onclick=crear;b.append(el("span",{},t("inv.band")),el("i",{"aria-hidden":"true"},"·"),bt);v.before(b)}

  /* Tarjeta con candado (análisis) que lleva a crear cuenta, no a comprar */
  function candado(k){const c=el("section",{class:"card inv-lock",id:k==="an"?"homeAn":"invLock-"+k});
    const hd=el("div",{class:"inv-lh"});hd.append(el("span",{class:"inv-lk lk","aria-hidden":"true"}),el("div",{class:"stack0"},));hd.lastChild.append(el("h2",{},t("inv.anT")),el("span",{class:"note"},t("inv.anS")));
    const b=el("button",{class:"btn pri sm",type:"button"},t("inv.anBtn"));b.onclick=crear;c.append(hd,b);return c}
  /* Convierte una tarjeta bloqueada de Premium (p. ej. "Tu semana") en una que pide cuenta */
  function aCuenta(card,k){card.querySelectorAll('a[href="#premium"]').forEach(a=>{a.setAttribute("href","#");a.addEventListener("click",e=>{e.preventDefault();aviso(k)});
    const b=a.querySelector(".btn");if(b)b.textContent=t("inv.bandBtn")});card.querySelectorAll(".pill-pr").forEach(p=>p.remove())}

  /* Pantallas que no existen sin cuenta: se vuelve atrás y sale el aviso */
  /* #premium ya no está aquí: sin cuenta se ve la página (que explica qué es) y la cuenta se pide al tocar «Avísame» */
  const VISTAS={analysis:"an",semana:"sem"};
  function guardia(view,last){if(!VISTAS[view]||!es())return false;const back=last&&!VISTAS[String(last).split("?")[0]]?last:"home";
    history.replaceState(history.state,"","#"+back);route();setTimeout(()=>aviso(VISTAS[view]),60);return true}
  /* Enlaces a esas pantallas: se ataja el toque antes de navegar */
  document.addEventListener("click",e=>{if(!es())return;const a=e.target.closest?.('a[href^="#analysis"],a[href^="#semana"]');if(!a)return;
    const v=a.getAttribute("href").slice(1).split("?")[0];if(!VISTAS[v])return;e.preventDefault();e.stopPropagation();aviso(VISTAS[v])},true);

  /* Mensajes: estado vacío con invitación */
  function vacioMensajes(v){v.innerHTML="";const c=el("section",{class:"card inv-empty"});
    c.append(el("span",{class:"inv-ic","aria-hidden":"true"},"💬"),el("h2",{},t("inv.msgT")),el("p",{class:"muted"},t("inv.msgS")));
    const b=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn"));b.onclick=crear;const see=el("a",{class:"btn ghost",href:"#social"},t("inv.msgSee"));
    const r=el("div",{class:"inv-acts"});r.append(b,see);c.append(r);v.append(c,grupos())}

  /* Grupos sin cuenta: se ven los grupos de EJEMPLO (prueba con 5 personas: sin cuenta no había forma de
     encontrar Grupos). Abrirlos muestra de qué tratan; crear uno pide la cuenta. */
  const L5=a=>a[LCODES.indexOf(LANG)]||a[1]||a[0];
  function grupos(){const G=window.PyGente,gs=G?.groups||[];if(!gs.length)return "";
    const s=el("section",{class:"card inv-groups","aria-labelledby":"invGT"});s.append(el("h2",{id:"invGT"},t("inv.gT")),el("p",{class:"note"},t("inv.gS")));
    const ul=el("ul",{class:"inv-glist"});gs.forEach(g=>{const tx=G.GTX?.[g.id],nom=tx?L5(tx[0]):g.nombre;
      const li=el("li",{}),b=el("button",{class:"inv-grow",type:"button"}),mid=el("span",{class:"inv-gmid"});
      mid.append(el("b",{},nom),el("small",{class:"muted"},t("g.members",{n:g.miembros.length})+(tx?" · "+L5(tx[1]):"")));
      b.append(mid,el("span",{class:"inv-gtag"},t("inv.gEj")));b.onclick=()=>verGrupo(g,nom,tx);li.append(b);ul.append(li)});
    const nb=el("button",{class:"btn",type:"button"},"＋ "+t("g.new"));nb.onclick=()=>aviso("grupos");s.append(ul,nb);return s}
  function verGrupo(g,nom,tx){const G=window.PyGente;sheet(s=>{s.classList.add("inv-gsheet");s.append(el("span",{class:"inv-gtag"},t("inv.gEj")),el("h2",{},nom));
    if(tx)s.append(el("p",{},L5(tx[1])));
    const P=Object.fromEntries((G.people||[]).map(p=>[p.user_id,p])),names=g.miembros.filter(x=>x!=="yo").map(x=>(P[x]?.nombre||"").split(" ")[0]).filter(Boolean);
    s.append(el("p",{class:"note"},t("inv.gWho",{x:names.join(", ")})));
    /* Los mensajes de ejemplo están escritos en español: solo se muestran con la app en español */
    if(LANG==="es"){const ms=(G.msgs||[]).filter(m=>m.a===g.id).sort((x,y)=>y.h-x.h).slice(-4),box=el("div",{class:"inv-gmsgs"});
      ms.forEach(m=>{const p=el("p",{});p.append(el("b",{},(P[m.de]?.nombre||"").split(" ")[0]+": "),m.texto);box.append(p)});s.append(box)}
    const r=el("div",{class:"inv-acts"}),go=el("button",{class:"btn pri",type:"button"},t("inv.bandBtn"));go.onclick=()=>{document.querySelector(".sheet-wrap .x")?.click();setTimeout(crear,260)};
    r.append(go);s.append(r,el("p",{class:"note"},t("inv.gNote")))})}

  /* Lo que se conserva al crear la cuenta: la cartera y lo que sigues de este dispositivo */
  const KEEP=["py.holdings","py.cash","py.watch","py.moves"];
  function local(){if(!store.get("invitado",false)&&!primera())return null;const o={};KEEP.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)o[k]=v});return Object.keys(o).length?o:null}
  function mezclar(o){const J=x=>{try{return JSON.parse(x)}catch(e){return null}};
    KEEP.forEach(k=>{if(o[k]==null)return;const a=J(localStorage.getItem(k)),b=J(o[k]);
      if(!Array.isArray(b)){return}if(!Array.isArray(a)){localStorage.setItem(k,o[k]);return}
      const key=x=>x&&typeof x==="object"?(x.id||JSON.stringify(x)):String(x),seen=new Set(a.map(key));
      localStorage.setItem(k,JSON.stringify([...a,...b.filter(x=>!seen.has(key(x)))]))})}

  addEventListener("hashchange",()=>{if(es())banda()});
  return{es,pedir,aviso,entrar,salir,banda,candado,aCuenta,guardia,vacioMensajes,local,mezclar};
})();
window.PyInvitado=PyInvitado;
Object.assign(TXT,{
"inv.tryNote":["Sin cuenta, lo que anotes queda solo en este dispositivo. Comunidad, Premium, tu análisis y los avisos piden cuenta.","Without an account, what you enter stays only on this device. Community, Premium, your analysis and alerts need an account.","Sem conta, o que você anotar fica só neste dispositivo. Comunidade, Premium, sua análise e os avisos pedem conta.","Sans compte, ce que vous notez reste uniquement sur cet appareil. Communauté, Premium, votre analyse et les alertes demandent un compte.","Ohne Konto bleibt alles nur auf diesem Gerät. Community, Premium, deine Analyse und Benachrichtigungen brauchen ein Konto."],
"inv.try":["Probar sin cuenta","Try without an account","Testar sem conta","Essayer sans compte","Ohne Konto ausprobieren"],
"inv.band":["Estás sin cuenta","You're not signed in","Você está sem conta","Vous êtes sans compte","Du bist ohne Konto"],
"inv.bandBtn":["Crear cuenta","Create account","Criar conta","Créer un compte","Konto erstellen"],
"inv.later":["Seguir sin cuenta","Keep going without an account","Continuar sem conta","Continuer sans compte","Ohne Konto weitermachen"],
"inv.keep":["Lo que anotaste en este dispositivo se queda en tu cuenta.","What you entered on this device stays in your account.","O que você anotou neste dispositivo fica na sua conta.","Ce que vous avez noté sur cet appareil reste dans votre compte.","Was du auf diesem Gerät eingetragen hast, bleibt in deinem Konto."],
"inv.askT":["Crea tu cuenta para {x}","Create your account to {x}","Crie sua conta para {x}","Créez votre compte pour {x}","Erstelle dein Konto, um {x}"],
"inv.r.com":["participar en la Comunidad","join in the Community","participar da Comunidade","participer à la Communauté","in der Community mitzumachen"],
"inv.r.msg":["enviar mensajes","send messages","enviar mensagens","envoyer des messages","Nachrichten zu senden"],
"inv.r.prem":["usar Premium","use Premium","usar o Premium","utiliser Premium","Premium zu nutzen"],
"inv.r.an":["ver tu análisis personal","see your personal analysis","ver sua análise pessoal","voir votre analyse personnelle","deine persönliche Analyse zu sehen"],
"inv.r.sem":["ver Tu semana","see Your week","ver Sua semana","voir Votre semaine","Deine Woche zu sehen"],
"inv.r.av":["recibir avisos","get alerts","receber avisos","recevoir des alertes","Benachrichtigungen zu bekommen"],
"inv.r.nube":["guardar una copia en la nube","keep a cloud backup","guardar uma cópia na nuvem","garder une copie dans le cloud","eine Cloud-Kopie zu speichern"],
"inv.askS":["Es gratis y toma un minuto. Lo que anotaste en este dispositivo se conserva.","It's free and takes a minute. What you entered on this device is kept.","É grátis e leva um minuto. O que você anotou neste dispositivo é mantido.","C’est gratuit et prend une minute. Ce que vous avez noté sur cet appareil est conservé.","Kostenlos und in einer Minute erledigt. Was du auf diesem Gerät eingetragen hast, bleibt erhalten."],
"inv.askCom":["Sin cuenta puedes mirar la Comunidad. Para publicar, reaccionar, comentar, seguir o escribir a alguien necesitas tu cuenta gratis.","Without an account you can look around the Community. To post, react, comment, follow or message someone you need your free account.","Sem conta você pode olhar a Comunidade. Para publicar, reagir, comentar, seguir ou escrever para alguém, precisa da sua conta grátis.","Sans compte, vous pouvez parcourir la Communauté. Pour publier, réagir, commenter, suivre ou écrire, il vous faut votre compte gratuit.","Ohne Konto kannst du dich in der Community umsehen. Zum Posten, Reagieren, Kommentieren, Folgen oder Schreiben brauchst du dein kostenloses Konto."],
"inv.r.grp":["crear tu grupo","create your group","criar seu grupo","créer votre groupe","deine Gruppe zu erstellen"],
"inv.gT":["Grupos","Groups","Grupos","Groupes","Gruppen"],
"inv.gS":["Habla con varios amigos a la vez sobre lo que aprenden. Estos son grupos de ejemplo para que veas cómo funcionan.","Chat with several friends at once about what you’re learning. These are sample groups so you can see how they work.","Converse com vários amigos ao mesmo tempo sobre o que aprendem. Estes são grupos de exemplo para você ver como funcionam.","Discutez avec plusieurs amis à la fois de ce que vous apprenez. Voici des groupes d’exemple pour voir comment ça marche.","Chatte mit mehreren Freunden gleichzeitig über das, was ihr lernt. Das sind Beispielgruppen, damit du siehst, wie es funktioniert."],
"inv.gEj":["Ejemplo","Sample","Exemplo","Exemple","Beispiel"],
"inv.gWho":["Con {x} y tú.","With {x} and you.","Com {x} e você.","Avec {x} et vous.","Mit {x} und dir."],
"inv.gNote":["Las personas de ejemplo son ficticias. Con tu cuenta gratis creas tu propio grupo e invitas a quien quieras.","The sample people are fictional. With your free account you create your own group and invite whoever you want.","As pessoas de exemplo são fictícias. Com sua conta grátis você cria seu grupo e convida quem quiser.","Les personnes d’exemple sont fictives. Avec votre compte gratuit, vous créez votre groupe et invitez qui vous voulez.","Die Beispielpersonen sind erfunden. Mit deinem kostenlosen Konto erstellst du deine eigene Gruppe und lädst ein, wen du willst."],
"inv.notNow":["Ahora no","Not now","Agora não","Pas maintenant","Jetzt nicht"],
"inv.msgT":["Tus mensajes","Your messages","Suas mensagens","Vos messages","Deine Nachrichten"],
"inv.msgS":["Aquí vas a hablar con tus amigos de Seed. Para enviar y recibir mensajes necesitas una cuenta gratis.","This is where you'll chat with your Seed friends. To send and receive messages you need a free account.","Aqui você vai conversar com seus amigos do Seed. Para enviar e receber mensagens precisa de uma conta grátis.","C’est ici que vous discuterez avec vos amis Seed. Pour envoyer et recevoir des messages, il faut un compte gratuit.","Hier chattest du mit deinen Seed-Freunden. Zum Senden und Empfangen brauchst du ein kostenloses Konto."],
"inv.msgSee":["Mirar la Comunidad","Look around the Community","Olhar a Comunidade","Parcourir la Communauté","Community ansehen"],
"inv.anT":["Tu análisis personal","Your personal analysis","Sua análise pessoal","Votre analyse personnelle","Deine persönliche Analyse"],
"inv.anS":["Qué está pasando con tu dinero, explicado en simple. Crea tu cuenta gratis para verlo.","What's happening with your money, explained simply. Create your free account to see it.","O que está acontecendo com seu dinheiro, explicado de forma simples. Crie sua conta grátis para ver.","Ce qui se passe avec votre argent, expliqué simplement. Créez votre compte gratuit pour le voir.","Was mit deinem Geld passiert, einfach erklärt. Erstelle dein kostenloses Konto, um es zu sehen."],
"inv.anBtn":["Crear cuenta gratis","Create free account","Criar conta grátis","Créer un compte gratuit","Kostenloses Konto erstellen"],
"inv.avNote":["Los avisos llegan a tu cuenta: créala gratis para recibirlos.","Alerts are tied to your account: create it for free to get them.","Os avisos chegam pela sua conta: crie grátis para recebê-los.","Les alertes sont liées à votre compte : créez-le gratuitement pour les recevoir.","Benachrichtigungen hängen an deinem Konto: Erstelle es kostenlos, um sie zu bekommen."]
});
