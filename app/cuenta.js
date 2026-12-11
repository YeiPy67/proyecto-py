"use strict";
/* Proyecto Py — cuentas y sincronización con Supabase (plan gratis).
   Se activa solo si app/config.js tiene supabaseUrl y supabaseKey (la clave "anon", que es pública).
   Guarda todo lo del usuario (las claves py.* del navegador) en una fila de la tabla "datos". */
const PyCuenta=(()=>{
  const CFG=window.PY_CONFIG||{};const ready=!!(CFG.supabaseUrl&&CFG.supabaseKey);
  let sb=null,user=null,pushT=null,lastSync=store.get("lastSync",null),applying=false;
  const AVATARS=["∑","π","∞","√","∫","Δ","φ","λ","≈","±","∂","θ"];
  const dump=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("py.")&&k!=="py.lastSync"&&!/^py\.soc(Demo|Seen|PubAt|Msgs)$/.test(k)&&k!=="py.invitado")o[k]=localStorage.getItem(k)}return o};
  async function load(){if(window.supabase)return;await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";s.onload=ok;s.onerror=ko;document.head.append(s)})}
  async function init(){if(!ready){window.PyInvitado?.banda();return}try{await load();sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey);
      const {data}=await sb.auth.getSession();user=data.session?.user||null;if(user){await pull();perfil()}
      sb.auth.onAuthStateChange(async(ev,session)=>{const was=user;user=session?.user||null;if(user&&!was){await pull();perfil();window.PyInvitado?.salir()}if(VIEW==="settings")draw();muro()});}
    catch(e){console.warn("cuenta",e?.message||e)}muro();window.PyInvitado?.banda()}
  const GSVG='<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const gBtn=(cls)=>{const g=el("button",{class:cls,type:"button"});g.innerHTML=GSVG+"<span></span>";g.lastChild.textContent=t("acc.google");g.onclick=()=>{PyMedir.ev("login","google");sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}})};return g};
  async function perfil(){if(!sb||!user)return;const prof=store.get("profile",{}),mk=store.get("mkt",null);
    const row={user_id:user.id,correo:user.email||null,nombre:(prof.name||"").slice(0,60)||null,idioma:LANG,moneda:CUR,zona:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40),actualizado:new Date().toISOString()};
    if(mk){row.acepta_correos=!!mk.on;row.acepta_fecha=mk.fecha}
    try{await sb.from("perfiles").upsert(row)}catch(e){}}
  async function pull(){const {data,error}=await sb.from("datos").select("datos,actualizado").eq("user_id",user.id).maybeSingle();if(error)throw error;
    if(data&&(!lastSync||data.actualizado>lastSync)&&Object.keys(data.datos||{}).length){applying=true;const loc0=window.PyInvitado?.local?.();Object.entries(data.datos).forEach(([k,v])=>localStorage.setItem(k,v));
      if(loc0){window.PyInvitado.mezclar(loc0);applying=false;window.PyInvitado.salir();await push();applying=true}
      lastSync=data.actualizado;store.set("lastSync",lastSync);location.reload();return}
    await push()}
  async function push(){if(!sb||!user||applying)return;const now=new Date().toISOString();
    const {error}=await sb.from("datos").upsert({user_id:user.id,datos:dump(),actualizado:now});if(!error){lastSync=now;store.set("lastSync",now);if(VIEW==="settings")draw()}}
  function changed(){if(!user||applying)return;clearTimeout(pushT);pushT=setTimeout(push,2500)}
  function draw(){const c=$("acctCard");if(!c)return;c.innerHTML="";
    const hd=el("div",{class:"sh"});hd.append(el("span",{class:"lbl"},t("set.account")));if(!ready)hd.append(el("span",{class:"pill-soon"},t("set.soon")));c.append(hd);
    c.append(el("p",{class:"small muted"},t("acc.why")));
    const prof=store.get("profile",{});
    {const mk=store.get("mkt",null),l=el("label",{class:"pv-row"}),i=el("input",{type:"checkbox"});i.checked=!!mk?.on;
      i.onchange=()=>{store.set("mkt",{on:i.checked,fecha:new Date().toISOString()});perfil();PyMedir.ev("correos",i.checked?"si":"no")};
      const tx=el("span",{});tx.append(el("b",{},t("acc.mkt")),el("small",{class:"muted"},t("acc.mktS")));l.append(i,tx);c.append(l)}
    if(!ready){c.append(el("p",{class:"note"},t("acc.notReady")));return}
    if(!user){const em=el("input",{type:"email",name:"email",spellcheck:"false",autocapitalize:"off",placeholder:t("acc.email"),"aria-label":t("acc.email"),autocomplete:"email"}),send=el("button",{class:"btn pri",type:"button"},t("acc.send")),msg=el("p",{class:"small muted"});
      send.onclick=async()=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())){msg.textContent=t("acc.badMail");em.focus();return}send.disabled=true;const {error}=await sb.auth.signInWithOtp({email:em.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});
        msg.textContent=error?t("acc.err",{m:error.message}):t("acc.sent");send.disabled=false};
      const g=gBtn("btn pri g-btn");
      const f=el("div",{class:"stack"}),au=el("p",{class:"note"});au.append(t("acc.auth1")+" ",el("a",{href:"legal.html#terminos"},t("pv.terms"))," "+t("acc.auth2")+" ",el("a",{href:"legal.html#privacidad"},t("pv.policy")),".");
      if(CFG.googleLogin){send.className="btn";f.append(g,el("div",{class:"note center"},t("acc.orMail")))}f.append(em,send,au);f.append(msg);c.append(f);return}
    const who=el("div",{class:"row"});who.append(el("span",{class:"small"},t("acc.signedAs",{e:user.email||""})));
    const st=el("p",{class:"note"},lastSync?t("acc.synced",{t:new Date(lastSync).toLocaleString(loc(),{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}):"");
    const r2=el("div",{class:"row"}),sy=el("button",{class:"btn",type:"button"},"⟳ "+t("acc.sync")),out=el("button",{class:"btn danger",type:"button"},t("acc.out"));
    sy.onclick=push;out.onclick=async()=>{await sb.auth.signOut();user=null;draw()};r2.append(sy,out);c.append(who,st,r2);
    const del=el("button",{class:"btn danger acc-del",type:"button"},t("acc.delBtn"));del.onclick=borrarCuenta;c.append(el("p",{class:"note"},t("acc.delS")),del)}
  /* Eliminar la cuenta: hay que escribir ELIMINAR. Primero se borran las imágenes del chat (API de Storage), luego la cuenta
     en el servidor (public.borrar_mi_cuenta, supabase/cuenta.sql) y, solo si eso salió bien, todo lo de este aparato. */
  function borrarCuenta(){const W=t("acc.delWord");sheet((s,close)=>{s.classList.add("acc-del-sheet");
    s.append(el("h2",{},t("acc.delT")),el("p",{},t("acc.delP1")));const ul=el("ul",{class:"acc-del-list"});["acc.delL1","acc.delL2","acc.delL3"].forEach(k=>ul.append(el("li",{},t(k))));
    s.append(ul,el("p",{class:"note"},t("acc.delP2")));const lb=el("label",{class:"acc-del-lbl",for:"accDelIn"},t("acc.delType",{w:W}));
    const inp=el("input",{type:"text",id:"accDelIn",autocomplete:"off",autocapitalize:"characters",spellcheck:"false",class:"acc-del-in"}),go=el("button",{class:"btn danger",type:"button",disabled:""},t("acc.delGo")),msg=el("p",{class:"small",role:"status"});
    inp.oninput=()=>{go.disabled=inp.value.trim().toUpperCase()!==W};const no=el("button",{class:"btn",type:"button"},t("acc.delNo"));no.onclick=close;
    const r=el("div",{class:"row acc-del-row"});r.append(no,go);s.append(lb,inp,r,msg);
    go.onclick=async()=>{if(inp.value.trim().toUpperCase()!==W)return;go.disabled=true;no.disabled=true;msg.textContent=t("acc.delWork");
      try{try{const {data}=await sb.rpc("mis_imagenes_chat");const ps=(data||[]).map(x=>typeof x==="string"?x:x?.mis_imagenes_chat).filter(Boolean);
          for(let i=0;i<ps.length;i+=100)await sb.storage.from("chat-imagenes").remove(ps.slice(i,i+100))}catch(e){}
        const {error}=await sb.rpc("borrar_mi_cuenta");if(error)throw error;
        try{await window.PyAvisos?.desactivar?.()}catch(e){}try{await window.PyMedir?.borrar?.()}catch(e){}
        try{await sb.auth.signOut({scope:"local"})}catch(e){}user=null;applying=true;
        const lang=localStorage.getItem("py.lang"),limpiar=()=>{Object.keys(localStorage).filter(k=>k.startsWith("py.")||k.startsWith("seeddev.")||k.startsWith("sb-")).forEach(k=>localStorage.removeItem(k));
          if(lang)localStorage.setItem("py.lang",lang)};limpiar();try{sessionStorage.clear()}catch(e){}
        msg.textContent=t("acc.delDone");setTimeout(()=>{limpiar();location.replace(location.pathname+"#home");location.reload()},1400)}
      catch(e){console.warn("eliminar cuenta",e);msg.textContent=t(/PGRST202|404|Could not find/.test((e?.code||"")+" "+(e?.message||""))?"acc.delMissing":"acc.delErr");go.disabled=false;no.disabled=false}};
    setTimeout(()=>inp.focus(),300)})}
  /* Cuenta obligatoria: si PY_CONFIG.cuentaObligatoria es true, después de la bienvenida se pide crear cuenta. */
  /* Modo invitado (invitado.js): el muro no sale solo; se abre con muro(true) al tocar "Crear cuenta" o algo bloqueado,
     y entonces se puede cerrar ("Seguir sin cuenta"). Debajo del muro normal está la opción "Probar sin cuenta". */
  let tecleo=0;addEventListener("input",()=>{tecleo=Date.now()},true);
  const ocupado=()=>{const a=document.activeElement;return !!document.querySelector('.sheet-wrap,.imp-wrap.open,[aria-modal="true"]:not(#acctWall):not(.tour),#impModal:not([hidden]),#onb:not([hidden]),.wel,.story')
    ||!!(a&&a!==document.body&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable))||Date.now()-tecleo<8000};
  function muro(forzar){const w=$("acctWall"),fz=/[?&]wall=/.test(location.search),inv=!!window.PyInvitado?.es();forzar=forzar===true;
    if(user){w?.remove();window.PyInvitado?.salir();return}
    if(forzar){if(!ready){toast(t("acc.notReady"));return}w?.remove()}
    else{if(!CFG.cuentaObligatoria||!ready||(!fz&&/^#(learn|glos)/.test(location.hash))||(typeof IS_SHOT!=="undefined"&&IS_SHOT&&!fz)){w?.remove();return}
    if(inv&&!fz){if(w&&!w.dataset.inv)w.remove();return}
    if(!store.get("onboarded")&&!fz){w?.remove();return}if(w)return;}
    /* No interrumpir: si hay una ventana abierta (por ejemplo "Anotar"), un campo con el foco o algo escrito hace poco,
       esperar. Así nunca se pierde lo que la persona estaba escribiendo (prueba con 5 personas). */
    if(!fz&&!forzar&&ocupado()){clearTimeout(muro.t);muro.t=setTimeout(muro,1500);return}
    document.querySelector(".tour")?.remove();const o=el("div",{id:"acctWall",class:"acct-wall",role:"dialog","aria-modal":"true","aria-labelledby":"awT"}),b=el("div",{class:"aw-box"});
    b.append(el("img",{class:"aw-logo",src:"icon.svg",alt:"Seed"}),el("h2",{id:"awT"},t("aw.title")),el("p",{class:"muted"},t("aw.sub")));
    const em=el("input",{type:"email",name:"email",spellcheck:"false",autocapitalize:"off",placeholder:t("acc.email"),"aria-label":t("acc.email"),autocomplete:"email"}),send=el("button",{class:"btn pri",type:"button"},t("acc.send")),msg=el("p",{class:"small muted"});
    const mk=el("label",{class:"pv-row"}),mi=el("input",{type:"checkbox"});const mt=el("span",{});mt.append(el("b",{},t("acc.mkt")),el("small",{class:"muted"},t("acc.mktS")));mk.append(mi,mt);
    send.onclick=async()=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())){msg.textContent=t("acc.badMail");em.focus();return}send.disabled=true;store.set("mkt",{on:mi.checked,fecha:new Date().toISOString()});
      const {error}=await sb.auth.signInWithOtp({email:em.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});msg.textContent=error?t("acc.err",{m:error.message}):t("acc.sent");send.disabled=false};
    const au=el("p",{class:"note"});au.append(t("acc.auth1")+" ",el("a",{href:"legal.html#terminos"},t("pv.terms"))," "+t("acc.auth2")+" ",el("a",{href:"legal.html#privacidad"},t("pv.policy")),".");
    if(CFG.googleLogin){send.className="btn";b.append(gBtn("btn pri g-btn"),el("div",{class:"note center"},t("acc.orMail")))}b.append(em,send,msg);
    b.append(mk,au);
    if(window.PyInvitado){if(inv||forzar){o.dataset.inv="1";const no=el("button",{class:"btn ghost inv-later",type:"button"},t("inv.later"));const cerrar=()=>{removeEventListener("keydown",esc);o.remove();window.PyInvitado.banda()};
        const esc=e=>{if(e.key==="Escape")cerrar()};addEventListener("keydown",esc);no.onclick=cerrar;b.append(no);if(inv)b.querySelector("h2").after(el("p",{class:"inv-keep small"},t("inv.keep")))}
      else{const tr=el("button",{class:"btn ghost inv-try",type:"button","aria-describedby":"awTry"},t("inv.try"));tr.onclick=()=>{o.remove();PyInvitado.entrar()};b.append(tr,el("p",{class:"note inv-try-note",id:"awTry"},t("inv.tryNote")))}}
    /* Quien llega sin saber qué es Seed puede leer la presentación pública (conoce/) antes de crear la cuenta */
    b.append(el("a",{class:"aw-what",href:LANG==="es"?"conoce/":"conoce/en/"},t("aw.what")));
    o.append(b);document.body.append(o);if(forzar)setTimeout(()=>b.querySelector("button")?.focus(),60)}
  addEventListener("hashchange",()=>{if(ready)muro()});
  return{init,draw,changed,muro,push,hay:()=>!!(sb&&user),cliente:()=>({sb,user}),ready:()=>ready,user:()=>user};
})();
window.PyCuenta=PyCuenta;
Object.assign(TXT,{
"aw.what":["¿Qué es Seed? Míralo antes de entrar","What is Seed? Take a look before you sign in","O que é o Seed? Veja antes de entrar","Qu’est-ce que Seed ? Jetez un œil avant d’entrer","Was ist Seed? Schau es dir vorher an"],
"acc.delBtn":["Eliminar mi cuenta","Delete my account","Excluir minha conta","Supprimer mon compte","Mein Konto löschen"],
"acc.delS":["Borra tu cuenta y todo lo tuyo, en el servidor y en este aparato. No se puede deshacer.","Deletes your account and everything in it, on the server and on this device. It can't be undone.","Apaga sua conta e tudo o que é seu, no servidor e neste aparelho. Não dá para desfazer.","Supprime votre compte et tout son contenu, sur le serveur et sur cet appareil. C’est définitif.","Löscht dein Konto und alles darin, auf dem Server und auf diesem Gerät. Nicht rückgängig zu machen."],
"acc.delT":["¿Eliminar tu cuenta para siempre?","Delete your account for good?","Excluir sua conta para sempre?","Supprimer votre compte définitivement ?","Konto endgültig löschen?"],
"acc.delP1":["Se borra todo esto y no se puede recuperar:","All of this is deleted and can't be recovered:","Tudo isto é apagado e não dá para recuperar:","Tout ceci sera supprimé sans retour possible :","All das wird gelöscht und lässt sich nicht wiederherstellen:"],
"acc.delL1":["Tu cartera, tu plan y todo lo que guardaste en la cuenta y en este aparato.","Your portfolio, your plan and everything saved in your account and on this device.","Sua carteira, seu plano e tudo o que salvou na conta e neste aparelho.","Votre portefeuille, votre plan et tout ce qui est enregistré dans le compte et sur cet appareil.","Dein Depot, dein Plan und alles, was im Konto und auf diesem Gerät gespeichert ist."],
"acc.delL2":["Tu perfil de Comunidad, publicaciones, comentarios, amistades, chats, grupos e imágenes enviadas.","Your Community profile, posts, comments, friends, chats, groups and images you sent.","Seu perfil da Comunidade, posts, comentários, amizades, chats, grupos e imagens enviadas.","Votre profil Communauté, publications, commentaires, amis, discussions, groupes et images envoyées.","Dein Community-Profil, Beiträge, Kommentare, Freunde, Chats, Gruppen und gesendete Bilder."],
"acc.delL3":["Tus notificaciones y tu Premium en este aparato.","Your notifications and your Premium on this device.","Suas notificações e seu Premium neste aparelho.","Vos notifications et votre Premium sur cet appareil.","Deine Benachrichtigungen und dein Premium auf diesem Gerät."],
"acc.delP2":["Si quieres guardar una copia, antes usa Ajustes › Privacidad › Exportar.","If you want a copy, first use Settings › Privacy › Export.","Se quiser uma cópia, antes use Ajustes › Privacidade › Exportar.","Pour garder une copie, utilisez d’abord Réglages › Confidentialité › Exporter.","Wenn du eine Kopie willst, nutze vorher Einstellungen › Datenschutz › Exportieren."],
"acc.delWord":["ELIMINAR","DELETE","EXCLUIR","SUPPRIMER","LÖSCHEN"],
"acc.delType":["Para confirmar, escribe {w}","To confirm, type {w}","Para confirmar, escreva {w}","Pour confirmer, tapez {w}","Zum Bestätigen {w} eingeben"],
"acc.delGo":["Eliminar para siempre","Delete forever","Excluir para sempre","Supprimer définitivement","Endgültig löschen"],
"acc.delNo":["Cancelar","Cancel","Cancelar","Annuler","Abbrechen"],
"acc.delWork":["Eliminando…","Deleting…","Excluindo…","Suppression…","Wird gelöscht…"],
"acc.delDone":["Listo: tu cuenta fue eliminada. Gracias por haber usado Seed.","Done: your account was deleted. Thanks for using Seed.","Pronto: sua conta foi excluída. Obrigado por usar o Seed.","C’est fait : votre compte est supprimé. Merci d’avoir utilisé Seed.","Erledigt: Dein Konto wurde gelöscht. Danke, dass du Seed genutzt hast."],
"acc.delErr":["No se pudo eliminar ahora. Revisa tu internet e inténtalo de nuevo; no se borró nada.","Couldn't delete right now. Check your connection and try again; nothing was deleted.","Não foi possível excluir agora. Verifique a internet e tente de novo; nada foi apagado.","Suppression impossible pour l’instant. Vérifiez la connexion et réessayez ; rien n’a été supprimé.","Löschen gerade nicht möglich. Prüfe die Verbindung und versuche es erneut; nichts wurde gelöscht."],
"acc.delMissing":["Esta opción todavía no está activa en el servidor. Pídelo en Ajustes › Escríbenos (tipo “Mis datos”).","This option isn't active on the server yet. Ask for it in Settings › Contact us (type “My data”).","Esta opção ainda não está ativa no servidor. Peça em Ajustes › Fale conosco (tipo “Meus dados”).","Cette option n’est pas encore active sur le serveur. Demandez-le dans Réglages › Nous écrire (« Mes données »).","Diese Option ist auf dem Server noch nicht aktiv. Bitte über Einstellungen › Schreib uns („Meine Daten“) anfragen."]
}); /* visible como window.PyCuenta para los demás módulos */
